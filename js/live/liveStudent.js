/**
 * liveStudent.js — 學員端課堂即時互動（跟隨講師跳頁＋匿名文字雲作答面板）
 *
 * 匯出：initLiveStudent({ presentation })
 *
 * 遵循 instructor-tools-contract.md 第 4 節：
 * - 嚴格僅於網址帶有合法 ?room=XXXXXX（6 碼大寫英數，排除 0/O/1/I）時才載入 CSS 並連線
 * - 未帶 ?room= 參數時零連線、零 Firebase SDK 載入、零效能負擔
 * - 講師按下「全員跳到我這頁」時，簡報模式呼叫 presentation.goToSlideId(id)，一般網頁模式平滑捲動至 [data-slide-id]，
 *   並於頂部提示條顯示「已跟隨講師至：○○」；學員平時可自由瀏覽（不鎖定）
 * - 講師開啟文字雲時自動浮出底部作答面板（1–20 字、每人每題最多 3 則，localStorage 記錄）；結束後自動收起
 * - 所有固定元件掛載於 document.body 直屬（position: fixed、高 z-index），不受簡報模式 zoom 影響
 */

import { LIVE_STUDENT_QUOTA_KEY } from '../config/liveConfig.js';
import { createLiveSession, isValidRoomCode } from './liveSession.js';
import { escapeHtml } from '../utils/dom.js';

const MAX_ANSWERS_PER_QUESTION = 3;

/** 確保 css/live.css 已動態載入一次 */
function ensureLiveCss() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector(
    'link[data-live-css="1"], link[href*="css/live.css"]'
  );
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'css/live.css';
  link.dataset.liveCss = '1';
  document.head.appendChild(link);
}

/** 讀寫學員每題已送出次數（僅存於本裝置 localStorage，不含個資） */
function getQuotaCount(roomCode, cloudId) {
  try {
    const raw = window.localStorage.getItem(LIVE_STUDENT_QUOTA_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw);
    return Number(map?.[`${roomCode}:${cloudId}`]) || 0;
  } catch {
    return 0;
  }
}

function incrementQuotaCount(roomCode, cloudId) {
  try {
    const raw = window.localStorage.getItem(LIVE_STUDENT_QUOTA_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const key = `${roomCode}:${cloudId}`;
    const next = (Number(map[key]) || 0) + 1;
    map[key] = next;
    window.localStorage.setItem(LIVE_STUDENT_QUOTA_KEY, JSON.stringify(map));
    return next;
  } catch {
    return 1;
  }
}

/**
 * 執行學員端跳頁（簡報模式走 presentation.goToSlideId，一般網頁走平滑捲動）
 * @param {string} slideId
 * @param {object | null} presentation
 */
function navigateStudentToSlide(slideId, presentation) {
  if (!slideId) return false;

  const isPresActive =
    Boolean(presentation && typeof presentation.isActive === 'function' && presentation.isActive()) ||
    document.body.classList.contains('presentation-mode');

  if (isPresActive && presentation && typeof presentation.goToSlideId === 'function') {
    const ok = presentation.goToSlideId(slideId);
    if (ok) return true;
  }

  const targetEl =
    document.querySelector(`[data-slide-id="${CSS.escape(slideId)}"]`) ||
    document.getElementById(slideId);

  if (targetEl) {
    const scrollToTarget = () => {
      const barEl = document.querySelector('.live-student-bar');
      const headerEl = document.querySelector('.site-header');
      const barHeight = barEl && !barEl.hidden ? barEl.getBoundingClientRect().height : 0;
      const headerPos = headerEl ? window.getComputedStyle(headerEl).position : '';
      const headerHeight =
        headerEl && (headerPos === 'sticky' || headerPos === 'fixed')
          ? headerEl.getBoundingClientRect().height
          : 0;
      const offset = Math.max(barHeight, headerHeight) + 18;
      const targetTop = targetEl.getBoundingClientRect().top + window.scrollY - offset;
      try {
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'instant',
        });
      } catch {
        window.scrollTo(0, Math.max(0, targetTop));
      }
    };

    scrollToTarget();
    // 頁面內含大量延遲載入圖片，瞬跳後兩次微調可確保精準對齊該章節標題
    window.requestAnimationFrame(() => scrollToTarget());
    window.setTimeout(() => scrollToTarget(), 180);

    targetEl.classList.add('live-sync-highlight');
    window.setTimeout(() => {
      targetEl.classList.remove('live-sync-highlight');
    }, 1800);
    return true;
  }
  return false;
}

