/**
 * dom.js — 通用 DOM 與無障礙輔助工具模組
 * 導出：setupLightDismissDialog、initAccessibleTabs、escapeHtml
 */

const boundDialogs = new WeakSet();
const boundTablists = new WeakSet();

/**
 * 嚴格跳脫 HTML 特殊字元，防止 XSS 注入
 * @param {unknown} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('`', '&#96;');
}

/**
 * 替原生 <dialog> 設定輕點背景關閉（light-dismiss）：
 * 1. 優先套用現代標準 closedby="any" 屬性
 * 2. 提供 Safari 與尚未支援 closedby 瀏覽器的 backdrop 點擊關閉 fallback
 * 3. 自動支援內部 [data-dialog-close] 關閉按鈕
 *
 * @param {HTMLDialogElement | null} dialogEl
 * @returns {HTMLDialogElement | null}
 */
export function setupLightDismissDialog(dialogEl) {
  if (!(dialogEl instanceof HTMLDialogElement)) {
    return null;
  }

  // 現代標準屬性（Chrome/Edge 等原生支援點擊 backdrop 與 Esc 關閉）
  if (!dialogEl.hasAttribute('closedby')) {
    dialogEl.setAttribute('closedby', 'any');
  }

  if (boundDialogs.has(dialogEl)) {
    return dialogEl;
  }
  boundDialogs.add(dialogEl);

  // 判斷瀏覽器是否原生支援 HTMLDialogElement.prototype.closedBy
  const supportsNativeClosedBy = 'closedBy' in HTMLDialogElement.prototype;

  // 綁定內部關閉按鈕（[data-dialog-close]）
  dialogEl.addEventListener('click', (event) => {
    const closeBtn = event.target instanceof Element
      ? event.target.closest('[data-dialog-close]')
      : null;

    if (closeBtn && dialogEl.contains(closeBtn)) {
      event.preventDefault();
      if (dialogEl.open) {
        dialogEl.close('button');
      }
      return;
    }

    // Safari / 舊版瀏覽器 backdrop 點擊 light-dismiss fallback
    if (supportsNativeClosedBy || !dialogEl.open) {
      return;
    }

    // 排除鍵盤觸發的模擬 click（座標通常為 0,0）
    if (event.clientX === 0 && event.clientY === 0) {
      return;
    }

    if (event.target === dialogEl) {
      const rect = dialogEl.getBoundingClientRect();
      const clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;

      if (clickedOutside) {
        dialogEl.close('backdrop');
      }
    }
  });

  return dialogEl;
}

/**
 * 初始化單一 tablist 與對應 tabpanel 群組
 * @param {HTMLElement} tablist
 * @param {ParentNode} searchScope
 */
