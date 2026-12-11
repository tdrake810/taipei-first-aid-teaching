/**
 * livePanel.js — 講師工具箱「即時互動」分頁（全員跳頁＋匿名文字雲）
 *
 * 匯出：mountLivePanel(containerEl, { presentation, getInstructorSlide })
 *
 * 功能：
 * - 自動載入 css/live.css（避免重複插入）
 * - 顯示 6 碼教室代碼、GitHub Pages 正式加入網址與純前端 SVG QR Code（零外部 API）
 * - 「📺 投影加入 QR」全螢幕原生 dialog（掛於 body 直屬，不受簡報縮放影響）
 * - 「📍 全員跳到我這頁」大按鈕（即時顯示即將同步的頁面標題）、「🔄 建立新教室」
 * - 匿名文字雲：3 個急救課常用題目範本、開始／結束收集、即時作答數、SVG 文字雲、「📺 全螢幕投影文字雲」、匯出 UTF-8 BOM CSV
 */

import { LIVE_PUBLIC_BASE_URL, LIVE_TEMPLATE_PRESETS } from '../config/liveConfig.js';
import { createLiveSession } from './liveSession.js';
import { createLiveFloatingDocks } from './liveFloatingDocks.js';
import { renderWordCloud, aggregateWords } from './wordCloud.js';
import { buildQrSvgMarkup } from '../modules/pioneerAppModule.js';
import { escapeHtml, setupLightDismissDialog } from '../utils/dom.js';

const CLOUD_QUESTION_PRESETS =
  Array.isArray(LIVE_TEMPLATE_PRESETS?.cloudQuestions) &&
  LIVE_TEMPLATE_PRESETS.cloudQuestions.length > 0
    ? LIVE_TEMPLATE_PRESETS.cloudQuestions
    : [
        '上完課你最想記住的一個詞？',
        '遇到有人倒下你最擔心什麼？',
        '用一個詞形容今天的課',
      ];

/** 確保 css/live.css 已載入一次（Pane 2 不會在 index.html 預載此檔） */
export function ensureLiveCss() {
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

/** 組合學員正式掃碼加入網址（若已部署於正式網域自動沿用目前網址，本機測試則使用 LIVE_PUBLIC_BASE_URL） */
function buildPublicJoinUrl(roomCode) {
  const isLocalHost =
    typeof window === 'undefined' ||
    /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location.hostname) ||
    window.location.protocol === 'file:';
  const baseUrl = isLocalHost
    ? LIVE_PUBLIC_BASE_URL
    : `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}?room=${encodeURIComponent(roomCode)}`;
}

