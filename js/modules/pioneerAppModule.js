/**
 * 內政部消防署《急救先鋒》App 推廣專區模組
 *
 * 導出：mountPioneerAppModule(containerEl, context)
 *
 * 功能特色：
 * - 黃金 4 分鐘 × 500 公尺 119 同步推播運作原理解說
 * - 四大安心保障（不記錄軌跡、隨時不接案、緊急醫療救護法第 14-2 條免責、第一線反應員價值）
 * - 三步驟加入指南與雙平台下載（iOS App Store / Android Google Play）
 * - 內建純 JS 離線可掃描 ISO/IEC 18004 SVG QR Code 產生器，支援「放大投影 QR Code」原生 dialog
 * - 透過 context.createVideoPlayer 嵌入內政部消防署官方介紹影片（完整版 / 30 秒精華版）
 */

const DEFAULT_PIONEER_DATA = {
  appName: '急救先鋒',
  agency: '內政部消防署',
  headline: '119 報案同步推播 500 公尺內志願者，搶救生命黃金 4 分鐘',
  subheadline:
    '當身邊有人發生到院前心肺功能停止（OHCA），大腦缺氧超過 4 分鐘即可能造成不可逆損傷。下載《急救先鋒》App，在救護車抵達前的關鍵時刻伸出援手，成為社區第一線救命英雄。',
  iosUrl: 'https://apps.apple.com/app/id1631525287',
  androidUrl: 'https://play.google.com/store/apps/details?id=tw.gov.nfa.firstonscene',
  stats: [
    { value: '500 公尺', label: '119 同步推播救援半徑' },
    { value: '4 分鐘', label: '腦部缺氧黃金搶救時間' },
    { value: 'CPR + AED', label: '接案分流前往壓胸或取 AED' },
  ],
  workflow: [
    {
      step: '01',
      title: '119 受理 OHCA 報案',
      desc: '民眾撥打 119，執勤員線上辨識為疑似無呼吸、無心跳之心肺功能停止（OHCA）案件。',
    },
    {
      step: '02',
      title: '同步推播 500 公尺志願者',
      desc: '系統在派遣救護車的同時，自動向案發地點周遭 500 公尺內已開啟推播的《急救先鋒》發送急救通知。',
    },
    {
      step: '03',
      title: '分流前往施作 CPR 或取 AED',
      desc: '您可檢視距離與地圖導航，立即點選「接案前往施作 CPR」或「就近領取 AED 送至現場」。',
    },
    {
      step: '04',
      title: '搶下黃金 4 分鐘銜接 119',
      desc: '在救護車抵達前率先壓胸與電擊除顫，維持心腦血流灌流，交接給救護人員後即完成守護任務。',
    },
  ],
  reassurances: [
    {
      badge: '隱私保護',
      icon: 'shield',
      title: '平時不記錄軌跡',
      desc: '僅於 119 啟動急救派遣當下進行一次性範圍推播比對，平常絕不追蹤、不記錄您的日常行蹤與移動軌跡，請安心開啟權限。',
    },
    {
      badge: '零壓力參與',
      icon: 'toggle',
      title: '可隨時關閉、自由決定接案',
      desc: '開會、開車、照顧家人或當下不方便時，可一鍵關閉通知或選擇「不接案」，系統會由其他周邊先鋒接手，絕無強制出勤義務。',
    },
    {
      badge: '法律護盾',
      icon: 'scale',
      title: '緊急醫療救護法第 14-2 條免責',
      desc: '「救護人員以外之人，為免除他人生命之急迫危險，使用緊急救護設備或施予急救措施者，適用民法、刑法緊急避難免責之規定。」好心救人受法律保障。',
    },
    {
      badge: '關鍵影響力',
      icon: 'heart',
      title: '第一線反應員的無可取代價值',
      desc: '您不需要是醫師或救護員！只要熟練今天學的「叫、叫、壓、電」，在黃金 4 分鐘內挺身而出，您的一雙手就可能挽回一個家庭的完整。',
    },
  ],
  steps: [
    {
      num: '1',
      title: '免費下載安裝',
      desc: '使用手機相機掃描下方 QR Code，或點擊 App Store／Google Play 按鈕下載《急救先鋒》。',
    },
    {
      num: '2',
      title: '註冊帳號與資格登錄',
      desc: '以手機號碼完成註冊，勾選已學過 CPR＋AED（若有結業證書或急救證照亦可於 App 內上傳認證）。',
    },
    {
      num: '3',
      title: '開啟推播通知與定位',
      desc: '允許通知與位置權限（平時不記錄軌跡），從今天起正式加入全台社區急救守護網！',
    },
  ],
  videos: [
    {
      id: 'full',
      tabLabel: '官方完整介紹版',
      title: '內政部消防署《急救先鋒》App 完整介紹',
      youtubeId: 'JUp6JPd5V5U',
      duration: '完整版',
      sourceAgency: '內政部消防署',
      description: '完整認識內政部消防署《急救先鋒》如何與 119 派遣系統連動，以及志願者從收到推播到抵達現場協作 CPR 與 AED 的實際流程。',
    },
    {
      id: 'short',
      tabLabel: '官方情境宣導版',
      title: '內政部消防署《急救時刻先鋒救援！跟著馬力歐前往拯救世界吧！》',
      youtubeId: 'kO9N330b0i8',
      duration: '公版教材指定',
      sourceAgency: '內政部消防署',
      description: '2026 基本救命術公版教材第 53 頁 QR Code 指定影片，生動演繹 119 接獲 OHCA 報案時如何透過《急救先鋒》App 召喚周邊志願者搶救生命。',
    },
  ],
};

