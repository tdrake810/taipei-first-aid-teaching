/**
 * presentationMode.js — 課堂簡報投影模式（body.presentation-mode）與字體縮放控制
 * 導出：initPresentationMode(options)
 *
 * 功能：
 * 1. 切換 body.presentation-mode 大字高對比投影模式
 * 2. 底部浮動翻頁控制列（上一頁／章節快選／進度條／下一頁／結束簡報）
 * 3. 鍵盤左右方向鍵、PageUp/PageDown、Home/End 操作 .slide-section，Esc 結束簡報
 * 4. 全站 A- / A+ 字體縮放（寫入 --user-font-scale 並記憶於 localStorage）
 */

const FONT_SCALE_KEY = 'firstaid_user_font_scale';
const MIN_SCALE = 0.85;
const MAX_SCALE = 1.45;
const SCALE_STEP = 0.1;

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
 * 初始化簡報投影模式與字體縮放控制
 */
export function initPresentationMode() {
  const toggleBtn = document.getElementById('btn-toggle-presentation');
  const toggleLabelEl = document.getElementById('presentation-btn-label');
  const fontDecBtn = document.getElementById('btn-font-decrease');
  const fontIncBtn = document.getElementById('btn-font-increase');
  const fontReadoutEl = document.getElementById('font-scale-readout');

  let isPresentationActive = false;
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
  applyFontScale(fontScale, false);

  /**
   * 動態取得頁面中所有未被後台遮蔽的 .slide-section（支援非同步掛載與巢狀子投影片）
   * @returns {HTMLElement[]}
   */
  function getSlides() {
    const all = Array.from(document.querySelectorAll('.slide-section'));
    // 1. 排除任何本身或上層帶有 .is-hidden-by-admin 的區塊
    // 2. 若外層容器內包含更細緻的子投影片，僅取最底層（leaf）投影片，避免巢狀重複或空殼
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
        <span class="presentation-shortcuts">快速鍵：← / → 換頁・Esc 結束</span>
        <button type="button" class="btn btn-outline btn-sm" data-role="pres-exit">
          ✕ 結束投影
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(barEl);

  const prevBtn = barEl.querySelector('[data-role="pres-prev"]');
  const nextBtn = barEl.querySelector('[data-role="pres-next"]');
  const exitBtn = barEl.querySelector('[data-role="pres-exit"]');
  const counterEl = barEl.querySelector('[data-role="pres-counter"]');
  const selectEl = barEl.querySelector('[data-role="pres-select"]');
  const progressTrackEl = barEl.querySelector('[data-role="pres-progress"]');
  const progressFillEl = barEl.querySelector('[data-role="pres-fill"]');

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
    Array.from(slideEl.children).forEach((child) => {
      if (child instanceof HTMLElement) {
        child.style.zoom = '';
      }
    });
  }

  function resetAllSlideFits() {
    document.querySelectorAll('.slide-section').forEach((el) => resetSlideFit(el));
  }

  /**
   * 16:9 單頁零捲動自適應縮放：確保每張投影片在任何螢幕解析度下都能一頁完整呈現，無須上下捲動
   */
  let fitTimer = null;
  function fitActiveSlideTo16x9(slideEl) {
    if (!isPresentationActive || !slideEl) return;
    const children = Array.from(slideEl.children).filter(
      (el) => el instanceof HTMLElement && getComputedStyle(el).display !== 'none'
    );
    if (children.length === 0) return;

    // 先重設縮放以量測自然高度
    children.forEach((child) => {
      child.style.zoom = '';
    });

    const boxH = slideEl.clientHeight;
    const boxW = slideEl.clientWidth;
    if (boxH <= 0 || boxW <= 0) return;

    let contentH = slideEl.scrollHeight;
    let contentW = slideEl.scrollWidth;

    if (contentH <= boxH + 2 && contentW <= boxW + 2) {
      return;
    }

    // 第一次估算縮放比（保留 3% 安全留白）
    let scale = Math.min(boxH / contentH, boxW / contentW) * 0.96;
    scale = Math.max(0.42, Math.min(1, Number(scale.toFixed(3))));
    children.forEach((child) => {
      child.style.zoom = String(scale);
    });

    // 第二次微調：避免縮放後重排仍有微小超出
    contentH = slideEl.scrollHeight;
    contentW = slideEl.scrollWidth;
    if (contentH > boxH + 2 || contentW > boxW + 2) {
      const refine = Math.min(boxH / contentH, boxW / contentW) * 0.96;
      scale = Math.max(0.38, Math.min(scale, Number((scale * refine).toFixed(3))));
      children.forEach((child) => {
        child.style.zoom = String(scale);
      });
    }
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

    const activeTitle = getSlideTitle(slides[currentSlideIndex], currentSlideIndex);
    announce(`簡報第 ${humanNum} 頁，共 ${total} 頁：${activeTitle}`);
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

    populateSlideSelect(slides);
    renderActiveSlide(true);
  }

  function exit() {
    if (!isPresentationActive) return;
    isPresentationActive = false;

    const slides = getSlides();
    const targetSlide = slides[currentSlideIndex];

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

    // 離開簡報模式後平滑捲回當前閱讀的章節，不遺失閱讀脈絡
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
  exitBtn.addEventListener('click', exit);
  selectEl.addEventListener('change', (event) => {
    goToSlide(Number(event.target.value));
  });

  // 視窗縮放、圖片載入或投影片內點擊切換分頁時重新自適應 16:9 零捲動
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

  // 綁定頁面上其他 [data-action="toggle-presentation"] 觸發按鈕（如 Hero 區按鈕）
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-action="toggle-presentation"]')
      : null;
    if (trigger) {
      event.preventDefault();
      toggle();
    }
  });

  // 簡報模式鍵盤快速鍵監聽（← / → / PageUp / PageDown / Home / End / Esc）
  document.addEventListener('keydown', (event) => {
    if (!isPresentationActive) return;

    // 若有彈跳視窗開啟，保留 Esc 與鍵盤操作給 dialog 本身
    if (hasOpenDialog()) return;

    // 若正在表單輸入框打字，不攔截左右方向鍵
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
      case 'Escape':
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
    nextSlide,
    prevSlide,
    refresh,
    setFontScale: (scale) => applyFontScale(scale, true),
    isActive: () => isPresentationActive
  };
}
