/**
 * presentationMode.js — 課堂簡報投影模式（body.presentation-mode）與字體縮放控制
 * 導出：initPresentationMode(options)
 *
 * 功能：
 * 1. 切換 body.presentation-mode 明亮高對比 16:9 投影模式
 * 2. 16:9 智慧縮放（設定後排可讀底線 MIN_ZOOM = 0.72；超出或教官主動按 A+ 時改啟用微幅捲動與提示）
 * 3. 完整計入內層 .fa-table-wrap 等子區塊實際高度，徹底防表格壓扁裁切
 * 4. 換頁／離開簡報時自動暫停背景 <video> 與 YouTube <iframe>
 * 5. 底部浮動翻頁控制列（上一頁／下一頁／章節快選／進度條／全螢幕 F／黑屏 B／結束）與鍵盤快捷鍵
 */

const FONT_SCALE_KEY = 'firstaid_user_font_scale';
const MIN_SCALE = 0.85;
const MAX_SCALE = 1.45;
const SCALE_STEP = 0.1;
const MIN_READABLE_ZOOM = 0.84;

/**
 * 檢查目前焦點是否位於表單輸入元件內，避免干擾打字
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * 檢查目前是否有開啟中的原生 <dialog>
 * @returns {boolean}
 */
function hasOpenDialog() {
  return Boolean(document.querySelector('dialog[open]'));
}

/**
 * 通知螢幕報讀器狀態變更
 * @param {string} message
 */
function announce(message) {
  const liveEl = document.getElementById('a11y-status');
  if (!liveEl) return;
  liveEl.textContent = '';
  window.requestAnimationFrame(() => {
    liveEl.textContent = message;
  });
}

/**
 * 暫停非當前投影片內的本機 <video> 與 YouTube <iframe>，避免換頁後背景繼續出聲（P1-5）
 * @param {HTMLElement | null} activeSlide
 */
function pauseInactiveMedia(activeSlide) {
  document.querySelectorAll('.slide-section video').forEach((videoEl) => {
    if (activeSlide && activeSlide.contains(videoEl)) return;
    if (!videoEl.paused) {
      try {
        videoEl.pause();
      } catch {
        // 忽略播放控制限制
      }
    }
  });

  document.querySelectorAll('.slide-section iframe[src*="youtube"]').forEach((iframeEl) => {
    if (activeSlide && activeSlide.contains(iframeEl)) return;
    try {
      iframeEl.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
        '*'
      );
    } catch {
      // 忽略跨網域訊息限制
    }
  });
}

/**
 * 初始化簡報投影模式與字體縮放控制
 */