/* ============================================================================
 * 內建純 JS 輔助函式（當 context 未提供時作為安全保底）
 * ========================================================================== */

function fallbackEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fallbackSetupLightDismissDialog(dialogEl) {
  if (!dialogEl || dialogEl.dataset.paLightDismissBound === '1') return;
  dialogEl.dataset.paLightDismissBound = '1';
  dialogEl.addEventListener('click', (event) => {
    if (event.target !== dialogEl) return;
    const rect = dialogEl.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) {
      dialogEl.close();
    }
  });
}

function fallbackInitAccessibleTabs(rootEl) {
  if (!rootEl) return;
  const tablists = rootEl.querySelectorAll('[role="tablist"]');
  tablists.forEach((tablist) => {
    if (tablist.dataset.paTabsBound === '1') return;
    tablist.dataset.paTabsBound = '1';
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

    const activate = (targetTab, shouldFocus = false) => {
      tabs.forEach((tab) => {
        const isSelected = tab === targetTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.tabIndex = isSelected ? 0 : -1;
        const panelId = tab.getAttribute('aria-controls');
        if (panelId) {
          const panel = rootEl.querySelector(`#${CSS.escape(panelId)}`);
          if (panel) {
            panel.hidden = !isSelected;
          }
        }
      });
      if (shouldFocus) targetTab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (e) => {
        let nextIndex = null;
        if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIndex = 0;
        else if (e.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          e.preventDefault();
          activate(tabs[nextIndex], true);
        }
      });
    });
  });
}

/* ============================================================================
 * 精簡標準 ISO/IEC 18004 QR Code 產生器（Version 1–6, Byte Mode, EC Level M）
 * 100% 離線向量 SVG，投影放大不失真，免依賴外部 QR 圖片服務
 * ========================================================================== */

