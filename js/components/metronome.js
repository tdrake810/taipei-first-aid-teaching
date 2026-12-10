/**
 * metronome.js — CPR 100–120 BPM（預設 110 BPM）Web Audio API 精準節拍器
 * 導出：mountMetronome(containerEl, options)
 */

const MIN_BPM = 100;
const MAX_BPM = 120;
const DEFAULT_BPM = 110;
const CYCLE_TARGET = 30;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

let instanceCounter = 0;

/**
 * 格式化經過秒數為 MM:SS
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatElapsed(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * 掛載 CPR 節拍器至指定容器
 * @param {HTMLElement | null} containerEl
 * @param {{ defaultBpm?: number, compact?: boolean }} [options]
 */
export function mountMetronome(containerEl, options = {}) {
  if (!(containerEl instanceof HTMLElement)) {
    return null;
  }

  instanceCounter += 1;
  const uid = `metronome-${instanceCounter}`;
  const isCompact = Boolean(options.compact);
  let bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Number(options.defaultBpm) || DEFAULT_BPM));
  let soundMode = 'crisp'; // 'crisp' | 'thump' | 'mute'

  // 節拍器內部狀態
  let isRunning = false;
  let audioCtx = null;
  let schedulerTimer = null;
  let elapsedTimer = null;
  let nextNoteTime = 0;
  let nextVisualPerfMs = 0;
  let beatInCycle = 0; // 0..30（顯示目前循環第幾下）
  let totalBeats = 0;
  let completedCycles = 0;
  let startPerfMs = 0;
  let accumulatedMs = 0;
  let cycleStartPerfMs = 0;
  const cycleLogs = [];
  const pendingUiTimeouts = new Set();

  const historyBlockHtml = isCompact
    ? `
      <details class="metronome-history-details">
        <summary>查看每 30 下循環時間紀錄（標準約 15–18 秒）</summary>
        <ol class="metronome-history-list" data-role="history-list">
          <li data-role="history-empty">尚未完成 30 下循環，點擊「開始節拍」或按空白鍵即可計時。</li>
        </ol>
      </details>
    `
    : `
      <div class="metronome-history">
        <strong>每 30 下循環時間紀錄（標準約 15–18 秒）：</strong>
        <ol class="metronome-history-list" data-role="history-list">
          <li data-role="history-empty">尚未完成 30 下循環，點擊「開始節拍」即可自動紀錄每次 30 下耗時。</li>
        </ol>
      </div>
    `;

  // 渲染 UI 結構
  containerEl.innerHTML = `
    <div class="metronome${isCompact ? ' metronome--compact' : ''}" data-metronome-id="${uid}">
      <div class="metronome-layout">
        <!-- 左側：視覺心跳按壓圓環與 30 下進度條 -->
        <div class="metronome-visual">
          <div class="metronome-ring-wrap" data-role="ring-wrap" aria-live="off">
            <div class="metronome-ring-outer" aria-hidden="true"></div>
            <div class="metronome-ring-core">
              <span class="metronome-beat-count" data-role="beat-count">0</span>
              <span class="metronome-beat-target">/ 30 下</span>
              <span class="metronome-beat-cue" data-role="beat-cue">準備就緒</span>
            </div>
          </div>

          <div
            class="metronome-cycle-bar"
            role="progressbar"
            aria-label="30 下按壓循環進度"
            aria-valuemin="0"
            aria-valuemax="30"
            aria-valuenow="0"
            data-role="cycle-progress"
          >
            <div class="metronome-cycle-fill" data-role="cycle-fill"></div>
          </div>
        </div>

        <!-- 右側：BPM 控制、操作按鈕、時間紀錄與按壓節拍要點 -->
        <div class="metronome-controls">
          <div class="metronome-header-row">
            <div>
              <h3 style="margin-bottom: 0.15rem;">CPR 按壓節奏控制器</h3>
              <p class="section-desc" style="font-size: var(--text-xs); margin: 0;">
                標準速率 100–120 次/分（每秒約 2 下），按空白鍵可快速啟停
              </p>
            </div>
            <div class="metronome-bpm-badge" aria-live="polite">
              <span class="metronome-bpm-number" data-role="bpm-value">${bpm}</span>
              <span class="metronome-bpm-unit">BPM</span>
            </div>
          </div>

          <!-- BPM 滑桿與微調按鈕 -->
          <div class="metronome-slider-row">
            <label class="visually-hidden" for="${uid}-slider">調整每分鐘按壓次數（100 至 120 BPM）</label>
            <button type="button" class="btn btn-outline btn-sm" data-bpm-delta="-5" aria-label="減少 5 BPM">-5</button>
            <button type="button" class="btn btn-outline btn-sm" data-bpm-delta="-1" aria-label="減少 1 BPM">-1</button>
            <input
              id="${uid}-slider"
              class="metronome-slider"
              type="range"
              min="${MIN_BPM}"
              max="${MAX_BPM}"
              step="1"
              value="${bpm}"
              data-role="bpm-slider"
            >
            <button type="button" class="btn btn-outline btn-sm" data-bpm-delta="1" aria-label="增加 1 BPM">+1</button>
            <button type="button" class="btn btn-outline btn-sm" data-bpm-delta="5" aria-label="增加 5 BPM">+5</button>
          </div>

          <!-- 快速預設速率 -->
          <div class="metronome-presets" role="group" aria-label="快速設定 BPM">
            <button type="button" class="btn btn-outline btn-sm metronome-preset-btn" data-bpm-preset="100" aria-pressed="${bpm === 100}">100 BPM（下限）</button>
            <button type="button" class="btn btn-outline btn-sm metronome-preset-btn" data-bpm-preset="110" aria-pressed="${bpm === 110}">110 BPM（建議）</button>
            <button type="button" class="btn btn-outline btn-sm metronome-preset-btn" data-bpm-preset="120" aria-pressed="${bpm === 120}">120 BPM（上限）</button>
          </div>

          <!-- 開始/停止、歸零、音效切換 -->
          <div class="metronome-actions">
            <button type="button" class="btn btn-primary btn-lg" data-role="toggle-btn" aria-pressed="false">
              ▶ 開始節拍（110 BPM）
            </button>
            <button type="button" class="btn btn-outline" data-role="reset-btn">
              ↺ 歸零重計
            </button>
            <label class="visually-hidden" for="${uid}-sound">選擇節拍提示音效</label>
            <select id="${uid}-sound" class="metronome-sound-select" data-role="sound-select">
              <option value="crisp">🔊 清脆節拍音</option>
              <option value="thump">💓 低沉按壓音</option>
              <option value="mute">🔇 靜音（僅看視覺）</option>
            </select>
          </div>

          <!-- 即時計數與時間紀錄 -->
          <div class="metronome-metrics">
            <div class="metronome-metric-box">
              <span class="metronome-metric-label">已完成 30 下循環</span>
              <span class="metronome-metric-val" data-role="cycles-val">0 次</span>
            </div>
            <div class="metronome-metric-box">
              <span class="metronome-metric-label">累計按壓次數</span>
              <span class="metronome-metric-val" data-role="total-val">0 下</span>
            </div>
            <div class="metronome-metric-box">
              <span class="metronome-metric-label">累計練習時間</span>
              <span class="metronome-metric-val" data-role="elapsed-val">00:00</span>
            </div>
          </div>

          ${historyBlockHtml}

          <!-- 純節拍按壓標準提示（與民眾版持續壓胸一致） -->
          <div class="metronome-song-tip" role="note">
            <span class="metronome-song-icon" aria-hidden="true">⏱️</span>
            <div>
              <strong>民眾版 CPR 持續按壓不中斷（每 2 分鐘約 220 下可換手）</strong><br>
              請跟隨音訊與視覺圓環維持 <strong>100–120 次/分（建議 110 BPM）</strong>；口訣：<strong>用力壓（5–6 公分）、快快壓、胸回彈、莫中斷</strong>。30 下計數供異物哽塞意識喪失或課堂分組演練參考。
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // 取得 DOM 參照
  const ringWrap = containerEl.querySelector('[data-role="ring-wrap"]');
  const beatCountEl = containerEl.querySelector('[data-role="beat-count"]');
  const beatCueEl = containerEl.querySelector('[data-role="beat-cue"]');
  const cycleProgressEl = containerEl.querySelector('[data-role="cycle-progress"]');
  const cycleFillEl = containerEl.querySelector('[data-role="cycle-fill"]');
  const bpmValueEl = containerEl.querySelector('[data-role="bpm-value"]');
  const bpmSliderEl = containerEl.querySelector('[data-role="bpm-slider"]');
  const toggleBtn = containerEl.querySelector('[data-role="toggle-btn"]');
  const resetBtn = containerEl.querySelector('[data-role="reset-btn"]');
  const soundSelectEl = containerEl.querySelector('[data-role="sound-select"]');
  const cyclesValEl = containerEl.querySelector('[data-role="cycles-val"]');
  const totalValEl = containerEl.querySelector('[data-role="total-val"]');
  const elapsedValEl = containerEl.querySelector('[data-role="elapsed-val"]');
  const historyListEl = containerEl.querySelector('[data-role="history-list"]');
  const presetBtns = Array.from(containerEl.querySelectorAll('[data-bpm-preset]'));
  const deltaBtns = Array.from(containerEl.querySelectorAll('[data-bpm-delta]'));

  function ensureAudioContext() {
    try {
      if (!audioCtx) {
        const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioContextCtor) {
          audioCtx = new AudioContextCtor();
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch {
      audioCtx = null;
    }
    return audioCtx;
  }

  /**
   * 透過 Web Audio API 在精準時間點合成節拍提示音
   * @param {number} time AudioContext 秒數
   * @param {number} beatNumber 目前循環中的第幾下（1..30）
   */
  function scheduleSound(time, beatNumber) {
    if (soundMode === 'mute' || !audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const isStart = beatNumber === 1;
    const isEnd = beatNumber === CYCLE_TARGET;

    if (soundMode === 'thump') {
      // 模擬低沉按壓心跳聲
      osc.type = 'sine';
      const startFreq = isEnd ? 240 : isStart ? 185 : 140;
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.085);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isEnd || isStart ? 0.65 : 0.45, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(time);
      osc.stop(time + 0.1);
    } else {
      // 清脆教室投影節拍聲（穿透力高，適合大教室）
      osc.type = isEnd ? 'triangle' : 'sine';
      const freq = isEnd ? 1320 : isStart ? 1046.5 : 820;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isEnd ? 0.55 : isStart ? 0.48 : 0.34, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, time + (isEnd ? 0.11 : 0.065));

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(time);
      osc.stop(time + (isEnd ? 0.12 : 0.075));
    }
  }

  /**
   * 更新循環時間紀錄 DOM（使用 textContent 防止任何注入）
   */
  function renderHistory() {
    historyListEl.innerHTML = '';
    if (cycleLogs.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.textContent = '尚未完成 30 下循環，點擊「開始節拍」即可自動紀錄每次 30 下耗時。';
      historyListEl.appendChild(emptyLi);
      return;
    }

    // 顯示最新 5 筆循環紀錄（新到舊）
    const recent = cycleLogs.slice(-5).reverse();
    recent.forEach((entry) => {
      const li = document.createElement('li');
      li.textContent = `第 ${entry.cycle} 循環：完成 30 下，耗時 ${entry.durationSec.toFixed(1)} 秒（設定 ${entry.bpm} BPM）`;
      historyListEl.appendChild(li);
    });
  }

  /**
   * 觸發視覺圓環脈動與計數更新
   * @param {number} beatNumber 1..30
   * @param {number} delayMs 距離 AudioContext 觸發的延遲毫秒數
   */
  function scheduleVisualBeat(beatNumber, delayMs) {
    const timerId = window.setTimeout(() => {
      pendingUiTimeouts.delete(timerId);
      if (!isRunning) return;

      totalBeats += 1;
      beatCountEl.textContent = String(beatNumber);
      totalValEl.textContent = `${totalBeats} 下`;

      const pct = (beatNumber / CYCLE_TARGET) * 100;
      cycleFillEl.style.width = `${pct}%`;
      cycleProgressEl.setAttribute('aria-valuenow', String(beatNumber));

      const isCycleEnd = beatNumber === CYCLE_TARGET;
      if (isCycleEnd) {
        completedCycles += 1;
        cyclesValEl.textContent = `${completedCycles} 次`;
        const nowPerf = performance.now();
        const durationSec = cycleStartPerfMs > 0 ? (nowPerf - cycleStartPerfMs) / 1000 : (CYCLE_TARGET * 60) / bpm;
        cycleStartPerfMs = nowPerf;
        cycleLogs.push({ cycle: completedCycles, durationSec, bpm });
        renderHistory();
        beatCueEl.textContent = '完成 30 下！';
      } else {
        beatCueEl.textContent = beatNumber === 1 ? '用力壓！' : '快快壓';
      }

      ringWrap.classList.remove('is-beat', 'is-cycle-end');
      // 強制 reflow 讓短脈衝穩定重播
      void ringWrap.offsetWidth;
      ringWrap.classList.add(isCycleEnd ? 'is-cycle-end' : 'is-beat');

      const clearPulseId = window.setTimeout(() => {
        pendingUiTimeouts.delete(clearPulseId);
        ringWrap.classList.remove('is-beat', 'is-cycle-end');
      }, 150);
      pendingUiTimeouts.add(clearPulseId);
    }, Math.max(0, delayMs));

    pendingUiTimeouts.add(timerId);
  }

  function schedulerTick() {
    if (!isRunning) return;

    // 支援無音效裝置純視覺備援（P1-4：沒有 AudioContext 時仍以 performance.now() 穩定驅動視覺圓環）
    if (!audioCtx) {
      const nowMs = performance.now();
      const msPerBeat = (60 / bpm) * 1000;
      while (nextVisualPerfMs < nowMs + SCHEDULE_AHEAD_SEC * 1000) {
        beatInCycle = (beatInCycle % CYCLE_TARGET) + 1;
        scheduleVisualBeat(beatInCycle, nextVisualPerfMs - nowMs);
        nextVisualPerfMs += msPerBeat;
      }
      return;
    }

    while (nextNoteTime < audioCtx.currentTime + SCHEDULE_AHEAD_SEC) {
      beatInCycle = (beatInCycle % CYCLE_TARGET) + 1;
      const delayMs = (nextNoteTime - audioCtx.currentTime) * 1000;

      scheduleSound(nextNoteTime, beatInCycle);
      scheduleVisualBeat(beatInCycle, delayMs);

      const secondsPerBeat = 60 / bpm;
      nextNoteTime += secondsPerBeat;
    }
  }

  function updateElapsedDisplay() {
    const currentMs = isRunning
      ? accumulatedMs + (performance.now() - startPerfMs)
      : accumulatedMs;
    elapsedValEl.textContent = formatElapsed(currentMs / 1000);
  }

  function syncBpmUi() {
    bpmValueEl.textContent = String(bpm);
    bpmSliderEl.value = String(bpm);
    presetBtns.forEach((btn) => {
      const val = Number(btn.getAttribute('data-bpm-preset'));
      btn.setAttribute('aria-pressed', String(val === bpm));
    });
    if (!isRunning) {
      toggleBtn.textContent = `▶ 開始節拍（${bpm} BPM）`;
    }
  }

  function setBpm(nextBpm) {
    const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(Number(nextBpm) || DEFAULT_BPM)));
    bpm = clamped;
    syncBpmUi();
  }

  function clearPendingVisuals() {
    pendingUiTimeouts.forEach((id) => window.clearTimeout(id));
    pendingUiTimeouts.clear();
  }

  function start() {
    if (isRunning) return;

    // 通知頁面中其他節拍器實例自動暫停，避免雙重音效干擾
    window.dispatchEvent(new CustomEvent('firstaid:metronome-active', { detail: { uid } }));

    const ctx = ensureAudioContext();
    isRunning = true;
    startPerfMs = performance.now();
    if (beatInCycle === 0 || beatInCycle === CYCLE_TARGET) {
      cycleStartPerfMs = startPerfMs;
    }

    nextNoteTime = ctx ? ctx.currentTime + 0.04 : 0;
    nextVisualPerfMs = startPerfMs + 40;

    ringWrap.classList.add('is-running');
    beatCueEl.textContent = '按壓中';
    toggleBtn.setAttribute('aria-pressed', 'true');
    toggleBtn.textContent = '⏹ 停止節拍';

    schedulerTick();
    schedulerTimer = window.setInterval(schedulerTick, LOOKAHEAD_MS);
    elapsedTimer = window.setInterval(updateElapsedDisplay, 250);
  }

  function stop() {
    if (!isRunning) return;
    isRunning = false;

    accumulatedMs += performance.now() - startPerfMs;
    window.clearInterval(schedulerTimer);
    window.clearInterval(elapsedTimer);
    schedulerTimer = null;
    elapsedTimer = null;
    clearPendingVisuals();

    ringWrap.classList.remove('is-running', 'is-beat', 'is-cycle-end');
    beatCueEl.textContent = '已暫停';
    toggleBtn.setAttribute('aria-pressed', 'false');
    toggleBtn.textContent = `▶ 繼續節拍（${bpm} BPM）`;
    updateElapsedDisplay();
  }

  function reset() {
    const wasRunning = isRunning;
    if (wasRunning) stop();

    beatInCycle = 0;
    totalBeats = 0;
    completedCycles = 0;
    accumulatedMs = 0;
    cycleStartPerfMs = 0;
    cycleLogs.length = 0;

    beatCountEl.textContent = '0';
    beatCueEl.textContent = '準備就緒';
    cycleFillEl.style.width = '0%';
    cycleProgressEl.setAttribute('aria-valuenow', '0');
    cyclesValEl.textContent = '0 次';
    totalValEl.textContent = '0 下';
    elapsedValEl.textContent = '00:00';
    toggleBtn.textContent = `▶ 開始節拍（${bpm} BPM）`;
    renderHistory();
  }

  // 綁定互動事件
  toggleBtn.addEventListener('click', () => {
    if (isRunning) {
      stop();
    } else {
      start();
    }
  });

  resetBtn.addEventListener('click', reset);

  bpmSliderEl.addEventListener('input', (event) => {
    setBpm(event.target.value);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setBpm(btn.getAttribute('data-bpm-preset'));
    });
  });

  deltaBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.getAttribute('data-bpm-delta')) || 0;
      setBpm(bpm + delta);
    });
  });

  soundSelectEl.addEventListener('change', (event) => {
    soundMode = event.target.value;
  });

  // 其他節拍器啟動時，自動停止本實例
  const handleExternalStart = (event) => {
    if (event.detail?.uid && event.detail.uid !== uid && isRunning) {
      stop();
    }
  };
  window.addEventListener('firstaid:metronome-active', handleExternalStart);

  // 空白鍵（Space）快捷啟停：在節拍器彈窗開啟，或簡報模式停留在節拍器頁時生效
  const handleSpaceToggle = (event) => {
    if (event.code !== 'Space' && event.key !== ' ') return;
    const target = event.target;
    if (target instanceof Element) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') {
        return;
      }
    }

    const parentDialog = containerEl.closest('dialog');
    const isInsideOpenDialog = Boolean(parentDialog && parentDialog.open);
    const parentSlide = containerEl.closest('.slide-section');
    const isInsideActivePresentationSlide = Boolean(
      document.body.classList.contains('presentation-mode') &&
      parentSlide &&
      parentSlide.classList.contains('is-active-slide') &&
      !document.querySelector('dialog[open]')
    );

    if (!isInsideOpenDialog && !isInsideActivePresentationSlide) return;

    event.preventDefault();
    if (isRunning) {
      stop();
    } else {
      start();
    }
  };
  document.addEventListener('keydown', handleSpaceToggle);

  // 分頁切換隱藏時釋放不必要耗能（保留使用者主動控制，不在背景誤觸）
  function destroy() {
    stop();
    window.removeEventListener('firstaid:metronome-active', handleExternalStart);
    document.removeEventListener('keydown', handleSpaceToggle);
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    audioCtx = null;
  }

  syncBpmUi();

  return {
    start,
    stop,
    reset,
    setBpm,
    destroy,
    getState: () => ({ isRunning, bpm, beatInCycle, totalBeats, completedCycles })
  };
}