export function initPresentationMode() {
  const toggleBtn = document.getElementById('btn-toggle-presentation');
  const toggleLabelEl = document.getElementById('presentation-btn-label');
  const fontDecBtn = document.getElementById('btn-font-decrease');
  const fontIncBtn = document.getElementById('btn-font-increase');
  const fontReadoutEl = document.getElementById('font-scale-readout');

  let isPresentationActive = false;
  let isBlackoutActive = false;
  let currentSlideIndex = 0;
  let fontScale = 1.0;

  // 讀取先前儲存的字體縮放偏好
  try {
    const saved = Number(window.localStorage.getItem(FONT_SCALE_KEY));
    if (Number.isFinite(saved) && saved >= MIN_SCALE && saved <= MAX_SCALE) {
      fontScale = Number(saved.toFixed(2));
    }
  } catch {
    // 忽略隱私模式或禁用 localStorage 的錯誤
  }

  function applyFontScale(nextScale, shouldAnnounce = false) {
    fontScale = Number(Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScale)).toFixed(2));
    document.documentElement.style.setProperty('--user-font-scale', String(fontScale));

    const pct = `${Math.round(fontScale * 100)}%`;
    if (fontReadoutEl) {
      fontReadoutEl.textContent = pct;
    }
    if (fontDecBtn) {
      fontDecBtn.disabled = fontScale <= MIN_SCALE + 0.001;
    }
    if (fontIncBtn) {
      fontIncBtn.disabled = fontScale >= MAX_SCALE - 0.001;
    }

    try {
      window.localStorage.setItem(FONT_SCALE_KEY, String(fontScale));
    } catch {
      // 忽略儲存限制
    }

    if (shouldAnnounce) {
      announce(`字體大小已調整為 ${pct}`);
    }
    if (isPresentationActive) {
      scheduleFitActiveSlide();
    }
  }

  if (fontDecBtn) {
    fontDecBtn.addEventListener('click', () => applyFontScale(fontScale - SCALE_STEP, true));
  }
  if (fontIncBtn) {
    fontIncBtn.addEventListener('click', () => applyFontScale(fontScale + SCALE_STEP, true));
  }
  if (fontReadoutEl && fontReadoutEl.tagName === 'BUTTON') {
    fontReadoutEl.addEventListener('click', () => applyFontScale(1.0, true));
  }
  applyFontScale(fontScale, false);

  /**
   * 動態取得頁面中所有未被後台遮蔽的 .slide-section（支援非同步掛載與巢狀子投影片）
   * @returns {HTMLElement[]}
   */
  function getSlides() {
    const all = Array.from(document.querySelectorAll('.slide-section'));
    return all.filter(
      (el) => !el.closest('.is-hidden-by-admin') && !el.querySelector('.slide-section')
    );
  }

  /**
   * 取得單一投影片標題
   * @param {HTMLElement} slideEl
   * @param {number} idx
   * @returns {string}
   */
  function getSlideTitle(slideEl, idx) {
    return (
      slideEl.getAttribute('data-slide-title') ||
      slideEl.querySelector('h1, h2, h3')?.textContent?.trim() ||
      `第 ${idx + 1} 章節`
    );
  }

  /**
   * 依照目前捲動視窗位置，推測使用者正在閱讀的章節索引
   * @returns {number}
   */
  function detectCurrentSlideFromScroll() {
    const slides = getSlides();
    if (slides.length === 0) return 0;

    const pivotY = window.innerHeight * 0.32;
    let bestIdx = 0;
    let bestDist = Infinity;

    slides.forEach((slide, idx) => {
      const rect = slide.getBoundingClientRect();
      if (rect.top <= pivotY && rect.bottom >= pivotY) {
        bestIdx = idx;
        bestDist = 0;
      } else {
        const dist = Math.abs(rect.top - pivotY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      }
    });

    return bestIdx;
  }

  // 建立單頁可捲動提示膠囊
  const scrollHintEl = document.createElement('div');
  scrollHintEl.className = 'presentation-scroll-hint no-print';
  scrollHintEl.setAttribute('aria-hidden', 'true');
  scrollHintEl.textContent = '↓ 本頁可微幅上下捲動瀏覽完整內容';
  scrollHintEl.hidden = true;
  document.body.appendChild(scrollHintEl);

  // 建立演練暫停黑屏覆蓋層（B 鍵 / . 鍵）
  const blackoutEl = document.createElement('div');
  blackoutEl.id = 'presentation-blackout';
  blackoutEl.className = 'presentation-blackout no-print';
  blackoutEl.setAttribute('role', 'dialog');
  blackoutEl.setAttribute('aria-label', '投影暫停黑屏模式');
  blackoutEl.hidden = true;
  blackoutEl.innerHTML = `
    <div class="presentation-blackout-box">
      <p class="presentation-blackout-title">⏸ 現場實作演練・投影暫停黑屏</p>
      <p class="presentation-blackout-sub">按 B 鍵、Esc 或點擊畫面任意處即可恢復投影片</p>
    </div>
  `;
  blackoutEl.addEventListener('click', () => setBlackout(false));
  document.body.appendChild(blackoutEl);

  // 建立底部浮動翻頁控制列
  const barEl = document.createElement('aside');
  barEl.id = 'presentation-controls';
  barEl.className = 'presentation-bar no-print';
  barEl.setAttribute('aria-label', '課堂簡報投影控制列');
  barEl.hidden = true;
  barEl.innerHTML = `
    <div
      class="presentation-progress-track"
      role="progressbar"
      aria-label="簡報投影片進度"
      aria-valuemin="1"
      aria-valuemax="1"
      aria-valuenow="1"
      data-role="pres-progress"
    >
      <div class="presentation-progress-fill" data-role="pres-fill"></div>
    </div>

    <div class="presentation-bar-row">
      <div class="presentation-nav-group">
        <button type="button" class="btn btn-outline btn-sm" data-role="pres-prev" aria-label="上一章節">
          ← 上一頁
        </button>
        <button type="button" class="btn btn-primary btn-sm" data-role="pres-next" aria-label="下一章節">
          下一頁 →
        </button>
      </div>

      <div class="presentation-slide-meta">
        <span class="presentation-counter" data-role="pres-counter">1 / 1</span>
        <label class="visually-hidden" for="presentation-slide-select">選擇簡報章節</label>
        <select id="presentation-slide-select" class="presentation-select" data-role="pres-select"></select>
      </div>

      <div class="presentation-nav-group">
        <span class="presentation-shortcuts">←/→ 換頁・F 全螢幕・B 黑屏・M 節拍器・Esc 結束</span>
        <button type="button" class="btn btn-outline btn-sm" data-role="pres-fullscreen" title="切換全螢幕 (F)">
          ⛶ 全螢幕
        </button>
        <button type="button" class="btn btn-outline btn-sm" data-role="pres-blackout" title="暫停黑屏 (B)">
          ⬛ 黑屏
        </button>
        <button type="button" class="btn btn-outline btn-sm" data-role="pres-exit">
          ✕ 結束投影
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(barEl);

  const prevBtn = barEl.querySelector('[data-role="pres-prev"]');
  const nextBtn = barEl.querySelector('[data-role="pres-next"]');
  const fullscreenBtn = barEl.querySelector('[data-role="pres-fullscreen"]');
  const blackoutBtn = barEl.querySelector('[data-role="pres-blackout"]');
  const exitBtn = barEl.querySelector('[data-role="pres-exit"]');
  const counterEl = barEl.querySelector('[data-role="pres-counter"]');
  const selectEl = barEl.querySelector('[data-role="pres-select"]');
  const progressTrackEl = barEl.querySelector('[data-role="pres-progress"]');
  const progressFillEl = barEl.querySelector('[data-role="pres-fill"]');

  function setBlackout(nextState) {
    isBlackoutActive = Boolean(nextState) && isPresentationActive;
    blackoutEl.hidden = !isBlackoutActive;
    if (blackoutBtn) {
      blackoutBtn.setAttribute('aria-pressed', String(isBlackoutActive));
    }
    if (isBlackoutActive) {
      announce('已切換至實作演練黑屏模式，按 B 或 Esc 恢復投影');
    }
  }

  function syncFullscreenButton() {
    if (!fullscreenBtn) return;
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.textContent = isFs ? '⛶ 離開全螢幕' : '⛶ 全螢幕';
    fullscreenBtn.setAttribute('aria-pressed', String(isFs));
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // 部分環境不支援 Fullscreen API 時優雅忽略
    }
  }

  document.addEventListener('fullscreenchange', () => {
    syncFullscreenButton();
    if (isPresentationActive) {
      scheduleFitActiveSlide();
    }
  });

  function populateSlideSelect(slides) {
    selectEl.innerHTML = '';
    slides.forEach((slide, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${idx + 1}. ${getSlideTitle(slide, idx)}`;
      selectEl.appendChild(opt);
    });
  }

  function resetSlideFit(slideEl) {
    if (!slideEl) return;
    slideEl.classList.remove('is-slide-scrollable');
    Array.from(slideEl.children).forEach((child) => {
      if (child instanceof HTMLElement) {
        child.style.zoom = '';
      }
    });
  }

  /**
   * 完整量測投影片內所有可見子區塊（含 .fa-table-wrap 與 flex rowGap）的真實高度，徹底避免漏算高度（P0-1）
   * @param {HTMLElement} slideEl
   * @param {HTMLElement[]} children
   */
  function measureSlideContentHeight(slideEl, children) {
    const cs = getComputedStyle(slideEl);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const isFlexCol = cs.display.includes('flex') && cs.flexDirection.startsWith('column');
    const rowGap = isFlexCol ? (parseFloat(cs.rowGap || cs.gap) || 0) : 0;
    let sumChildren = padY + (children.length > 1 ? rowGap * (children.length - 1) : 0);

    children.forEach((child) => {
      const ccs = getComputedStyle(child);
      const mt = parseFloat(ccs.marginTop) || 0;
      const mb = parseFloat(ccs.marginBottom) || 0;
      const zoom = parseFloat(child.style.zoom || '1') || 1;
      const trueH = Math.max(child.offsetHeight, child.scrollHeight);
      sumChildren += (trueH + mt + mb) * zoom;
    });

    return Math.max(slideEl.scrollHeight, Math.ceil(sumChildren));
  }

  function updateScrollHintForSlide(slideEl) {
    if (!isPresentationActive || !slideEl || !slideEl.classList.contains('is-slide-scrollable')) {
      scrollHintEl.hidden = true;
      return;
    }
    const remaining = slideEl.scrollHeight - slideEl.clientHeight - slideEl.scrollTop;
    scrollHintEl.hidden = remaining <= 18;
  }

  /**
   * 16:9 智慧自適應縮放（Phase 7）：
   * 1. 影片專頁（.slide-section--video）維持 zoom = 1 不縮放影片框，由 CSS 撐滿 75%–82% 畫布
   * 2. 一般頁保底後排大字可讀下限 MIN_READABLE_ZOOM = 0.84（搭配簡報去冗字多數維持 0.95–1.00）
   * 3. 當教官主動按 A+（fontScale > 1.0）時，不反向壓縮字級，直接允許微幅捲動
   */
  let fitTimer = null;
  function fitActiveSlideTo16x9(slideEl) {
    if (!isPresentationActive || !slideEl) return;
    const children = Array.from(slideEl.children).filter(
      (el) => el instanceof HTMLElement && getComputedStyle(el).display !== 'none'
    );
    if (children.length === 0) return;

    // 先重設縮放以量測自然高度
    slideEl.classList.remove('is-slide-scrollable');
    children.forEach((child) => {
      child.style.zoom = '';
    });

    // 影片專頁維持 zoom = 1，直接交由 Flex 劇院版型撐滿 75%+ 高度
    if (slideEl.classList.contains('slide-section--video')) {
      updateScrollHintForSlide(slideEl);
      return;
    }

    const boxH = slideEl.clientHeight;
    const boxW = slideEl.clientWidth;
    if (boxH <= 0 || boxW <= 0) return;

    let contentH = measureSlideContentHeight(slideEl, children);
    let contentW = slideEl.scrollWidth;

    if (contentH <= boxH + 2 && contentW <= boxW + 2) {
      updateScrollHintForSlide(slideEl);
      return;
    }

    // 教官主動按 A+ 放大字體時，尊重放大意圖不反向壓縮，改允許微幅捲動
    if (fontScale > 1.001) {
      slideEl.classList.add('is-slide-scrollable');
      updateScrollHintForSlide(slideEl);
      return;
    }

    // 第一次估算縮放比，嚴格守住後排大字可讀底線 MIN_READABLE_ZOOM = 0.84
    let scale = Math.min(boxH / contentH, boxW / contentW) * 0.96;
    scale = Math.max(MIN_READABLE_ZOOM, Math.min(1, Number(scale.toFixed(3))));
    children.forEach((child) => {
      child.style.zoom = String(scale);
    });

    // 第二次微調（同樣不低於 MIN_READABLE_ZOOM）
    contentH = measureSlideContentHeight(slideEl, children);
    contentW = slideEl.scrollWidth;
    if ((contentH > boxH + 2 || contentW > boxW + 2) && scale > MIN_READABLE_ZOOM) {
      const refine = Math.min(boxH / contentH, boxW / contentW) * 0.96;
      scale = Math.max(MIN_READABLE_ZOOM, Math.min(scale, Number((scale * refine).toFixed(3))));
      children.forEach((child) => {
        child.style.zoom = String(scale);
      });
      contentH = measureSlideContentHeight(slideEl, children);
    }

    // 若已達可讀底線 0.84 仍超出畫框，改啟用輕微捲動取代壓小字體
    if (contentH > boxH + 4) {
      slideEl.classList.add('is-slide-scrollable');
    }
    updateScrollHintForSlide(slideEl);
  }

  function scheduleFitActiveSlide() {
    if (!isPresentationActive) return;
    const activeSlide = document.querySelector('.slide-section.is-active-slide');
    if (!activeSlide) return;
    fitActiveSlideTo16x9(activeSlide);
    window.requestAnimationFrame(() => fitActiveSlideTo16x9(activeSlide));
    clearTimeout(fitTimer);
    fitTimer = window.setTimeout(() => fitActiveSlideTo16x9(activeSlide), 180);
  }

  let activeSlideScrollHandler = null;
  let boundScrollSlide = null;

  function bindSlideScrollHint(slideEl) {
    if (boundScrollSlide && activeSlideScrollHandler) {
      boundScrollSlide.removeEventListener('scroll', activeSlideScrollHandler);
    }
    boundScrollSlide = slideEl;
    if (!slideEl) return;
    activeSlideScrollHandler = () => updateScrollHintForSlide(slideEl);
    slideEl.addEventListener('scroll', activeSlideScrollHandler, { passive: true });
  }

  function renderActiveSlide(shouldScrollTop = true) {
    const slides = getSlides();
    if (slides.length === 0) return;

    currentSlideIndex = Math.min(slides.length - 1, Math.max(0, currentSlideIndex));

    document.querySelectorAll('.slide-section').forEach((el) => {
      el.classList.remove('is-active-slide', 'is-slide-ancestor');
      resetSlideFit(el);
    });

    const activeSlide = slides[currentSlideIndex];
    if (activeSlide) {
      activeSlide.classList.add('is-active-slide');
      // 保留所有上層 .slide-section 容器可見，使內層投影片正常顯示
      let parent = activeSlide.parentElement?.closest('.slide-section');
      while (parent) {
        parent.classList.add('is-slide-ancestor');
        parent = parent.parentElement?.closest('.slide-section');
      }
    }

    // 自動暫停非當前投影片的背景影片（P1-5）
    pauseInactiveMedia(activeSlide || null);
    bindSlideScrollHint(activeSlide || null);

    const total = slides.length;
    const humanNum = currentSlideIndex + 1;
    const pct = (humanNum / total) * 100;

    counterEl.textContent = `${humanNum} / ${total}`;
    selectEl.value = String(currentSlideIndex);
    progressTrackEl.setAttribute('aria-valuemax', String(total));
    progressTrackEl.setAttribute('aria-valuenow', String(humanNum));
    progressFillEl.style.width = `${pct}%`;

    prevBtn.disabled = currentSlideIndex <= 0;
    nextBtn.disabled = currentSlideIndex >= total - 1;

    if (shouldScrollTop) {
      if (activeSlide) {
        activeSlide.scrollTop = 0;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    scheduleFitActiveSlide();

    const activeSlideId = activeSlide?.getAttribute('data-slide-id') || null;
    const activeTitle = getSlideTitle(slides[currentSlideIndex], currentSlideIndex);

    // 契約 §2：每次換頁派發 firstaid:slidechange 事件（供畫筆自動清除與即時同步使用）
    document.dispatchEvent(
      new CustomEvent('firstaid:slidechange', {
        detail: {
          index: currentSlideIndex,
          slideId: activeSlideId,
          title: activeTitle
        }
      })
    );

    announce(`簡報第 ${humanNum} 頁，共 ${total} 頁：${activeTitle}`);
  }

  function getCurrentIndex() {
    return currentSlideIndex;
  }

  function getCurrentSlideId() {
    const slides = getSlides();
    if (slides.length === 0) return null;
    const idx = isPresentationActive
      ? Math.min(slides.length - 1, Math.max(0, currentSlideIndex))
      : detectCurrentSlideFromScroll();
    return slides[idx]?.getAttribute('data-slide-id') || null;
  }

  function goToSlideId(slideId) {
    if (!slideId || typeof slideId !== 'string') return false;
    const slides = getSlides();
    const targetIdx = slides.findIndex(
      (slide) => slide.getAttribute('data-slide-id') === slideId
    );
    if (targetIdx < 0) return false;
    goToSlide(targetIdx);
    return true;
  }

  function goToSlide(index) {
    const slides = getSlides();
    if (slides.length === 0) return;
    currentSlideIndex = Math.min(slides.length - 1, Math.max(0, Number(index) || 0));
    if (isPresentationActive) {
      renderActiveSlide(true);
    } else {
      slides[currentSlideIndex]?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function nextSlide() {
    goToSlide(currentSlideIndex + 1);
  }

  function prevSlide() {
    goToSlide(currentSlideIndex - 1);
  }

  function enter(startIndex) {
    const slides = getSlides();
    if (slides.length === 0) return;

    isPresentationActive = true;
    currentSlideIndex =
      typeof startIndex === 'number'
        ? startIndex
        : detectCurrentSlideFromScroll();

    document.body.classList.add('presentation-mode');
    barEl.hidden = false;

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', 'true');
      toggleBtn.classList.remove('btn-secondary');
      toggleBtn.classList.add('btn-primary');
    }
    if (toggleLabelEl) {
      toggleLabelEl.textContent = '結束簡報模式';
    }

    syncFullscreenButton();
    populateSlideSelect(slides);
    renderActiveSlide(true);
  }

  function exit() {
    if (!isPresentationActive) return;
    setBlackout(false);
    isPresentationActive = false;

    const slides = getSlides();
    const targetSlide = slides[currentSlideIndex];

    pauseInactiveMedia(null);
    bindSlideScrollHint(null);
    scrollHintEl.hidden = true;

    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }

    document.body.classList.remove('presentation-mode');
    barEl.hidden = true;
    clearTimeout(fitTimer);
    document.querySelectorAll('.slide-section').forEach((slide) => {
      slide.classList.remove('is-active-slide', 'is-slide-ancestor');
      resetSlideFit(slide);
    });

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.classList.remove('btn-primary');
      toggleBtn.classList.add('btn-secondary');
    }
    if (toggleLabelEl) {
      toggleLabelEl.textContent = '課堂簡報模式';
    }

    if (targetSlide) {
      window.requestAnimationFrame(() => {
        targetSlide.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }

    announce('已結束課堂簡報投影模式，恢復一般瀏覽檢視');
  }

  function toggle() {
    if (isPresentationActive) {
      exit();
    } else {
      enter();
    }
  }

  // 綁定控制列按鈕與下拉選單
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggle);
  }
  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', nextSlide);
  fullscreenBtn.addEventListener('click', toggleFullscreen);
  blackoutBtn.addEventListener('click', () => setBlackout(!isBlackoutActive));
  exitBtn.addEventListener('click', exit);
  selectEl.addEventListener('change', (event) => {
    goToSlide(Number(event.target.value));
  });

  // 視窗縮放、圖片載入或投影片內點擊切換分頁時重新自適應 16:9
  window.addEventListener('resize', () => {
    if (isPresentationActive) scheduleFitActiveSlide();
  });
  document.addEventListener(
    'load',
    (event) => {
      if (isPresentationActive && event.target instanceof HTMLImageElement) {
        scheduleFitActiveSlide();
      }
    },
    true
  );
  document.addEventListener('click', (event) => {
    if (!isPresentationActive) return;
    if (event.target instanceof Element && event.target.closest('.slide-section.is-active-slide [role="tab"], .slide-section.is-active-slide button')) {
      window.requestAnimationFrame(() => scheduleFitActiveSlide());
    }
  });

  // 簡報模式下圖片本身已夠大（56dvh），攔截 [data-lightbox-src] 避免誤開放大燈箱（一般瀏覽保留放大功能）
  document.addEventListener(
    'click',
    (event) => {
      if (!isPresentationActive) return;
      const lightboxTrigger = event.target instanceof Element
        ? event.target.closest('[data-lightbox-src]')
        : null;
      if (lightboxTrigger) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  // 綁定頁面上其他 [data-action="toggle-presentation"] 觸發按鈕（如 Hero 與手機抽屜）
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-action="toggle-presentation"]')
      : null;
    if (trigger) {
      event.preventDefault();
      toggle();
    }
  });

  // 簡報模式鍵盤快速鍵監聽（← / → / PageUp / PageDown / Home / End / F / B / . / M / Esc）
  document.addEventListener('keydown', (event) => {
    if (!isPresentationActive) return;

    // 黑屏模式開啟時，按 B / . / Esc 優先解除黑屏
    if (isBlackoutActive) {
      if (event.key === 'Escape' || event.key === 'b' || event.key === 'B' || event.key === '.') {
        event.preventDefault();
        setBlackout(false);
      }
      return;
    }

    // 若有彈跳視窗開啟，保留 Esc 與鍵盤操作給 dialog 本身
    if (hasOpenDialog()) return;

    // 若正在表單輸入框打字，不攔截方向鍵與字母快捷鍵
    if (isEditableTarget(event.target)) {
      if (event.key === 'Escape') {
        event.target.blur();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowRight':
      case 'PageDown':
        event.preventDefault();
        nextSlide();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        event.preventDefault();
        prevSlide();
        break;
      case 'Home':
        event.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        event.preventDefault();
        goToSlide(getSlides().length - 1);
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        toggleFullscreen();
        break;
      case 'b':
      case 'B':
      case '.':
        event.preventDefault();
        setBlackout(true);
        break;
      case 'm':
      case 'M':
        event.preventDefault();
        document.getElementById('btn-open-metronome')?.click();
        break;
      case 'Escape':
        // 若講師工具箱、抽籤大字投影或畫筆繪圖中開啟，先交給工具箱收合，不直接結束簡報
        if (
          document.querySelector('#random-picker-spotlight:not([hidden])') ||
          document.querySelector('#instructor-toolbox-panel:not([hidden])') ||
          document.body.classList.contains('is-annotating')
        ) {
          return;
        }
        event.preventDefault();
        exit();
        break;
      default:
        break;
    }
  });

  function refresh() {
    const slides = getSlides();
    populateSlideSelect(slides);
    if (!isPresentationActive) return;

    if (slides.length === 0) {
      exit();
      return;
    }

    currentSlideIndex = Math.min(slides.length - 1, Math.max(0, currentSlideIndex));
    renderActiveSlide(false);
  }

  return {
    enter,
    exit,
    toggle,
    goToSlide,
    goToSlideId,
    nextSlide,
    prevSlide,
    refresh,
    getCurrentIndex,
    getCurrentSlideId,
    setFontScale: (scale) => applyFontScale(scale, true),
    isActive: () => isPresentationActive
  };
}