/** 本機測試分頁連結（於 localhost/127.0.0.1 測試 BroadcastChannel 時使用） */
function buildLocalTestUrl(roomCode) {
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

/** 簡易剪貼簿複製（含安全降級） */
async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

/** CSV 欄位安全跳脫（防 Excel 公式注入） */
function escapeCsvCell(value) {
  let str = String(value ?? '').replace(/\r\n|\r|\n/g, ' ');
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** 匯出文字雲詞頻與原始作答為 UTF-8 BOM CSV */
function exportWordCloudCsv(roomCode, question, answers) {
  const aggregated = aggregateWords(answers);
  const lines = [
    ['區段', '教室代碼', '題目', '關鍵詞／內容', '出現次數'].map(escapeCsvCell).join(','),
    ...aggregated.map((item) =>
      ['詞頻統計', roomCode, question || '未命名題目', item.label, String(item.count)]
        .map(escapeCsvCell)
        .join(',')
    ),
    ...answers.map((ans, idx) =>
      ['原始匿名作答', roomCode, question || '未命名題目', ans.text, `#${idx + 1}`]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = `${LIVE_TEMPLATE_PRESETS?.exportPrefix || '課堂'}文字雲_${roomCode}_${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 安全偵測目前頁面（若 getInstructorSlide 未傳入時的備援） */
function fallbackDetectSlide(presentation) {
  if (presentation && typeof presentation.getCurrentSlideId === 'function') {
    const slideId = presentation.getCurrentSlideId();
    if (slideId) {
      const el = document.querySelector(`[data-slide-id="${CSS.escape(slideId)}"]`);
      const title =
        el?.getAttribute('data-slide-title') ||
        el?.querySelector('h1, h2, h3')?.textContent?.trim() ||
        slideId;
      return {
        slideId,
        title,
        index:
          typeof presentation.getCurrentIndex === 'function'
            ? presentation.getCurrentIndex()
            : 0,
      };
    }
  }

  const sections = Array.from(document.querySelectorAll('.slide-section[data-slide-id]')).filter(
    (el) => !el.closest('.is-hidden-by-admin') && !el.querySelector('.slide-section')
  );
  if (sections.length === 0) {
    return { slideId: 'hero-overview', title: '首頁總覽', index: 0 };
  }

  const pivotY = window.innerHeight * 0.35;
  let best = sections[0];
  let bestIdx = 0;
  let bestDist = Infinity;

  sections.forEach((sec, idx) => {
    const rect = sec.getBoundingClientRect();
    if (rect.top <= pivotY && rect.bottom >= pivotY) {
      best = sec;
      bestIdx = idx;
      bestDist = 0;
    } else {
      const dist = Math.abs(rect.top - pivotY);
      if (dist < bestDist) {
        bestDist = dist;
        best = sec;
        bestIdx = idx;
      }
    }
  });

  return {
    slideId: best.getAttribute('data-slide-id') || 'hero-overview',
    title:
      best.getAttribute('data-slide-title') ||
      best.querySelector('h1, h2, h3')?.textContent?.trim() ||
      '目前章節',
    index: bestIdx,
  };
}

/**
 * 掛載講師端「即時互動」工具面板
 * @param {HTMLElement} containerEl
 * @param {{ presentation?: object, getInstructorSlide?: () => { slideId: string, title: string, index?: number } }} [deps]
 */
export function mountLivePanel(containerEl, deps = {}) {
  if (!containerEl) return null;
  ensureLiveCss();

  // 若先前曾掛載過，先安全清理舊資源與對話框
  if (typeof containerEl.__livePanelDispose === 'function') {
    containerEl.__livePanelDispose();
  }

  const { presentation = null, getInstructorSlide = null } = deps;
  const session = createLiveSession();

  const resolveCurrentSlide = () => {
    if (typeof getInstructorSlide === 'function') {
      try {
        const info = getInstructorSlide();
        if (info && info.slideId) return info;
      } catch {
        // 降級至內建偵測
      }
    }
    return fallbackDetectSlide(presentation);
  };

  let currentSlideInfo = resolveCurrentSlide();
  let latestAnswers = [];
  let latestCloud = { id: 'init', question: '', open: false, at: 0 };
  let isComposing = false;

  containerEl.innerHTML = `
    <div class="live-panel">
      <!-- 連線狀態列 -->
      <div class="live-status-strip" data-live-status-strip role="status" aria-live="polite">
        <span class="live-status-dot" data-live-status-dot aria-hidden="true"></span>
        <span class="live-status-text" data-live-status-text>正在初始化即時互動教室……</span>
      </div>

      <!-- 區塊一：教室代碼與學員掃碼加入 -->
      <section class="live-card" aria-labelledby="live-room-heading">
        <div class="live-card-head">
          <h3 id="live-room-heading" class="live-card-title">1. 學員掃碼加入教室</h3>
          <button type="button" class="live-btn live-btn--ghost live-btn--sm" data-live-new-room>
            🔄 建立新教室
          </button>
        </div>

        <div class="live-room-grid">
          <div class="live-room-info">
            <div class="live-code-row">
              <span class="live-code-label">教室代碼</span>
              <strong class="live-code-value" data-live-room-code>------</strong>
              <button type="button" class="live-btn live-btn--outline live-btn--sm" data-live-copy-code>
                複製代碼
              </button>
            </div>

            <div class="live-url-box">
              <span class="live-url-label">學員加入網址（GitHub Pages）</span>
              <code class="live-url-text" data-live-join-url>載入中……</code>
            </div>

            <div class="live-btn-row">
              <button type="button" class="live-btn live-btn--secondary" data-live-open-qr-modal>
                📺 投影加入 QR
              </button>
              <button type="button" class="live-btn live-btn--outline" data-live-copy-url>
                📋 複製加入網址
              </button>
              <a
                class="live-btn live-btn--outline"
                data-live-local-test-link
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                hidden
              >
                🧪 開啟本機學員測試分頁 ↗
              </a>
            </div>
          </div>

          <div class="live-qr-thumb" data-live-qr-thumb aria-label="學員掃碼加入 QR Code 預覽"></div>
        </div>
      </section>

      <!-- 區塊二：全員跳頁同步 -->
      <section class="live-card live-card--sync" aria-labelledby="live-sync-heading">
        <div class="live-card-head">
          <h3 id="live-sync-heading" class="live-card-title">2. 同步學員畫面（不鎖定自由瀏覽）</h3>
          <span class="live-seq-badge" data-live-seq-badge>尚未推送</span>
        </div>

        <p class="live-sync-preview">
          即將同步頁面：<strong data-live-slide-title>${escapeHtml(currentSlideInfo.title)}</strong>
        </p>

        <button type="button" class="live-btn live-btn--primary live-btn--xl" data-live-publish-slide>
          📍 全員跳到我這頁
        </button>
        <p class="live-feedback-msg" data-live-sync-msg role="status" aria-live="polite"></p>
      </section>

      <!-- 區塊二B：獨立浮動視窗開關（隨時觀看或隱藏，不打斷講課節奏） -->
      <section class="live-card live-card--docks" aria-labelledby="live-docks-heading">
        <div class="live-card-head">
          <h3 id="live-docks-heading" class="live-card-title">2B. 獨立課堂懸浮視窗（可隨時隱藏）</h3>
        </div>
        <div class="live-dock-toggle-grid">
          <button type="button" class="live-btn live-btn--outline" data-live-toggle-qa>
            🙋 開啟提問側邊欄（待回答 0）
          </button>
          <button type="button" class="live-btn live-btn--outline" data-live-toggle-cloud-dock>
            ☁️ 開啟獨立文字雲（0 則）
          </button>
        </div>
        <p class="live-dock-hint">
          開啟後即使最小化工具箱或切換畫筆，仍可隨時看學員發問並標記「已回答」，點擊視窗右上角「👁️ 隱藏」可隨時收起。
        </p>
      </section>

      <!-- 區塊三：匿名文字雲 -->
      <section class="live-card" aria-labelledby="live-cloud-heading">
        <div class="live-card-head">
          <h3 id="live-cloud-heading" class="live-card-title">3. 課堂匿名文字雲</h3>
          <span class="live-count-pill" data-live-answer-count>已收到 0 則作答</span>
        </div>

        <div class="live-field">
          <label class="live-label" for="live-cloud-question">文字雲題目（最多 80 字）</label>
          <input
            type="text"
            id="live-cloud-question"
            class="live-input"
            maxlength="80"
            value="${escapeHtml(CLOUD_QUESTION_PRESETS[0])}"
            placeholder="輸入想讓學員匿名回答的簡短問題……"
          />
        </div>

        <div class="live-preset-row" role="group" aria-label="急救課常用文字雲題目範本">
          ${CLOUD_QUESTION_PRESETS.map(
            (q) => `
            <button type="button" class="live-preset-chip" data-live-preset="${escapeHtml(q)}">
              ${escapeHtml(q)}
            </button>
          `
          ).join('')}
        </div>

        <div class="live-btn-row">
          <button type="button" class="live-btn live-btn--primary" data-live-open-cloud>
            ▶ 開始收集
          </button>
          <button type="button" class="live-btn live-btn--outline" data-live-close-cloud disabled>
            ⏹ 結束收集
          </button>
          <button type="button" class="live-btn live-btn--secondary" data-live-proj-cloud>
            📺 全螢幕投影文字雲
          </button>
          <button type="button" class="live-btn live-btn--outline" data-live-export-csv>
            ⬇ 匯出 CSV
          </button>
        </div>

        <p class="live-feedback-msg" data-live-cloud-msg role="status" aria-live="polite"></p>

        <div class="live-cloud-canvas" data-live-cloud-canvas></div>
      </section>
    </div>
  `;

  /* --------------------------------------------------------------------------
   * 掛載於 document.body 直屬的兩個全螢幕原生 <dialog>（免疫簡報 zoom 縮放）
   * ------------------------------------------------------------------------ */

  const qrDialog = document.createElement('dialog');
  qrDialog.className = 'live-proj-dialog';
  qrDialog.setAttribute('closedby', 'any');
  qrDialog.setAttribute('aria-labelledby', 'live-qr-dialog-title');
  qrDialog.innerHTML = `
    <div class="live-proj-inner">
      <header class="live-proj-head">
        <div>
          <span class="live-eyebrow">課堂即時互動教室</span>
          <h2 id="live-qr-dialog-title" class="live-proj-title">手機掃碼加入同步互動</h2>
        </div>
        <button type="button" class="live-btn live-btn--outline" data-dialog-close>
          ✕ 關閉（ESC）
        </button>
      </header>
      <div class="live-proj-qr-stage">
        <div class="live-proj-qr-box" data-live-proj-qr-box></div>
        <div class="live-proj-qr-meta">
          <span class="live-proj-code-label">教室代碼</span>
          <strong class="live-proj-code-big" data-live-proj-code>------</strong>
          <p class="live-proj-url" data-live-proj-url></p>
          <p class="live-proj-tip">掃描後即可即時跟隨講師換頁並參與匿名文字雲互動（免登入、不收集個資）。</p>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(qrDialog);
  setupLightDismissDialog(qrDialog);

  const cloudDialog = document.createElement('dialog');
  cloudDialog.className = 'live-proj-dialog live-proj-dialog--cloud';
  cloudDialog.setAttribute('closedby', 'any');
  cloudDialog.setAttribute('aria-labelledby', 'live-cloud-dialog-title');
  cloudDialog.innerHTML = `
    <div class="live-proj-inner live-proj-inner--cloud">
      <header class="live-proj-head">
        <div class="live-proj-cloud-headmeta">
          <span class="live-eyebrow" data-live-proj-cloud-state>文字雲即時投影</span>
          <h2 id="live-cloud-dialog-title" class="live-proj-title" data-live-proj-cloud-q>
            課堂匿名文字雲
          </h2>
        </div>
        <div class="live-proj-head-right">
          <span class="live-count-pill live-count-pill--lg" data-live-proj-cloud-count>已收到 0 則作答</span>
          <button type="button" class="live-btn live-btn--outline" data-dialog-close>
            ✕ 關閉（ESC）
          </button>
        </div>
      </header>
      <div class="live-proj-cloud-stage" data-live-proj-cloud-canvas></div>
    </div>
  `;
  document.body.appendChild(cloudDialog);
  setupLightDismissDialog(cloudDialog);

  /* --------------------------------------------------------------------------
   * DOM 參照與狀態更新函式
   * ------------------------------------------------------------------------ */

  const statusStripEl = containerEl.querySelector('[data-live-status-strip]');
  const statusTextEl = containerEl.querySelector('[data-live-status-text]');
  const roomCodeEl = containerEl.querySelector('[data-live-room-code]');
  const joinUrlEl = containerEl.querySelector('[data-live-join-url]');
  const qrThumbEl = containerEl.querySelector('[data-live-qr-thumb]');
  const localTestLinkEl = containerEl.querySelector('[data-live-local-test-link]');
  const slideTitleEl = containerEl.querySelector('[data-live-slide-title]');
  const seqBadgeEl = containerEl.querySelector('[data-live-seq-badge]');
  const syncMsgEl = containerEl.querySelector('[data-live-sync-msg]');

  const questionInput = containerEl.querySelector('#live-cloud-question');
  const openCloudBtn = containerEl.querySelector('[data-live-open-cloud]');
  const closeCloudBtn = containerEl.querySelector('[data-live-close-cloud]');
  const answerCountEl = containerEl.querySelector('[data-live-answer-count]');
  const cloudMsgEl = containerEl.querySelector('[data-live-cloud-msg]');
  const cloudCanvasEl = containerEl.querySelector('[data-live-cloud-canvas]');
  const toggleQaBtn = containerEl.querySelector('[data-live-toggle-qa]');
  const toggleCloudDockBtn = containerEl.querySelector('[data-live-toggle-cloud-dock]');

  const projQrBoxEl = qrDialog.querySelector('[data-live-proj-qr-box]');
  const projCodeEl = qrDialog.querySelector('[data-live-proj-code]');
  const projUrlEl = qrDialog.querySelector('[data-live-proj-url]');

  const projCloudStateEl = cloudDialog.querySelector('[data-live-proj-cloud-state]');
  const projCloudQEl = cloudDialog.querySelector('[data-live-proj-cloud-q]');
  const projCloudCountEl = cloudDialog.querySelector('[data-live-proj-cloud-count]');
  const projCloudCanvasEl = cloudDialog.querySelector('[data-live-proj-cloud-canvas]');

  function openCloudProjection() {
    if (projCloudQEl) {
      projCloudQEl.textContent =
        latestCloud.question || questionInput?.value?.trim() || '課堂匿名文字雲';
    }
    if (!cloudDialog.open && typeof cloudDialog.showModal === 'function') {
      cloudDialog.showModal();
    }
    renderAllClouds();
  }

  let docksCtrl = null;

  function syncDockToggleLabels() {
    if (!docksCtrl) return;
    const st = docksCtrl.getState();
    if (toggleQaBtn) {
      toggleQaBtn.textContent = st.qaVisible
        ? `🙈 隱藏提問側邊欄（待回答 ${st.unansweredCount}）`
        : `🙋 開啟提問側邊欄（待回答 ${st.unansweredCount}）`;
      toggleQaBtn.classList.toggle('live-btn--secondary', st.qaVisible);
      toggleQaBtn.classList.toggle('live-btn--outline', !st.qaVisible);
    }
    if (toggleCloudDockBtn) {
      toggleCloudDockBtn.textContent = st.cloudVisible
        ? `🙈 隱藏獨立文字雲（${latestAnswers.length} 則）`
        : `☁️ 開啟獨立文字雲（${latestAnswers.length} 則）`;
      toggleCloudDockBtn.classList.toggle('live-btn--secondary', st.cloudVisible);
      toggleCloudDockBtn.classList.toggle('live-btn--outline', !st.cloudVisible);
    }
  }

  docksCtrl = createLiveFloatingDocks({
    session,
    exportPrefix: LIVE_TEMPLATE_PRESETS?.exportPrefix || '課堂',
    onOpenCloudProj: openCloudProjection,
    onVisibilityChange: syncDockToggleLabels,
  });

  let passiveSyncTimer = null;
  function refreshSlidePreview(syncToRoom = true) {
    currentSlideInfo = resolveCurrentSlide();
    if (slideTitleEl) {
      slideTitleEl.textContent = currentSlideInfo.title || currentSlideInfo.slideId;
    }
    if (syncToRoom && session.roomCode) {
      if (passiveSyncTimer) window.clearTimeout(passiveSyncTimer);
      passiveSyncTimer = window.setTimeout(() => {
        passiveSyncTimer = null;
        session.updateCurrentSlide(currentSlideInfo).catch(() => {});
      }, 250);
    }
  }

  function renderRoomInfo(code) {
    const publicUrl = buildPublicJoinUrl(code);
    const qrSvg = buildQrSvgMarkup(
      publicUrl,
      `掃描加入急救課即時互動教室 ${code}`,
      escapeHtml
    );

    if (roomCodeEl) roomCodeEl.textContent = code;
    if (joinUrlEl) joinUrlEl.textContent = publicUrl;
    if (qrThumbEl) qrThumbEl.innerHTML = qrSvg;

    if (projQrBoxEl) projQrBoxEl.innerHTML = qrSvg;
    if (projCodeEl) projCodeEl.textContent = code;
    if (projUrlEl) projUrlEl.textContent = publicUrl;

    // 若在本機伺服器或本機後備模式，顯示便捷分頁測試連結
    if (localTestLinkEl) {
      const isLocalMode = session.mode === 'local';
      localTestLinkEl.hidden = !isLocalMode;
      localTestLinkEl.href = buildLocalTestUrl(code);
    }
  }

  function renderAllClouds() {
    const countLabel = `已收到 ${latestAnswers.length} 則作答`;
    if (answerCountEl) answerCountEl.textContent = countLabel;
    if (projCloudCountEl) projCloudCountEl.textContent = countLabel;

    renderWordCloud(cloudCanvasEl, latestAnswers, {
      width: 680,
      height: 360,
      minFont: 20,
      maxFont: 62,
      emptyText: latestCloud.open
        ? '已開放作答！等待學員從手機送出關鍵字……'
        : '請輸入題目並點擊「▶ 開始收集」啟動匿名文字雲',
    });

    if (cloudDialog.open) {
      renderWordCloud(projCloudCanvasEl, latestAnswers, {
        width: 1120,
        height: 600,
        minFont: 28,
        maxFont: 92,
        emptyText: latestCloud.open
          ? '請學員於手機輸入 1–20 字關鍵詞，文字雲將即時動態生成……'
          : '目前尚未收到作答紀錄',
      });
    }
  }

  function syncCloudControls(cloud) {
    latestCloud = cloud || { id: 'init', question: '', open: false, at: 0 };
    const isOpen = Boolean(latestCloud.open && latestCloud.id && latestCloud.id !== 'init');
    if (openCloudBtn) {
      openCloudBtn.textContent = isOpen ? '🔄 換新題目重新收集' : '▶ 開始收集';
    }
    if (closeCloudBtn) {
      closeCloudBtn.disabled = !isOpen;
    }
    if (projCloudStateEl) {
      projCloudStateEl.textContent = isOpen
        ? '🟢 即時收集中（每人最多 3 則）'
        : '⚪ 已結束收集（結果檢視）';
    }
    if (projCloudQEl) {
      projCloudQEl.textContent =
        latestCloud.question || questionInput?.value?.trim() || '課堂匿名文字雲';
    }
    renderAllClouds();
  }

  /* --------------------------------------------------------------------------
   * 訂閱傳輸層事件
   * ------------------------------------------------------------------------ */

  const unsubStatus = session.onConnectionStatus((st) => {
    if (statusStripEl) {
      statusStripEl.dataset.state = st.state;
    }
    if (statusTextEl) {
      statusTextEl.textContent = st.label;
    }
    if (localTestLinkEl && session.roomCode) {
      localTestLinkEl.hidden = st.mode !== 'local';
      localTestLinkEl.href = buildLocalTestUrl(session.roomCode);
    }
  });

  const unsubState = session.onState((st) => {
    if (!st) return;
    if (seqBadgeEl) {
      seqBadgeEl.textContent =
        st.seq > 0 ? `已推送第 ${st.seq} 次：${st.title}` : '待命（尚未推送跳頁）';
    }
  });

  const unsubCloud = session.onCloud((cloud) => {
    syncCloudControls(cloud);
    docksCtrl?.setCloud(cloud, latestAnswers);
    syncDockToggleLabels();
  });

  const unsubAnswers = session.onAnswers((answers) => {
    latestAnswers = Array.isArray(answers) ? answers : [];
    renderAllClouds();
    docksCtrl?.setCloud(latestCloud, latestAnswers);
    syncDockToggleLabels();
  });

  const unsubQuestions = session.onQuestions((qList) => {
    docksCtrl?.setQuestions(qList);
    syncDockToggleLabels();
  });

  const unsubAnswered = session.onAnswered((ansMap) => {
    docksCtrl?.setAnswered(ansMap);
    syncDockToggleLabels();
  });

  toggleQaBtn?.addEventListener('click', () => {
    docksCtrl?.toggleQa();
  });

  toggleCloudDockBtn?.addEventListener('click', () => {
    docksCtrl?.toggleCloud();
  });

  /* --------------------------------------------------------------------------
   * 綁定講師面板互動
   * ------------------------------------------------------------------------ */

  const onSlideChange = () => refreshSlidePreview();
  document.addEventListener('firstaid:slidechange', onSlideChange);

  let scrollTimer = null;
  const onScroll = () => {
    if (scrollTimer) return;
    scrollTimer = window.setTimeout(() => {
      scrollTimer = null;
      refreshSlidePreview();
    }, 220);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // 題目輸入 IME 防誤觸
  if (questionInput) {
    questionInput.addEventListener('compositionstart', () => {
      isComposing = true;
    });
    questionInput.addEventListener('compositionend', () => {
      isComposing = false;
    });
    questionInput.addEventListener('keydown', (e) => {
      if (isComposing || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        openCloudBtn?.click();
      }
    });
  }

  // 3 個常用題目範本
  containerEl.querySelectorAll('[data-live-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (questionInput) {
        questionInput.value = btn.dataset.livePreset || '';
        questionInput.focus();
      }
    });
  });

  // 複製代碼
  containerEl.querySelector('[data-live-copy-code]')?.addEventListener('click', async () => {
    if (!session.roomCode) return;
    try {
      await copyText(session.roomCode);
      if (syncMsgEl) syncMsgEl.textContent = `已複製教室代碼：${session.roomCode}`;
    } catch {
      if (syncMsgEl) syncMsgEl.textContent = '無法自動複製，請手動選取教室代碼。';
    }
  });

  // 複製學員加入網址
  containerEl.querySelector('[data-live-copy-url]')?.addEventListener('click', async () => {
    if (!session.roomCode) return;
    const url = buildPublicJoinUrl(session.roomCode);
    try {
      await copyText(url);
      if (syncMsgEl) syncMsgEl.textContent = '已複製 GitHub Pages 學員加入網址！';
    } catch {
      if (syncMsgEl) syncMsgEl.textContent = '無法自動複製，請手動複製上方網址。';
    }
  });

  // 投影加入 QR
  containerEl.querySelector('[data-live-open-qr-modal]')?.addEventListener('click', () => {
    if (!qrDialog.open && typeof qrDialog.showModal === 'function') {
      qrDialog.showModal();
    }
  });

  // 建立新教室
  containerEl.querySelector('[data-live-new-room]')?.addEventListener('click', async () => {
    refreshSlidePreview();
    try {
      const info = await session.createRoom({
        forceNew: true,
        initialSlide: currentSlideInfo,
      });
      renderRoomInfo(info.roomCode);
      if (syncMsgEl) {
        syncMsgEl.textContent = `已建立全新教室「${info.roomCode}」，請讓學員掃描新 QR Code 加入。`;
      }
      if (cloudMsgEl) cloudMsgEl.textContent = '';
    } catch (err) {
      if (syncMsgEl) {
        syncMsgEl.textContent = `建立教室失敗：${err?.message || '請稍後再試'}`;
      }
    }
  });

  // 全員跳到我這頁
  containerEl.querySelector('[data-live-publish-slide]')?.addEventListener('click', async () => {
    refreshSlidePreview();
    try {
      const published = await session.publishSlide(currentSlideInfo);
      if (syncMsgEl) {
        syncMsgEl.textContent = `✅ 已同步全場學員跳至：「${published.title}」（第 ${published.seq} 次推送）`;
      }
    } catch (err) {
      if (syncMsgEl) {
        syncMsgEl.textContent = `推送失敗：${err?.message || '請確認網路連線'}`;
      }
    }
  });

  // 開始收集文字雲
  openCloudBtn?.addEventListener('click', async () => {
    const q = questionInput?.value?.trim() || '';
    if (!q) {
      if (cloudMsgEl) cloudMsgEl.textContent = '請先輸入題目或點選上方常用範本！';
      questionInput?.focus();
      return;
    }
    try {
      const opened = await session.openCloud(q);
      if (cloudMsgEl) {
        cloudMsgEl.textContent = `🟢 已開始收集「${opened.question}」，學員端已自動浮出作答輸入框！`;
      }
    } catch (err) {
      if (cloudMsgEl) {
        cloudMsgEl.textContent = `開啟文字雲失敗：${err?.message || '請稍後再試'}`;
      }
    }
  });

  // 結束收集文字雲
  closeCloudBtn?.addEventListener('click', async () => {
    try {
      await session.closeCloud();
      if (cloudMsgEl) {
        cloudMsgEl.textContent = `⏹ 已結束收集（共收到 ${latestAnswers.length} 則作答），學員作答框已自動收起。`;
      }
    } catch (err) {
      if (cloudMsgEl) {
        cloudMsgEl.textContent = `結束收集失敗：${err?.message || '請稍後再試'}`;
      }
    }
  });

  // 全螢幕投影文字雲
  containerEl.querySelector('[data-live-proj-cloud]')?.addEventListener('click', openCloudProjection);

  // 匯出 CSV
  containerEl.querySelector('[data-live-export-csv]')?.addEventListener('click', () => {
    if (latestAnswers.length === 0) {
      if (cloudMsgEl) cloudMsgEl.textContent = '目前尚無作答資料可供匯出。';
      return;
    }
    exportWordCloudCsv(
      session.roomCode || 'ROOM',
      latestCloud.question || questionInput?.value?.trim() || '',
      latestAnswers
    );
    if (cloudMsgEl) {
      cloudMsgEl.textContent = `已匯出 ${latestAnswers.length} 則作答與詞頻統計 CSV（UTF-8 BOM）。`;
    }
  });

  // 初始化或恢復既有的講師教室
  session
    .createRoom({ initialSlide: currentSlideInfo })
    .then((info) => {
      renderRoomInfo(info.roomCode);
    })
    .catch((err) => {
      if (statusTextEl) {
        statusTextEl.textContent = `初始化教室失敗：${err?.message || '未知錯誤'}`;
      }
    });

  const disposePanel = () => {
    unsubStatus();
    unsubState();
    unsubCloud();
    unsubAnswers();
    unsubQuestions();
    unsubAnswered();
    document.removeEventListener('firstaid:slidechange', onSlideChange);
    window.removeEventListener('scroll', onScroll);
    if (scrollTimer) window.clearTimeout(scrollTimer);
    if (passiveSyncTimer) window.clearTimeout(passiveSyncTimer);
    docksCtrl?.dispose();
    session.dispose();
    qrDialog.remove();
    cloudDialog.remove();
    delete containerEl.__livePanelDispose;
  };

  containerEl.__livePanelDispose = disposePanel;

  return {
    session,
    dispose: disposePanel,
    refreshSlidePreview,
  };
}
