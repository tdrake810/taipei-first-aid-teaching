/**
 * liveFloatingDocks.js — 獨立可隨時觀看與隱藏之「匿名提問佇列側邊欄」與「獨立文字雲浮動視窗」
 *
 * 設計重點：
 * - 直掛 document.body（position: fixed），不受簡報模式 zoom 影響
 * - 兩個視窗各自獨立顯示／隱藏（👁️ 隱藏鈕＋Esc 支援）與自由拖曳（pointer events）
 * - 提問佇列可篩選「待回答 / 已回答 / 全部」、一鍵標記「✓ 已回答」、單題「📺 投影」與匯出 CSV
 */

import { renderWordCloud } from './wordCloud.js';
import { escapeHtml, setupLightDismissDialog } from '../utils/dom.js';

function formatShortTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeCsvCell(value) {
  let str = String(value ?? '').replace(/\r\n|\r|\n/g, ' ');
  if (/^[=+\-@\t]/.test(str)) str = `'${str}`;
  return /[",]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

/**
 * 啟用標題列拖曳並限制於視窗內
 * @param {HTMLElement} panelEl
 * @param {HTMLElement} handleEl
 */
function makeDraggable(panelEl, handleEl) {
  if (!panelEl || !handleEl) return;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  handleEl.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest('button, input, a')) return;
    dragging = true;
    const rect = panelEl.getBoundingClientRect();
    panelEl.style.right = 'auto';
    panelEl.style.bottom = 'auto';
    panelEl.style.left = `${rect.left}px`;
    panelEl.style.top = `${rect.top}px`;
    startX = e.clientX;
    startY = e.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    handleEl.setPointerCapture?.(e.pointerId);
  });

  handleEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const maxL = Math.max(8, window.innerWidth - panelEl.offsetWidth - 8);
    const maxT = Math.max(8, window.innerHeight - panelEl.offsetHeight - 8);
    const nextL = Math.min(maxL, Math.max(8, origLeft + (e.clientX - startX)));
    const nextT = Math.min(maxT, Math.max(8, origTop + (e.clientY - startY)));
    panelEl.style.left = `${nextL}px`;
    panelEl.style.top = `${nextT}px`;
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    handleEl.releasePointerCapture?.(e.pointerId);
  };
  handleEl.addEventListener('pointerup', endDrag);
  handleEl.addEventListener('pointercancel', endDrag);
}

/**
 * 建立講師端兩個獨立浮動視窗控制器：匿名提問佇列側邊欄＋獨立文字雲視窗
 * @param {{
 *   session: object,
 *   exportPrefix?: string,
 *   onOpenCloudProj?: () => void,
 *   onVisibilityChange?: (state: { qaVisible: boolean, cloudVisible: boolean }) => void
 * }} deps
 */
