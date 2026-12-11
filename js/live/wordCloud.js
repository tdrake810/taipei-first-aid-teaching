/**
 * wordCloud.js — 零相依純前端匿名文字雲渲染引擎（SVG 螺旋防重疊排列）
 *
 * 特色：
 * - 不依賴任何外部函式庫，輸出清晰向量 SVG（全螢幕投影縮放不失真）
 * - 同義詞正規化：忽略全形／半形空白與英文大小寫（例如 " CPR "、"cpr"、"Cpr" 自動合併計數）
 * - 內建簡易中英文不雅字詞遮罩清單，防止投影幕出現不當字眼
 * - 配色嚴格採用 Color Hunt 投影黃金 5 色：#C81E1E #1B3C73 #D97706 #15803D #102542，白底高對比
 */

const CLOUD_PALETTE = [
  '#C81E1E', // 救援緋紅
  '#1B3C73', // 海軍藍
  '#D97706', // 琥珀金
  '#15803D', // 安全綠
  '#102542', // 深海藍墨
];

/** 常見急救英文縮寫優先顯示大寫 */
const UPPERCASE_ACRONYMS = new Set([
  'CPR',
  'AED',
  'OHCA',
  'EMS',
  'EMT',
  'BLS',
  'DA-CPR',
  'CAB',
  'FAST',
  'APP',
]);

/** 簡易不雅字詞遮罩清單（繁中／英文常見髒話與惡意字眼） */
const PROFANITY_PATTERNS = [
  /幹你[娘母媽]/gi,
  /操你[媽馬]/gi,
  /他媽的/gi,
  /媽的/gi,
  /靠北|靠腰|靠盃/gi,
  /三小|殺小/gi,
  /白癡|白痴|智障|腦殘|廢物|垃圾人/gi,
  /去死|死全家/gi,
  /機掰|雞掰|膣屄|懶覺|覽趴/gi,
  /\b(?:fuck|f\*+k|shit|bitch|asshole|bastard|dick|pussy|cunt|nigger|slut|whore)\b/gi,
];

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 遮罩不雅字詞
 * @param {string} raw
 * @returns {string}
 */
export function maskProfanity(raw) {
  let text = String(raw ?? '').trim();
  if (!text) return '';
  for (const pattern of PROFANITY_PATTERNS) {
    text = text.replace(pattern, '***');
  }
  return text;
}

/**
 * 產生同義詞正規化比對鍵：移除全形／半形空白，英文轉小寫
 * @param {string} raw
 * @returns {string}
 */
export function normalizeWordKey(raw) {
  return String(raw ?? '')
    .replace(/[\u3000\s]+/g, '')
    .toLowerCase();
}

/**
 * 整理單一顯示詞彙（移除多餘全形／半形空白，常見急救縮寫統一大寫）
 * @param {string} raw
 * @returns {string}
 */