const QR_VERSIONS_M = [
  null,
  { ver: 1, size: 21, dataBytes: 16, ecPerBlock: 10, blocks: 1, align: [] },
  { ver: 2, size: 25, dataBytes: 28, ecPerBlock: 16, blocks: 1, align: [6, 18] },
  { ver: 3, size: 29, dataBytes: 44, ecPerBlock: 26, blocks: 1, align: [6, 22] },
  { ver: 4, size: 33, dataBytes: 64, ecPerBlock: 18, blocks: 2, align: [6, 26] },
  { ver: 5, size: 37, dataBytes: 86, ecPerBlock: 24, blocks: 2, align: [6, 30] },
  { ver: 6, size: 41, dataBytes: 108, ecPerBlock: 16, blocks: 4, align: [6, 34] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(dataBytes, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < dataBytes.length; i++) {
    const factor = dataBytes[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

function encodeQrMatrix(text) {
  const rawBytes = new TextEncoder().encode(text);
  // 每個位元組模式需預留 4 bit 模式 + 8 bit 長度 = 12 bit（至少佔 2 bytes 空間）
  const spec = QR_VERSIONS_M.find((v) => v && rawBytes.length <= v.dataBytes - 2);
  if (!spec) return null;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode (0100) + 8-bit length + payload
  pushBits(0b0100, 4);
  pushBits(rawBytes.length, 8);
  for (const b of rawBytes) pushBits(b, 8);

  const capacityBits = spec.dataBytes * 8;
  const termLen = Math.min(4, capacityBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < spec.dataBytes) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // 分割區塊、計算 Reed-Solomon 容錯碼並交錯排列
  const dataPerBlock = spec.dataBytes / spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = codewords.slice(b * dataPerBlock, (b + 1) * dataPerBlock);
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
  }

  const finalBytes = [];
  for (let i = 0; i < dataPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const finalBits = [];
  for (const byte of finalBytes) {
    for (let i = 7; i >= 0; i--) finalBits.push((byte >> i) & 1);
  }
  const remainderBits = spec.ver >= 2 ? 7 : 0;
  for (let i = 0; i < remainderBits; i++) finalBits.push(0);

  const size = spec.size;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  // Finder patterns + white separator
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isDark =
          inOuter &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, isDark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  for (const rCenter of spec.align) {
    for (const cCenter of spec.align) {
      if (isFunc[rCenter][cCenter]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isDark =
            Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
          setFunc(rCenter + dr, cCenter + dc, isDark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    if (!isFunc[6][i]) setFunc(6, i, dark);
    if (!isFunc[i][6]) setFunc(i, 6, dark);
  }

  // Reserve format info cells & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = size - 8; i < size; i++) {
    setFunc(8, i, 0);
  }
  for (let i = size - 7; i < size; i++) {
    setFunc(i, 8, 0);
  }
  setFunc(4 * spec.ver + 9, 8, 1); // 固定黑點（Dark Module）

  // Place data bits in 2-column zigzag strips
  let bitIdx = 0;
  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = rightCol - dc;
        if (!isFunc[r][c]) {
          modules[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  const maskCondition = (mask, r, c) => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  };

  const applyFormatBits = (grid, mask) => {
    // EC Level M = 00, format data = (00 << 3) | mask
    const data = mask & 0b111;
    let rem = data << 10;
    for (let i = 4; i >= 0; i--) {
      if ((rem >> (i + 10)) & 1) rem ^= 0x537 << i;
    }
    const fmt = ((data << 10) | rem) ^ 0x5412;
    const bit = (pos) => (fmt >> pos) & 1;

    // Top-left horizontal (bits 14..7)
    const tlCols = [0, 1, 2, 3, 4, 5, 7, 8];
    tlCols.forEach((c, idx) => {
      grid[8][c] = bit(14 - idx);
    });
    // Top-left vertical (bits 6..0)
    const tlRows = [7, 5, 4, 3, 2, 1, 0];
    tlRows.forEach((r, idx) => {
      grid[r][8] = bit(6 - idx);
    });
    // Bottom-left vertical (bits 14..8)
    for (let idx = 0; idx < 7; idx++) {
      grid[size - 1 - idx][8] = bit(14 - idx);
    }
    // Top-right horizontal (bits 7..0)
    for (let idx = 0; idx < 8; idx++) {
      grid[8][size - 8 + idx] = bit(7 - idx);
    }
  };

  const calcPenalty = (grid) => {
    let score = 0;
    // Rule 1: 連續 5 格以上同色
    for (let r = 0; r < size; r++) {
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    // Rule 2: 2x2 同色區塊
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // Rule 3: 類定位圖案 1:1:3:1:1
    const matchFinderLike = (arr) => {
      let hits = 0;
      for (let i = 0; i <= arr.length - 11; i++) {
        const p1 =
          arr[i] === 1 && arr[i + 1] === 0 && arr[i + 2] === 1 && arr[i + 3] === 1 &&
          arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1 &&
          arr[i + 7] === 0 && arr[i + 8] === 0 && arr[i + 9] === 0 && arr[i + 10] === 0;
        const p2 =
          arr[i] === 0 && arr[i + 1] === 0 && arr[i + 2] === 0 && arr[i + 3] === 0 &&
          arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1 && arr[i + 7] === 1 &&
          arr[i + 8] === 1 && arr[i + 9] === 0 && arr[i + 10] === 1;
        if (p1 || p2) hits++;
      }
      return hits * 40;
    };
    for (let r = 0; r < size; r++) score += matchFinderLike(grid[r]);
    for (let c = 0; c < size; c++) {
      const colArr = new Uint8Array(size);
      for (let r = 0; r < size; r++) colArr[r] = grid[r][c];
      score += matchFinderLike(colArr);
    }
    // Rule 4: 黑白比例
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) darkCount += grid[r][c];
    }
    const percent = (darkCount * 100) / (size * size);
    const k = Math.floor(Math.abs(percent - 50) / 5);
    score += k * 10;
    return score;
  };

  let bestGrid = null;
  let bestScore = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) => {
      const copy = new Uint8Array(row);
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskCondition(mask, r, c)) {
          copy[c] ^= 1;
        }
      }
      return copy;
    });
    applyFormatBits(candidate, mask);
    const score = calcPenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

/**
 * 將網址轉換為內嵌向量 SVG QR Code（含標準 4 模組靜音區 Quiet Zone）
 * @param {string} url
 * @param {string} ariaLabel
 * @param {(s: string) => string} esc
 */
export function buildQrSvgMarkup(url, ariaLabel, esc = fallbackEscapeHtml) {
  const matrix = encodeQrMatrix(url);
  if (!matrix) {
    return `<div class="pa-qr-fallback" role="img" aria-label="${esc(ariaLabel)}">請點擊下方按鈕開啟下載頁面</div>`;
  }
  const size = matrix.length;
  const quiet = 4;
  const total = size + quiet * 2;
  const paths = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        paths.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }
  return `
    <svg
      class="pa-qr-svg"
      viewBox="0 0 ${total} ${total}"
      role="img"
      aria-label="${esc(ariaLabel)}"
      shape-rendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="${total}" height="${total}" fill="#ffffff" />
      <path d="${paths.join('')}" fill="#0f172a" />
    </svg>
  `;
}

/* ============================================================================
 * 內建精簡 SVG 圖示
 * ========================================================================== */

function renderReassuranceIcon(type) {
  switch (type) {
    case 'shield':
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`;
    case 'toggle':
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="6" width="22" height="12" rx="6"/><circle cx="16" cy="12" r="3"/></svg>`;
    case 'scale':
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-3 7h6l-3-7z"/><path d="M19 7l-3 7h6l-3-7z"/><path d="M8 21h8"/></svg>`;
    case 'heart':
    default:
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  }
}

/* ============================================================================
 * 合併 context.facts（若 Pane 1 提供更新資料則優先採用）
 * ========================================================================== */

function resolvePioneerData(facts) {
  const data = {
    ...DEFAULT_PIONEER_DATA,
    videos: DEFAULT_PIONEER_DATA.videos.map((v) => ({ ...v })),
  };

  if (!facts || typeof facts !== 'object') return data;

  const src =
    facts.pioneerApp ||
    facts.pioneer_app ||
    facts.firstOnScene ||
    null;

  if (src && typeof src === 'object') {
    if (typeof src.iosUrl === 'string' && src.iosUrl.startsWith('https://')) {
      data.iosUrl = src.iosUrl;
    }
    if (typeof src.androidUrl === 'string' && src.androidUrl.startsWith('https://')) {
      data.androidUrl = src.androidUrl;
    }
    if (typeof src.headline === 'string' && src.headline.trim()) {
      data.headline = src.headline.trim();
    }
  }

  return data;
}

/* ============================================================================
 * 建立影片播放器（優先使用 context.createVideoPlayer，否則保底嵌入）
 * ========================================================================== */

function renderVideoInto(slotEl, videoItem, context, esc) {
  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoItem.youtubeId)}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoItem.youtubeId)}?rel=0`;

  if (typeof context?.createVideoPlayer === 'function') {
    try {
      const result = context.createVideoPlayer({
        id: `pioneer-video-${videoItem.id}`,
        title: videoItem.title,
        youtubeId: videoItem.youtubeId,
        videoId: videoItem.youtubeId,
        youtubeUrl,
        youtubeSource: '內政部消防署官方頻道',
        youtubeLabel: '內政部消防署官方 YouTube',
        localSrc: '',
        defaultSource: 'youtube',
        description: videoItem.description,
        caption: videoItem.description,
        source: '內政部消防署官方頻道',
        duration: videoItem.duration,
      });

      if (result instanceof Node) {
        slotEl.replaceChildren(result);
        return;
      }
      if (typeof result === 'string' && result.trim()) {
        slotEl.innerHTML = result;
        return;
      }
    } catch {
      // 若外部播放器介面不符，優雅降級至內建隱私增強型播放器
    }
  }

  slotEl.innerHTML = `
    <div class="pa-video-fallback">
      <div class="pa-video-frame-wrap">
        <iframe
          src="${esc(embedUrl)}"
          title="${esc(videoItem.title)}"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
        ></iframe>
      </div>
      <div class="pa-video-meta">
        <div>
          <h4 class="pa-video-title">${esc(videoItem.title)}</h4>
          <p class="pa-video-desc">${esc(videoItem.description)}</p>
        </div>
        <a
          class="pa-btn pa-btn--outline"
          href="${esc(youtubeUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          另開 YouTube 觀看
        </a>
      </div>
    </div>
  `;
}

/* ============================================================================
 * 主掛載函式：mountPioneerAppModule(containerEl, context)
 * ========================================================================== */

export function mountPioneerAppModule(containerEl, context = {}) {
  if (!containerEl) return;

  const esc =
    typeof context?.escapeHtml === 'function'
      ? context.escapeHtml
      : fallbackEscapeHtml;
  const bindLightDismiss =
    typeof context?.setupLightDismissDialog === 'function'
      ? context.setupLightDismissDialog
      : fallbackSetupLightDismissDialog;
  const bindTabs =
    typeof context?.initAccessibleTabs === 'function'
      ? context.initAccessibleTabs
      : fallbackInitAccessibleTabs;

  const data = resolvePioneerData(context?.facts);
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua);
  const isAndroidDevice = /Android/i.test(ua);
  const iosHeroBtnCls = isIosDevice ? 'pa-btn pa-btn--primary' : 'pa-btn pa-btn--dark';
  const androidHeroBtnCls = isAndroidDevice ? 'pa-btn pa-btn--primary' : 'pa-btn pa-btn--secondary';

  const iosQrSvg = buildQrSvgMarkup(
    data.iosUrl,
    '內政部消防署急救先鋒 App iOS App Store 下載 QR Code',
    esc
  );
  const androidQrSvg = buildQrSvgMarkup(
    data.androidUrl,
    '內政部消防署急救先鋒 App Android Google Play 下載 QR Code',
    esc
  );

  containerEl.innerHTML = `
    <div class="pa-module">
      <!-- 區塊一：急救先鋒運作原理與四大安心保障 -->
      <article
        class="pa-section slide-section"
        data-slide-id="pioneer-hero"
        data-slide-title="急救先鋒 App：黃金 4 分鐘與四大安心保障"
      >
        <header class="pa-hero">
          <div class="pa-hero-layout">
            <div class="pa-hero-main">
              <div class="pa-hero-badges">
                <span class="pa-eyebrow">內政部消防署官方免費 App</span>
                <span class="pa-eyebrow pa-eyebrow--gold">119 派遣系統即時連動</span>
              </div>
              <h2 class="pa-hero-title">
                加入《${esc(data.appName)}》，<span class="pa-highlight">500 公尺內搶救黃金 4 分鐘</span>
              </h2>
              <p class="pa-hero-sub">${esc(data.subheadline)}</p>
              <div class="pa-hero-download-row" aria-label="手機直接前往官方商店下載急救先鋒 App">
                <a
                  class="${iosHeroBtnCls}"
                  href="${esc(data.iosUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span aria-hidden="true">🍎</span>
                  <span>App Store 下載（iPhone）</span>
                </a>
                <a
                  class="${androidHeroBtnCls}"
                  href="${esc(data.androidUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span aria-hidden="true">▶</span>
                  <span>Google Play 下載（Android）</span>
                </a>
              </div>
            </div>
            <aside class="pa-hero-qr-card" aria-label="內政部消防署急救先鋒官方通用下載 QR Code">
              <img
                src="assets/slides/pioneer-app-qr.png"
                alt="內政部消防署急救先鋒 App 官方一碼通用下載 QR Code（自動導向 iOS 或 Android）"
                class="pa-hero-qr-img"
                loading="lazy"
                data-lightbox-src="assets/slides/pioneer-app-qr.png"
                data-lightbox-title="內政部消防署《急救先鋒》App 官方下載 QR Code"
                data-lightbox-caption="手機相機掃描即可自動依系統導向 App Store（iOS）或 Google Play（Android）免費下載。"
                onerror="this.hidden=true;const fb=this.closest('.pa-hero-qr-card')?.querySelector('[data-pa-hero-qr-fallback]');if(fb)fb.hidden=false;"
              >
              <div class="pa-hero-qr-fallback" data-pa-hero-qr-fallback hidden>
                ${iosQrSvg}
              </div>
              <div class="pa-hero-qr-meta">
                <strong>手機立即掃碼免費下載</strong>
                <span>iOS / Android 一碼通用（點擊可放大投影）</span>
                <button type="button" class="pa-btn pa-btn--primary pa-btn--sm" data-pa-open-qr="both">
                  全螢幕雙平台掃碼
                </button>
              </div>
            </aside>
          </div>

          <div class="pa-stat-strip" aria-label="急救先鋒核心數據">
            ${data.stats
              .map(
                (item) => `
              <div class="pa-stat-item">
                <strong class="pa-stat-value">${esc(item.value)}</strong>
                <span class="pa-stat-label">${esc(item.label)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </header>

        <!-- 運作原理 -->
        <div class="pa-block">
          <div class="pa-block-head">
            <h3 class="pa-block-title">運作原理：119 如何同步動員社區救援力？</h3>
            <p class="pa-block-desc">
              救護車抵達現場平均需要 6 至 8 分鐘；透過《急救先鋒》於報案當下同步推播，讓周遭 500 公尺內已受訓的民眾成為最關鍵的「第一線反應員」。
            </p>
          </div>
          <ol class="pa-workflow-grid">
            ${data.workflow
              .map(
                (item) => `
              <li class="pa-workflow-card">
                <span class="pa-workflow-step" aria-hidden="true">STEP ${esc(item.step)}</span>
                <h4 class="pa-workflow-title">${esc(item.title)}</h4>
                <p class="pa-workflow-desc">${esc(item.desc)}</p>
              </li>
            `
              )
              .join('')}
          </ol>
        </div>

        <!-- 四大安心保障 -->
        <div class="pa-block">
          <div class="pa-block-head">
            <h3 class="pa-block-title">四大安心保障：放心下載、無壓力救人</h3>
            <p class="pa-block-desc">
              很多學員會擔心隱私、沒空接案或法律責任——《急救先鋒》與我國法規皆已為熱心民眾做好完整保護。
            </p>
          </div>
          <div class="pa-reassurance-grid">
            ${data.reassurances
              .map(
                (card) => `
              <section class="pa-reassurance-card">
                <div class="pa-reassurance-top">
                  <span class="pa-icon-circle">${renderReassuranceIcon(card.icon)}</span>
                  <span class="pa-pill">${esc(card.badge)}</span>
                </div>
                <h4 class="pa-reassurance-title">${esc(card.title)}</h4>
                <p class="pa-reassurance-desc">${esc(card.desc)}</p>
              </section>
            `
              )
              .join('')}
          </div>
        </div>
      </article>

      <!-- 區塊二：三步驟加入指南與現場掃碼下載 -->
      <article
        class="pa-section slide-section"
        data-slide-id="pioneer-steps"
        data-slide-title="三步驟加入急救先鋒＋現場掃碼下載"
      >
        <div class="pa-block-head pa-block-head--row">
          <div>
            <span class="pa-eyebrow pa-eyebrow--blue">立即行動指南</span>
            <h3 class="pa-block-title">現在就花 1 分鐘，三步驟完成加入</h3>
            <p class="pa-block-desc">
              使用手機瀏覽可直接點選下方商店按鈕免費安裝；若透過電腦或大螢幕觀看，也可點擊右側按鈕開啟全螢幕高對比 QR Code 掃描下載。
            </p>
          </div>
          <button
            type="button"
            class="pa-btn pa-btn--primary pa-btn--lg"
            data-pa-open-qr="both"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
            放大投影 QR Code（全場掃碼）
          </button>
        </div>

        <!-- 三步驟指南 -->
        <ol class="pa-steps-grid">
          ${data.steps
            .map(
              (st) => `
            <li class="pa-step-card">
              <span class="pa-step-num" aria-hidden="true">${esc(st.num)}</span>
              <div>
                <h4 class="pa-step-title">${esc(st.title)}</h4>
                <p class="pa-step-desc">${esc(st.desc)}</p>
              </div>
            </li>
          `
            )
            .join('')}
        </ol>

        <!-- 雙平台下載與 QR Code 卡片 -->
        <div class="pa-download-grid">
          <section class="pa-platform-card pa-platform-card--ios">
            <div class="pa-platform-info">
              <span class="pa-platform-tag">iOS 裝置（iPhone / iPad）</span>
              <h4 class="pa-platform-title">App Store 免費下載</h4>
              <p class="pa-platform-desc">
                打開 iPhone 原生相機對準右側 QR Code，或直接點擊按鈕前往 Apple App Store 官方頁面安裝。
              </p>
              <div class="pa-platform-actions">
                <a
                  class="pa-btn pa-btn--dark"
                  href="${esc(data.iosUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  前往 App Store 下載
                </a>
                <button
                  type="button"
                  class="pa-btn pa-btn--outline"
                  data-pa-open-qr="ios"
                >
                  單獨放大 iOS QR
                </button>
              </div>
              <p class="pa-url-caption">官方連結：${esc(data.iosUrl)}</p>
            </div>
            <div class="pa-qr-frame" role="group" aria-label="iOS App Store 掃碼區">
              ${iosQrSvg}
              <span class="pa-qr-label">iOS App Store</span>
            </div>
          </section>

          <section class="pa-platform-card pa-platform-card--android">
            <div class="pa-platform-info">
              <span class="pa-platform-tag pa-platform-tag--android">Android 裝置（安卓手機）</span>
              <h4 class="pa-platform-title">Google Play 免費下載</h4>
              <p class="pa-platform-desc">
                使用手機相機或 QR 掃描器對準右側條碼，或直接點擊按鈕前往 Google Play 商店官方頁面安裝。
              </p>
              <div class="pa-platform-actions">
                <a
                  class="pa-btn pa-btn--secondary"
                  href="${esc(data.androidUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  前往 Google Play 下載
                </a>
                <button
                  type="button"
                  class="pa-btn pa-btn--outline"
                  data-pa-open-qr="android"
                >
                  單獨放大 Android QR
                </button>
              </div>
              <p class="pa-url-caption">官方連結：${esc(data.androidUrl)}</p>
            </div>
            <div class="pa-qr-frame" role="group" aria-label="Android Google Play 掃碼區">
              ${androidQrSvg}
              <span class="pa-qr-label">Android Google Play</span>
            </div>
          </section>
        </div>
      </article>

      <!-- 區塊三：消防署官方介紹影片（精簡單一官方按鈕＋切換分頁自動停播原影片） -->
      <article
        class="pa-section slide-section"
        data-slide-id="pioneer-video"
        data-slide-title="消防署官方介紹影片：《急救先鋒》"
      >
        <div class="pa-block-head">
          <span class="pa-eyebrow">內政部消防署官方影音</span>
          <h3 class="pa-block-title">官方介紹影片：看見急救先鋒的真實運作</h3>
          <p class="pa-block-desc">
            影片來源均為內政部消防署官方頻道；可切換下方分頁於頁內觀看，或點選影片下方官方連結另開 YouTube 視窗播放。
          </p>
        </div>

        <div class="pa-tabs-wrapper" data-pa-video-tabs>
          <div class="pa-tablist" role="tablist" aria-label="急救先鋒官方影片版本切換">
            ${data.videos
              .map(
                (v, idx) => `
              <button
                type="button"
                role="tab"
                class="pa-tab"
                id="pa-video-tab-${esc(v.id)}"
                aria-selected="${idx === 0 ? 'true' : 'false'}"
                aria-controls="pa-video-panel-${esc(v.id)}"
                tabindex="${idx === 0 ? '0' : '-1'}"
              >
                <span>${esc(v.tabLabel)}</span>
                <span class="pa-tab-badge">${esc(v.duration)}</span>
              </button>
            `
              )
              .join('')}
          </div>

          ${data.videos
            .map(
              (v, idx) => `
            <div
              role="tabpanel"
              class="pa-tabpanel"
              id="pa-video-panel-${esc(v.id)}"
              aria-labelledby="pa-video-tab-${esc(v.id)}"
              ${idx === 0 ? '' : 'hidden'}
            >
              <div class="pa-video-slot" data-pa-video-slot="${esc(v.id)}"></div>
            </div>
          `
            )
            .join('')}
        </div>
      </article>

      <!-- 原生放大投影 QR Code 對話框（closedby="any" + Safari fallback） -->
      <dialog
        class="pa-qr-dialog"
        closedby="any"
        aria-labelledby="pa-qr-dialog-title"
      >
        <div class="pa-qr-dialog-inner">
          <header class="pa-qr-dialog-head">
            <div>
              <span class="pa-eyebrow">全場掃碼投影模式</span>
              <h3 id="pa-qr-dialog-title" class="pa-qr-dialog-title">
                掃描下載內政部消防署《急救先鋒》App
              </h3>
            </div>
            <button
              type="button"
              class="pa-dialog-close"
              data-pa-close-qr
              data-dialog-close
              aria-label="關閉 QR Code 放大投影視窗"
            >
              ✕ 關閉
            </button>
          </header>

          <div class="pa-qr-mode-bar" role="tablist" aria-label="QR Code 投影檢視模式">
            <button
              type="button"
              role="tab"
              class="pa-tab"
              id="pa-qr-tab-both"
              aria-selected="true"
              aria-controls="pa-qr-stage"
              data-pa-qr-mode="both"
              tabindex="0"
            >
              雙平台並列投影
            </button>
            <button
              type="button"
              role="tab"
              class="pa-tab"
              id="pa-qr-tab-ios"
              aria-selected="false"
              aria-controls="pa-qr-stage"
              data-pa-qr-mode="ios"
              tabindex="-1"
            >
              超大 iOS（iPhone）
            </button>
            <button
              type="button"
              role="tab"
              class="pa-tab"
              id="pa-qr-tab-android"
              aria-selected="false"
              aria-controls="pa-qr-stage"
              data-pa-qr-mode="android"
              tabindex="-1"
            >
              超大 Android（安卓）
            </button>
          </div>

          <div id="pa-qr-stage" class="pa-qr-stage" data-mode="both">
            <figure class="pa-qr-stage-card" data-platform="ios">
              <div class="pa-qr-stage-box">${iosQrSvg}</div>
              <figcaption class="pa-qr-stage-caption">
                <strong>iOS（App Store）</strong>
                <span>${esc(data.iosUrl)}</span>
              </figcaption>
            </figure>

            <figure class="pa-qr-stage-card" data-platform="android">
              <div class="pa-qr-stage-box">${androidQrSvg}</div>
              <figcaption class="pa-qr-stage-caption">
                <strong>Android（Google Play）</strong>
                <span>${esc(data.androidUrl)}</span>
              </figcaption>
            </figure>
          </div>

          <footer class="pa-qr-dialog-foot">
            <p>請開啟手機相機對準對應系統條碼即可前往官方商店免費安裝（點擊視窗外側或按 ESC 鍵可關閉）。</p>
          </footer>
        </div>
      </dialog>
    </div>
  `;

  // 1. 嵌入消防署官方影片（透過 context.createVideoPlayer 或保底播放器）
  data.videos.forEach((videoItem) => {
    const slotEl = containerEl.querySelector(
      `[data-pa-video-slot="${videoItem.id}"]`
    );
    if (slotEl) {
      renderVideoInto(slotEl, videoItem, context, esc);
    }
  });

  // 2. 初始化影片分頁無障礙互動，並在切換分頁時停止原播放中的 YouTube iframe 避免重音
  const videoTabsRoot = containerEl.querySelector('[data-pa-video-tabs]');
  if (videoTabsRoot) {
    bindTabs(videoTabsRoot);

    const stopHiddenVideos = () => {
      const panels = videoTabsRoot.querySelectorAll(':scope > [role="tabpanel"]');
      panels.forEach((panel) => {
        if (!panel.hidden) return;
        panel.querySelectorAll('iframe').forEach((frame) => {
          try {
            frame.contentWindow?.postMessage(
              JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
              '*'
            );
          } catch {
            // 跨網域 postMessage 忽略即可
          }
          // 重置 iframe src 以徹底中止背景播放音軌
          const currentSrc = frame.getAttribute('src');
          if (currentSrc) {
            frame.setAttribute('src', currentSrc);
          }
        });
      });
    };

    const outerTablist = videoTabsRoot.querySelector(':scope > [role="tablist"]');
    if (outerTablist) {
      outerTablist.addEventListener('tabs:change', stopHiddenVideos);
      outerTablist.addEventListener('click', () => {
        window.requestAnimationFrame(stopHiddenVideos);
      });
    }
  }

  // 3. 綁定原生 <dialog closedby="any"> 放大投影 QR Code 視窗
  const qrDialog = containerEl.querySelector('.pa-qr-dialog');
  const qrStage = containerEl.querySelector('#pa-qr-stage');
  const qrModeTabs = Array.from(containerEl.querySelectorAll('[data-pa-qr-mode]'));

  if (qrDialog) {
    bindLightDismiss(qrDialog);

    const setQrViewMode = (mode) => {
      const normalized = ['both', 'ios', 'android'].includes(mode) ? mode : 'both';
      if (qrStage) qrStage.dataset.mode = normalized;
      qrModeTabs.forEach((tab) => {
        const active = tab.dataset.paQrMode === normalized;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
      });
    };

    containerEl.querySelectorAll('[data-pa-open-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setQrViewMode(btn.dataset.paOpenQr || 'both');
        if (typeof qrDialog.showModal === 'function') {
          if (!qrDialog.open) qrDialog.showModal();
        } else {
          qrDialog.setAttribute('open', '');
        }
      });
    });

    const closeBtn = qrDialog.querySelector('[data-pa-close-qr]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (typeof qrDialog.close === 'function') qrDialog.close();
        else qrDialog.removeAttribute('open');
      });
    }

    qrModeTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => setQrViewMode(tab.dataset.paQrMode));
      tab.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = (idx + 1) % qrModeTabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + qrModeTabs.length) % qrModeTabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = qrModeTabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          setQrViewMode(qrModeTabs[next].dataset.paQrMode);
          qrModeTabs[next].focus();
        }
      });
    });
  }
}
