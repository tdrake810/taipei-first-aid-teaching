/**
 * instructorToolbox.js — Phase 8 講師工具箱浮動視窗外殼
 * 導出：initInstructorToolbox(options)
 *
 * 依據 instructor-tools-contract.md：
 * 1. 標頭「🧰 講師工具」按鈕（#btn-open-toolbox）＋鍵盤 T 開啟
 * 2. 一律要求 PIN 驗證（沿用 localStorage['firstaid_admin_pin_v1'].pin，預設 1190；
 *    驗證成功寫入 sessionStorage['firstaid_toolbox_unlocked']='1'）
 * 3. 可拖曳（Pointer Events）＋位置記憶於 localStorage＋可最小化為圓形浮動鈕＋Esc 收合＋手機改底部抽屜
 * 4. 四分頁：①畫筆 ②抽籤 ③計時 ④即時互動（動態 import('../live/livePanel.js') 掛載 mountLivePanel）
 */

import {
  escapeHtml as defaultEscapeHtml,
  initAccessibleTabs as defaultInitTabs,
  setupLightDismissDialog as defaultSetupDialog
} from '../utils/dom.js';
import { verifyInstructorPin } from '../modules/instructorModule.js';
import { mountAnnotationTool } from '../tools/annotation.js';
import { mountRandomPickerTool } from '../tools/randomPicker.js';
import { mountClassTimerTool } from '../tools/classTimer.js';

const UNLOCKED_SESSION_KEY = 'firstaid_toolbox_unlocked';
const ACTOR_SESSION_KEY = 'firstaid_toolbox_actor_v1';
const POSITION_STORAGE_KEY = 'firstaid_toolbox_pos_v1';

