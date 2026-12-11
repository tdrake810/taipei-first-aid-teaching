/**
 * classTimer.js — Phase 8 課堂倒數計時器（含 CPR 2 分鐘換手與大字浮動 HUD）
 * 導出：mountClassTimerTool(containerEl, options)
 */

const PRESETS = [
  { seconds: 30, label: '30 秒' },
  { seconds: 60, label: '1 分鐘' },
  { seconds: 120, label: '2 分鐘' },
  { seconds: 180, label: '3 分鐘' },
  { seconds: 300, label: '5 分鐘' }
];

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * 透過 Web Audio API 播放結束提示音（三連清脆提示音，無外部音檔相依）
 */
function playFinishChime() {
  try {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    const ctx = new AudioContextCtor();
    const notes = [880, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.42, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.34);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1400);
  } catch {
    // 若瀏覽器限制音訊則靜默改以視覺閃爍提示
  }
}

/**
 * 掛載課堂倒數計時器
 * @param {HTMLElement | null} containerEl
 * @param {{ onStateChange?: (state: { isRunning: boolean }) => void }} [options]
 */
export function mountClassTimerTool(containerEl, options = {}) {
  if (!(containerEl instanceof HTMLElement)) return null;

  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : () => {};

  let totalSec = 120;
  let remainingSec = 120;
  let activeLabel = '課堂倒數計時';
  let isRunning = false;
  let isFinished = false;
  let endPerfMs = 0;
  let tickTimer = null;

  // 建立直掛 body 的大字浮動計時 HUD（不受簡報模式 zoom 影響）
  const hudEl = document.createElement('aside');
  hudEl.id = 'class-timer-hud';
  hudEl.className = 'itb-timer-hud no-print';
  hudEl.setAttribute('aria-label', '課堂倒數計時浮動視窗');
  hudEl.hidden = true;
  hudEl.innerHTML = `
    <div class="itb-timer-hud-head">
      <span data-role="hud-label">⏱️ 課堂倒數計時</span>
      <button type="button" class="itb-icon-btn" style="min-width: 28px; min-height: 28px;" data-role="hud-close" aria-label="隱藏大字計時浮窗">×</button>
    </div>
    <div class="itb-timer-hud-digits" data-role="hud-digits">02:00</div>
    <div class="itb-timer-bar" aria-hidden="true">
      <div class="itb-timer-bar-fill" data-role="hud-bar"></div>
    </div>
    <div class="itb-row" style="justify-content: center;">
      <button type="button" class="itb-btn itb-btn--primary" style="flex: 1;" data-role="hud-toggle">▶ 開始</button>
      <button type="button" class="itb-btn" data-role="hud-reset">↺</button>
    </div>
  `;
  document.body.appendChild(hudEl);

  const hudLabelEl = hudEl.querySelector('[data-role="hud-label"]');
  const hudDigitsEl = hudEl.querySelector('[data-role="hud-digits"]');
  const hudBarEl = hudEl.querySelector('[data-role="hud-bar"]');
  const hudToggleBtn = hudEl.querySelector('[data-role="hud-toggle"]');
  const hudResetBtn = hudEl.querySelector('[data-role="hud-reset"]');
  const hudCloseBtn = hudEl.querySelector('[data-role="hud-close"]');

  const presetsHtml = PRESETS.map(
    (p) => `<button type="button" class="itb-btn" data-preset-sec="${p.seconds}">${p.label}</button>`
  ).join('');

  containerEl.innerHTML = `
    <div class="itb-stack">
      <div class="itb-timer-readout" data-role="readout" aria-live="off">
        <div class="itb-timer-digits" data-role="digits">02:00</div>
        <div class="itb-timer-caption" data-role="caption">課堂倒數計時</div>
      </div>

      <button type="button" class="itb-btn itb-btn--primary itb-btn--full" data-role="cpr-2min-btn">
        💓 CPR 2 分鐘換手（一鍵啟動＋大字顯示）
      </button>

      <div class="itb-row">
        <button type="button" class="itb-btn itb-btn--active" style="flex: 1.2;" data-role="toggle-btn">▶ 開始倒數</button>
        <button type="button" class="itb-btn" style="flex: 0.8;" data-role="reset-btn">↺ 重設</button>
        <button type="button" class="itb-btn" style="flex: 1;" data-role="hud-toggle-btn" aria-pressed="false">📺 大字浮窗</button>
      </div>

      <div class="itb-section-box">
        <span class="itb-label">快速預設時間</span>
        <div class="itb-row">
          ${presetsHtml}
        </div>
      </div>

      <div class="itb-section-box">
        <span class="itb-label">自訂倒數時間</span>
        <div class="itb-row">
          <label class="visually-hidden" for="itb-timer-min">分鐘</label>
          <input id="itb-timer-min" class="itb-input-compact" type="number" min="0" max="60" value="2" style="width: 74px;" data-role="custom-min">
          <span style="font-weight: 800;">分</span>
          <label class="visually-hidden" for="itb-timer-sec">秒數</label>
          <input id="itb-timer-sec" class="itb-input-compact" type="number" min="0" max="59" value="0" style="width: 74px;" data-role="custom-sec">
          <span style="font-weight: 800;">秒</span>
          <button type="button" class="itb-btn" style="flex: 1;" data-role="custom-apply">套用</button>
        </div>
      </div>
    </div>
  `;

  const readoutEl = containerEl.querySelector('[data-role="readout"]');
  const digitsEl = containerEl.querySelector('[data-role="digits"]');
  const captionEl = containerEl.querySelector('[data-role="caption"]');
  const cpr2MinBtn = containerEl.querySelector('[data-role="cpr-2min-btn"]');
  const toggleBtn = containerEl.querySelector('[data-role="toggle-btn"]');
  const resetBtn = containerEl.querySelector('[data-role="reset-btn"]');
  const hudShowBtn = containerEl.querySelector('[data-role="hud-toggle-btn"]');
  const presetBtns = Array.from(containerEl.querySelectorAll('[data-preset-sec]'));
  const customMinInput = containerEl.querySelector('[data-role="custom-min"]');
  const customSecInput = containerEl.querySelector('[data-role="custom-sec"]');
  const customApplyBtn = containerEl.querySelector('[data-role="custom-apply"]');

  function syncUi() {
    const clockStr = formatClock(remainingSec);
    const pct = totalSec > 0 ? Math.max(0, Math.min(100, (remainingSec / totalSec) * 100)) : 0;
    const isWarn = isRunning && remainingSec > 0 && remainingSec <= 10;

    digitsEl.textContent = clockStr;
    hudDigitsEl.textContent = clockStr;
    captionEl.textContent = isFinished ? `⏰ 時間到！${activeLabel}` : activeLabel;
    hudLabelEl.textContent = isFinished ? `⏰ 時間到！${activeLabel}` : `⏱️ ${activeLabel}`;
    hudBarEl.style.width = `${pct}%`;

    readoutEl.classList.toggle('is-warning', isWarn);
    readoutEl.classList.toggle('is-done', isFinished);
    hudEl.classList.toggle('is-done', isFinished);

    toggleBtn.textContent = isRunning ? '⏸ 暫停' : '▶ 開始倒數';
    hudToggleBtn.textContent = isRunning ? '⏸ 暫停' : '▶ 開始';
    hudShowBtn.setAttribute('aria-pressed', String(!hudEl.hidden));
    hudShowBtn.textContent = hudEl.hidden ? '📺 大字浮窗' : '📺 隱藏浮窗';

    onStateChange({ isRunning });
  }

  function stopTimer() {
    isRunning = false;
    window.clearInterval(tickTimer);
    tickTimer = null;
    syncUi();
  }

  function tick() {
    if (!isRunning) return;
    const leftMs = endPerfMs - performance.now();
    if (leftMs <= 0) {
      remainingSec = 0;
      isRunning = false;
      isFinished = true;
      window.clearInterval(tickTimer);
      tickTimer = null;
      syncUi();
      playFinishChime();
      return;
    }
    remainingSec = leftMs / 1000;
    syncUi();
  }

  function startTimer() {
    if (isRunning) return;
    if (remainingSec <= 0) {
      remainingSec = totalSec;
    }
    isFinished = false;
    isRunning = true;
    endPerfMs = performance.now() + remainingSec * 1000;
    syncUi();
    tickTimer = window.setInterval(tick, 150);
  }

  function setDuration(seconds, label = '課堂倒數計時') {
    stopTimer();
    totalSec = Math.max(5, Math.min(3660, Math.round(seconds)));
    remainingSec = totalSec;
    activeLabel = label;
    isFinished = false;
    customMinInput.value = String(Math.floor(totalSec / 60));
    customSecInput.value = String(totalSec % 60);
    syncUi();
  }

  function toggleRun() {
    if (isRunning) {
      stopTimer();
    } else {
      startTimer();
    }
  }

  function reset() {
    stopTimer();
    remainingSec = totalSec;
    isFinished = false;
    syncUi();
  }

  toggleBtn.addEventListener('click', toggleRun);
  hudToggleBtn.addEventListener('click', toggleRun);
  resetBtn.addEventListener('click', reset);
  hudResetBtn.addEventListener('click', reset);

  hudShowBtn.addEventListener('click', () => {
    hudEl.hidden = !hudEl.hidden;
    syncUi();
  });

  hudCloseBtn.addEventListener('click', () => {
    hudEl.hidden = true;
    syncUi();
  });

  cpr2MinBtn.addEventListener('click', () => {
    setDuration(120, 'CPR 2 分鐘換手');
    hudEl.hidden = false;
    startTimer();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = Number(btn.getAttribute('data-preset-sec')) || 60;
      setDuration(sec, `課堂倒數（${btn.textContent}）`);
    });
  });

  customApplyBtn.addEventListener('click', () => {
    const mins = Math.max(0, Math.min(60, Math.floor(Number(customMinInput.value) || 0)));
    const secs = Math.max(0, Math.min(59, Math.floor(Number(customSecInput.value) || 0)));
    const combined = mins * 60 + secs;
    if (combined < 5) {
      setDuration(5, '自訂倒數');
    } else {
      setDuration(combined, '自訂倒數計時');
    }
  });

  syncUi();

  return {
    start: startTimer,
    stop: stopTimer,
    reset,
    isRunning: () => isRunning,
    destroy: () => {
      stopTimer();
      hudEl.remove();
    }
  };
}