export function createLiveFloatingDocks(deps) {
  const {
    session,
    exportPrefix = '急救課',
    onOpenCloudProj = null,
    onVisibilityChange = null,
  } = deps;

  let questions = [];
  let answeredMap = {};
  let cloudMeta = { id: 'init', question: '', open: false, at: 0 };
  let cloudAnswers = [];
  let qaFilter = 'unanswered'; // 'unanswered' | 'answered' | 'all'
  let qaVisible = false;
  let cloudVisible = false;

  /* --------------------------------------------------------------------------
   * 1. 匿名提問佇列側邊欄
   * ------------------------------------------------------------------------ */
  const qaDockEl = document.createElement('aside');
  qaDockEl.className = 'live-float-dock live-float-dock--qa no-print';
  qaDockEl.setAttribute('aria-label', '學員匿名提問佇列側邊欄');
  qaDockEl.hidden = true;
  qaDockEl.innerHTML = `
    <header class="live-float-head" data-dock-drag>
      <div class="live-float-title-group">
        <span class="live-drag-grip" aria-hidden="true">⋮⋮</span>
        <h3 class="live-float-title">🙋 匿名提問</h3>
        <span class="live-count-pill" data-qa-unread-pill>待答 0</span>
      </div>
      <div class="live-float-actions">
        <button type="button" class="live-btn live-btn--outline live-btn--sm" data-qa-export title="匯出提問紀錄 CSV">⬇</button>
        <button type="button" class="live-btn live-btn--outline live-btn--sm" data-qa-hide title="暫時隱藏提問側邊欄">👁️ 隱藏</button>
      </div>
    </header>

    <div class="live-qa-filters" role="group" aria-label="篩選提問狀態">
      <button type="button" class="live-preset-chip is-selected" data-qa-filter="unanswered">待回答 (0)</button>
      <button type="button" class="live-preset-chip" data-qa-filter="answered">已回答 (0)</button>
      <button type="button" class="live-preset-chip" data-qa-filter="all">全部 (0)</button>
    </div>

    <div class="live-qa-list" data-qa-list aria-live="polite"></div>
  `;
  document.body.appendChild(qaDockEl);
  makeDraggable(qaDockEl, qaDockEl.querySelector('[data-dock-drag]'));

  /* --------------------------------------------------------------------------
   * 2. 獨立文字雲浮動視窗
   * ------------------------------------------------------------------------ */
  const cloudDockEl = document.createElement('aside');
  cloudDockEl.className = 'live-float-dock live-float-dock--cloud no-print';
  cloudDockEl.setAttribute('aria-label', '獨立課堂文字雲視窗');
  cloudDockEl.hidden = true;
  cloudDockEl.innerHTML = `
    <header class="live-float-head" data-dock-drag>
      <div class="live-float-title-group">
        <span class="live-drag-grip" aria-hidden="true">⋮⋮</span>
        <h3 class="live-float-title">☁️ 課堂文字雲</h3>
        <span class="live-count-pill" data-fc-count>0 則</span>
      </div>
      <div class="live-float-actions">
        <button type="button" class="live-btn live-btn--secondary live-btn--sm" data-fc-proj title="全螢幕投影文字雲">📺 投影</button>
        <button type="button" class="live-btn live-btn--outline live-btn--sm" data-fc-hide title="隱藏獨立文字雲視窗">👁️ 隱藏</button>
      </div>
    </header>

    <div class="live-fc-meta">
      <span class="live-eyebrow" data-fc-state>⚪ 待命中</span>
      <p class="live-fc-question" data-fc-question>尚未指定文字雲題目</p>
    </div>
    <div class="live-fc-canvas" data-fc-canvas></div>
    <div class="live-fc-foot">
      <button type="button" class="live-btn live-btn--outline live-btn--sm" data-fc-toggle-collect disabled>
        ⏹ 結束收集
      </button>
    </div>
  `;
  document.body.appendChild(cloudDockEl);
  makeDraggable(cloudDockEl, cloudDockEl.querySelector('[data-dock-drag]'));

  /* --------------------------------------------------------------------------
   * 3. 單題提問大字投影 Dialog
   * ------------------------------------------------------------------------ */
  const qaProjDialog = document.createElement('dialog');
  qaProjDialog.className = 'live-proj-dialog live-proj-dialog--qa';
  qaProjDialog.setAttribute('closedby', 'any');
  qaProjDialog.setAttribute('aria-labelledby', 'live-qa-proj-title');
  qaProjDialog.innerHTML = `
    <div class="live-proj-inner">
      <header class="live-proj-head">
        <div>
          <span class="live-eyebrow" data-qa-proj-tag>🙋 學員匿名提問</span>
          <h2 id="live-qa-proj-title" class="live-proj-title">現場問題與講解</h2>
        </div>
        <div class="live-proj-head-right">
          <button type="button" class="live-btn live-btn--primary" data-qa-proj-mark>✓ 標記已回答</button>
          <button type="button" class="live-btn live-btn--outline" data-dialog-close>✕ 關閉（ESC）</button>
        </div>
      </header>
      <div class="live-qa-proj-stage">
        <blockquote class="live-qa-proj-quote" data-qa-proj-text></blockquote>
      </div>
    </div>
  `;
  document.body.appendChild(qaProjDialog);
  setupLightDismissDialog(qaProjDialog);

  let projectedQId = null;

  const qaUnreadPillEl = qaDockEl.querySelector('[data-qa-unread-pill]');
  const qaListEl = qaDockEl.querySelector('[data-qa-list]');
  const fcCountEl = cloudDockEl.querySelector('[data-fc-count]');
  const fcStateEl = cloudDockEl.querySelector('[data-fc-state]');
  const fcQuestionEl = cloudDockEl.querySelector('[data-fc-question]');
  const fcCanvasEl = cloudDockEl.querySelector('[data-fc-canvas]');
  const fcToggleCollectBtn = cloudDockEl.querySelector('[data-fc-toggle-collect]');

  const qaProjTagEl = qaProjDialog.querySelector('[data-qa-proj-tag]');
  const qaProjTextEl = qaProjDialog.querySelector('[data-qa-proj-text]');
  const qaProjMarkBtn = qaProjDialog.querySelector('[data-qa-proj-mark]');

  function notifyVisibility() {
    onVisibilityChange?.({ qaVisible, cloudVisible });
  }

  function renderQaQueue() {
    const unansweredCount = questions.filter((q) => !answeredMap[q.id]).length;
    const answeredCount = questions.length - unansweredCount;

    if (qaUnreadPillEl) {
      qaUnreadPillEl.textContent = `待答 ${unansweredCount}`;
    }
    const fUn = qaDockEl.querySelector('[data-qa-filter="unanswered"]');
    const fAn = qaDockEl.querySelector('[data-qa-filter="answered"]');
    const fAl = qaDockEl.querySelector('[data-qa-filter="all"]');
    if (fUn) fUn.textContent = `待回答 (${unansweredCount})`;
    if (fAn) fAn.textContent = `已回答 (${answeredCount})`;
    if (fAl) fAl.textContent = `全部 (${questions.length})`;

    const visibleList = questions.filter((q) => {
      const done = Boolean(answeredMap[q.id]);
      if (qaFilter === 'unanswered') return !done;
      if (qaFilter === 'answered') return done;
      return true;
    });

    if (!qaListEl) return;
    if (visibleList.length === 0) {
      qaListEl.innerHTML = `
        <div class="live-qa-empty">
          ${
            questions.length === 0
              ? '目前尚無學員提問；學員可隨時透過右下角「🙋 匿名提問」發問，不打斷上課節奏。'
              : qaFilter === 'unanswered'
                ? '🎉 所有提問皆已回答完畢！'
                : '此分類目前沒有問題。'
          }
        </div>
      `;
      return;
    }

    qaListEl.innerHTML = visibleList
      .map((q) => {
        const done = Boolean(answeredMap[q.id]);
        return `
          <article class="live-qa-item${done ? ' is-answered' : ''}" data-qid="${escapeHtml(q.id)}">
            <div class="live-qa-item-meta">
              <span class="live-qa-tag-badge">${escapeHtml(q.tag)}</span>
              <span class="live-qa-time">${escapeHtml(formatShortTime(q.at))}</span>
            </div>
            <p class="live-qa-item-text">${escapeHtml(q.text)}</p>
            <div class="live-qa-item-actions">
              <button type="button" class="live-btn live-btn--sm ${done ? 'live-btn--outline' : 'live-btn--primary'}" data-qa-toggle-ans="${escapeHtml(q.id)}">
                ${done ? '↩ 改回待回答' : '✓ 已回答'}
              </button>
              <button type="button" class="live-btn live-btn--outline live-btn--sm" data-qa-proj="${escapeHtml(q.id)}">
                📺 投影
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    if (projectedQId && qaProjDialog.open && qaProjMarkBtn) {
      const done = Boolean(answeredMap[projectedQId]);
      qaProjMarkBtn.textContent = done ? '↩ 改回待回答' : '✓ 標記已回答';
    }
  }

  function renderFloatingCloud() {
    const isOpen = Boolean(cloudMeta?.open && cloudMeta?.id && cloudMeta.id !== 'init');
    if (fcCountEl) fcCountEl.textContent = `${cloudAnswers.length} 則`;
    if (fcStateEl) {
      fcStateEl.textContent = isOpen ? '🟢 即時收集中' : '⚪ 已結束／待命中';
    }
    if (fcQuestionEl) {
      fcQuestionEl.textContent = cloudMeta?.question || '尚未開啟文字雲題目（可於工具箱「📡 互動」開啟）';
    }
    if (fcToggleCollectBtn) {
      fcToggleCollectBtn.disabled = !isOpen;
    }
    if (fcCanvasEl) {
      renderWordCloud(fcCanvasEl, cloudAnswers, {
        width: 440,
        height: 260,
        emptyText: isOpen ? '等待學員送出關鍵詞……' : '開啟題目後，學員作答將即時浮現於此',
      });
    }
  }

  /* --------------------------------------------------------------------------
   * 事件綁定
   * ------------------------------------------------------------------------ */
  qaDockEl.querySelectorAll('[data-qa-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      qaFilter = btn.getAttribute('data-qa-filter') || 'unanswered';
      qaDockEl.querySelectorAll('[data-qa-filter]').forEach((chip) => {
        chip.classList.toggle('is-selected', chip === btn);
      });
      renderQaQueue();
    });
  });

  qaListEl?.addEventListener('click', async (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const toggleBtn = target.closest('[data-qa-toggle-ans]');
    if (toggleBtn) {
      const qid = toggleBtn.getAttribute('data-qa-toggle-ans');
      if (qid) {
        await session.setQuestionAnswered(qid, !answeredMap[qid]).catch(() => {});
      }
      return;
    }
    const projBtn = target.closest('[data-qa-proj]');
    if (projBtn) {
      const qid = projBtn.getAttribute('data-qa-proj');
      const found = questions.find((q) => q.id === qid);
      if (found) {
        projectedQId = found.id;
        if (qaProjTagEl) qaProjTagEl.textContent = `🙋 匿名提問｜${found.tag}`;
        if (qaProjTextEl) qaProjTextEl.textContent = found.text;
        if (qaProjMarkBtn) {
          qaProjMarkBtn.textContent = answeredMap[found.id] ? '↩ 改回待回答' : '✓ 標記已回答';
        }
        if (!qaProjDialog.open && typeof qaProjDialog.showModal === 'function') {
          qaProjDialog.showModal();
        }
      }
    }
  });

  qaProjMarkBtn?.addEventListener('click', async () => {
    if (!projectedQId) return;
    await session.setQuestionAnswered(projectedQId, !answeredMap[projectedQId]).catch(() => {});
  });

  qaDockEl.querySelector('[data-qa-hide]')?.addEventListener('click', () => {
    setQaVisible(false);
  });

  qaDockEl.querySelector('[data-qa-export]')?.addEventListener('click', () => {
    if (questions.length === 0) return;
    const lines = [
      ['時間', '分類', '問題內容', '狀態'].map(escapeCsvCell).join(','),
      ...questions.map((q) =>
        [
          formatShortTime(q.at),
          q.tag,
          q.text,
          answeredMap[q.id] ? '已回答' : '待回答',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportPrefix}提問佇列_${session.roomCode || 'ROOM'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  cloudDockEl.querySelector('[data-fc-hide]')?.addEventListener('click', () => {
    setCloudVisible(false);
  });

  cloudDockEl.querySelector('[data-fc-proj]')?.addEventListener('click', () => {
    onOpenCloudProj?.();
  });

  fcToggleCollectBtn?.addEventListener('click', () => {
    session.closeCloud().catch(() => {});
  });

  function setQaVisible(next) {
    qaVisible = Boolean(next);
    qaDockEl.hidden = !qaVisible;
    notifyVisibility();
  }

  function setCloudVisible(next) {
    cloudVisible = Boolean(next);
    cloudDockEl.hidden = !cloudVisible;
    if (cloudVisible) renderFloatingCloud();
    notifyVisibility();
  }

  return {
    setQuestions(next) {
      questions = Array.isArray(next) ? next : [];
      renderQaQueue();
    },
    setAnswered(next) {
      answeredMap = next && typeof next === 'object' ? next : {};
      renderQaQueue();
    },
    setCloud(nextCloud, nextAnswers) {
      if (nextCloud) cloudMeta = nextCloud;
      if (Array.isArray(nextAnswers)) cloudAnswers = nextAnswers;
      renderFloatingCloud();
    },
    setQaVisible,
    setCloudVisible,
    toggleQa: () => setQaVisible(!qaVisible),
    toggleCloud: () => setCloudVisible(!cloudVisible),
    getState: () => ({
      qaVisible,
      cloudVisible,
      unansweredCount: questions.filter((q) => !answeredMap[q.id]).length,
      totalQuestions: questions.length,
    }),
    dispose() {
      qaDockEl.remove();
      cloudDockEl.remove();
      qaProjDialog.remove();
    },
  };
}
