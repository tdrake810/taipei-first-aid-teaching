/**
 * annotation.js — Phase 8 講師全螢幕畫筆標註工具
 * 導出：mountAnnotationTool(containerEl, options)
 *
 * 特色：
 * 1. 全螢幕 position: fixed 雙層畫布（直掛 document.body，不受簡報模式 zoom 影響）
 * 2. 完整支援 devicePixelRatio、視窗縮放自動重繪（向量筆畫紀錄不遺失）
 * 3. Pointer Events 支援滑鼠、觸控與觸控筆壓感
 * 4. 工具：5 色畫筆、3 種粗細、半透明螢光筆、雷射筆（1 秒淡出軌跡）、橡皮擦、復原、全部清除
 * 5. 「繪圖中」才攔截指標事件；關閉繪圖時畫面完全可正常點擊；支援「換頁自動清除」(firstaid:slidechange)
 */

const COLORS = [
  { hex: '#C81E1E', label: '救援紅' },
  { hex: '#1B3C73', label: '深海藍' },
  { hex: '#D97706', label: '琥珀金' },
  { hex: '#15803D', label: '安全綠' },
  { hex: '#102542', label: '深墨黑' }
];

const SIZES = [
  { id: 'sm', value: 3, label: '細' },
  { id: 'md', value: 6, label: '中' },
  { id: 'lg', value: 11, label: '粗' }
];

const LASER_TTL_MS = 1000;

/**
 * 掛載畫筆標註工具至工具箱分頁容器
 * @param {HTMLElement | null} containerEl
 * @param {{ onStateChange?: (state: { isDrawing: boolean, strokeCount: number }) => void }} [options]
 */
