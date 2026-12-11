/**
 * app.js — 民眾急救宣導教學網 主控台（Phase 2 升級版）
 * 負責：
 * 1. 安全載入 data/source-facts.json 與 data/media-manifest.json（失敗時優雅降級為 null）
 * 2. 建立契約 context 物件並提供共用教具與無障礙輔助函式
 * 3. 初始化導覽列、字體縮放、簡報投影模式、節拍器、講師簡介與講師課程後台（含 ?course= 解析）
 * 4. 依序以 try/catch 安全載入並掛載所有教材單元與推廣回饋模組，掛載後同步後台遮蔽與簡報列表
 */

import {
  escapeHtml,
  initAccessibleTabs,
  setupLightDismissDialog
} from './utils/dom.js';
import { mountMetronome } from './components/metronome.js';
import { createVideoPlayer } from './components/videoPlayer.js';
import { initPresentationMode } from './components/presentationMode.js';
import { initAdminBackend } from './components/adminBackend.js';
import { initInstructorToolbox } from './components/instructorToolbox.js';
import { mountInstructorModule } from './modules/instructorModule.js';

/**
 * 安全讀取 JSON 檔案，若 404、網路異常或格式錯誤則回傳 null
 * @param {string} url
 * @returns {Promise<Record<string, unknown> | null>}
 */
