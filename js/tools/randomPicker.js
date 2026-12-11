/**
 * randomPicker.js — Phase 8 不重複隨機抽籤器
 * 導出：mountRandomPickerTool(containerEl, options)
 *
 * 功能：
 * 1. 三種匯入方式：貼上文字（換行／逗號／頓號分隔）、上傳 .txt/.csv、編號範圍 1–N
 * 2. 自動去重複與去空白，名單與本輪狀態持久化於 localStorage
 * 3. 一鍵抽點（0.8 秒滾動動畫，尊重 prefers-reduced-motion）、本輪不重複過濾
 * 4. 顯示「本輪剩餘 x / y」與「已抽過」清單，支援單筆移回與「開始新一輪」
 * 5. 全部抽完顯示提醒並詢問是否新一輪；支援「投影大字顯示」全螢幕呈現
 */

const STORAGE_KEY = 'firstaid_random_picker_v1';
const ROLL_DURATION_MS = 800;

/**
 * 使用加密亂數產生均勻分布之 [0, max) 整數
 * @param {number} max
 * @returns {number}
 */
function secureRandomInt(max) {
  if (max <= 1) return 0;
  if (window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

/**
 * 解析貼上文字或檔案內容為去重複、去空白名單陣列
 * @param {string} rawText
 * @returns {string[]}
 */
function parseRosterText(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const parts = cleaned.split(/[\r\n,，、;；\t]+/);
  const seen = new Set();
  const result = [];
  for (const part of parts) {
    const trimmed = part.trim().replace(/^["']|["']$/g, '').trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function loadPickerState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const roster = Array.isArray(parsed?.roster)
        ? parsed.roster.map((s) => String(s).trim()).filter(Boolean)
        : [];
      const rosterSet = new Set(roster);
      const drawn = Array.isArray(parsed?.drawn)
        ? parsed.drawn.map((s) => String(s).trim()).filter((s) => rosterSet.has(s))
        : [];
      return {
        roster,
        drawn,
        round: Number.isFinite(Number(parsed?.round)) && Number(parsed.round) >= 1
          ? Math.floor(Number(parsed.round))
          : 1,
        lastWinner: typeof parsed?.lastWinner === 'string' ? parsed.lastWinner : ''
      };
    }
  } catch {
    // 忽略儲存區讀取例外
  }
  // 預設先提供 1–20 號範例，教官打開就能馬上測試抽籤，亦可隨時覆蓋匯入真實名單
  const defaultRoster = Array.from({ length: 20 }, (_, i) => `${i + 1} 號`);
  return { roster: defaultRoster, drawn: [], round: 1, lastWinner: '' };
}

function savePickerState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略儲存限制
  }
}

/**
 * 掛載不重複隨機抽籤器
 * @param {HTMLElement | null} containerEl
 */
export function mountRandomPickerTool(containerEl) {
  if (!(containerEl instanceof HTMLElement)) return null;

  let state = loadPickerState();
  let isRolling = false;
  let rollTimerId = null;

  // 建立全螢幕大字投影覆蓋層（直掛 document.body，不受簡報模式 zoom 影響）
  const spotlightEl = document.createElement('div');
  spotlightEl.id = 'random-picker-spotlight';
  spotlightEl.className = 'itb-spotlight no-print';
  spotlightEl.setAttribute('role', 'dialog');
  spotlightEl.setAttribute('aria-modal', 'true');
  spotlightEl.setAttribute('aria-label', '隨機抽籤結果大字投影');
  spotlightEl.hidden = true;
  spotlightEl.innerHTML = `
    <div class="itb-spotlight-card">
      <span class="itb-spotlight-eyebrow" data-role="spot-round">🎲 本輪抽中名單</span>
      <p class="itb-spotlight-name" data-role="spot-name">—</p>
      <p class="itb-spotlight-meta" data-role="spot-meta"></p>
      <div class="itb-row" style="justify-content: center;">
        <button type="button" class="btn btn-primary btn-lg" data-role="spot-draw-next">🎲 再抽下一位</button>
        <button type="button" class="btn btn-outline btn-lg" data-role="spot-close">✕ 關閉大字投影 (Esc)</button>
      </div>
    </div>
  `;
  document.body.appendChild(spotlightEl);

  const spotRoundEl = spotlightEl.querySelector('[data-role="spot-round"]');
  const spotNameEl = spotlightEl.querySelector('[data-role="spot-name"]');
  const spotMetaEl = spotlightEl.querySelector('[data-role="spot-meta"]');
  const spotDrawNextBtn = spotlightEl.querySelector('[data-role="spot-draw-next"]');
  const spotCloseBtn = spotlightEl.querySelector('[data-role="spot-close"]');

  // 渲染工具箱內抽籤分頁 UI
  containerEl.innerHTML = `
    <div class="itb-stack">
      <div class="itb-picker-display" data-role="picker-display" aria-live="polite">
        <span class="itb-picker-winner-label" data-role="winner-label">按下「隨機抽點」開始抽籤</span>
        <span class="itb-picker-winner-name" data-role="winner-name">—</span>
      </div>

      <div class="itb-picker-status">
        <span data-role="remaining-text">本輪剩餘 0 / 0</span>
        <span data-role="round-badge">第 1 輪</span>
      </div>

      <div class="itb-picker-done-banner" data-role="done-banner" role="status" hidden>
        <span>🎉 本輪全員皆已抽過！是否立即開始新一輪？</span>
        <button type="button" class="itb-btn itb-btn--primary" data-role="banner-new-round">開始新一輪</button>
      </div>

      <div class="itb-row">
        <button type="button" class="itb-btn itb-btn--primary" style="flex: 1.4;" data-role="draw-btn">
          🎲 一鍵隨機抽點
        </button>
        <button type="button" class="itb-btn" style="flex: 1;" data-role="spotlight-btn" disabled>
          📺 投影大字顯示
        </button>
      </div>

      <div class="itb-row">
        <button type="button" class="itb-btn" style="flex: 1;" data-role="new-round-btn">
          ↺ 開始新一輪
        </button>
      </div>

      <div class="itb-section-box">
        <span class="itb-label" data-role="drawn-title">已抽過名單（點 ↩ 可移回本輪）</span>
        <div class="itb-drawn-chips" data-role="drawn-chips"></div>
      </div>

      <details class="itb-import-details" data-role="import-details">
        <summary>📥 匯入學員名單（貼上／上傳檔案／編號 1–N）</summary>
        <div class="itb-import-body">
          <div>
            <label class="itb-label" for="itb-roster-paste">方式一：貼上名單（換行、逗號或頓號分隔）</label>
            <textarea
              id="itb-roster-paste"
              class="itb-textarea-compact"
              placeholder="例如：王小明、林美華、陳志強（或每行一位）"
              data-role="paste-input"
            ></textarea>
            <div class="itb-row" style="margin-top: 0.4rem;">
              <button type="button" class="itb-btn itb-btn--active" style="flex: 1;" data-role="paste-replace-btn">覆蓋匯入</button>
              <button type="button" class="itb-btn" style="flex: 1;" data-role="paste-append-btn">追加名單</button>
            </div>
          </div>

          <div style="border-top: 1px dashed #B6AFA2; padding-top: 0.5rem;">
            <span class="itb-label">方式二：上傳 .txt 或 .csv 名單檔</span>
            <label class="itb-btn itb-btn--full" for="itb-roster-file" style="cursor: pointer;">
              📄 選擇 .txt / .csv 檔案匯入
            </label>
            <input id="itb-roster-file" type="file" accept=".txt,.csv,text/plain,text/csv" class="visually-hidden" data-role="file-input">
          </div>

          <div style="border-top: 1px dashed #B6AFA2; padding-top: 0.5rem;">
            <label class="itb-label" for="itb-range-max">方式三：快速產生學員編號（1 – N）</label>
            <div class="itb-row">
              <input
                id="itb-range-max"
                class="itb-input-compact"
                type="number"
                min="2"
                max="500"
                value="30"
                style="width: 96px;"
                data-role="range-max-input"
                aria-label="最大編號 N"
              >
              <button type="button" class="itb-btn itb-btn--active" style="flex: 1;" data-role="range-apply-btn">產生 1–N 編號</button>
            </div>
          </div>

          <p class="itb-note" data-role="import-feedback" role="status" aria-live="polite"></p>
        </div>
      </details>
    </div>
  `;

  const displayEl = containerEl.querySelector('[data-role="picker-display"]');
  const winnerLabelEl = containerEl.querySelector('[data-role="winner-label"]');
  const winnerNameEl = containerEl.querySelector('[data-role="winner-name"]');
  const remainingTextEl = containerEl.querySelector('[data-role="remaining-text"]');
  const roundBadgeEl = containerEl.querySelector('[data-role="round-badge"]');
  const doneBannerEl = containerEl.querySelector('[data-role="done-banner"]');
  const bannerNewRoundBtn = containerEl.querySelector('[data-role="banner-new-round"]');
  const drawBtn = containerEl.querySelector('[data-role="draw-btn"]');
  const spotlightBtn = containerEl.querySelector('[data-role="spotlight-btn"]');
  const newRoundBtn = containerEl.querySelector('[data-role="new-round-btn"]');
  const drawnTitleEl = containerEl.querySelector('[data-role="drawn-title"]');
  const drawnChipsEl = containerEl.querySelector('[data-role="drawn-chips"]');
  const pasteInput = containerEl.querySelector('[data-role="paste-input"]');
  const pasteReplaceBtn = containerEl.querySelector('[data-role="paste-replace-btn"]');
  const pasteAppendBtn = containerEl.querySelector('[data-role="paste-append-btn"]');
  const fileInput = containerEl.querySelector('[data-role="file-input"]');
  const rangeMaxInput = containerEl.querySelector('[data-role="range-max-input"]');
  const rangeApplyBtn = containerEl.querySelector('[data-role="range-apply-btn"]');
  const importFeedbackEl = containerEl.querySelector('[data-role="import-feedback"]');

  function getRemaining() {
    const drawnSet = new Set(state.drawn);
    return state.roster.filter((name) => !drawnSet.has(name));
  }

  function syncSpotlight() {
    const remaining = getRemaining();
    spotRoundEl.textContent = `🎲 第 ${state.round} 輪抽籤結果`;
    spotNameEl.textContent = state.lastWinner || '—';
    spotMetaEl.textContent = `本輪剩餘 ${remaining.length} / ${state.roster.length} 位`;
    spotDrawNextBtn.disabled = isRolling || state.roster.length === 0;
    spotDrawNextBtn.textContent = remaining.length === 0
      ? '↺ 開始新一輪並抽籤'
      : '🎲 再抽下一位';
  }

  function render() {
    const total = state.roster.length;
    const remaining = getRemaining();
    const isAllDone = total > 0 && remaining.length === 0;

    remainingTextEl.textContent = `本輪剩餘 ${remaining.length} / ${total}`;
    roundBadgeEl.textContent = `第 ${state.round} 輪`;
    doneBannerEl.hidden = !isAllDone;

    if (!isRolling) {
      displayEl.classList.remove('is-rolling');
      displayEl.classList.toggle('is-winner', Boolean(state.lastWinner));
      winnerLabelEl.textContent = state.lastWinner
        ? `第 ${state.round} 輪抽中：`
        : total === 0
          ? '請先於下方匯入名單或產生編號'
          : '按下「一鍵隨機抽點」開始抽籤';
      winnerNameEl.textContent = state.lastWinner || '—';
    }

    drawBtn.disabled = isRolling || total === 0;
    drawBtn.textContent = isRolling
      ? '🎰 抽點中…'
      : isAllDone
        ? '🎉 本輪已抽完'
        : '🎲 一鍵隨機抽點';

    spotlightBtn.disabled = !state.lastWinner || isRolling;
    newRoundBtn.disabled = isRolling || total === 0;

    // 渲染已抽過清單（嚴格用 textContent 防 XSS）
    drawnTitleEl.textContent = `已抽過名單（${state.drawn.length} 人・點 ↩ 可移回本輪）`;
    drawnChipsEl.innerHTML = '';

    if (state.drawn.length === 0) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'itb-note';
      emptySpan.textContent = '本輪尚未抽出任何學員。';
      drawnChipsEl.appendChild(emptySpan);
    } else {
      // 最新抽中者排最前
      [...state.drawn].reverse().forEach((name) => {
        const chip = document.createElement('span');
        chip.className = 'itb-chip';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = name;

        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'itb-chip-restore';
        restoreBtn.setAttribute('aria-label', `將 ${name} 移回本輪待抽名單`);
        restoreBtn.title = '移回待抽池';
        restoreBtn.textContent = '↩';
        restoreBtn.addEventListener('click', () => {
          state.drawn = state.drawn.filter((item) => item !== name);
          savePickerState(state);
          render();
        });

        chip.append(nameSpan, restoreBtn);
        drawnChipsEl.appendChild(chip);
      });
    }

    syncSpotlight();
  }

  function startNewRound(andDraw = false) {
    state.drawn = [];
    state.round += 1;
    state.lastWinner = '';
    savePickerState(state);
    render();
    if (andDraw && state.roster.length > 0) {
      drawOne();
    }
  }

  function drawOne() {
    if (isRolling || state.roster.length === 0) return;
    const remaining = getRemaining();

    if (remaining.length === 0) {
      doneBannerEl.hidden = false;
      doneBannerEl.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    const winner = remaining[secureRandomInt(remaining.length)];
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const finalize = () => {
      isRolling = false;
      state.drawn.push(winner);
      state.lastWinner = winner;
      savePickerState(state);
      render();
    };

    if (prefersReducedMotion || remaining.length === 1) {
      finalize();
      return;
    }

    // 0.8 秒滾動抽籤動畫
    isRolling = true;
    displayEl.classList.remove('is-winner');
    displayEl.classList.add('is-rolling');
    winnerLabelEl.textContent = '🎲 隨機抽點中…';
    drawBtn.disabled = true;
    spotlightBtn.disabled = true;

    const startTs = performance.now();
    const tick = () => {
      const elapsed = performance.now() - startTs;
      if (elapsed >= ROLL_DURATION_MS) {
        finalize();
        return;
      }
      const candidate = remaining[secureRandomInt(remaining.length)];
      winnerNameEl.textContent = candidate;
      if (!spotlightEl.hidden) {
        spotNameEl.textContent = candidate;
      }
      const progress = elapsed / ROLL_DURATION_MS;
      const delay = Math.round(45 + progress * 95);
      rollTimerId = window.setTimeout(tick, delay);
    };
    tick();
  }

  function applyRoster(newNames, mode = 'replace') {
    const merged = mode === 'append'
      ? parseRosterText([...state.roster, ...newNames].join('\n'))
      : parseRosterText(newNames.join('\n'));

    if (merged.length === 0) {
      importFeedbackEl.textContent = '⚠️ 未偵測到有效名單，請確認格式後再試。';
      return;
    }

    const prevCount = state.roster.length;
    state.roster = merged;
    if (mode === 'replace') {
      state.drawn = [];
      state.round = 1;
      state.lastWinner = '';
    } else {
      const validSet = new Set(merged);
      state.drawn = state.drawn.filter((item) => validSet.has(item));
    }

    savePickerState(state);
    render();
    importFeedbackEl.textContent = mode === 'append'
      ? `✅ 已追加名單，共 ${merged.length} 人（新增 ${Math.max(0, merged.length - prevCount)} 人，已自動去重複）。`
      : `✅ 已匯入 ${merged.length} 人名單（已自動去除重複與空白）並開啟第 1 輪！`;
  }

  // 事件綁定
  drawBtn.addEventListener('click', drawOne);
  newRoundBtn.addEventListener('click', () => startNewRound(false));
  bannerNewRoundBtn.addEventListener('click', () => startNewRound(false));

  spotlightBtn.addEventListener('click', () => {
    if (!state.lastWinner) return;
    syncSpotlight();
    spotlightEl.hidden = false;
    spotCloseBtn.focus();
  });

  spotCloseBtn.addEventListener('click', () => {
    spotlightEl.hidden = true;
  });

  spotlightEl.addEventListener('click', (event) => {
    if (event.target === spotlightEl) {
      spotlightEl.hidden = true;
    }
  });

  spotDrawNextBtn.addEventListener('click', () => {
    const remaining = getRemaining();
    if (remaining.length === 0) {
      startNewRound(true);
    } else {
      drawOne();
    }
  });

  pasteReplaceBtn.addEventListener('click', () => {
    const parsed = parseRosterText(pasteInput.value);
    applyRoster(parsed, 'replace');
  });

  pasteAppendBtn.addEventListener('click', () => {
    const parsed = parseRosterText(pasteInput.value);
    applyRoster(parsed, 'append');
  });

  fileInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseRosterText(text);
      applyRoster(parsed, 'replace');
    } catch {
      importFeedbackEl.textContent = '⚠️ 讀取檔案失敗，請改用 UTF-8 編碼之 .txt 或 .csv 檔。';
    } finally {
      fileInput.value = '';
    }
  });

  rangeApplyBtn.addEventListener('click', () => {
    const maxNum = Math.min(500, Math.max(2, Math.floor(Number(rangeMaxInput.value) || 30)));
    rangeMaxInput.value = String(maxNum);
    const list = Array.from({ length: maxNum }, (_, i) => `${i + 1} 號`);
    applyRoster(list, 'replace');
  });

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && !spotlightEl.hidden) {
      event.preventDefault();
      spotlightEl.hidden = true;
    }
  };
  document.addEventListener('keydown', onKeyDown);

  render();

  return {
    drawOne,
    startNewRound,
    closeSpotlight: () => { spotlightEl.hidden = true; },
    isSpotlightOpen: () => !spotlightEl.hidden,
    destroy: () => {
      window.clearTimeout(rollTimerId);
      document.removeEventListener('keydown', onKeyDown);
      spotlightEl.remove();
    }
  };
}
