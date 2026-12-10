/**
 * videoPlayer.js — 官方 YouTube（youtube-nocookie.com）與本機離線影片無障礙播放器
 * 導出：createVideoPlayer(options)
 *
 * QA 升級：
 * 1. !hasLocal 時不渲染「本機離線影片」空分頁與「影音雙來源切換」徽章
 * 2. 線上環境（非 localhost/127.0.0.1）不預載 <video preload="metadata">（零 404），
 *    改以輕量 HEAD 偵測確認不存在即隱藏本機分頁
 * 3. 友善提示全面採用一般民眾白話文案（不含工程部署名詞）
 * 4. 內嵌網址加上 enablejsapi=1 支援簡報換頁自動暫停
 */

import { escapeHtml, initAccessibleTabs } from '../utils/dom.js';

let playerCounter = 0;

/**
 * 判斷目前是否為本機離線教室伺服器環境
 * @returns {boolean}
 */
function isLocalHostname() {
  try {
    const host = window.location.hostname || '';
    const proto = window.location.protocol || '';
    return proto === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\]|)$/i.test(host);
  } catch {
    return false;
  }
}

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
 * 建立官方 YouTube（youtube-nocookie.com）與（選配）本機離線影片無障礙播放器
 *
 * @param {object} options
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
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0&modestbranding=1&enablejsapi=1`
    : '';

  const safeLocalSrc = sanitizeUrl(options.localSrc || '');
  const safeLocalFallbackSrc = sanitizeUrl(options.localFallbackSrc || '');
  const safePoster = sanitizeUrl(options.poster || '');

  const hasYouTube = Boolean(embedUrl || safeYtDirectUrl);
  const hasLocal = Boolean(safeLocalSrc || safeLocalFallbackSrc);
  const isLocalEnv = isLocalHostname();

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
            <p style="margin: 0; max-width: 44ch;">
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
          <p style="margin: 0;">目前此單元僅提供本機教材影片，請切換至「${escapeHtml(localLabel)}」觀看。</p>
        </div>
      `;

  const headerYoutubeBtnHtml = safeYtDirectUrl
    ? `
      <a
        class="video-yt-direct-btn video-yt-header-btn"
        style="display: none;"
        href="${escapeHtml(safeYtDirectUrl)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span aria-hidden="true">↗</span>
        <span>在 YouTube 開啟官方影片</span>
      </a>
    `
    : '';

  const wrapper = document.createElement('div');
  wrapper.className = 'video-player';
  wrapper.setAttribute('data-video-player', uid);

  // P0-3：當 !hasLocal 時不渲染「影音雙來源切換」徽章與空的「本機離線影片」分頁
  if (!hasLocal) {
    wrapper.innerHTML = `
      <div class="video-player-header">
        <div style="min-width: 0;">
          <h4 class="video-player-title">${escapeHtml(title)}</h4>
          ${description ? `<p class="video-player-desc">${escapeHtml(description)}</p>` : ''}
        </div>
        <div class="video-player-header-actions">
          <span class="badge badge-secondary">官方教學影片</span>
          ${headerYoutubeBtnHtml}
        </div>
      </div>
      <div class="video-player-stage">
        ${ytPanelHtml}
      </div>
    `;

    if (options.container instanceof HTMLElement) {
      options.container.appendChild(wrapper);
    }
    return wrapper;
  }

  // 有本機離線影片來源時，建立無障礙雙來源分頁
  wrapper.classList.add('accessible-tabs');

  let defaultTab = 'youtube';
  if (options.defaultSource === 'local' && isLocalEnv) {
    defaultTab = 'local';
  } else if (!hasYouTube) {
    defaultTab = 'local';
  }

  const ytTabId = `${uid}-tab-yt`;
  const ytPanelId = `${uid}-panel-yt`;
  const localTabId = `${uid}-tab-local`;
  const localPanelId = `${uid}-panel-local`;

  const localSourcesHtml = [safeLocalSrc, safeLocalFallbackSrc]
    .filter(Boolean)
    .map((src) => `<source src="${escapeHtml(src)}" type="video/mp4">`)
    .join('');

  const buildLocalVideoElementHtml = () => `
    <video
      controls
      playsinline
      preload="metadata"
      ${safePoster ? `poster="${escapeHtml(safePoster)}"` : ''}
      aria-label="${escapeHtml(title)}（本機離線影片）"
      data-role="local-video"
    >
      ${localSourcesHtml}
      您的瀏覽器不支援內建影片播放，請改用官方 YouTube 分頁觀看。
    </video>
  `;

  // 線上環境先不預載 <video preload="metadata">（零 404），待輕量 HEAD 偵測通過才掛載
  const localPanelHtml = `
    <div class="video-frame-wrap" data-role="local-video-wrap" ${!isLocalEnv ? 'hidden' : ''}>
      ${isLocalEnv ? buildLocalVideoElementHtml() : ''}
    </div>

    <div class="video-offline-notice" data-role="local-error-notice" role="status" ${!isLocalEnv ? '' : 'hidden'}>
      <h4>目前為線上複習模式</h4>
      <p style="margin: 0;">
        本機離線影片僅供教室無網路投影使用；線上複習請直接觀看「${escapeHtml(youtubeLabel)}」，影片內容完整相同。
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
      <span class="video-source-meta">本機離線教學影片（適合無網路教室投影使用）</span>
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
  `;

  wrapper.innerHTML = `
    <div class="video-player-header">
      <div style="min-width: 0;">
        <h4 class="video-player-title">${escapeHtml(title)}</h4>
        ${description ? `<p class="video-player-desc">${escapeHtml(description)}</p>` : ''}
      </div>
      <div class="video-player-header-actions">
        <span class="badge badge-secondary" data-role="player-badge">影音雙來源切換</span>
        ${headerYoutubeBtnHtml}
      </div>
    </div>

    <div role="tablist" aria-label="${escapeHtml(title)} 影片來源切換" data-role="video-tablist">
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

  const tabController = initAccessibleTabs(wrapper);

  const localVideoWrap = wrapper.querySelector('[data-role="local-video-wrap"]');
  const localErrorNotice = wrapper.querySelector('[data-role="local-error-notice"]');
  const tablistEl = wrapper.querySelector('[data-role="video-tablist"]');
  const badgeEl = wrapper.querySelector('[data-role="player-badge"]');
  const localPanelEl = wrapper.querySelector(`#${CSS.escape(localPanelId)}`);

  function bindLocalVideoErrorHandlers(videoEl) {
    if (!videoEl || !localErrorNotice) return;
    const sources = Array.from(videoEl.querySelectorAll('source'));
    let failedSources = 0;

    const showOfflineFallback = () => {
      if (localVideoWrap) localVideoWrap.hidden = true;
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
    videoEl.addEventListener('error', showOfflineFallback);
  }

  if (isLocalEnv) {
    bindLocalVideoErrorHandlers(wrapper.querySelector('[data-role="local-video"]'));
  } else {
    // 線上部署環境：輕量 HEAD 偵測本機 MP4 是否存在；不存在則直接隱藏本機分頁，零 404 預載
    const probeTarget = safeLocalSrc || safeLocalFallbackSrc;
    if (probeTarget) {
      fetch(probeTarget, { method: 'HEAD', cache: 'no-cache' })
        .then((res) => {
          if (res.ok && localVideoWrap && localErrorNotice) {
            localVideoWrap.innerHTML = buildLocalVideoElementHtml();
            localVideoWrap.hidden = false;
            localErrorNotice.hidden = true;
            bindLocalVideoErrorHandlers(localVideoWrap.querySelector('[data-role="local-video"]'));
          } else if (hasYouTube) {
            if (tablistEl) tablistEl.hidden = true;
            if (localPanelEl) localPanelEl.hidden = true;
            if (badgeEl) badgeEl.textContent = '官方教學影片';
            tabController?.activateTab?.(0, { focus: false, silent: true });
          }
        })
        .catch(() => {
          if (hasYouTube) {
            if (tablistEl) tablistEl.hidden = true;
            if (localPanelEl) localPanelEl.hidden = true;
            if (badgeEl) badgeEl.textContent = '官方教學影片';
            tabController?.activateTab?.(0, { focus: false, silent: true });
          }
        });
    }
  }

  // 一鍵切回官方 YouTube 分頁按鈕
  wrapper.querySelectorAll('[data-role="switch-to-youtube"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tabController?.activateTab?.(0, { focus: true });
    });
  });

  // 切換分頁時自動暫停本機影片，避免背景持續播放聲音
  wrapper.addEventListener('tabs:change', (event) => {
    const localVideoEl = wrapper.querySelector('[data-role="local-video"]');
    if (localVideoEl && !localVideoEl.paused && event.detail?.index !== 1) {
      localVideoEl.pause();
    }
  });

  if (options.container instanceof HTMLElement) {
    options.container.appendChild(wrapper);
  }

  return wrapper;
}