async function fetchJsonSafe(url) {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

/**
 * 初始化響應式行動導覽列與目前章節指示（aria-current="location"）
 */
function initNavigation() {
  const navBar = document.getElementById('primary-nav-bar');
  const toggleBtn = document.getElementById('btn-mobile-nav');
  const navLinks = Array.from(document.querySelectorAll('.site-nav-link[href^="#"]'));

  if (toggleBtn && navBar) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navBar.getAttribute('data-mobile-open') === 'true';
      const nextState = !isOpen;
      navBar.setAttribute('data-mobile-open', String(nextState));
      toggleBtn.setAttribute('aria-expanded', String(nextState));
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        navBar.setAttribute('data-mobile-open', 'false');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });

    navBar.querySelectorAll('.mobile-drawer-tools button').forEach((btn) => {
      btn.addEventListener('click', () => {
        navBar.setAttribute('data-mobile-open', 'false');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (navLinks.length === 0) return;

  const setActiveNav = (sectionId) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${sectionId}`;
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
        link.classList.add('is-active');
      } else {
        link.removeAttribute('aria-current');
        link.classList.remove('is-active');
      }
    });
  };

  // 使用 IntersectionObserver 追蹤目前閱讀章節
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting && !entry.target.classList.contains('is-hidden-by-admin'))
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0 && visible[0].target.id) {
          setActiveNav(visible[0].target.id);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: [0.05, 0.25, 0.5]
      }
    );

    observedSections.forEach((sec) => observer.observe(sec));
  }
}

/**
 * 初始化共用圖片放大檢視燈箱（<dialog closedby="any">）
 * 任何模組只需在圖片或按鈕加上 data-lightbox-src 與 data-lightbox-caption 即可自動支援放大
 */
function initImageLightbox() {
  const dialogEl = document.getElementById('image-lightbox-dialog');
  const imgEl = document.getElementById('image-lightbox-img');
  const captionEl = document.getElementById('image-lightbox-caption');
  const titleEl = document.getElementById('image-lightbox-title');

  if (!(dialogEl instanceof HTMLDialogElement)) {
    return () => {};
  }

  setupLightDismissDialog(dialogEl);

  const openLightbox = ({ src, alt = '', caption = '', title = '教材圖解放大檢視' } = {}) => {
    if (!src || !imgEl) return;
    imgEl.src = src;
    imgEl.alt = alt || caption || title;
    if (titleEl) titleEl.textContent = title;
    if (captionEl) captionEl.textContent = caption || alt || '';
    if (!dialogEl.open) {
      dialogEl.showModal();
    }
  };

  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-lightbox-src]')
      : null;
    if (!trigger) return;

    const src = trigger.getAttribute('data-lightbox-src');
    const alt = trigger.getAttribute('data-lightbox-alt') || trigger.getAttribute('alt') || '';
    const caption = trigger.getAttribute('data-lightbox-caption') || alt;
    const title = trigger.getAttribute('data-lightbox-title') || '教材圖解放大檢視';
    if (src) {
      event.preventDefault();
      openLightbox({ src, alt, caption, title });
    }
  });

  return openLightbox;
}

/**
 * 初始化快速開啟節拍器彈跳視窗（讓講師在任何單元或簡報投影中一鍵啟動 110 BPM）
 */
function initQuickMetronomeDialog() {
  const dialogEl = document.getElementById('metronome-dialog');
  const mountEl = document.getElementById('metronome-dialog-mount');
  const headerBtn = document.getElementById('btn-open-metronome');

  if (!(dialogEl instanceof HTMLDialogElement) || !(mountEl instanceof HTMLElement)) {
    return;
  }

  setupLightDismissDialog(dialogEl);

  let dialogMetronomeController = null;

  const openDialog = () => {
    if (!dialogMetronomeController) {
      dialogMetronomeController = mountMetronome(mountEl, { defaultBpm: 110, compact: true });
    }
    if (!dialogEl.open) {
      dialogEl.showModal();
    }
  };

  // 視窗關閉時自動停止彈窗內節拍器，避免背景誤播
  dialogEl.addEventListener('close', () => {
    if (dialogMetronomeController && typeof dialogMetronomeController.stop === 'function') {
      dialogMetronomeController.stop();
    }
  });

  if (headerBtn) {
    headerBtn.addEventListener('click', openDialog);
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-action="open-metronome"]')
      : null;
    if (trigger) {
      event.preventDefault();
      openDialog();
    }
  });
}

/**
 * 動態載入並安全掛載各教學與推廣模組（單一模組尚未就緒或發生例外不影響其餘區塊）
 * @param {Array<{ id: string, label: string, modulePath: string, exportName: string }>} registry
 * @param {object} context
 */
async function mountFeatureModules(registry, context) {
  for (const item of registry) {
    const containerEl = document.getElementById(item.id);
    if (!containerEl) continue;

    try {
      const mod = await import(item.modulePath);
      const mountFn = mod?.[item.exportName];

      if (typeof mountFn !== 'function') {
        throw new Error(`模組 ${item.modulePath} 未導出函式 ${item.exportName}`);
      }

      await mountFn(containerEl, context);

      // 替模組內部可能新增的 <dialog> 補上 light-dismiss 支援
      containerEl.querySelectorAll('dialog').forEach((dlg) => {
        setupLightDismissDialog(dlg);
      });
    } catch (error) {
      console.warn(`[FirstAid] 模組「${item.label}」載入或掛載失敗：`, error);
      containerEl.innerHTML = `
        <div class="callout callout--warning" role="status">
          <h3 style="margin-bottom: 0.35rem;">${escapeHtml(item.label)}</h3>
          <p style="margin: 0;">
            此模組目前尚未完成載入或發生暫時性錯誤，請重新整理頁面再試；不影響其餘急救單元與 110 BPM 節拍器使用。
          </p>
        </div>
      `;
    }
  }
}

/**
 * 應用程式主初始化流程
 */
async function bootstrap() {
  // 1. 初始化頂部導覽列、列印按鈕、共用 Dialog 與簡報投影模式
  initNavigation();
  const openLightbox = initImageLightbox();
  initQuickMetronomeDialog();

  const printBtn = document.getElementById('btn-print-page');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  // 全域綁定現有 <dialog> 的 light-dismiss fallback
  document.querySelectorAll('dialog').forEach((dlg) => {
    setupLightDismissDialog(dlg);
  });

  // 初始化課堂簡報投影模式與字體縮放（A- / A+）
  let presentationController = null;
  try {
    presentationController = initPresentationMode();
  } catch (error) {
    console.warn('[FirstAid] 簡報模式初始化失敗：', error);
  }

  // 初始化講師課程後台（優先解析 ?course= 網址參數，立即套用課綱遮蔽與講師簡介覆寫）
  let adminController = null;
  try {
    adminController = initAdminBackend({
      presentation: presentationController,
      setupLightDismissDialog,
      initAccessibleTabs,
      escapeHtml
    });
  } catch (error) {
    console.warn('[FirstAid] 課程後台初始化失敗：', error);
  }

  // 初始化講師工具箱（畫筆／不重複抽籤／倒數計時／即時互動，PIN 保護）
  try {
    initInstructorToolbox({
      presentation: presentationController,
      setupLightDismissDialog,
      initAccessibleTabs,
      escapeHtml
    });
  } catch (error) {
    console.warn('[FirstAid] 講師工具箱初始化失敗：', error);
  }

  // 掛載授課講師簡介專區
  try {
    const instructorEl = document.getElementById('mount-instructor');
    if (instructorEl) {
      mountInstructorModule(instructorEl, { escapeHtml });
    }
  } catch (error) {
    console.warn('[FirstAid] 講師簡介掛載失敗：', error);
  }

  // 掛載頁面常駐節拍器
  try {
    const inlineMetronomeEl = document.getElementById('mount-metronome');
    if (inlineMetronomeEl) {
      mountMetronome(inlineMetronomeEl, { defaultBpm: 110 });
    }
  } catch (error) {
    console.warn('[FirstAid] 節拍器掛載失敗：', error);
  }

  // 2. 平行安全載入教材考據資料與媒體清單（檔案不存在時降級為 null）
  const [facts, mediaManifest] = await Promise.all([
    fetchJsonSafe('data/source-facts.json'),
    fetchJsonSafe('data/media-manifest.json')
  ]);

  // 3. 建立契約 context 物件
  const context = {
    facts,
    mediaManifest,
    createVideoPlayer,
    initAccessibleTabs,
    setupLightDismissDialog,
    escapeHtml,
    openLightbox,
    presentation: presentationController,
    admin: adminController
  };

  // 4. 依序安全掛載 Pane 3 與 Pane 4 模組
  const moduleRegistry = [
    {
      id: 'mount-cpr',
      label: '單元一：心肺復甦術（CPR + AED）',
      modulePath: './modules/cprModule.js',
      exportName: 'mountCprModule'
    },
    {
      id: 'mount-choking',
      label: '單元二：異物哽塞排除法（哈姆立克）',
      modulePath: './modules/chokingModule.js',
      exportName: 'mountChokingModule'
    },
    {
      id: 'mount-bleeding',
      label: '單元三：止血與包紮',
      modulePath: './modules/bleedingModule.js',
      exportName: 'mountBleedingModule'
    },
    {
      id: 'mount-quiz',
      label: '隨堂演練：急救情境小測驗',
      modulePath: './modules/quizModule.js',
      exportName: 'mountQuizModule'
    },
    {
      id: 'mount-pioneer-app',
      label: '全民守護：急救先鋒 App',
      modulePath: './modules/pioneerAppModule.js',
      exportName: 'mountPioneerAppModule'
    },
    {
      id: 'mount-feedback',
      label: '課後回饋留言板',
      modulePath: './modules/feedbackModule.js',
      exportName: 'mountFeedbackModule'
    }
  ];

  await mountFeatureModules(moduleRegistry, context);

  // 5. 所有模組掛載完成後，重新掃描子投影片 data-slide-id、套用遮蔽設定並刷新簡報投影片清單
  try {
    adminController?.refreshRegistry?.();
    presentationController?.refresh?.();

    // 支援網址參數 ?present=1（選配 &slide=頁碼）直接開啟 16:9 課堂簡報投影模式
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('present') === '1' && presentationController?.enter) {
      const startSlide = Number(urlParams.get('slide') || 0);
      presentationController.enter(Number.isFinite(startSlide) ? Math.max(0, startSlide) : 0);
    }

    // 契約 §4：動態載入學員端即時跟隨與匿名文字雲模組（未帶 ?room= 時零效能負擔）
    import('./live/liveStudent.js').then((m) => m.initLiveStudent({ presentation: presentationController })).catch(() => {});
  } catch (error) {
    console.warn('[FirstAid] 模組後台遮蔽與簡報同步失敗：', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