function getToolboxActorLabel() {
  try {
    return window.sessionStorage.getItem(ACTOR_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

function isUnlockedInSession() {
  try {
    return window.sessionStorage.getItem(UNLOCKED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markUnlockedInSession(actorLabel = '') {
  try {
    window.sessionStorage.setItem(UNLOCKED_SESSION_KEY, '1');
    if (actorLabel) {
      window.sessionStorage.setItem(ACTOR_SESSION_KEY, actorLabel);
    }
  } catch {
    // 忽略 sessionStorage 限制
  }
}

function loadSavedPosition() {
  try {
    const raw = window.localStorage.getItem(POSITION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Number.isFinite(parsed?.left) && Number.isFinite(parsed?.top)) {
        return { left: parsed.left, top: parsed.top };
      }
    }
  } catch {
    // 忽略
  }
  return null;
}

function savePosition(pos) {
  try {
    window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // 忽略
  }
}

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * 依據契約 §3 取得講師目前所在頁面資訊 { slideId, title, index }
 * @param {{ isActive?: () => boolean, getCurrentIndex?: () => number, getCurrentSlideId?: () => string | null } | null} presentation
 */
function buildGetInstructorSlide(presentation) {
  return function getInstructorSlide() {
    const leafSlides = Array.from(document.querySelectorAll('.slide-section')).filter(
      (el) => !el.closest('.is-hidden-by-admin') && !el.querySelector('.slide-section')
    );

    if (presentation?.isActive?.()) {
      const idx = presentation.getCurrentIndex ? presentation.getCurrentIndex() : 0;
      const slideId = presentation.getCurrentSlideId ? presentation.getCurrentSlideId() : null;
      const activeEl =
        (slideId && document.querySelector(`.slide-section[data-slide-id="${CSS.escape(slideId)}"]`)) ||
        leafSlides[idx] ||
        null;
      const title =
        activeEl?.getAttribute('data-slide-title') ||
        activeEl?.querySelector('h1, h2, h3')?.textContent?.trim() ||
        `第 ${idx + 1} 頁`;
      return { slideId, title, index: idx };
    }

    // 一般網頁模式：找目前最靠近畫面中央之 .slide-section[data-slide-id]
    const candidates = leafSlides.filter((el) => el.getAttribute('data-slide-id'));
    if (candidates.length === 0) {
      return { slideId: 'hero-overview', title: '首頁總覽', index: 0 };
    }

    const centerY = window.innerHeight * 0.42;
    let bestIdx = 0;
    let bestDist = Infinity;

    candidates.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= centerY && rect.bottom >= centerY) {
        bestIdx = idx;
        bestDist = 0;
      } else {
        const dist = Math.abs(rect.top - centerY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      }
    });

    const chosen = candidates[bestIdx];
    return {
      slideId: chosen.getAttribute('data-slide-id'),
      title:
        chosen.getAttribute('data-slide-title') ||
        chosen.querySelector('h1, h2, h3')?.textContent?.trim() ||
        `第 ${bestIdx + 1} 頁`,
      index: bestIdx
    };
  };
}

/**
 * 初始化講師工具箱
 * @param {{ presentation?: object, setupLightDismissDialog?: Function, initAccessibleTabs?: Function, escapeHtml?: Function }} [options]
 */
export function initInstructorToolbox(options = {}) {
  const presentation = options.presentation || null;
  const setupDialog = typeof options.setupLightDismissDialog === 'function'
    ? options.setupLightDismissDialog
    : defaultSetupDialog;
  const initTabs = typeof options.initAccessibleTabs === 'function'
    ? options.initAccessibleTabs
    : defaultInitTabs;
  const esc = typeof options.escapeHtml === 'function'
    ? options.escapeHtml
    : defaultEscapeHtml;

  const getInstructorSlide = buildGetInstructorSlide(presentation);

  let isToolsMounted = false;
  let isLivePanelLoaded = false;
  let isLivePanelLoading = false;
  let annotationCtrl = null;
  let pickerCtrl = null;
  let timerCtrl = null;

  let activeAnnotationFlag = false;
  let activeTimerFlag = false;

  // 1. 建立 PIN 驗證原生 <dialog closedby="any">
  const pinDialogEl = document.createElement('dialog');
  pinDialogEl.id = 'toolbox-pin-dialog';
  pinDialogEl.className = 'app-dialog';
  pinDialogEl.setAttribute('closedby', 'any');
  pinDialogEl.setAttribute('aria-labelledby', 'toolbox-pin-title');
  pinDialogEl.innerHTML = `
    <div class="app-dialog-header">
      <h2 class="app-dialog-title" id="toolbox-pin-title">🧰 講師工具箱驗證</h2>
      <button type="button" class="app-dialog-close" data-dialog-close aria-label="關閉驗證視窗">×</button>
    </div>
    <div class="app-dialog-body">
      <section class="admin-pin-gate" style="padding-block: 1.5rem;">
        <div style="font-size: 2.2rem;" aria-hidden="true">🔐</div>
        <div>
          <h3 style="margin-bottom: 0.25rem;">請輸入講師密碼以開啟上課工具箱</h3>
          <p class="admin-section-intro" style="margin: 0;">
            包含全螢幕畫筆標註、不重複抽籤器、倒數計時與即時互動面板（沿用課程後台 PIN 設定）。
          </p>
        </div>
        <form class="admin-pin-form" data-role="tb-pin-form">
          <label class="visually-hidden" for="toolbox-pin-input">輸入講師密碼</label>
          <input
            id="toolbox-pin-input"
            class="admin-pin-input"
            type="password"
            inputmode="numeric"
            pattern="[0-9]{4,8}"
            maxlength="8"
            placeholder="輸入講師 PIN 碼"
            required
            data-role="tb-pin-input"
          >
          <button type="submit" class="btn btn-primary">解鎖工具箱</button>
        </form>
        <p class="field-error" data-role="tb-pin-error" hidden>講師密碼不正確，請重新輸入。</p>
      </section>
    </div>
  `;
  document.body.appendChild(pinDialogEl);
  setupDialog(pinDialogEl);

  const pinFormEl = pinDialogEl.querySelector('[data-role="tb-pin-form"]');
  const pinInputEl = pinDialogEl.querySelector('[data-role="tb-pin-input"]');
  const pinErrorEl = pinDialogEl.querySelector('[data-role="tb-pin-error"]');

  // 2. 建立可拖曳浮動工具箱（直掛 document.body，不受簡報模式 zoom 影響）
  const panelEl = document.createElement('aside');
  panelEl.id = 'instructor-toolbox-panel';
  panelEl.className = 'itb-panel no-print';
  panelEl.setAttribute('role', 'region');
  panelEl.setAttribute('aria-label', '講師上課工具箱');
  panelEl.hidden = true;
  panelEl.innerHTML = `
    <div class="itb-header" data-role="drag-handle">
      <h2 class="itb-header-title">
        <span class="itb-drag-grip" aria-hidden="true">⋮⋮</span>
        <span data-role="tb-title-text">🧰 講師工具箱</span>
      </h2>
      <div class="itb-header-actions">
        <button type="button" class="itb-icon-btn" data-role="btn-minimize" title="最小化為浮動按鈕" aria-label="最小化工具箱">—</button>
        <button type="button" class="itb-icon-btn" data-role="btn-close" title="收合工具箱 (Esc)" aria-label="收合工具箱">×</button>
      </div>
    </div>

    <div class="itb-tablist" role="tablist" aria-label="講師工具分頁" data-role="tb-tablist">
      <button type="button" role="tab" id="itb-tab-draw" aria-controls="itb-panel-draw" aria-selected="true" data-tb-tab="draw">✏️ 畫筆</button>
      <button type="button" role="tab" id="itb-tab-picker" aria-controls="itb-panel-picker" aria-selected="false" data-tb-tab="picker">🎲 抽籤</button>
      <button type="button" role="tab" id="itb-tab-timer" aria-controls="itb-panel-timer" aria-selected="false" data-tb-tab="timer">⏱️ 計時</button>
      <button type="button" role="tab" id="itb-tab-live" aria-controls="itb-panel-live" aria-selected="false" data-tb-tab="live">📡 互動</button>
    </div>

    <div class="itb-body">
      <div role="tabpanel" id="itb-panel-draw" aria-labelledby="itb-tab-draw"></div>
      <div role="tabpanel" id="itb-panel-picker" aria-labelledby="itb-tab-picker" hidden="until-found"></div>
      <div role="tabpanel" id="itb-panel-timer" aria-labelledby="itb-tab-timer" hidden="until-found"></div>
      <div role="tabpanel" id="itb-panel-live" aria-labelledby="itb-tab-live" hidden="until-found">
        <div class="itb-section-box">
          <p class="itb-note">切換至此分頁時自動載入「即時互動（全員同步＋匿名文字雲）」面板…</p>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(panelEl);

  // 3. 建立最小化圓形浮動鈕（FAB）
  const fabEl = document.createElement('button');
  fabEl.id = 'instructor-toolbox-fab';
  fabEl.type = 'button';
  fabEl.className = 'itb-fab no-print';
  fabEl.setAttribute('aria-label', '展開講師工具箱');
  fabEl.title = '展開講師工具箱 (T)';
  fabEl.hidden = true;
  fabEl.innerHTML = `
    <span aria-hidden="true">🧰</span>
    <span class="itb-fab-badge" data-role="fab-badge" hidden></span>
  `;
  document.body.appendChild(fabEl);

  const dragHandleEl = panelEl.querySelector('[data-role="drag-handle"]');
  const minimizeBtn = panelEl.querySelector('[data-role="btn-minimize"]');
  const closeBtn = panelEl.querySelector('[data-role="btn-close"]');
  const fabBadgeEl = fabEl.querySelector('[data-role="fab-badge"]');
  const drawPanelEl = panelEl.querySelector('#itb-panel-draw');
  const pickerPanelEl = panelEl.querySelector('#itb-panel-picker');
  const timerPanelEl = panelEl.querySelector('#itb-panel-timer');
  const livePanelEl = panelEl.querySelector('#itb-panel-live');

  const tabController = initTabs(panelEl);

  function syncFabBadge() {
    if (!fabBadgeEl) return;
    fabBadgeEl.hidden = !(activeAnnotationFlag || activeTimerFlag);
  }

  function ensureCoreToolsMounted() {
    if (isToolsMounted) return;
    isToolsMounted = true;

    annotationCtrl = mountAnnotationTool(drawPanelEl, {
      onStateChange: ({ isDrawing }) => {
        activeAnnotationFlag = isDrawing;
        syncFabBadge();
      }
    });

    pickerCtrl = mountRandomPickerTool(pickerPanelEl);

    timerCtrl = mountClassTimerTool(timerPanelEl, {
      onStateChange: ({ isRunning }) => {
        activeTimerFlag = isRunning;
        syncFabBadge();
      }
    });
  }

  /**
   * 依據契約 §3：第一次切到「即時互動」分頁時才動態載入 ../live/livePanel.js
   */
  async function loadLivePanelIfNeeded() {
    if (isLivePanelLoaded || isLivePanelLoading) return;
    isLivePanelLoading = true;
    livePanelEl.innerHTML = `
      <div class="itb-section-box">
        <p class="itb-note">⏳ 正在載入即時互動面板…</p>
      </div>
    `;

    try {
      const mod = await import('../live/livePanel.js');
      if (typeof mod?.mountLivePanel !== 'function') {
        throw new Error('livePanel.js 未導出 mountLivePanel');
      }
      livePanelEl.innerHTML = '';
      await mod.mountLivePanel(livePanelEl, { presentation, getInstructorSlide });
      isLivePanelLoaded = true;
    } catch (error) {
      console.warn('[Toolbox] 即時互動分頁載入失敗：', error);
      livePanelEl.innerHTML = `
        <div class="itb-section-box" role="status">
          <strong style="display: block; margin-bottom: 0.35rem; color: #1B3C73;">📡 即時互動模組尚未就緒</strong>
          <p class="itb-note" style="margin-bottom: 0.65rem;">
            目前無法載入即時同步與匿名文字雲面板（${esc(error?.message || '模組尚在建置中')}）；畫筆、抽籤與計時工具皆可正常使用。
          </p>
          <button type="button" class="itb-btn" data-role="retry-live-btn">🔄 重新嘗試載入</button>
        </div>
      `;
      livePanelEl.querySelector('[data-role="retry-live-btn"]')?.addEventListener('click', () => {
        isLivePanelLoaded = false;
        isLivePanelLoading = false;
        loadLivePanelIfNeeded();
      });
    } finally {
      isLivePanelLoading = false;
    }
  }

  panelEl.addEventListener('tabs:change', (event) => {
    const tabKey = event.detail?.tab?.getAttribute('data-tb-tab');
    if (tabKey === 'live') {
      loadLivePanelIfNeeded();
    }
  });

  /* --------------------------------------------------------------------------
     可拖曳（Pointer Events）與視窗邊界夾緊、位置記憶於 localStorage
     -------------------------------------------------------------------------- */
  function clampPanelPosition(left, top) {
    if (window.innerWidth <= 640) {
      panelEl.style.left = '';
      panelEl.style.top = '';
      panelEl.style.right = '';
      return null;
    }
    const rect = panelEl.getBoundingClientRect();
    const w = rect.width || 400;
    const h = rect.height || 480;
    const maxLeft = Math.max(8, window.innerWidth - w - 8);
    const maxTop = Math.max(8, window.innerHeight - Math.min(h, 240) - 8);
    const clampedLeft = Math.round(Math.min(maxLeft, Math.max(8, left)));
    const clampedTop = Math.round(Math.min(maxTop, Math.max(8, top)));

    panelEl.style.left = `${clampedLeft}px`;
    panelEl.style.top = `${clampedTop}px`;
    panelEl.style.right = 'auto';
    return { left: clampedLeft, top: clampedTop };
  }

  function applySavedOrDefaultPosition() {
    if (window.innerWidth <= 640) {
      panelEl.style.left = '';
      panelEl.style.top = '';
      panelEl.style.right = '';
      return;
    }
    const saved = loadSavedPosition();
    if (saved) {
      clampPanelPosition(saved.left, saved.top);
    }
  }

  let dragState = null;

  dragHandleEl.addEventListener('pointerdown', (event) => {
    if (window.innerWidth <= 640) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (event.target instanceof Element && event.target.closest('button')) return;

    const rect = panelEl.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top
    };
    try {
      dragHandleEl.setPointerCapture(event.pointerId);
    } catch {
      // 忽略
    }
  });

  dragHandleEl.addEventListener('pointermove', (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const nextLeft = event.clientX - dragState.offsetX;
    const nextTop = event.clientY - dragState.offsetY;
    clampPanelPosition(nextLeft, nextTop);
  });

  function finishDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    try {
      dragHandleEl.releasePointerCapture(event.pointerId);
    } catch {
      // 忽略
    }
    const rect = panelEl.getBoundingClientRect();
    const clamped = clampPanelPosition(rect.left, rect.top);
    if (clamped) savePosition(clamped);
    dragState = null;
  }

  dragHandleEl.addEventListener('pointerup', finishDrag);
  dragHandleEl.addEventListener('pointercancel', finishDrag);

  window.addEventListener('resize', () => {
    if (!panelEl.hidden) {
      const rect = panelEl.getBoundingClientRect();
      clampPanelPosition(rect.left, rect.top);
    }
  });

  /* --------------------------------------------------------------------------
     開啟、最小化、收合與 PIN 驗證流程
     -------------------------------------------------------------------------- */
  function showPanel(tabKey) {
    ensureCoreToolsMounted();
    const titleSpan = panelEl.querySelector('[data-role="tb-title-text"]');
    const actor = getToolboxActorLabel();
    if (titleSpan) {
      titleSpan.textContent = actor && actor !== '主管理員' ? `🧰 工具箱 · ${actor}` : '🧰 講師工具箱';
    }
    panelEl.hidden = false;
    fabEl.hidden = true;
    applySavedOrDefaultPosition();

    const keyToIdx = { draw: 0, picker: 1, timer: 2, live: 3 };
    if (tabKey && typeof keyToIdx[tabKey] === 'number') {
      tabController?.activateTab?.(keyToIdx[tabKey], { focus: false });
      if (tabKey === 'live') {
        loadLivePanelIfNeeded();
      }
    }
  }

  function minimizePanel() {
    panelEl.hidden = true;
    fabEl.hidden = false;
    syncFabBadge();
  }

  function closePanel() {
    if (annotationCtrl?.isDrawing?.()) {
      annotationCtrl.setDrawingMode(false);
    }
    panelEl.hidden = true;
    fabEl.hidden = true;
  }

  let pendingOpenTab = null;

  function requestOpen(tabKey = null) {
    if (isUnlockedInSession()) {
      showPanel(tabKey);
      return;
    }

    pendingOpenTab = tabKey;
    pinErrorEl.hidden = true;
    pinInputEl.value = '';
    if (!pinDialogEl.open) {
      pinDialogEl.showModal();
    }
    pinInputEl.focus();
  }

  pinFormEl.addEventListener('submit', (event) => {
    event.preventDefault();
    const entered = pinInputEl.value.trim();
    const auth = verifyInstructorPin(entered);

    if (auth.valid) {
      markUnlockedInSession(auth.label);
      pinErrorEl.hidden = true;
      if (pinDialogEl.open) {
        pinDialogEl.close('unlocked');
      }
      showPanel(pendingOpenTab);
      pendingOpenTab = null;
    } else {
      pinErrorEl.hidden = false;
      pinInputEl.focus();
      pinInputEl.select();
    }
  });

  minimizeBtn.addEventListener('click', minimizePanel);
  closeBtn.addEventListener('click', closePanel);
  fabEl.addEventListener('click', () => showPanel(null));

  // 標頭「🧰 講師工具」按鈕與手機抽屜按鈕
  const headerBtn = document.getElementById('btn-open-toolbox');
  if (headerBtn) {
    headerBtn.addEventListener('click', () => {
      if (!panelEl.hidden) {
        minimizePanel();
      } else {
        requestOpen();
      }
    });
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-action="open-toolbox"]')
      : null;
    if (trigger) {
      event.preventDefault();
      requestOpen(trigger.getAttribute('data-toolbox-tab') || null);
    }
  });

  // 全域鍵盤快捷鍵：T 開啟／最小化切換、Esc 收合（優先結束繪圖／關閉大字投影，再收合視窗）
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (document.querySelector('dialog[open]')) return;
      if (pickerCtrl?.isSpotlightOpen?.()) {
        // 交由 randomPicker.js 自身 Esc 監聽關閉大字投影
        return;
      }
      if (annotationCtrl?.isDrawing?.()) {
        event.preventDefault();
        annotationCtrl.setDrawingMode(false);
        return;
      }
      if (!panelEl.hidden) {
        event.preventDefault();
        minimizePanel();
      }
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 't' && event.key !== 'T') return;
    if (isEditableTarget(event.target)) return;
    if (document.querySelector('dialog[open]')) return;
    if (document.querySelector('#presentation-blackout:not([hidden])')) return;

    event.preventDefault();
    if (!panelEl.hidden) {
      minimizePanel();
    } else {
      requestOpen();
    }
  });

  return {
    open: requestOpen,
    minimize: minimizePanel,
    close: closePanel,
    getInstructorSlide
  };
}