export function mountAnnotationTool(containerEl, options = {}) {
  if (!(containerEl instanceof HTMLElement)) return null;

  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : () => {};

  // 工具狀態
  let isDrawingMode = false;
  let activeTool = 'pen'; // 'pen' | 'highlighter' | 'laser' | 'eraser'
  let activeColor = COLORS[0].hex;
  let activeSize = SIZES[1].value;
  let autoClearOnSlide = true;

  // 向量筆畫資料（座標正規化至 0..1，視窗縮放重繪絕不失真）
  /** @type {Array<{ tool: string, color: string, size: number, points: Array<{ nx: number, ny: number, p: number }> }>} */
  const strokes = [];
  let activeStroke = null;
  let activePointerId = null;

  // 雷射筆即時軌跡（1 秒淡出）
  /** @type {Array<{ x: number, y: number, t: number }>} */
  const laserPoints = [];
  let laserRafId = null;

  // 建立直掛 body 的全螢幕畫布疊層
  const stageEl = document.createElement('div');
  stageEl.id = 'annotation-stage';
  stageEl.className = 'itb-annotation-stage';
  stageEl.setAttribute('aria-hidden', 'true');

  const strokeCanvas = document.createElement('canvas');
  strokeCanvas.className = 'itb-annotation-canvas';
  const liveCanvas = document.createElement('canvas');
  liveCanvas.className = 'itb-annotation-canvas';

  stageEl.append(strokeCanvas, liveCanvas);
  document.body.appendChild(stageEl);

  const strokeCtx = strokeCanvas.getContext('2d');
  const liveCtx = liveCanvas.getContext('2d');

  // 繪圖中頂部狀態浮動膠囊
  const drawingPillEl = document.createElement('button');
  drawingPillEl.type = 'button';
  drawingPillEl.className = 'itb-drawing-pill no-print';
  drawingPillEl.hidden = true;
  drawingPillEl.innerHTML = `
    <span class="itb-drawing-dot" aria-hidden="true"></span>
    <span data-role="pill-text">繪圖標註中（點此或按 Esc 恢復操作頁面）</span>
  `;
  drawingPillEl.addEventListener('click', () => setDrawingMode(false));
  document.body.appendChild(drawingPillEl);

  let stageW = window.innerWidth;
  let stageH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 3);

  function resizeCanvases() {
    stageW = window.innerWidth;
    stageH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);

    [strokeCanvas, liveCanvas].forEach((canvas) => {
      canvas.width = Math.max(1, Math.round(stageW * dpr));
      canvas.height = Math.max(1, Math.round(stageH * dpr));
      canvas.style.width = `${stageW}px`;
      canvas.style.height = `${stageH}px`;
    });

    if (strokeCtx) strokeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (liveCtx) liveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    redrawAllStrokes();
  }

  /**
   * 繪製單條向量筆畫到指定 2D Context
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ tool: string, color: string, size: number, points: Array<{ nx: number, ny: number, p: number }> }} stroke
   */
  function drawStroke(ctx, stroke) {
    if (!ctx || !stroke || stroke.points.length === 0) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.globalAlpha = 1;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.globalAlpha = 0.34;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.globalAlpha = 1;
    }

    const baseWidth =
      stroke.tool === 'highlighter'
        ? stroke.size * 3.6
        : stroke.tool === 'eraser'
          ? stroke.size * 4
          : stroke.size;

    const pts = stroke.points;
    if (pts.length === 1) {
      const x = pts[0].nx * stageW;
      const y = pts[0].ny * stageH;
      const r = (baseWidth * pts[0].p) / 2;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.5, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 螢光筆整條一次繪製確保半透明均勻不疊髒；一般畫筆支援分段壓感粗細
    if (stroke.tool === 'highlighter') {
      ctx.lineWidth = baseWidth;
      ctx.beginPath();
      ctx.moveTo(pts[0].nx * stageW, pts[0].ny * stageH);
      for (let i = 1; i < pts.length; i += 1) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const midX = ((prev.nx + curr.nx) / 2) * stageW;
        const midY = ((prev.ny + curr.ny) / 2) * stageH;
        ctx.quadraticCurveTo(prev.nx * stageW, prev.ny * stageH, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.nx * stageW, last.ny * stageH);
      ctx.stroke();
    } else {
      for (let i = 1; i < pts.length; i += 1) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const pressure = (prev.p + curr.p) / 2;
        ctx.lineWidth = Math.max(1.5, baseWidth * pressure);
        ctx.beginPath();
        ctx.moveTo(prev.nx * stageW, prev.ny * stageH);
        ctx.lineTo(curr.nx * stageW, curr.ny * stageH);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function redrawAllStrokes() {
    if (!strokeCtx) return;
    strokeCtx.clearRect(0, 0, stageW, stageH);
    for (let i = 0; i < strokes.length; i += 1) {
      drawStroke(strokeCtx, strokes[i]);
    }
    syncUi();
  }

  function renderLiveLayer() {
    if (!liveCtx) return;
    liveCtx.clearRect(0, 0, stageW, stageH);

    // 繪製進行中的半透明螢光筆預覽
    if (activeStroke && activeStroke.tool === 'highlighter') {
      drawStroke(liveCtx, activeStroke);
    }

    // 繪製雷射筆 1 秒淡出軌跡
    if (laserPoints.length > 0) {
      const now = performance.now();
      while (laserPoints.length > 0 && now - laserPoints[0].t > LASER_TTL_MS) {
        laserPoints.shift();
      }

      if (laserPoints.length > 0) {
        liveCtx.save();
        liveCtx.lineCap = 'round';
        liveCtx.lineJoin = 'round';

        for (let i = 1; i < laserPoints.length; i += 1) {
          const prev = laserPoints[i - 1];
          const curr = laserPoints[i];
          const age = now - curr.t;
          const alpha = Math.max(0, 1 - age / LASER_TTL_MS);
          if (alpha <= 0) continue;

          // 外圈柔光
          liveCtx.strokeStyle = `rgba(200, 30, 30, ${(alpha * 0.35).toFixed(3)})`;
          liveCtx.lineWidth = 14 * alpha + 4;
          liveCtx.beginPath();
          liveCtx.moveTo(prev.x, prev.y);
          liveCtx.lineTo(curr.x, curr.y);
          liveCtx.stroke();

          // 內核亮紅線
          liveCtx.strokeStyle = `rgba(255, 65, 65, ${alpha.toFixed(3)})`;
          liveCtx.lineWidth = 5 * alpha + 1.5;
          liveCtx.beginPath();
          liveCtx.moveTo(prev.x, prev.y);
          liveCtx.lineTo(curr.x, curr.y);
          liveCtx.stroke();
        }

        // 最前端雷射亮點
        const head = laserPoints[laserPoints.length - 1];
        const headAlpha = Math.max(0, 1 - (now - head.t) / LASER_TTL_MS);
        liveCtx.fillStyle = `rgba(200, 30, 30, ${(headAlpha * 0.4).toFixed(3)})`;
        liveCtx.beginPath();
        liveCtx.arc(head.x, head.y, 13, 0, Math.PI * 2);
        liveCtx.fill();

        liveCtx.fillStyle = `rgba(255, 255, 255, ${headAlpha.toFixed(3)})`;
        liveCtx.beginPath();
        liveCtx.arc(head.x, head.y, 5, 0, Math.PI * 2);
        liveCtx.fill();

        liveCtx.restore();
      }
    }
  }

  function startLaserLoop() {
    if (laserRafId !== null) return;
    const step = () => {
      renderLiveLayer();
      if (laserPoints.length > 0 || (activeStroke && activeStroke.tool === 'highlighter')) {
        laserRafId = window.requestAnimationFrame(step);
      } else {
        laserRafId = null;
      }
    };
    laserRafId = window.requestAnimationFrame(step);
  }

  function getPointerPressure(event) {
    if (event.pointerType === 'pen' && Number.isFinite(event.pressure) && event.pressure > 0) {
      return Math.max(0.45, Math.min(1.65, 0.45 + event.pressure * 1.2));
    }
    return 1;
  }

  // Pointer Events 繪圖事件綁定
  stageEl.addEventListener('pointerdown', (event) => {
    if (!isDrawingMode) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.preventDefault();
    activePointerId = event.pointerId;
    try {
      stageEl.setPointerCapture(event.pointerId);
    } catch {
      // 忽略不支援 capture 之環境
    }

    const x = event.clientX;
    const y = event.clientY;

    if (activeTool === 'laser') {
      laserPoints.push({ x, y, t: performance.now() });
      startLaserLoop();
      return;
    }

    activeStroke = {
      tool: activeTool,
      color: activeColor,
      size: activeSize,
      points: [{ nx: x / stageW, ny: y / stageH, p: getPointerPressure(event) }]
    };

    if (activeTool === 'highlighter') {
      startLaserLoop();
    } else if (strokeCtx) {
      drawStroke(strokeCtx, activeStroke);
    }
  });

  stageEl.addEventListener('pointermove', (event) => {
    if (!isDrawingMode || activePointerId !== event.pointerId) return;
    event.preventDefault();

    const coalesced = typeof event.getCoalescedEvents === 'function'
      ? event.getCoalescedEvents()
      : [event];
    const eventsToProcess = coalesced.length > 0 ? coalesced : [event];

    if (activeTool === 'laser') {
      const now = performance.now();
      eventsToProcess.forEach((ev) => {
        laserPoints.push({ x: ev.clientX, y: ev.clientY, t: now });
      });
      startLaserLoop();
      return;
    }

    if (!activeStroke) return;

    eventsToProcess.forEach((ev) => {
      const pt = {
        nx: ev.clientX / stageW,
        ny: ev.clientY / stageH,
        p: getPointerPressure(ev)
      };
      const pts = activeStroke.points;
      const last = pts[pts.length - 1];
      pts.push(pt);

      if (activeStroke.tool !== 'highlighter' && strokeCtx && last) {
        drawStroke(strokeCtx, {
          tool: activeStroke.tool,
          color: activeStroke.color,
          size: activeStroke.size,
          points: [last, pt]
        });
      }
    });

    if (activeStroke.tool === 'highlighter') {
      renderLiveLayer();
    }
  });

  function finishPointer(event) {
    if (activePointerId !== event.pointerId) return;
    activePointerId = null;
    try {
      stageEl.releasePointerCapture(event.pointerId);
    } catch {
      // 忽略
    }

    if (activeStroke) {
      if (activeStroke.tool === 'highlighter' && strokeCtx) {
        drawStroke(strokeCtx, activeStroke);
      }
      strokes.push(activeStroke);
      activeStroke = null;
      renderLiveLayer();
      syncUi();
    }
  }

  stageEl.addEventListener('pointerup', finishPointer);
  stageEl.addEventListener('pointercancel', finishPointer);

  // 渲染畫筆面板 UI
  const swatchesHtml = COLORS.map(
    (c) => `
      <button
        type="button"
        class="itb-swatch"
        style="background: ${c.hex};"
        data-color="${c.hex}"
        aria-label="選擇${c.label}"
        aria-pressed="${c.hex === activeColor}"
        title="${c.label}"
      ></button>
    `
  ).join('');

  const sizesHtml = SIZES.map(
    (s) => `
      <button
        type="button"
        class="itb-btn${s.value === activeSize ? ' itb-btn--active' : ''}"
        data-size="${s.value}"
        aria-pressed="${s.value === activeSize}"
      >${s.label}（${s.value}px）</button>
    `
  ).join('');

  containerEl.innerHTML = `
    <div class="itb-stack">
      <button type="button" class="itb-btn itb-btn--primary itb-btn--full" data-role="toggle-draw" aria-pressed="false">
        ✏️ 開始在畫面上繪圖
      </button>

      <div class="itb-section-box">
        <span class="itb-label">筆刷工具</span>
        <div class="itb-tool-grid" role="group" aria-label="畫筆工具類型">
          <button type="button" class="itb-btn itb-btn--active" data-tool="pen" aria-pressed="true">🖊️ 畫筆</button>
          <button type="button" class="itb-btn" data-tool="highlighter" aria-pressed="false">🖍️ 螢光筆</button>
          <button type="button" class="itb-btn" data-tool="laser" aria-pressed="false">🔴 雷射筆</button>
          <button type="button" class="itb-btn" data-tool="eraser" aria-pressed="false">🧽 橡皮擦</button>
        </div>
      </div>

      <div class="itb-section-box">
        <span class="itb-label">畫筆顏色</span>
        <div class="itb-swatch-row" role="group" aria-label="畫筆顏色">
          ${swatchesHtml}
        </div>
      </div>

      <div class="itb-section-box">
        <span class="itb-label">筆畫粗細（支援觸控筆壓感）</span>
        <div class="itb-size-row" role="group" aria-label="筆畫粗細">
          ${sizesHtml}
        </div>
      </div>

      <div class="itb-row">
        <button type="button" class="itb-btn" style="flex: 1;" data-role="undo-btn" disabled>↩ 復原</button>
        <button type="button" class="itb-btn" style="flex: 1;" data-role="clear-btn" disabled>🗑️ 全部清除</button>
      </div>

      <label class="itb-check-label">
        <input type="checkbox" checked data-role="auto-clear-check">
        <span>簡報換頁時自動清除畫筆（firstaid:slidechange）</span>
      </label>

      <p class="itb-note">
        提示：僅在「繪圖中」攔截點擊；關閉繪圖或按 Esc 即可恢復正常點擊投影片與按鈕。
      </p>
    </div>
  `;

  const toggleDrawBtn = containerEl.querySelector('[data-role="toggle-draw"]');
  const toolBtns = Array.from(containerEl.querySelectorAll('[data-tool]'));
  const swatchBtns = Array.from(containerEl.querySelectorAll('[data-color]'));
  const sizeBtns = Array.from(containerEl.querySelectorAll('[data-size]'));
  const undoBtn = containerEl.querySelector('[data-role="undo-btn"]');
  const clearBtn = containerEl.querySelector('[data-role="clear-btn"]');
  const autoClearCheck = containerEl.querySelector('[data-role="auto-clear-check"]');
  const pillTextEl = drawingPillEl.querySelector('[data-role="pill-text"]');

  const toolNames = {
    pen: '畫筆繪圖中',
    highlighter: '螢光筆標註中',
    laser: '雷射筆指示中',
    eraser: '橡皮擦擦除中'
  };

  function syncUi() {
    stageEl.classList.toggle('is-drawing', isDrawingMode);
    stageEl.classList.toggle('is-eraser', isDrawingMode && activeTool === 'eraser');
    stageEl.classList.toggle('is-laser', isDrawingMode && activeTool === 'laser');
    document.body.classList.toggle('is-annotating', isDrawingMode);
    drawingPillEl.hidden = !isDrawingMode;

    if (pillTextEl) {
      pillTextEl.textContent = `${toolNames[activeTool] || '繪圖中'}（點此或按 Esc 恢復操作頁面）`;
    }

    toggleDrawBtn.setAttribute('aria-pressed', String(isDrawingMode));
    toggleDrawBtn.textContent = isDrawingMode
      ? '⏸ 停止繪圖（恢復點擊頁面）'
      : '✏️ 開始在畫面上繪圖';
    toggleDrawBtn.classList.toggle('itb-btn--primary', !isDrawingMode);
    toggleDrawBtn.classList.toggle('itb-btn--active', isDrawingMode);

    toolBtns.forEach((btn) => {
      const isSelected = btn.getAttribute('data-tool') === activeTool;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('itb-btn--active', isSelected);
    });

    swatchBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-color') === activeColor));
    });

    sizeBtns.forEach((btn) => {
      const isSelected = Number(btn.getAttribute('data-size')) === activeSize;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.classList.toggle('itb-btn--active', isSelected);
    });

    const hasStrokes = strokes.length > 0;
    undoBtn.disabled = !hasStrokes;
    clearBtn.disabled = !hasStrokes;

    onStateChange({ isDrawing: isDrawingMode, strokeCount: strokes.length });
  }

  function setDrawingMode(nextState) {
    isDrawingMode = Boolean(nextState);
    if (!isDrawingMode) {
      activeStroke = null;
      activePointerId = null;
    }
    syncUi();
  }

  function undo() {
    if (strokes.length === 0) return;
    strokes.pop();
    redrawAllStrokes();
  }

  function clearAll() {
    strokes.length = 0;
    laserPoints.length = 0;
    activeStroke = null;
    if (liveCtx) liveCtx.clearRect(0, 0, stageW, stageH);
    redrawAllStrokes();
  }

  toggleDrawBtn.addEventListener('click', () => setDrawingMode(!isDrawingMode));

  toolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTool = btn.getAttribute('data-tool') || 'pen';
      // 點選工具時若尚未開啟繪圖模式，自動啟用更符合上課直覺
      if (!isDrawingMode) {
        isDrawingMode = true;
      }
      syncUi();
    });
  });

  swatchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeColor = btn.getAttribute('data-color') || COLORS[0].hex;
      if (activeTool === 'eraser' || activeTool === 'laser') {
        activeTool = 'pen';
      }
      syncUi();
    });
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSize = Number(btn.getAttribute('data-size')) || SIZES[1].value;
      syncUi();
    });
  });

  undoBtn.addEventListener('click', undo);
  clearBtn.addEventListener('click', clearAll);

  autoClearCheck.addEventListener('change', () => {
    autoClearCheck.checked ? (autoClearOnSlide = true) : (autoClearOnSlide = false);
  });

  // 監聽契約 §2 換頁事件：若勾選「換頁自動清除」則清空畫布
  const onSlideChange = () => {
    if (autoClearOnSlide && strokes.length > 0) {
      clearAll();
    }
  };
  document.addEventListener('firstaid:slidechange', onSlideChange);

  const onResize = () => resizeCanvases();
  window.addEventListener('resize', onResize);

  resizeCanvases();
  syncUi();

  return {
    setDrawingMode,
    isDrawing: () => isDrawingMode,
    undo,
    clearAll,
    destroy: () => {
      setDrawingMode(false);
      if (laserRafId !== null) window.cancelAnimationFrame(laserRafId);
      document.removeEventListener('firstaid:slidechange', onSlideChange);
      window.removeEventListener('resize', onResize);
      stageEl.remove();
      drawingPillEl.remove();
    }
  };
}