/**
 * 初始化學員端即時互動（僅當網址帶有合法 ?room=XXXXXX 時啟用）
 * @param {{ presentation?: object }} [deps]
 */
export function initLiveStudent(deps = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const rawRoom = params.get('room');
  if (!rawRoom) {
    // 未帶 ?room= 參數：不連線、不載入 CSS、不載入 Firebase SDK
    return null;
  }

  const roomCode = rawRoom.trim().toUpperCase();
  if (!isValidRoomCode(roomCode)) {
    return null;
  }

  // 避免重複初始化
  if (typeof window.__firstaidLiveStudentDispose === 'function') {
    window.__firstaidLiveStudentDispose();
  }

  ensureLiveCss();

  const { presentation = null } = deps;
  const session = createLiveSession();

  let lastFollowedSeq = 0;
  let activeCloud = null;
  let isPanelMinimized = false;
  let isComposing = false;
  let isSubmitting = false;

  /* --------------------------------------------------------------------------
   * 1. 頂部跟隨狀態提示條（掛在 document.body 直屬，不受簡報縮放影響）
   * ------------------------------------------------------------------------ */
  const topBar = document.createElement('aside');
  topBar.className = 'live-student-bar';
  topBar.setAttribute('aria-label', '即時同步教室提示');
  topBar.innerHTML = `
    <div class="live-student-bar-inner">
      <div class="live-student-bar-left">
        <span class="live-status-dot" data-stu-dot aria-hidden="true"></span>
        <span class="live-student-room-tag">教室 ${escapeHtml(roomCode)}</span>
        <span class="live-student-msg" data-stu-msg role="status" aria-live="polite">
          正在連線互動教室……
        </span>
      </div>
      <div class="live-student-bar-right">
        <button type="button" class="live-btn live-btn--secondary live-btn--sm" data-stu-reopen-cloud hidden>
          ☁️ 參與文字雲
        </button>
        <button
          type="button"
          class="live-student-close"
          data-stu-hide-bar
          aria-label="收合教室提示條"
        >
          ✕
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(topBar);

  /* --------------------------------------------------------------------------
   * 2. 底部匿名文字雲作答面板（掛在 document.body 直屬）
   * ------------------------------------------------------------------------ */
  const cloudDock = document.createElement('aside');
  cloudDock.className = 'live-student-cloud';
  cloudDock.setAttribute('aria-label', '匿名文字雲作答面板');
  cloudDock.hidden = true;
  cloudDock.innerHTML = `
    <form class="live-student-cloud-inner" data-stu-cloud-form novalidate>
      <div class="live-student-cloud-head">
        <div>
          <span class="live-eyebrow">☁️ 匿名文字雲互動</span>
          <h3 class="live-student-cloud-q" data-stu-cloud-q></h3>
        </div>
        <div class="live-student-cloud-head-right">
          <span class="live-quota-badge" data-stu-quota>剩餘 3 / 3 則</span>
          <button
            type="button"
            class="live-student-close"
            data-stu-min-cloud
            aria-label="暫時收合文字雲面板（按 ESC 亦可收合）"
          >
            ✕
          </button>
        </div>
      </div>

      <div class="live-student-cloud-controls">
        <div class="live-student-input-wrap">
          <label class="live-label" for="live-student-answer-input">
            輸入您的關鍵字或簡短想法（1–20 字，完全匿名）
          </label>
          <div class="live-student-input-row">
            <input
              type="text"
              id="live-student-answer-input"
              class="live-input live-input--student"
              maxlength="20"
              autocomplete="off"
              placeholder="例如：叫叫壓電、黃金 4 分鐘……"
              aria-describedby="live-stu-char live-stu-status"
            />
            <button type="submit" class="live-btn live-btn--primary" data-stu-submit>
              送出
            </button>
          </div>
          <div class="live-student-meta-row">
            <span class="live-stu-status" id="live-stu-status" data-stu-status role="status" aria-live="polite"></span>
            <span class="live-stu-char" id="live-stu-char" data-stu-char>0 / 20</span>
          </div>
        </div>
      </div>
    </form>
  `;
  document.body.appendChild(cloudDock);

  const msgEl = topBar.querySelector('[data-stu-msg]');
  const reopenCloudBtn = topBar.querySelector('[data-stu-reopen-cloud]');
  const hideBarBtn = topBar.querySelector('[data-stu-hide-bar]');

  const cloudForm = cloudDock.querySelector('[data-stu-cloud-form]');
  const cloudQEl = cloudDock.querySelector('[data-stu-cloud-q]');
  const quotaEl = cloudDock.querySelector('[data-stu-quota]');
  const answerInput = cloudDock.querySelector('#live-student-answer-input');
  const submitBtn = cloudDock.querySelector('[data-stu-submit]');
  const statusEl = cloudDock.querySelector('[data-stu-status]');
  const charEl = cloudDock.querySelector('[data-stu-char]');
  const minCloudBtn = cloudDock.querySelector('[data-stu-min-cloud]');

  function updateQuotaUi() {
    if (!activeCloud || !activeCloud.id) return;
    const used = getQuotaCount(roomCode, activeCloud.id);
    const remaining = Math.max(0, MAX_ANSWERS_PER_QUESTION - used);
    if (quotaEl) {
      quotaEl.textContent = `剩餘 ${remaining} / ${MAX_ANSWERS_PER_QUESTION} 則`;
    }
    const exhausted = remaining <= 0;
    if (answerInput) answerInput.disabled = exhausted || isSubmitting;
    if (submitBtn) submitBtn.disabled = exhausted || isSubmitting;
    if (exhausted && statusEl && !statusEl.textContent) {
      statusEl.textContent = '本題已達每人 3 則作答上限，感謝您的參與！';
    }
  }

  function renderCloudDockVisibility() {
    const openNow = Boolean(activeCloud && activeCloud.open && activeCloud.id && activeCloud.id !== 'init');
    if (!openNow) {
      cloudDock.hidden = true;
      if (reopenCloudBtn) reopenCloudBtn.hidden = true;
      return;
    }

    if (cloudQEl) cloudQEl.textContent = activeCloud.question || '請輸入您的關鍵字';
    updateQuotaUi();

    if (isPanelMinimized) {
      cloudDock.hidden = true;
      if (reopenCloudBtn) reopenCloudBtn.hidden = false;
      topBar.hidden = false;
    } else {
      cloudDock.hidden = false;
      if (reopenCloudBtn) reopenCloudBtn.hidden = true;
    }
  }

  /* --------------------------------------------------------------------------
   * 訂閱教室連線狀態、跳頁指令與文字雲題目
   * ------------------------------------------------------------------------ */

  const unsubStatus = session.onConnectionStatus((st) => {
    topBar.dataset.state = st.state;
    if (msgEl && lastFollowedSeq === 0) {
      msgEl.textContent =
        st.mode === 'local'
          ? '本機模式已連線（等待講師同步頁面，平常可自由瀏覽）'
          : st.state === 'connected'
            ? '已連線互動教室（等待講師同步頁面，平常可自由瀏覽）'
            : st.label;
    }
  });

  const unsubState = session.onState((state) => {
    if (!state || typeof state.seq !== 'number') return;
    if (state.seq <= 0 || state.seq <= lastFollowedSeq) return;

    lastFollowedSeq = state.seq;
    topBar.hidden = false;
    navigateStudentToSlide(state.slideId, presentation);
    if (msgEl) {
      msgEl.textContent = `已跟隨講師至：${state.title || state.slideId}`;
    }
  });

  const unsubCloud = session.onCloud((cloud) => {
    const prevId = activeCloud?.id;
    activeCloud = cloud;
    if (cloud && cloud.id !== prevId) {
      isPanelMinimized = false;
      if (statusEl) statusEl.textContent = '';
      if (answerInput) answerInput.value = '';
      if (charEl) charEl.textContent = '0 / 20';
    }
    renderCloudDockVisibility();
  });

  /* --------------------------------------------------------------------------
   * 互動事件與鍵盤無障礙（含 IME 防誤觸與 Esc 關閉）
   * ------------------------------------------------------------------------ */

  hideBarBtn?.addEventListener('click', () => {
    topBar.hidden = true;
  });

  minCloudBtn?.addEventListener('click', () => {
    isPanelMinimized = true;
    renderCloudDockVisibility();
  });

  reopenCloudBtn?.addEventListener('click', () => {
    isPanelMinimized = false;
    renderCloudDockVisibility();
    answerInput?.focus();
  });

  const onKeyDown = (event) => {
    if (event.key === 'Escape' && !cloudDock.hidden) {
      isPanelMinimized = true;
      renderCloudDockVisibility();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  if (answerInput) {
    answerInput.addEventListener('compositionstart', () => {
      isComposing = true;
    });
    answerInput.addEventListener('compositionend', () => {
      isComposing = false;
    });
    answerInput.addEventListener('input', () => {
      if (charEl) charEl.textContent = `${answerInput.value.length} / 20`;
    });
    answerInput.addEventListener('keydown', (event) => {
      if (isComposing || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        cloudForm?.requestSubmit();
      }
    });
  }

  cloudForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting || !activeCloud || !activeCloud.open) return;

    const used = getQuotaCount(roomCode, activeCloud.id);
    if (used >= MAX_ANSWERS_PER_QUESTION) {
      updateQuotaUi();
      return;
    }

    const text = (answerInput?.value || '').trim();
    if (text.length < 1 || text.length > 20) {
      if (statusEl) statusEl.textContent = '請輸入 1 至 20 字的關鍵詞或簡短想法。';
      answerInput?.focus();
      return;
    }

    isSubmitting = true;
    updateQuotaUi();
    if (statusEl) statusEl.textContent = '送出中……';

    try {
      await session.submitAnswer(text, activeCloud.id);
      const nextUsed = incrementQuotaCount(roomCode, activeCloud.id);
      if (answerInput) answerInput.value = '';
      if (charEl) charEl.textContent = '0 / 20';
      if (statusEl) {
        statusEl.textContent =
          nextUsed >= MAX_ANSWERS_PER_QUESTION
            ? '✅ 已送出！本題 3 則作答額度已用畢，感謝參與！'
            : `✅ 已匿名送出「${text}」！（尚可再送 ${MAX_ANSWERS_PER_QUESTION - nextUsed} 則）`;
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `送出失敗：${err?.message || '請確認網路狀態後再試'}`;
      }
    } finally {
      isSubmitting = false;
      updateQuotaUi();
    }
  });

  // 立即加入教室
  session.joinRoom(roomCode).catch((err) => {
    if (msgEl) {
      msgEl.textContent = `加入教室失敗：${err?.message || '請檢查代碼'}`;
    }
  });

  const disposeStudent = () => {
    unsubStatus();
    unsubState();
    unsubCloud();
    document.removeEventListener('keydown', onKeyDown);
    session.dispose();
    topBar.remove();
    cloudDock.remove();
    delete window.__firstaidLiveStudentDispose;
  };

  window.__firstaidLiveStudentDispose = disposeStudent;

  return {
    roomCode,
    session,
    dispose: disposeStudent,
  };
}