function formatDisplayWord(raw) {
  const cleaned = String(raw ?? '')
    .replace(/\u3000/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const upper = cleaned.toUpperCase();
  if (UPPERCASE_ACRONYMS.has(upper)) return upper;
  return cleaned;
}

/**
 * 統計並聚合匿名作答清單
 * @param {Array<string | { text: string }>} answers
 * @returns {Array<{ key: string, label: string, count: number }>}
 */
export function aggregateWords(answers) {
  if (!Array.isArray(answers) || answers.length === 0) return [];

  const buckets = new Map();

  for (const entry of answers) {
    const rawText = typeof entry === 'string' ? entry : entry?.text;
    const masked = maskProfanity(rawText);
    const display = formatDisplayWord(masked);
    if (!display) continue;

    // 若整句皆被遮罩為 *** 則不列入統計
    if (/^\*+$/.test(display)) continue;

    const key = normalizeWordKey(display);
    if (!key) continue;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { key, count: 0, forms: new Map() };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    bucket.forms.set(display, (bucket.forms.get(display) || 0) + 1);
  }

  return Array.from(buckets.values())
    .map((bucket) => {
      // 挑選同義群組中出現最多次的顯示寫法（若有大寫縮寫優先）
      let bestLabel = bucket.key;
      let bestFreq = -1;
      for (const [form, freq] of bucket.forms.entries()) {
        if (
          freq > bestFreq ||
          (freq === bestFreq && UPPERCASE_ACRONYMS.has(form))
        ) {
          bestLabel = form;
          bestFreq = freq;
        }
      }
      return {
        key: bucket.key,
        label: bestLabel,
        count: bucket.count,
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-Hant'));
}

/**
 * 估算中英混排字詞在指定字級下的視覺外框寬高（用於防重疊螺旋配置）
 * @param {string} text
 * @param {number} fontSize
 */
function measureWordBox(text, fontSize) {
  let units = 0;
  for (const ch of text) {
    // CJK 與全形字元約佔 1.05em，英數與半形符號約佔 0.62em
    if (/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(ch)) {
      units += 1.06;
    } else if (ch === ' ') {
      units += 0.35;
    } else {
      units += 0.64;
    }
  }
  const width = Math.max(fontSize * 1.4, units * fontSize) + 14;
  const height = fontSize * 1.24 + 8;
  return { width, height };
}

/**
 * 檢查兩個矩形（以中心點與寬高定義）是否重疊
 */
function boxesOverlap(a, b) {
  return !(
    a.x + a.w / 2 <= b.x - b.w / 2 ||
    a.x - a.w / 2 >= b.x + b.w / 2 ||
    a.y + a.h / 2 <= b.y - b.h / 2 ||
    a.y - a.h / 2 >= b.y + b.h / 2
  );
}

/**
 * 以阿基米德螺旋排列計算所有字詞座標（避免重疊並保持畫布美觀置中）
 * @param {Array<{ key: string, label: string, count: number }>} items
 * @param {{ width: number, height: number, minFont: number, maxFont: number }} layout
 */
export function layoutWordCloud(items, layout) {
  const { width, height, minFont, maxFont } = layout;
  if (!items.length) return [];

  const maxCount = items[0].count;
  const minCount = items[items.length - 1].count;
  const countSpan = Math.max(1, maxCount - minCount);

  const cx = width / 2;
  const cy = height / 2;
  const aspectX = width / Math.max(1, height);
  const placed = [];

  // 最多顯示前 55 組高頻詞確保畫面清晰不雜亂
  const visibleItems = items.slice(0, 55);

  visibleItems.forEach((item, index) => {
    const ratio =
      maxCount === minCount ? (index === 0 ? 1 : Math.max(0.35, 1 - index * 0.08)) : (item.count - minCount) / countSpan;
    // 以開根號曲線緩和字級差距，兼顧高頻突出與低頻可讀
    const rawSize = minFont + Math.sqrt(ratio) * (maxFont - minFont);
    let fontSize = Math.round(rawSize);

    // 若單詞本身極長（例如接近 20 字），自動微幅下修字級避免超出畫布寬度
    let box = measureWordBox(item.label, fontSize);
    const maxAllowedW = width * 0.86;
    if (box.width > maxAllowedW) {
      fontSize = Math.max(14, Math.floor((fontSize * maxAllowedW) / box.width));
      box = measureWordBox(item.label, fontSize);
    }

    const color = CLOUD_PALETTE[index % CLOUD_PALETTE.length];
    const fontWeight = ratio >= 0.55 || index < 3 ? 900 : 700;

    // 螺旋尋位（最多嘗試 360 步，若畫布較滿則微縮字級再嘗試一輪）
    let chosen = null;
    for (let shrinkPass = 0; shrinkPass < 2 && !chosen; shrinkPass++) {
      if (shrinkPass === 1) {
        fontSize = Math.max(14, Math.round(fontSize * 0.8));
        box = measureWordBox(item.label, fontSize);
      }

      const startAngle = (index * 137.5 * Math.PI) / 180; // 黃金角分散起始方向
      for (let step = 0; step < 420; step++) {
        const theta = startAngle + step * 0.34;
        const radius = step === 0 && index === 0 ? 0 : 4.2 * Math.sqrt(step * 4.5);
        const x = cx + Math.cos(theta) * radius * aspectX * 0.88;
        const y = cy + Math.sin(theta) * radius * 0.82;

        const candidate = { x, y, w: box.width, h: box.height };
        const inBounds =
          x - box.width / 2 >= 10 &&
          x + box.width / 2 <= width - 10 &&
          y - box.height / 2 >= 10 &&
          y + box.height / 2 <= height - 10;

        if (!inBounds) continue;
        if (placed.every((p) => !boxesOverlap(candidate, p))) {
          chosen = {
            ...item,
            x,
            y,
            w: box.width,
            h: box.height,
            fontSize,
            fontWeight,
            color,
          };
          break;
        }
      }
    }

    if (chosen) {
      placed.push(chosen);
    }
  });

  return placed;
}

/**
 * 繪製文字雲至指定容器元素（純白底、響應式 SVG）
 * @param {HTMLElement} containerEl
 * @param {Array<string | { text: string }>} answers
 * @param {{ width?: number, height?: number, minFont?: number, maxFont?: number, emptyText?: string }} [options]
 * @returns {Array<{ key: string, label: string, count: number }>} 聚合後的詞頻陣列
 */
export function renderWordCloud(containerEl, answers, options = {}) {
  const aggregated = aggregateWords(answers);
  if (!containerEl) return aggregated;

  const width = options.width || 800;
  const height = options.height || 440;
  const minFont = options.minFont || 20;
  const maxFont = options.maxFont || 68;
  const emptyText = options.emptyText || '等待學員送出關鍵字，作答將即時浮現於此……';

  if (aggregated.length === 0) {
    containerEl.innerHTML = `
      <div class="live-cloud-empty" role="status">
        <span class="live-cloud-empty-icon" aria-hidden="true">☁️</span>
        <p>${escapeXml(emptyText)}</p>
      </div>
    `;
    return aggregated;
  }

  const placed = layoutWordCloud(aggregated, { width, height, minFont, maxFont });

  const wordsSvg = placed
    .map(
      (w) => `
      <g class="live-cloud-word" transform="translate(${w.x.toFixed(1)}, ${w.y.toFixed(1)})">
        <title>${escapeXml(w.label)}（出現 ${w.count} 次）</title>
        <text
          text-anchor="middle"
          dominant-baseline="central"
          fill="${w.color}"
          font-size="${w.fontSize}"
          font-weight="${w.fontWeight}"
          font-family="'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"
        >${escapeXml(w.label)}</text>
      </g>
    `
    )
    .join('');

  const srSummary = aggregated
    .slice(0, 15)
    .map((item) => `${item.label}（${item.count}次）`)
    .join('、');

  containerEl.innerHTML = `
    <svg
      class="live-cloud-svg"
      viewBox="0 0 ${width} ${height}"
      role="img"
      aria-label="匿名文字雲，共 ${aggregated.length} 組關鍵詞。高頻詞彙：${escapeXml(srSummary)}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="${width}" height="${height}" fill="#FFFFFF" rx="12" />
      ${wordsSvg}
    </svg>
  `;

  return aggregated;
}
