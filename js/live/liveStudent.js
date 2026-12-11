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

import {
  LIVE_STUDENT_QUOTA_KEY,
  LIVE_STUDENT_QA_QUOTA_KEY,
  LIVE_TEMPLATE_PRESETS,
} from '../config/liveConfig.js';
import { createLiveSession, isValidRoomCode } from './liveSession.js';
import { escapeHtml } from '../utils/dom.js';

const MAX_ANSWERS_PER_QUESTION = 3;
const MAX_QA_PER_ROOM = 10;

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
  let latestForcedState = null;
  let latestCurrentSlide = null;
  let activeCloud = null;
  let isPanelMinimized = false;
  let isQaOpen = false;
  let selectedQaTag = (LIVE_TEMPLATE_PRESETS?.questionTags?.[0]) || '一般提問';
  let isComposing = false;
  let isQaComposing = false;
  let isSubmitting = false;
  let isQaSubmitting = false;

  const getQaQuotaCount = () => {
    try {
      const map = JSON.parse(window.localStorage.getItem(LIVE_STUDENT_QA_QUOTA_KEY) || '{}');
      return Number(map?.[roomCode]) || 0;
    } catch {
      return 0;
    }
  };
  const incQaQuotaCount = () => {
    try {
      const map = JSON.parse(window.localStorage.getItem(LIVE_STUDENT_QA_QUOTA_KEY) || '{}');
      const next = (Number(map[roomCode]) || 0) + 1;
      map[roomCode] = next;
      window.localStorage.setItem(LIVE_STUDENT_QA_QUOTA_KEY, JSON.stringify(map));
      return next;
    } catch {
      return 1;
    }
  };
  const getFollowTarget = () => latestCurrentSlide || latestForcedState;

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
        <button type="button" class="live-btn live-btn--primary live-btn--sm" data-stu-follow-btn title="若滑走找不到頁面，點擊立即跟上講師畫面">
          🎯 跟上老師
        </button>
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
   * 1B. 右下角常駐學員快速操作列（匿名提問＋跟上老師，即使收合頂部條仍隨時可用）
   * ------------------------------------------------------------------------ */
  const fabDock = document.createElement('aside');
  fabDock.className = 'live-student-fab-dock no-print';
  fabDock.setAttribute('aria-label', '學員常駐互動快捷鈕');
  fabDock.innerHTML = `
    <button type="button" class="live-stu-fab live-stu-fab--follow" data-stu-fab-follow title="一鍵跳回講師目前畫面">
      🎯 跟上老師
    </button>
    <button type="button" class="live-stu-fab live-stu-fab--qa" data-stu-fab-qa aria-expanded="false" aria-controls="live-student-qa-dock">
      🙋 匿名提問
    </button>
  `;
  document.body.appendChild(fabDock);

  /* --------------------------------------------------------------------------
   * 1C. 底部匿名提問抽屜（不打斷講課節奏，問題即時送入講師提問佇列）
   * ------------------------------------------------------------------------ */
  const qaTags = Array.isArray(LIVE_TEMPLATE_PRESETS?.questionTags) && LIVE_TEMPLATE_PRESETS.questionTags.length > 0
    ? LIVE_TEMPLATE_PRESETS.questionTags
    : ['一般提問', '操作疑問', '其他'];

  const qaDock = document.createElement('aside');
  qaDock.id = 'live-student-qa-dock';
  qaDock.className = 'live-student-cloud live-student-qa-dock';
  qaDock.setAttribute('aria-label', '匿名提問給講師');
  qaDock.hidden = true;
  qaDock.innerHTML = `
    <form class="live-student-cloud-inner live-student-qa-inner" data-stu-qa-form novalidate>
      <div class="live-student-cloud-head">
        <div>
          <span class="live-eyebrow">🙋 匿名提問佇列（不打斷上課）</span>
          <h3 class="live-student-cloud-q">隨時把疑問匿名送給講師</h3>
        </div>
        <div class="live-student-cloud-head-right">
          <span class="live-quota-badge" data-stu-qa-quota>本場剩餘 ${MAX_QA_PER_ROOM} 則</span>
          <button
            type="button"
            class="live-student-close"
            data-stu-close-qa
            aria-label="關閉提問視窗（按 ESC 亦可關閉）"
          >
            ✕
          </button>
        </div>
      </div>

      <div class="live-qa-tag-row" role="group" aria-label="提問主題分類">
        ${qaTags
          .map(
            (t, idx) => `
          <button type="button" class="live-preset-chip${idx === 0 ? ' is-selected' : ''}" data-stu-qa-tag="${escapeHtml(t)}">
            ${escapeHtml(t)}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="live-student-cloud-controls">
        <div class="live-student-input-wrap">
          <label class="live-label" for="live-student-qa-input">
            輸入您的問題（1–120 字，完全匿名，講師會統一於側邊欄查看與回覆）
          </label>
          <div class="live-student-input-row">
            <input
              type="text"
              id="live-student-qa-input"
              class="live-input live-input--student"
              maxlength="120"
              autocomplete="off"
              placeholder="例如：嬰兒異物哽塞翻面時手要托哪裡？"
              aria-describedby="live-stu-qa-char live-stu-qa-status"
            />
            <button type="submit" class="live-btn live-btn--primary" data-stu-qa-submit>
              送出提問
            </button>
          </div>
          <div class="live-student-meta-row">
            <span class="live-stu-status" id="live-stu-qa-status" data-stu-qa-status role="status" aria-live="polite"></span>
            <span class="live-stu-char" id="live-stu-qa-char" data-stu-qa-char>0 / 120</span>
          </div>
        </div>
      </div>
    </form>
  `;
  document.body.appendChild(qaDock);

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
  const followTopBtn = topBar.querySelector('[data-stu-follow-btn]');
  const reopenCloudBtn = topBar.querySelector('[data-stu-reopen-cloud]');
  const hideBarBtn = topBar.querySelector('[data-stu-hide-bar]');

  const fabFollowBtn = fabDock.querySelector('[data-stu-fab-follow]');
  const fabQaBtn = fabDock.querySelector('[data-stu-fab-qa]');

  const qaForm = qaDock.querySelector('[data-stu-qa-form]');
  const qaQuotaEl = qaDock.querySelector('[data-stu-qa-quota]');
  const qaInput = qaDock.querySelector('#live-student-qa-input');
  const qaSubmitBtn = qaDock.querySelector('[data-stu-qa-submit]');
  const qaStatusEl = qaDock.querySelector('[data-stu-qa-status]');
  const qaCharEl = qaDock.querySelector('[data-stu-qa-char]');
  const closeQaBtn = qaDock.querySelector('[data-stu-close-qa]');

  const cloudForm = cloudDock.querySelector('[data-stu-cloud-form]');
  const cloudQEl = cloudDock.querySelector('[data-stu-cloud-q]');
  const quotaEl = cloudDock.querySelector('[data-stu-quota]');
  const answerInput = cloudDock.querySelector('#live-student-answer-input');
  const submitBtn = cloudDock.querySelector('[data-stu-submit]');
  const statusEl = cloudDock.querySelector('[data-stu-status]');
  const charEl = cloudDock.querySelector('[data-stu-char]');
  const minCloudBtn = cloudDock.querySelector('[data-stu-min-cloud]');

  function updateQaQuotaUi() {
    const remaining = Math.max(0, MAX_QA_PER_ROOM - getQaQuotaCount());
    if (qaQuotaEl) {
      qaQuotaEl.textContent = `本場剩餘 ${remaining} 則`;
    }
    const exhausted = remaining <= 0;
    if (qaInput) qaInput.disabled = exhausted || isQaSubmitting;
    if (qaSubmitBtn) qaSubmitBtn.disabled = exhausted || isQaSubmitting;
  }

  function setQaOpen(nextOpen) {
    isQaOpen = Boolean(nextOpen);
    qaDock.hidden = !isQaOpen;
    fabQaBtn?.setAttribute('aria-expanded', String(isQaOpen));
    if (isQaOpen) {
      // 開啟提問面板時暫時收合文字雲面板避免兩片底欄互疊
      if (!cloudDock.hidden) {
        isPanelMinimized = true;
        renderCloudDockVisibility();
      }
      updateQaQuotaUi();
      qaInput?.focus();
    }
  }

  function handleFollowTeacherClick() {
    const target = getFollowTarget();
    topBar.hidden = false;
    if (!target || !target.slideId) {
      if (msgEl) {
        msgEl.textContent = '目前尚未偵測到講師頁面位置，請稍候再試！';
      }
      return;
    }
    navigateStudentToSlide(target.slideId, presentation);
    if (msgEl) {
      msgEl.textContent = `🎯 已跟上老師目前畫面：${target.title || target.slideId}`;
    }
  }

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
      isQaOpen = false;
      qaDock.hidden = true;
      fabQaBtn?.setAttribute('aria-expanded', 'false');
      cloudDock.hidden = false;
      if (reopenCloudBtn) reopenCloudBtn.hidden = true;
    }
  }

  /* --------------------------------------------------------------------------
   * 訂閱教室連線狀態、跳頁指令、講師目前頁面與文字雲題目
   * ------------------------------------------------------------------------ */

  const unsubStatus = session.onConnectionStatus((st) => {
    topBar.dataset.state = st.state;
    if (msgEl && lastFollowedSeq === 0 && !latestCurrentSlide) {
      msgEl.textContent =
        st.mode === 'local'
          ? '本機模式已連線（等待講師同步，隨時可點「跟上老師」或「匿名提問」）'
          : st.state === 'connected'
            ? '已連線教室（可自由瀏覽，點「跟上老師」隨時同步）'
            : st.label;
    }
  });

  const unsubState = session.onState((state) => {
    if (!state || typeof state.seq !== 'number') return;
    latestForcedState = state;
    if (state.seq <= 0 || state.seq <= lastFollowedSeq) return;

    lastFollowedSeq = state.seq;
    topBar.hidden = false;
    navigateStudentToSlide(state.slideId, presentation);
    if (msgEl) {
      msgEl.textContent = `已跟隨講師至：${state.title || state.slideId}`;
    }
  });

  const unsubCurrent = session.onCurrent((cur) => {
    if (!cur || !cur.slideId) return;
    latestCurrentSlide = cur;
    if (msgEl && lastFollowedSeq === 0) {
      msgEl.textContent = `講師目前在：${cur.title || cur.slideId}（點「跟上老師」可同步）`;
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

  followTopBtn?.addEventListener('click', handleFollowTeacherClick);
  fabFollowBtn?.addEventListener('click', handleFollowTeacherClick);

  fabQaBtn?.addEventListener('click', () => {
    setQaOpen(!isQaOpen);
  });

  closeQaBtn?.addEventListener('click', () => {
    setQaOpen(false);
  });

  qaDock.querySelectorAll('[data-stu-qa-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedQaTag = btn.getAttribute('data-stu-qa-tag') || '一般提問';
      qaDock.querySelectorAll('[data-stu-qa-tag]').forEach((chip) => {
        chip.classList.toggle('is-selected', chip === btn);
      });
      qaInput?.focus();
    });
  });

  minCloudBtn?.addEventListener('click', () => {
    isPanelMinimized = true;
    renderCloudDockVisibility();
  });

  reopenCloudBtn?.addEventListener('click', () => {
    setQaOpen(false);
    isPanelMinimized = false;
    renderCloudDockVisibility();
    answerInput?.focus();
  });

  const onKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    if (isQaOpen) {
      setQaOpen(false);
    } else if (!cloudDock.hidden) {
      isPanelMinimized = true;
      renderCloudDockVisibility();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  if (qaInput) {
    qaInput.addEventListener('compositionstart', () => {
      isQaComposing = true;
    });
    qaInput.addEventListener('compositionend', () => {
      isQaComposing = false;
    });
    qaInput.addEventListener('input', () => {
      if (qaCharEl) qaCharEl.textContent = `${qaInput.value.length} / 120`;
    });
    qaInput.addEventListener('keydown', (event) => {
      if (isQaComposing || event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        qaForm?.requestSubmit();
      }
    });
  }

  qaForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isQaSubmitting) return;

    if (getQaQuotaCount() >= MAX_QA_PER_ROOM) {
      updateQaQuotaUi();
      if (qaStatusEl) qaStatusEl.textContent = '本場匿名提問已達上限，課後歡迎直接現場提問！';
      return;
    }

    const text = (qaInput?.value || '').trim();
    if (text.length < 1 || text.length > 120) {
      if (qaStatusEl) qaStatusEl.textContent = '請輸入 1 至 120 字的問題內容。';
      qaInput?.focus();
      return;
    }

    isQaSubmitting = true;
    updateQaQuotaUi();
    if (qaStatusEl) qaStatusEl.textContent = '匿名送出中……';

    try {
      await session.askQuestion(text, selectedQaTag);
      const used = incQaQuotaCount();
      if (qaInput) qaInput.value = '';
      if (qaCharEl) qaCharEl.textContent = '0 / 120';
      if (qaStatusEl) {
        qaStatusEl.textContent = `✅ 已匿名送入講師提問佇列（剩 ${Math.max(0, MAX_QA_PER_ROOM - used)} 則），完全不會打斷上課！`;
      }
    } catch (err) {
      if (qaStatusEl) {
        qaStatusEl.textContent = `送出失敗：${err?.message || '請確認網路狀態後再試'}`;
      }
    } finally {
      isQaSubmitting = false;
      updateQaQuotaUi();
    }
  });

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
    unsubCurrent();
    unsubCloud();
    document.removeEventListener('keydown', onKeyDown);
    session.dispose();
    topBar.remove();
    fabDock.remove();
    qaDock.remove();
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