function setupSingleTablist(tablist, searchScope) {
  const tabs = Array.from(tablist.querySelectorAll(':scope > [role="tab"], [role="tab"]'))
    .filter((tab) => tab.closest('[role="tablist"]') === tablist);

  if (tabs.length === 0) {
    return null;
  }

  // 依據 aria-controls 查找對應 panel（確保同一組 tab 不誤選其他區）
  const panels = tabs.map((tab) => {
    const panelId = tab.getAttribute('aria-controls');
    if (panelId) {
      return (
        searchScope.querySelector(`#${CSS.escape(panelId)}`) ||
        document.getElementById(panelId)
      );
    }
    return null;
  });

  let activeIndex = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  if (activeIndex < 0) activeIndex = 0;

  /**
   * 切換至指定索引或 tab 元素
   * @param {number | HTMLElement} target
   * @param {{ focus?: boolean, silent?: boolean }} [opts]
   */
  function activateTab(target, opts = {}) {
    const { focus = false, silent = false } = opts;
    const nextIndex = typeof target === 'number'
      ? ((target % tabs.length) + tabs.length) % tabs.length
      : tabs.indexOf(target);

    if (nextIndex < 0 || nextIndex >= tabs.length) return;

    activeIndex = nextIndex;

    tabs.forEach((tab, idx) => {
      const isSelected = idx === activeIndex;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.setAttribute('tabindex', isSelected ? '0' : '-1');

      const panel = panels[idx];
      if (panel) {
        if (isSelected) {
          panel.removeAttribute('hidden');
        } else {
          // 使用 hidden="until-found" 讓瀏覽器 Ctrl+F 頁內搜尋仍可找到隱藏分頁內容
          panel.setAttribute('hidden', 'until-found');
        }
      }
    });

    if (focus) {
      tabs[activeIndex].focus();
    }

    if (!silent) {
      tablist.dispatchEvent(
        new CustomEvent('tabs:change', {
          bubbles: true,
          detail: {
            index: activeIndex,
            tab: tabs[activeIndex],
            panel: panels[activeIndex] || null
          }
        })
      );
    }
  }

  // 避免重複綁定事件監聽
  if (!boundTablists.has(tablist)) {
    boundTablists.add(tablist);

    // 點擊切換
    tablist.addEventListener('click', (event) => {
      const tab = event.target instanceof Element
        ? event.target.closest('[role="tab"]')
        : null;
      if (!tab || !tabs.includes(tab)) return;
      event.preventDefault();
      activateTab(tab, { focus: false });
    });

    // WAI-ARIA 鍵盤操作（左右/上下/Home/End）
    tablist.addEventListener('keydown', (event) => {
      const tab = event.target instanceof Element
        ? event.target.closest('[role="tab"]')
        : null;
      if (!tab || !tabs.includes(tab)) return;

      const currentIdx = tabs.indexOf(tab);
      const isVertical = tablist.getAttribute('aria-orientation') === 'vertical';

      switch (event.key) {
        case 'ArrowRight':
          if (!isVertical) {
            event.preventDefault();
            activateTab(currentIdx + 1, { focus: true });
          }
          break;
        case 'ArrowLeft':
          if (!isVertical) {
            event.preventDefault();
            activateTab(currentIdx - 1, { focus: true });
          }
          break;
        case 'ArrowDown':
          if (isVertical) {
            event.preventDefault();
            activateTab(currentIdx + 1, { focus: true });
          }
          break;
        case 'ArrowUp':
          if (isVertical) {
            event.preventDefault();
            activateTab(currentIdx - 1, { focus: true });
          }
          break;
        case 'Home':
          event.preventDefault();
          activateTab(0, { focus: true });
          break;
        case 'End':
          event.preventDefault();
          activateTab(tabs.length - 1, { focus: true });
          break;
        default:
          break;
      }
    });

    // 支援瀏覽器 Ctrl+F 搜尋自動展開隱藏面板（beforematch 事件）
    panels.forEach((panel, idx) => {
      if (!panel) return;
      panel.addEventListener('beforematch', () => {
        activateTab(idx, { focus: false });
      });
    });
  }

  // 初始化狀態（靜默套用）
  activateTab(activeIndex, { focus: false, silent: true });

  return {
    tablist,
    tabs,
    panels,
    activateTab,
    getActiveIndex: () => activeIndex
  };
}

/**
 * 初始化容器內所有無障礙分頁（支援單一 tablist 或多個獨立 tablist）
 * - 維護 aria-selected 與 roving tabindex
 * - 隱藏面板採用 hidden="until-found" 並監聽 beforematch
 * - 支援左右方向鍵、Home、End 切換
 *
 * @param {HTMLElement | Document | null} rootEl
 */
export function initAccessibleTabs(rootEl) {
  if (!rootEl) return null;

  const isTablistItself =
    rootEl instanceof HTMLElement && rootEl.getAttribute('role') === 'tablist';

  const tablists = isTablistItself
    ? [rootEl]
    : Array.from(rootEl.querySelectorAll('[role="tablist"]'));

  const searchScope = isTablistItself ? (rootEl.parentElement || document) : rootEl;
  const controllers = tablists
    .map((tl) => setupSingleTablist(tl, searchScope))
    .filter(Boolean);

  return controllers.length === 1 ? controllers[0] : controllers;
}
