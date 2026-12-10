/**
 * videoPlayer.js — 官方 YouTube（youtube-nocookie.com）與本機離線影片無障礙雙來源播放器
 * 導出：createVideoPlayer(options)
 */

import { escapeHtml, initAccessibleTabs } from '../utils/dom.js';

let playerCounter = 0;

/**
 * 驗證是否為安全網址（禁止 javascript: 等協議）
 * @param {string} url
 * @returns {string}
 */
function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|assets\/)/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

/**
 * 從 YouTube URL 或 ID 解析 11 碼影片 ID
 * @param {string} [youtubeId]
 * @param {string} [youtubeUrl]
 * @returns {string}
 */
function extractYouTubeId(youtubeId, youtubeUrl) {
  if (youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(youtubeId.trim())) {
    return youtubeId.trim();
  }
  if (!youtubeUrl || typeof youtubeUrl !== 'string') {
    return '';
  }

  const trimmed = youtubeUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : '';
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const match = parsed.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * 建立支援官方 YouTube（youtube-nocookie.com）與本機影片切換的無障礙播放器
 *
 * @param {object} options
 * @param {string} [options.id] 自訂元件前綴
 * @param {string} [options.title] 播放器標題
 * @param {string} [options.description] 簡短說明
 * @param {string} [options.youtubeId] YouTube 影片 ID
 * @param {string} [options.youtubeUrl] YouTube 完整網址（或備援開啟連結）
 * @param {string} [options.youtubeSource] 影片出處單位標註（如「內政部消防署官方頻道」）
 * @param {string} [options.youtubeLabel] YouTube 分頁標籤文字
 * @param {string} [options.localSrc] 本機離線影片相對路徑（例如 assets/video/heimlich-local.mp4）
 * @param {string} [options.localFallbackSrc] 本機第二備援路徑
 * @param {string} [options.localLabel] 本機影片分頁標籤文字
 * @param {string} [options.poster] 本機影片預覽封面圖
 * @param {'youtube' | 'local'} [options.defaultSource] 預設開啟的分頁
 * @param {HTMLElement} [options.container] 若傳入容器則一併自動掛載
 * @returns {HTMLElement}
 */
export function createVideoPlayer(options = {}) {
  playerCounter += 1;
  const uid = escapeHtml(options.id || `video-player-${playerCounter}`);

  const title = options.title || '急救教學示範影片';
  const description = options.description || '';
  const youtubeSource = options.youtubeSource || '官方急救教學影音';
  const youtubeLabel = options.youtubeLabel || '官方 YouTube 影片';
  const localLabel = options.localLabel || '本機離線影片';

  const ytId = extractYouTubeId(options.youtubeId, options.youtubeUrl);
  const safeYtDirectUrl =
    sanitizeUrl(options.youtubeUrl) ||
    (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '');
  const embedUrl = ytId
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0&modestbranding=1`
    : '';

  const safeLocalSrc = sanitizeUrl(options.localSrc || '');
  const safeLocalFallbackSrc = sanitizeUrl(options.localFallbackSrc || '');
  const safePoster = sanitizeUrl(options.poster || '');

  const hasYouTube = Boolean(embedUrl || safeYtDirectUrl);
  const hasLocal = Boolean(safeLocalSrc || safeLocalFallbackSrc);

  // 預設分頁決定：若指定 local 且有本機來源則先開 local，否則優先官方 YouTube
  let defaultTab = 'youtube';
  if (options.defaultSource === 'local' && hasLocal) {
    defaultTab = 'local';
  } else if (!hasYouTube && hasLocal) {
    defaultTab = 'local';
  }

  const ytTabId = `${uid}-tab-yt`;
  const ytPanelId = `${uid}-panel-yt`;
  const localTabId = `${uid}-tab-local`;
  const localPanelId = `${uid}-panel-local`;

  const wrapper = document.createElement('div');
  wrapper.className = 'video-player accessible-tabs';
  wrapper.setAttribute('data-video-player', uid);

  const ytPanelHtml = embedUrl
    ? `
      <div class="video-frame-wrap">
        <iframe
          src="${escapeHtml(embedUrl)}"
          title="${escapeHtml(title)}（YouTube 教學影片）"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
        ></iframe>
      </div>
      <div class="video-toolbar">
        <span class="video-source-meta">來源：${escapeHtml(youtubeSource)}（內嵌播放＋官方直連雙保障）</span>
        ${safeYtDirectUrl ? `
          <a
            class="video-yt-direct-btn"
            href="${escapeHtml(safeYtDirectUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span aria-hidden="true">↗</span>
            <span>在 YouTube 開啟官方影片</span>
          </a>
        ` : ''}
      </div>
    `
    : safeYtDirectUrl
      ? `
        <div class="video-frame-wrap">
          <div class="video-youtube-placeholder">
            <p style="margin: 0; font-weight: 800; font-size: var(--text-lg);">官方教學影片連結</p>
            <p style="margin: 0; color: #D7E3F4; max-width: 44ch;">
              此來源為官方播放清單或外部教學頁面，請點擊下方按鈕開啟 YouTube 檢視完整內容。
            </p>
            <a
              class="video-yt-direct-btn"
              href="${escapeHtml(safeYtDirectUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span aria-hidden="true">↗</span>
              <span>在 YouTube 開啟官方影片</span>
            </a>
          </div>
        </div>
        <div class="video-toolbar">
          <span class="video-source-meta">來源：${escapeHtml(youtubeSource)}</span>
          <a
            class="video-yt-direct-btn"
            href="${escapeHtml(safeYtDirectUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span aria-hidden="true">↗</span>
            <span>在 YouTube 開啟官方影片</span>
          </a>
        </div>
      `
      : `
        <div class="video-offline-notice" role="status">
          <h4>尚未設定官方 YouTube 影片網址</h4>
          <p style="margin: 0;">目前此單元僅提供本機教材或尚待補入官方影音連結，建議切換至「${escapeHtml(localLabel)}」分頁觀看。</p>
        </div>
      `;

  const localSourcesHtml = [safeLocalSrc, safeLocalFallbackSrc]
    .filter(Boolean)
    .map((src) => `<source src="${escapeHtml(src)}" type="video/mp4">`)
    .join('');

  const localPanelHtml = hasLocal
    ? `
      <div class="video-frame-wrap" data-role="local-video-wrap">
        <video
          controls
          playsinline
          preload="metadata"
          ${safePoster ? `poster="${escapeHtml(safePoster)}"` : ''}
          aria-label="${escapeHtml(title)}（本機離線影片）"
          data-role="local-video"
        >
          ${localSourcesHtml}
          您的瀏覽器不支援內建 MP4 影片播放，請改用官方 YouTube 分頁觀看。
        </video>
      </div>

      <div class="video-offline-notice" data-role="local-error-notice" role="alert" hidden>
        <h4>找不到本機離線影片檔（線上部署環境提示）</h4>
        <p style="margin: 0;">
          本網站部署至線上靜態託管（如 GitHub Pages、Vercel、Cloudflare Pages）時，為避免超過檔案大小限制，通常不包含大型 MP4 檔案（<code>${escapeHtml(safeLocalSrc || safeLocalFallbackSrc)}</code>）。
          請點擊下方按鈕切換至官方 YouTube 影片觀看，或於本機教材資料夾啟動離線伺服器進行課堂投影。
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
          ${hasYouTube ? `<button type="button" class="btn btn-primary btn-sm" data-role="switch-to-youtube">切換至「${escapeHtml(youtubeLabel)}」</button>` : ''}
          ${safeYtDirectUrl ? `
            <a
              class="video-yt-direct-btn"
              href="${escapeHtml(safeYtDirectUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span aria-hidden="true">↗</span>
              <span>在 YouTube 開啟官方影片</span>
            </a>
          ` : ''}
        </div>
      </div>

      <div class="video-toolbar">
        <span class="video-source-meta">本機離線檔案：<code>${escapeHtml(safeLocalSrc || safeLocalFallbackSrc)}</code>（適合無網路教室投影）</span>
        ${safeYtDirectUrl ? `
          <a
            class="video-yt-direct-btn"
            href="${escapeHtml(safeYtDirectUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span aria-hidden="true">↗</span>
            <span>在 YouTube 開啟官方影片</span>
          </a>
        ` : ''}
      </div>
    `
    : `
      <div class="video-offline-notice" role="status">
        <h4>此單元未配置本機 MP4 離線影片</h4>
        <p style="margin: 0;">本單元以官方線上影音教學為主，請使用「${escapeHtml(youtubeLabel)}」分頁觀看，或另開 YouTube 視窗播放。</p>
        ${hasYouTube ? `<button type="button" class="btn btn-primary btn-sm" data-role="switch-to-youtube">切換至「${escapeHtml(youtubeLabel)}」</button>` : ''}
      </div>
    `;

  wrapper.innerHTML = `
    <div class="video-player-header">
      <div>
        <h4 class="video-player-title">${escapeHtml(title)}</h4>
        ${description ? `<p class="video-player-desc">${escapeHtml(description)}</p>` : ''}
      </div>
      <span class="badge badge-secondary">影音雙來源切換</span>
    </div>

    <div role="tablist" aria-label="${escapeHtml(title)} 影片來源切換">
      <button
        type="button"
        role="tab"
        id="${ytTabId}"
        aria-controls="${ytPanelId}"
        aria-selected="${defaultTab === 'youtube'}"
      >
        <span aria-hidden="true">▶</span>
        <span>${escapeHtml(youtubeLabel)}</span>
      </button>
      <button
        type="button"
        role="tab"
        id="${localTabId}"
        aria-controls="${localPanelId}"
        aria-selected="${defaultTab === 'local'}"
      >
        <span aria-hidden="true">💾</span>
        <span>${escapeHtml(localLabel)}</span>
      </button>
    </div>

    <div
      role="tabpanel"
      id="${ytPanelId}"
      aria-labelledby="${ytTabId}"
      ${defaultTab === 'youtube' ? '' : 'hidden="until-found"'}
    >
      ${ytPanelHtml}
    </div>

    <div
      role="tabpanel"
      id="${localPanelId}"
      aria-labelledby="${localTabId}"
      ${defaultTab === 'local' ? '' : 'hidden="until-found"'}
    >
      ${localPanelHtml}
    </div>
  `;

  // 初始化無障礙 tablist（支援 aria-selected、hidden="until-found"、beforematch 與方向鍵）
  const tabController = initAccessibleTabs(wrapper);

  // 處理本機影片缺失／載入失敗的友善降級提示
  const localVideoEl = wrapper.querySelector('[data-role="local-video"]');
  const localVideoWrap = wrapper.querySelector('[data-role="local-video-wrap"]');
  const localErrorNotice = wrapper.querySelector('[data-role="local-error-notice"]');

  if (localVideoEl && localErrorNotice) {
    const sources = Array.from(localVideoEl.querySelectorAll('source'));
    let failedSources = 0;

    const showOfflineFallback = () => {
      if (localVideoWrap) {
        localVideoWrap.hidden = true;
      }
      localErrorNotice.hidden = false;
    };

    if (sources.length > 0) {
      sources.forEach((sourceEl) => {
        sourceEl.addEventListener('error', () => {
          failedSources += 1;
          if (failedSources >= sources.length) {
            showOfflineFallback();
          }
        });
      });
    }

    localVideoEl.addEventListener('error', showOfflineFallback);
  }

  // 一鍵切回官方 YouTube 分頁按鈕
  wrapper.querySelectorAll('[data-role="switch-to-youtube"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (tabController && typeof tabController.activateTab === 'function') {
        tabController.activateTab(0, { focus: true });
      }
    });
  });

  // 切換分頁時自動暫停本機影片，避免背景持續播放聲音
  wrapper.addEventListener('tabs:change', (event) => {
    if (localVideoEl && !localVideoEl.paused && event.detail?.index !== 1) {
      localVideoEl.pause();
    }
  });

  if (options.container instanceof HTMLElement) {
    options.container.appendChild(wrapper);
  }

  return wrapper;
}
