/**
 * 課後回饋與提問留言板模組
 *
 * 導出：mountFeedbackModule(containerEl, context)
 *
 * 符合現代網頁表單與無障礙規範：
 * - 所有欄位皆具可見 <label> 或 <fieldset>/<legend>
 * - 支援 :user-invalid / :user-valid，並同步更新 aria-invalid 與 aria-describedby
 * - 觸控目標 min-height: 48px、字級 font-size: max(1rem, 1em) 防止行動裝置縮放
 * - 內建中文輸入法（IME）isComposing 防誤觸保護與反機器人蜜罐欄位
 * - 嚴格防 XSS：所有使用者內容一律經 escapeHtml / textContent 安全渲染
 * - 支援三種資料模式（local / googleForm / firebase）、講師雲端設定 dialog 與含 UTF-8 BOM 之 CSV 匯出
 */

import {
  FEEDBACK_STORAGE_KEYS,
  defaultGoogleFormViewUrl,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  getFeedbackConfig,
  saveFeedbackConfig,
  resetFeedbackConfig,
  getModeMeta,
  validateFeedbackConfig,
  parseGoogleFormPrefillUrl,
  buildFirestoreCollectionUrl,
  testFeedbackConnection,
} from '../config/feedbackConfig.js';

const UNIT_OPTIONS = [
  'CPR 與 AED 操作',
  '哈姆立克異物哽塞',
  '大出血壓迫與止血帶',
  '急救先鋒 App 認識',
  '互動情境測驗',
];

const ROLE_OPTIONS = [
  '社區民眾',
  '托育人員／保母',
  '學校師生',
  '企業／機關員工',
  '志工／社區守望相助',
  '醫護／救護相關人員',
  '其他',
];

const APP_STATUS_OPTIONS = [
  { value: '已下載並準備註冊', willing: true },
  { value: '課後會立即下載', willing: true },
  { value: '本來就已安裝', willing: true },
  { value: '暫時觀望中', willing: false },
];

const RATING_LABELS = {
  1: '1 星 — 仍有很大改進空間',
  2: '2 星 — 部分內容不太清楚',
  3: '3 星 — 尚可，符合基本期待',
  4: '4 星 — 很實用，講解清晰',
  5: '5 星 — 非常滿意，收穫滿滿！',
};

/**
 * 3 則寫實繁體中文示範學員回饋（開箱即讓留言牆與統計卡片具參考價值）
 */
const DEMO_ENTRIES = [
  {
    id: 'demo-1',
    nickname: '林阿姨（居家保母）',
    role: '托育人員／保母',
    rating: 5,
    helpfulUnits: ['哈姆立克異物哽塞', 'CPR 與 AED 操作'],
    appStatus: '已下載並準備註冊',
    comment:
      '今天才知道一歲以下嬰兒哽塞絕對不能做腹部推擠，要改用「五下拍背、五下壓胸」！老師現場示範加上網站的圖解很清楚，回家要立刻分享給保母群組的姊妹們。',
    createdAt: '2026-03-15T10:42:00+08:00',
    source: 'demo',
  },
  {
    id: 'demo-2',
    nickname: '陳先生',
    role: '社區民眾',
    rating: 5,
    helpfulUnits: ['CPR 與 AED 操作', '急救先鋒 App 認識'],
    appStatus: '已下載並準備註冊',
    comment:
      '搭配 110 BPM 節拍器練習壓胸真的很有感，原來一分鐘壓 100 到 120 下比想像中還快！剛才也在教室掃碼裝了《急救先鋒》，得知平時不記錄軌跡又有 14-2 條免責保障就安心多了。',
    createdAt: '2026-03-18T14:15:00+08:00',
    source: 'demo',
  },
  {
    id: 'demo-3',
    nickname: '王小雯（職安專員）',
    role: '企業／機關員工',
    rating: 4,
    helpfulUnits: ['大出血壓迫與止血帶', '互動情境測驗'],
    appStatus: '課後會立即下載',
    comment:
      '大出血直接加壓與止血帶綁紮「高而緊」並記錄時間的觀念非常受用！想請問老師：公司醫藥箱採購止血帶時，有沒有建議認明的認證標章，避免買到一拉就斷的廉價仿品？',
    createdAt: '2026-03-21T16:28:00+08:00',
    source: 'demo',
  },
];

/* ============================================================================
 * 安全工具函式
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
  if (!dialogEl || dialogEl.dataset.fbLightDismissBound === '1') return;
  dialogEl.dataset.fbLightDismissBound = '1';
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

function isWillingAppStatus(status) {
  const found = APP_STATUS_OPTIONS.find((opt) => opt.value === status);
  return found ? found.willing : false;
}

function formatDisplayTime(isoString) {
  try {
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return '剛剛';
    return new Intl.DateTimeFormat('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dt);
  } catch {
    return '剛剛';
  }
}

function normalizeEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const ratingNum = Math.min(5, Math.max(1, Number(raw.rating) || 5));
  const units = Array.isArray(raw.helpfulUnits)
    ? raw.helpfulUnits.map((u) => String(u).trim()).filter(Boolean)
    : [];

  return {
    id: String(raw.id || `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    nickname: String(raw.nickname || '熱心學員').trim().slice(0, 30) || '熱心學員',
    role: String(raw.role || '社區民眾').trim().slice(0, 40),
    rating: ratingNum,
    helpfulUnits: units,
    appStatus: String(raw.appStatus || '課後會立即下載').trim(),
    comment: String(raw.comment || '').trim().slice(0, 500),
    createdAt: raw.createdAt || new Date().toISOString(),
    source: raw.source || 'local',
  };
}

/* ============================================================================
 * 本機儲存讀寫（localStorage）
 * ========================================================================== */

function loadLocalEntries() {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEYS.entries);
    if (!raw) {
      const seeded = DEMO_ENTRIES.map((item) => ({ ...item }));
      window.localStorage.setItem(
        FEEDBACK_STORAGE_KEYS.entries,
        JSON.stringify(seeded)
      );
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEMO_ENTRIES.map((item) => ({ ...item }));
    return parsed.map(normalizeEntry).filter(Boolean);
  } catch {
    return DEMO_ENTRIES.map((item) => ({ ...item }));
  }
}

function saveLocalEntries(entries) {
  try {
    window.localStorage.setItem(
      FEEDBACK_STORAGE_KEYS.entries,
      JSON.stringify(entries)
    );
  } catch {
    // 略過無痕模式寫入限制
  }
}

/* ============================================================================
 * Google 表單背景送出（URLSearchParams + no-cors + 10 秒逾時保護）
 * ========================================================================== */

async function submitToGoogleForm(entry, googleConfig) {
  const { actionUrl, entries } = googleConfig;
  const params = new URLSearchParams();
  params.append('fvv', '1');

  if (entries.nickname) params.append(entries.nickname, entry.nickname);
  if (entries.role) params.append(entries.role, entry.role);
  if (entries.rating) params.append(entries.rating, String(entry.rating));
  if (entries.helpfulUnits && entry.helpfulUnits.length > 0) {
    // 選填核取方塊：僅於學員有勾選時才逐筆 append，未勾選則不送該欄位（避免 Google 表單 HTTP 400 靜默拒收）
    entry.helpfulUnits.forEach((unit) => {
      params.append(entries.helpfulUnits, unit);
    });
  }
  if (entries.appStatus) params.append(entries.appStatus, entry.appStatus);
  if (entries.comment) params.append(entries.comment, entry.comment);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    await fetch(actionUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: params.toString(),
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/* ============================================================================
 * Firebase Firestore REST API 讀寫
 * ========================================================================== */

function toFirestoreDocument(entry) {
  return {
    fields: {
      nickname: { stringValue: entry.nickname },
      role: { stringValue: entry.role },
      rating: { integerValue: String(entry.rating) },
      helpfulUnits: {
        arrayValue: {
          values: entry.helpfulUnits.map((u) => ({ stringValue: u })),
        },
      },
      appStatus: { stringValue: entry.appStatus },
      comment: { stringValue: entry.comment },
      createdAt: { timestampValue: entry.createdAt },
    },
  };
}

function fromFirestoreDocument(doc) {
  const f = doc?.fields || {};
  const unitsRaw = f.helpfulUnits?.arrayValue?.values || [];
  const docId = typeof doc?.name === 'string' ? doc.name.split('/').pop() : '';

  return normalizeEntry({
    id: docId || `fs-${Math.random().toString(36).slice(2, 9)}`,
    nickname: f.nickname?.stringValue || '熱心學員',
    role: f.role?.stringValue || '社區民眾',
    rating: Number(f.rating?.integerValue || f.rating?.doubleValue || 5),
    helpfulUnits: unitsRaw.map((v) => v?.stringValue).filter(Boolean),
    appStatus: f.appStatus?.stringValue || '課後會立即下載',
    comment: f.comment?.stringValue || '',
    createdAt:
      f.createdAt?.timestampValue ||
      f.createdAt?.stringValue ||
      doc?.createTime ||
      new Date().toISOString(),
    source: 'firebase',
  });
}

async function fetchFirebaseEntries(firebaseConfig) {
  const baseUrl = buildFirestoreCollectionUrl(firebaseConfig);
  const sep = baseUrl.includes('?') ? '&' : '?';
  const url = `${baseUrl}${sep}pageSize=100`;

  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  const docs = Array.isArray(data.documents) ? data.documents : [];
  return docs
    .map(fromFirestoreDocument)
    .filter((item) => item && item.comment)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

async function postFirebaseEntry(entry, firebaseConfig) {
  const url = buildFirestoreCollectionUrl(firebaseConfig);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toFirestoreDocument(entry)),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const createdDoc = await res.json();
  return fromFirestoreDocument(createdDoc);
}

/* ============================================================================
 * CSV 匯出（含 UTF-8 BOM 與試算表公式注入防護）
 * ========================================================================== */

function escapeCsvCell(value) {
  let str = String(value ?? '').replace(/\r\n|\r|\n/g, ' ');
  // 防止 Excel / Sheets 公式注入（CSV Injection）
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportEntriesAsCsv(entries) {
  const headers = [
    '送出時間',
    '暱稱',
    '參與身份',
    '星等評分',
    '最有收穫單元',
    '急救先鋒App下載狀態',
    '心得或提問',
    '資料來源',
  ];

  const sourceLabelMap = {
    demo: '示範資料',
    local: '本機留言',
    googleForm: 'Google表單同步',
    firebase: 'Firebase雲端',
  };

  const rows = entries.map((item) => [
    formatDisplayTime(item.createdAt),
    item.nickname,
    item.role,
    `${item.rating}`,
    item.helpfulUnits.join('、'),
    item.appStatus,
    item.comment,
    sourceLabelMap[item.source] || item.source,
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];

  // 加上 UTF-8 BOM (\uFEFF)，確保 Windows / macOS Excel 開啟繁體中文不亂碼
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  const filename = `急救宣導課後回饋_${stamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ============================================================================
 * 主掛載函式：mountFeedbackModule(containerEl, context)
 * ========================================================================== */

export function mountFeedbackModule(containerEl, context = {}) {
  if (!containerEl) return;

  const esc =
    typeof context?.escapeHtml === 'function'
      ? context.escapeHtml
      : fallbackEscapeHtml;
  const bindLightDismiss =
    typeof context?.setupLightDismissDialog === 'function'
      ? context.setupLightDismissDialog
      : fallbackSetupLightDismissDialog;

  let currentConfig = getFeedbackConfig();
  let entries = loadLocalEntries();
  let activeUnitFilter = 'all';
  let isComposing = false;
  let isSubmitting = false;

  containerEl.innerHTML = `
    <div class="fb-module">
      <!-- 區塊一：課後回饋統計儀表板 + 填寫表單 -->
      <article
        class="fb-section slide-section"
        data-slide-id="feedback-form"
        data-slide-title="課後回饋與提問留言板"
      >
        <header class="fb-header">
          <div class="fb-header-text">
            <div class="fb-header-badges">
              <span class="fb-eyebrow">課後意見與 Q&amp;A</span>
              <span class="fb-mode-badge fb-badge--realtime" data-fb-mode-badge>
                ✅ 填寫後將直接送達授課團隊
              </span>
            </div>
            <h2 class="fb-title">課後學習回饋與提問留言板</h2>
            <p class="fb-subtitle">
              感謝參與本次急救宣導課程！歡迎留下您的學習心得、想進一步釐清的急救問題，或對課程的寶貴建議。
            </p>
          </div>
        </header>

        <!-- 回饋摘要統計卡片（誠實標註範例與本裝置紀錄範圍） -->
        <section class="fb-stats-grid" aria-label="課後回饋摘要">
          <div class="fb-stat-card">
            <span class="fb-stat-label">平均滿意度</span>
            <div class="fb-stat-value-row">
              <strong class="fb-stat-number" data-fb-stat-rating>—</strong>
              <span class="fb-stat-stars" data-fb-stat-stars aria-hidden="true"></span>
            </div>
            <span class="fb-stat-sub" data-fb-stat-rating-sub>滿分 5.0 顆星</span>
          </div>

          <div class="fb-stat-card">
            <span class="fb-stat-label">頁內回饋紀錄</span>
            <div class="fb-stat-value-row">
              <strong class="fb-stat-number" data-fb-stat-count>0</strong>
              <span class="fb-stat-unit">則</span>
            </div>
            <span class="fb-stat-sub" data-fb-stat-source-hint>含精選回饋範例與本裝置留存紀錄</span>
          </div>

          <div class="fb-stat-card fb-stat-card--accent">
            <span class="fb-stat-label">《急救先鋒》App 下載意願</span>
            <div class="fb-stat-value-row">
              <strong class="fb-stat-number" data-fb-stat-app-rate>0%</strong>
            </div>
            <span class="fb-stat-sub" data-fb-stat-app-sub>已安裝或課後立即下載比例</span>
          </div>
        </section>

        <!-- 課後回饋表單 -->
        <form class="fb-form" data-fb-form novalidate>
          <h3 class="fb-form-heading">填寫您的課後回饋或提問</h3>

          <!-- 防呆蜜罐（僅供反機器人，人類與螢幕報讀器皆不可見） -->
          <div class="fb-honeypot" aria-hidden="true">
            <label for="fb-hp-field">請勿填寫此欄位</label>
            <input
              type="text"
              id="fb-hp-field"
              name="hp_field_9x"
              tabindex="-1"
              autocomplete="new-password"
            />
          </div>

          <div class="fb-form-row">
            <!-- 暱稱 -->
            <div class="fb-field">
              <label class="fb-label" for="fb-nickname">
                暱稱 <span class="fb-optional">（選填，留空顯示「熱心學員」）</span>
              </label>
              <input
                type="text"
                id="fb-nickname"
                name="nickname"
                class="fb-input"
                maxlength="30"
                autocomplete="nickname"
                placeholder="例如：陳小姐、志工阿明"
                aria-invalid="false"
                aria-describedby="fb-nickname-hint fb-nickname-error"
              />
              <p class="fb-hint" id="fb-nickname-hint">最多 30 字，無須填寫真實全名以保護隱私。</p>
              <p class="fb-error" id="fb-nickname-error" role="alert"></p>
            </div>

            <!-- 參與身份 -->
            <div class="fb-field">
              <label class="fb-label" for="fb-role">
                參與身份 <span class="fb-required" aria-hidden="true">*</span>
              </label>
              <select
                id="fb-role"
                name="role"
                class="fb-select"
                required
                aria-required="true"
                aria-invalid="false"
                aria-describedby="fb-role-error"
              >
                <option value="">請選擇您的參與身份</option>
                ${ROLE_OPTIONS.map(
                  (role) => `<option value="${esc(role)}">${esc(role)}</option>`
                ).join('')}
              </select>
              <p class="fb-error" id="fb-role-error" role="alert"></p>
            </div>
          </div>

          <!-- 1-5 星評分 -->
          <fieldset
            class="fb-fieldset"
            data-fb-rating-group
            aria-describedby="fb-rating-live fb-rating-error"
          >
            <legend class="fb-label">
              課程整體滿意度（1–5 星） <span class="fb-required" aria-hidden="true">*</span>
            </legend>
            <div class="fb-star-group" role="radiogroup" aria-label="1 到 5 星課程評分">
              ${[1, 2, 3, 4, 5]
                .map(
                  (star) => `
                <label class="fb-star-option" for="fb-rating-${star}">
                  <input
                    type="radio"
                    id="fb-rating-${star}"
                    name="rating"
                    value="${star}"
                    required
                    ${star === 5 ? 'checked' : ''}
                    class="fb-sr-radio"
                  />
                  <span class="fb-star-face" aria-hidden="true">★</span>
                  <span class="fb-star-num">${star} 星</span>
                </label>
              `
                )
                .join('')}
            </div>
            <p class="fb-hint fb-rating-live" id="fb-rating-live" aria-live="polite">
              已選擇：${esc(RATING_LABELS[5])}
            </p>
            <p class="fb-error" id="fb-rating-error" role="alert"></p>
          </fieldset>

          <!-- 最有收穫單元（複選） -->
          <fieldset class="fb-fieldset">
            <legend class="fb-label">
              最有收穫的教學單元 <span class="fb-optional">（可複選）</span>
            </legend>
            <div class="fb-chip-grid">
              ${UNIT_OPTIONS.map(
                (unit, idx) => `
                <label class="fb-chip-option" for="fb-unit-${idx}">
                  <input
                    type="checkbox"
                    id="fb-unit-${idx}"
                    name="helpfulUnits"
                    value="${esc(unit)}"
                    class="fb-chip-input"
                  />
                  <span class="fb-chip-text">${esc(unit)}</span>
                </label>
              `
              ).join('')}
            </div>
          </fieldset>

          <!-- 是否已下載急救先鋒 App（單選） -->
          <fieldset
            class="fb-fieldset"
            data-fb-app-group
            aria-describedby="fb-app-error"
          >
            <legend class="fb-label">
              是否已下載《急救先鋒》App？ <span class="fb-required" aria-hidden="true">*</span>
            </legend>
            <div class="fb-radio-grid">
              ${APP_STATUS_OPTIONS.map(
                (opt, idx) => `
                <label class="fb-radio-option" for="fb-app-${idx}">
                  <input
                    type="radio"
                    id="fb-app-${idx}"
                    name="appStatus"
                    value="${esc(opt.value)}"
                    required
                    class="fb-radio-input"
                  />
                  <span>${esc(opt.value)}</span>
                </label>
              `
              ).join('')}
            </div>
            <p class="fb-error" id="fb-app-error" role="alert"></p>
          </fieldset>

          <!-- 心得或提問（必填） -->
          <div class="fb-field">
            <div class="fb-label-row">
              <label class="fb-label" for="fb-comment">
                學習心得或課後提問 <span class="fb-required" aria-hidden="true">*</span>
              </label>
              <span class="fb-char-count" data-fb-char-count aria-live="polite">0 / 500</span>
            </div>
            <textarea
              id="fb-comment"
              name="comment"
              class="fb-textarea"
              rows="4"
              required
              minlength="5"
              maxlength="500"
              aria-required="true"
              aria-invalid="false"
              aria-describedby="fb-comment-hint fb-comment-error"
              placeholder="請輸入至少 5 個字：分享今天印象最深的重點，或留下任何急救疑問讓講師回應……"
            ></textarea>
            <p class="fb-hint" id="fb-comment-hint">
              請至少輸入 5 字（最多 500 字），填寫完成點擊下方按鈕即可送出。
            </p>
            <p class="fb-error" id="fb-comment-error" role="alert"></p>
          </div>

          <!-- 表單狀態通知列與送出按鈕 -->
          <div class="fb-form-footer">
            <div class="fb-status-wrap">
              <div class="fb-status-banner" data-fb-form-status role="status" aria-live="polite"></div>
              <div class="fb-post-submit-cta" data-fb-post-cta hidden>
                <a class="fb-btn fb-btn--secondary" href="#section-pioneer-app">
                  📲 順手前往下載《急救先鋒》App
                </a>
              </div>
            </div>
            <button type="submit" class="fb-btn fb-btn--primary fb-btn--lg" data-fb-submit>
              送出回饋與提問
            </button>
          </div>

          <!-- 低調備援連結（不與主表單動線打架） -->
          <p class="fb-fallback-row">
            若無法順利送出，亦可
            <a
              class="fb-fallback-link"
              href="${esc(defaultGoogleFormViewUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              data-fb-direct-form-link
            >改由 Google 表單原頁填寫 ↗</a>
          </p>
        </form>
      </article>

      <!-- 區塊二：可篩選的精選回饋與本裝置留存紀錄 -->
      <article
        class="fb-section slide-section"
        data-slide-id="feedback-wall"
        data-slide-title="精選課後回饋範例與留存紀錄"
      >
        <div class="fb-wall-header">
          <div>
            <h3 class="fb-wall-title" data-fb-wall-title>精選課後回饋範例＆本裝置留存紀錄</h3>
            <p class="fb-wall-desc" data-fb-wall-desc>
              您的回饋送出後會直接傳送給授課團隊；下方展示精選學員心得範例與您在本裝置留下的紀錄，可依單元快速篩選。
            </p>
          </div>
          <button
            type="button"
            class="fb-btn fb-btn--outline"
            data-fb-refresh-cloud
            hidden
          >
            ↻ 重新整理雲端留言
          </button>
        </div>

        <div class="fb-filter-bar" role="group" aria-label="依教學單元篩選留言" data-fb-filter-bar></div>

        <div class="fb-wall-grid" data-fb-wall-grid aria-live="polite"></div>

        <!-- 低調頁尾講師管理入口（不干擾一般學員操作） -->
        <footer class="fb-instructor-foot" aria-label="講師進階工具">
          <button type="button" class="fb-text-link" data-fb-open-settings>
            講師管理與匯出設定
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" class="fb-text-link" data-fb-export-csv>
            匯出本機紀錄（CSV）
          </button>
        </footer>
      </article>

      <!-- 原生講師雲端串接設定 Dialog（closedby="any" + Safari fallback） -->
      <dialog
        class="fb-settings-dialog"
        closedby="any"
        aria-labelledby="fb-settings-title"
      >
        <form class="fb-settings-form" data-fb-settings-form novalidate>
          <header class="fb-dialog-head">
            <div>
              <span class="fb-eyebrow">講師專用設定</span>
              <h3 id="fb-settings-title" class="fb-dialog-title">課後回饋雲端串接設定</h3>
            </div>
            <button
              type="button"
              class="fb-dialog-close"
              data-fb-close-settings
              data-dialog-close
              aria-label="關閉雲端串接設定視窗"
            >
              ✕ 關閉
            </button>
          </header>

          <div class="fb-dialog-body">
            <!-- 置頂顯示：專屬 Google 表單串接狀態卡（僅講師設定視窗可見） -->
            <section class="fb-bound-card" aria-labelledby="fb-bound-card-title">
              <div class="fb-bound-card-head">
                <h4 id="fb-bound-card-title" class="fb-bound-card-title">
                  📋 課程專屬 Google 表單雲端串接狀態
                </h4>
                <span class="fb-bound-state is-ready" data-fb-bound-state>✅ 背景自動寫入已啟用</span>
              </div>
              <p class="fb-bound-card-note" data-fb-bound-note>
                已正式綁定公開表單提交端點與全部 6 組欄位對應 ID，學員送出回饋時會自動寫入課程 Google 表單與試算表。如需更換為另一份表單，可於下方貼上新表單的預先填入連結一鍵切換。
              </p>
              <div class="fb-bound-actions">
                <a
                  class="fb-btn fb-btn--outline"
                  href="${esc(defaultGoogleFormViewUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  📝 檢視公開表單填寫頁
                </a>
                <button
                  type="button"
                  class="fb-btn fb-btn--secondary"
                  data-fb-jump-prefill
                >
                  ⚡ 更換表單（貼上預填連結）
                </button>
                <button
                  type="button"
                  class="fb-btn fb-btn--outline"
                  data-fb-export-csv
                >
                  ⬇ 匯出本機紀錄（CSV）
                </button>
              </div>
            </section>

            <fieldset class="fb-fieldset">
              <legend class="fb-label">選擇資料儲存與同步模式</legend>
              <div class="fb-mode-cards">
                <label class="fb-mode-option">
                  <input type="radio" name="cfgMode" value="local" />
                  <span>
                    <strong>本機模式（localStorage）</strong>
                    <small>預設免設定立即可用，資料保留於本機瀏覽器並支援匯出 CSV。</small>
                  </span>
                </label>

                <label class="fb-mode-option">
                  <input type="radio" name="cfgMode" value="googleForm" />
                  <span>
                    <strong>Google 表單串接（formResponse）</strong>
                    <small>學員送出時背景 no-cors 寫入 Google 表單與試算表，零費用免維護伺服器。</small>
                  </span>
                </label>

                <label class="fb-mode-option">
                  <input type="radio" name="cfgMode" value="firebase" />
                  <span>
                    <strong>Firebase Firestore 即時牆（REST API）</strong>
                    <small>全場學員手機與講師投影畫面跨裝置即時同步，適合大班互動 Q&amp;A。</small>
                  </span>
                </label>
              </div>
            </fieldset>

            <!-- Google 表單參數區塊 -->
            <section class="fb-cfg-panel" data-fb-panel="googleForm" hidden>
              <h4 class="fb-cfg-panel-title">Google 表單串接精靈（免手抄 entry ID）</h4>

              <!-- (a) 貼上預填連結一鍵自動解析 -->
              <div class="fb-prefill-box">
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-prefill">
                    ⚡ 貼上 Google 表單「預先填入的連結」一鍵自動解析
                  </label>
                  <textarea
                    id="cfg-gf-prefill"
                    name="gfPrefillUrl"
                    class="fb-textarea fb-textarea--compact"
                    rows="2"
                    placeholder="貼上完整網址，例如：https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry.111=..."
                  ></textarea>
                </div>
                <div class="fb-prefill-actions">
                  <button
                    type="button"
                    class="fb-btn fb-btn--primary"
                    data-fb-parse-prefill
                  >
                    ⚡ 一鍵自動解析並填入下方欄位
                  </button>
                  <span class="fb-hint">
                    系統會自動將 <code>viewform</code> 轉為 <code>formResponse</code>，並抽出全部 6 組 <code>entry.xxx</code> ID。
                  </span>
                </div>
                <div
                  class="fb-status-banner"
                  data-fb-prefill-status
                  role="status"
                  aria-live="polite"
                ></div>
              </div>

              <!-- (b) 10 秒自動建立 Google 表單（Google Apps Script）折疊精靈 -->
              <details class="fb-script-wizard">
                <summary>
                  🚀 還沒有 Google 表單？10 秒自動建立表單＋試算表（Google Apps Script）
                </summary>
                <div class="fb-script-wizard-body">
                  <ol class="fb-script-steps">
                    <li>點擊下方「一鍵複製 Apps Script 程式碼」並開啟 Google Apps Script 建立新專案。</li>
                    <li>貼上程式碼取代原內容，點擊上方 <strong>▶ 執行</strong>（首次會跳出 Google 授權確認，選擇允許即可）。</li>
                    <li>從下方「執行記錄」複製產生的<strong>預先填入的連結</strong>，貼回上方解析框按一鍵解析即完成串接！</li>
                  </ol>
                  <div class="fb-script-actions">
                    <button
                      type="button"
                      class="fb-btn fb-btn--secondary"
                      data-fb-copy-script
                    >
                      📋 一鍵複製 Apps Script 程式碼
                    </button>
                    <a
                      class="fb-btn fb-btn--outline"
                      href="https://script.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ↗ 前往 script.google.com
                    </a>
                  </div>
                  <div
                    class="fb-status-banner"
                    data-fb-copy-status
                    role="status"
                    aria-live="polite"
                  ></div>
                  <pre class="fb-script-code"><code>${esc(GOOGLE_APPS_SCRIPT_TEMPLATE)}</code></pre>
                </div>
              </details>

              <p class="fb-hint">
                下方欄位可由上方「一鍵自動解析」自動填入，亦可手動微調（完整圖文教學請見 <code>DEPLOYMENT_GUIDE.md</code>）。
              </p>

              <div class="fb-field">
                <label class="fb-label" for="cfg-gf-url">表單提交網址（formResponse）</label>
                <input
                  type="url"
                  id="cfg-gf-url"
                  name="gfActionUrl"
                  class="fb-input"
                  placeholder="https://docs.google.com/forms/d/e/.../formResponse"
                />
              </div>

              <div class="fb-cfg-grid-2">
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-nickname">暱稱 entry ID</label>
                  <input type="text" id="cfg-gf-nickname" name="gfNickname" class="fb-input" placeholder="entry.111111111" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-role">參與身份 entry ID</label>
                  <input type="text" id="cfg-gf-role" name="gfRole" class="fb-input" placeholder="entry.222222222" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-rating">星等評分 entry ID</label>
                  <input type="text" id="cfg-gf-rating" name="gfRating" class="fb-input" placeholder="entry.333333333" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-units">最有收穫單元 entry ID</label>
                  <input type="text" id="cfg-gf-units" name="gfUnits" class="fb-input" placeholder="entry.444444444" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-app">App 下載狀態 entry ID</label>
                  <input type="text" id="cfg-gf-app" name="gfApp" class="fb-input" placeholder="entry.555555555" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-gf-comment">心得或提問 entry ID</label>
                  <input type="text" id="cfg-gf-comment" name="gfComment" class="fb-input" placeholder="entry.666666666" />
                </div>
              </div>
            </section>

            <!-- Firebase Firestore 參數區塊 -->
            <section class="fb-cfg-panel" data-fb-panel="firebase" hidden>
              <h4 class="fb-cfg-panel-title">Firebase Firestore REST API 參數</h4>
              <p class="fb-hint">
                只需填入 Firebase 專案 ID 與集合名稱即可透過原生 Fetch 讀寫 Firestore（安全規則設定範例詳見 <code>DEPLOYMENT_GUIDE.md</code>）。
              </p>

              <div class="fb-cfg-grid-2">
                <div class="fb-field">
                  <label class="fb-label" for="cfg-fb-project">Firebase Project ID（必填）</label>
                  <input type="text" id="cfg-fb-project" name="fbProjectId" class="fb-input" placeholder="例如：firstaid-class-2026" />
                </div>
                <div class="fb-field">
                  <label class="fb-label" for="cfg-fb-collection">Firestore 集合名稱</label>
                  <input type="text" id="cfg-fb-collection" name="fbCollection" class="fb-input" placeholder="firstaid_feedback" />
                </div>
              </div>

              <div class="fb-field">
                <label class="fb-label" for="cfg-fb-apikey">Web API Key（選填）</label>
                <input type="text" id="cfg-fb-apikey" name="fbApiKey" class="fb-input" placeholder="AIzaSy..." />
              </div>
            </section>

            <!-- 測試結果通知區 -->
            <div class="fb-test-result" data-fb-test-result role="status" aria-live="polite"></div>
          </div>

          <footer class="fb-dialog-foot">
            <button type="button" class="fb-btn fb-btn--outline" data-fb-test-conn>
              測試連線
            </button>
            <button type="button" class="fb-btn fb-btn--ghost" data-fb-reset-cfg>
              恢復預設（Google 表單）
            </button>
            <div class="fb-dialog-foot-spacer"></div>
            <button type="button" class="fb-btn fb-btn--outline" data-fb-close-settings>
              取消
            </button>
            <button type="submit" class="fb-btn fb-btn--primary">
              儲存並套用設定
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  `;

  /* ==========================================================================
   * DOM 參照與介面渲染函式
   * ======================================================================== */

  const modeBadgeEl = containerEl.querySelector('[data-fb-mode-badge]');
  const directFormLinkEl = containerEl.querySelector('[data-fb-direct-form-link]');
  const boundStateEl = containerEl.querySelector('[data-fb-bound-state]');
  const boundNoteEl = containerEl.querySelector('[data-fb-bound-note]');
  const wallTitleEl = containerEl.querySelector('[data-fb-wall-title]');
  const wallDescEl = containerEl.querySelector('[data-fb-wall-desc]');
  const statRatingEl = containerEl.querySelector('[data-fb-stat-rating]');
  const statStarsEl = containerEl.querySelector('[data-fb-stat-stars]');
  const statRatingSubEl = containerEl.querySelector('[data-fb-stat-rating-sub]');
  const statCountEl = containerEl.querySelector('[data-fb-stat-count]');
  const statSourceHintEl = containerEl.querySelector('[data-fb-stat-source-hint]');
  const statAppRateEl = containerEl.querySelector('[data-fb-stat-app-rate]');
  const statAppSubEl = containerEl.querySelector('[data-fb-stat-app-sub]');

  const formEl = containerEl.querySelector('[data-fb-form]');
  const nicknameInput = containerEl.querySelector('#fb-nickname');
  const roleSelect = containerEl.querySelector('#fb-role');
  const commentTextarea = containerEl.querySelector('#fb-comment');
  const charCountEl = containerEl.querySelector('[data-fb-char-count]');
  const ratingLiveEl = containerEl.querySelector('#fb-rating-live');
  const formStatusEl = containerEl.querySelector('[data-fb-form-status]');
  const postCtaEl = containerEl.querySelector('[data-fb-post-cta]');
  const submitBtn = containerEl.querySelector('[data-fb-submit]');

  const filterBarEl = containerEl.querySelector('[data-fb-filter-bar]');
  const wallGridEl = containerEl.querySelector('[data-fb-wall-grid]');
  const refreshCloudBtn = containerEl.querySelector('[data-fb-refresh-cloud]');

  const settingsDialog = containerEl.querySelector('.fb-settings-dialog');
  const settingsForm = containerEl.querySelector('[data-fb-settings-form]');
  const testResultEl = containerEl.querySelector('[data-fb-test-result]');

  function setBanner(el, type, message) {
    if (!el) return;
    el.className = el.className.replace(/\s*is-(success|error|info)/g, '');
    if (!message) {
      el.textContent = '';
      return;
    }
    el.classList.add(`is-${type}`);
    el.textContent = message;
  }

  function renderModeIndicator() {
    const meta = getModeMeta(currentConfig.mode);
    const gfReady =
      currentConfig.mode === 'googleForm' &&
      validateFeedbackConfig(currentConfig).valid;
    const isRealtime = currentConfig.mode === 'firebase';

    if (modeBadgeEl) {
      modeBadgeEl.className = `fb-mode-badge ${gfReady ? 'fb-badge--realtime' : meta.badgeClass}`;
      modeBadgeEl.textContent = gfReady
        ? '✅ 填寫後將直接送達授課團隊'
        : meta.label;
      modeBadgeEl.title = meta.description;
    }
    if (boundStateEl) {
      boundStateEl.classList.toggle('is-ready', gfReady);
      boundStateEl.textContent = gfReady
        ? '✅ 背景自動寫入已啟用'
        : '尚未完成表單欄位綁定';
    }
    if (boundNoteEl) {
      boundNoteEl.textContent = gfReady
        ? '已正式綁定公開表單提交端點與全部 6 組欄位對應 ID，學員送出回饋時會自動寫入課程 Google 表單與試算表。如需更換表單，可於下方貼上新預填連結一鍵切換。'
        : '目前尚未啟用 Google 表單自動寫入，請於下方選擇 Google 表單模式並貼上預先填入的連結完成綁定。';
    }
    if (wallTitleEl) {
      wallTitleEl.textContent = isRealtime
        ? '全場學員即時心得與提問牆'
        : '精選課後回饋範例＆本裝置留存紀錄';
    }
    if (wallDescEl) {
      wallDescEl.textContent = isRealtime
        ? '已連線雲端即時牆，可依教學單元篩選檢視全場學員回饋與提問。'
        : '您的回饋送出後會直接傳送給授課團隊；下方展示精選學員心得範例與您在本裝置留下的紀錄，可依單元快速篩選。';
    }
    if (directFormLinkEl) {
      const activeAction = currentConfig.googleForm?.actionUrl || '';
      const viewHref = activeAction.endsWith('/formResponse')
        ? activeAction.replace(/\/formResponse$/, '/viewform')
        : currentConfig.googleForm?.defaultGoogleFormViewUrl ||
          defaultGoogleFormViewUrl;
      directFormLinkEl.setAttribute('href', viewHref);
    }
    if (refreshCloudBtn) {
      refreshCloudBtn.hidden = !isRealtime;
    }
  }

  function renderStats() {
    const isRealtime = currentConfig.mode === 'firebase';
    const userEntries = entries.filter((item) => item.source !== 'demo');
    const demoCount = entries.length - userEntries.length;
    const total = entries.length;
    if (statCountEl) statCountEl.textContent = String(total);

    if (total === 0) {
      if (statRatingEl) statRatingEl.textContent = '—';
      if (statStarsEl) statStarsEl.textContent = '☆☆☆☆☆';
      if (statRatingSubEl) statRatingSubEl.textContent = '尚無評分資料';
      if (statAppRateEl) statAppRateEl.textContent = '0%';
      if (statAppSubEl) statAppSubEl.textContent = '等待學員填寫回饋';
      if (statSourceHintEl) statSourceHintEl.textContent = '歡迎留下第一則課後心得';
      return;
    }

    const avg =
      entries.reduce((sum, item) => sum + (Number(item.rating) || 0), 0) / total;
    const roundedStars = Math.round(avg);
    const willingCount = entries.filter((item) =>
      isWillingAppStatus(item.appStatus)
    ).length;
    const willingPct = Math.round((willingCount / total) * 100);

    if (statRatingEl) statRatingEl.textContent = avg.toFixed(1);
    if (statStarsEl) {
      statStarsEl.textContent =
        '★'.repeat(roundedStars) + '☆'.repeat(Math.max(0, 5 - roundedStars));
    }
    if (statRatingSubEl) {
      statRatingSubEl.textContent = isRealtime
        ? `依據雲端 ${total} 則學員評分（滿分 5.0）`
        : demoCount > 0
          ? `含 ${demoCount} 則精選範例＋本裝置 ${userEntries.length} 則`
          : `本裝置已留存 ${userEntries.length} 則評分（滿分 5.0）`;
    }
    if (statSourceHintEl) {
      statSourceHintEl.textContent = isRealtime
        ? '全場學員雲端即時彙整'
        : userEntries.length > 0
          ? `精選範例 ${demoCount} 則・您已留存 ${userEntries.length} 則`
          : '目前為精選回饋範例（填寫後立即加入您的紀錄）';
    }
    if (statAppRateEl) statAppRateEl.textContent = `${willingPct}%`;
    if (statAppSubEl) {
      statAppSubEl.textContent = `${willingCount} / ${total} 則紀錄已安裝或將下載`;
    }
  }

  function renderFilterBar() {
    if (!filterBarEl) return;
    const filters = [
      { key: 'all', label: '全部留言', count: entries.length },
      ...UNIT_OPTIONS.map((unit) => ({
        key: unit,
        label: unit,
        count: entries.filter((e) => e.helpfulUnits.includes(unit)).length,
      })),
    ];

    filterBarEl.innerHTML = filters
      .map(
        (f) => `
      <button
        type="button"
        class="fb-filter-btn"
        data-fb-filter="${esc(f.key)}"
        aria-pressed="${activeUnitFilter === f.key ? 'true' : 'false'}"
      >
        <span>${esc(f.label)}</span>
        <span class="fb-filter-count">${f.count}</span>
      </button>
    `
      )
      .join('');

    filterBarEl.querySelectorAll('[data-fb-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeUnitFilter = btn.dataset.fbFilter || 'all';
        renderFilterBar();
        renderWall();
      });
    });
  }

  function renderWall() {
    if (!wallGridEl) return;
    const filtered =
      activeUnitFilter === 'all'
        ? entries
        : entries.filter((item) => item.helpfulUnits.includes(activeUnitFilter));

    if (filtered.length === 0) {
      wallGridEl.innerHTML = `
        <div class="fb-empty-state">
          <p>目前「${esc(activeUnitFilter)}」分類尚無學員留言，歡迎成為第一位分享心得的學員！</p>
        </div>
      `;
      return;
    }

    const sourceTagMap = {
      demo: { text: '精選範例', cls: 'fb-src--demo' },
      local: { text: '本裝置留存', cls: 'fb-src--local' },
      googleForm: { text: '已送達授課團隊', cls: 'fb-src--cloud' },
      firebase: { text: '雲端即時同步', cls: 'fb-src--realtime' },
    };

    wallGridEl.innerHTML = filtered
      .map((item) => {
        const starsText =
          '★'.repeat(item.rating) + '☆'.repeat(Math.max(0, 5 - item.rating));
        const srcMeta = sourceTagMap[item.source] || sourceTagMap.local;
        const willing = isWillingAppStatus(item.appStatus);

        return `
        <article class="fb-card">
          <header class="fb-card-head">
            <div class="fb-card-author">
              <strong class="fb-card-name">${esc(item.nickname)}</strong>
              <span class="fb-card-role">${esc(item.role)}</span>
            </div>
            <div class="fb-card-rating" aria-label="評分 ${item.rating} 顆星（滿分 5 顆星）">
              <span aria-hidden="true">${starsText}</span>
              <span class="fb-card-rating-num">${item.rating}.0</span>
            </div>
          </header>

          <p class="fb-card-comment">${esc(item.comment)}</p>

          ${
            item.helpfulUnits.length > 0
              ? `
            <ul class="fb-card-units" aria-label="最有收穫單元">
              ${item.helpfulUnits
                .map((unit) => `<li class="fb-unit-tag">${esc(unit)}</li>`)
                .join('')}
            </ul>
          `
              : ''
          }

          <footer class="fb-card-foot">
            <span class="fb-app-pill ${willing ? 'fb-app-pill--yes' : 'fb-app-pill--no'}">
              App：${esc(item.appStatus)}
            </span>
            <div class="fb-card-meta">
              <span class="fb-src-tag ${srcMeta.cls}">${esc(srcMeta.text)}</span>
              <time datetime="${esc(item.createdAt)}">${esc(formatDisplayTime(item.createdAt))}</time>
            </div>
          </footer>
        </article>
      `;
      })
      .join('');
  }

  function renderAll() {
    renderModeIndicator();
    renderStats();
    renderFilterBar();
    renderWall();
  }

  /* ==========================================================================
   * 表單即時驗證（同步 aria-invalid 與錯誤訊息）
   * ======================================================================== */

  function setFieldValidity(controlEl, errorEl, errorMessage) {
    if (errorEl) errorEl.textContent = errorMessage || '';
    if (!controlEl) return;
    const isInvalid = Boolean(errorMessage);
    controlEl.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
    controlEl.classList.toggle('is-invalid', isInvalid);
  }

  function validateRoleField() {
    const errEl = containerEl.querySelector('#fb-role-error');
    const msg = roleSelect.value ? '' : '請選擇您的參與身份。';
    setFieldValidity(roleSelect, errEl, msg);
    return !msg;
  }

  function validateRatingField() {
    const errEl = containerEl.querySelector('#fb-rating-error');
    const checked = formEl.querySelector('input[name="rating"]:checked');
    const msg = checked ? '' : '請為本次課程選擇 1 到 5 顆星評分。';
    const groupEl = containerEl.querySelector('[data-fb-rating-group]');
    if (errEl) errEl.textContent = msg;
    if (groupEl) groupEl.classList.toggle('is-invalid', Boolean(msg));
    return !msg;
  }

  function validateAppStatusField() {
    const errEl = containerEl.querySelector('#fb-app-error');
    const checked = formEl.querySelector('input[name="appStatus"]:checked');
    const msg = checked ? '' : '請選擇您目前的《急救先鋒》App 下載狀態。';
    const groupEl = containerEl.querySelector('[data-fb-app-group]');
    if (errEl) errEl.textContent = msg;
    if (groupEl) groupEl.classList.toggle('is-invalid', Boolean(msg));
    return !msg;
  }

  function validateCommentField() {
    const errEl = containerEl.querySelector('#fb-comment-error');
    const text = commentTextarea.value.trim();
    let msg = '';
    if (!text) {
      msg = '請填寫您的學習心得或課後提問。';
    } else if (text.length < 5) {
      msg = `請至少輸入 5 個字（目前已輸入 ${text.length} 字）。`;
    } else if (text.length > 500) {
      msg = '內容請勿超過 500 字。';
    }
    setFieldValidity(commentTextarea, errEl, msg);
    return !msg;
  }

  // 星等互動即時高亮（1..N 顆星同步亮起）
  function syncStarHighlight() {
    const checked = formEl.querySelector('input[name="rating"]:checked');
    const val = checked ? Number(checked.value) : 0;
    formEl.querySelectorAll('.fb-star-option').forEach((labelEl) => {
      const input = labelEl.querySelector('input[name="rating"]');
      const n = Number(input?.value || 0);
      labelEl.classList.toggle('is-active', n <= val);
    });
    if (ratingLiveEl) {
      ratingLiveEl.textContent = val
        ? `已選擇：${RATING_LABELS[val]}`
        : '請點選星等進行評分';
    }
  }

  // 綁定 IME 組字保護（避免中文輸入選字按 Enter 誤觸送出）
  formEl.addEventListener('compositionstart', () => {
    isComposing = true;
  });
  formEl.addEventListener('compositionend', () => {
    isComposing = false;
  });
  formEl.addEventListener('keydown', (event) => {
    if (isComposing || event.isComposing || event.keyCode === 229) {
      return;
    }
    // 在單行 input 按 Enter 不意外觸發未填完的表單送出
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target.type === 'text'
    ) {
      event.preventDefault();
    }
    // 在 textarea 支援 Ctrl+Enter / Cmd+Enter 快捷送出
    if (
      event.key === 'Enter' &&
      (event.ctrlKey || event.metaKey) &&
      event.target === commentTextarea
    ) {
      event.preventDefault();
      formEl.requestSubmit();
    }
  });

  roleSelect.addEventListener('change', validateRoleField);
  roleSelect.addEventListener('blur', validateRoleField);

  commentTextarea.addEventListener('input', () => {
    const len = commentTextarea.value.length;
    if (charCountEl) charCountEl.textContent = `${len} / 500`;
    if (commentTextarea.getAttribute('aria-invalid') === 'true') {
      validateCommentField();
    }
  });
  commentTextarea.addEventListener('blur', validateCommentField);

  formEl.querySelectorAll('input[name="rating"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      syncStarHighlight();
      validateRatingField();
    });
  });

  formEl.querySelectorAll('input[name="appStatus"]').forEach((radio) => {
    radio.addEventListener('change', validateAppStatusField);
  });

  syncStarHighlight();

  /* ==========================================================================
   * 表單送出處理（含蜜罐防護與三模式寫入）
   * ======================================================================== */

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    // 防呆蜜罐檢查：若機器人填寫隱藏欄位，靜默回報成功但不寫入
    const honeypotEl = formEl.querySelector('#fb-hp-field');
    if (honeypotEl && honeypotEl.value.trim() !== '') {
      formEl.reset();
      const defaultStar = formEl.querySelector('#fb-rating-5');
      if (defaultStar) defaultStar.checked = true;
      syncStarHighlight();
      setBanner(formStatusEl, 'success', '感謝您的回饋！已收到您的訊息。');
      return;
    }

    const okRole = validateRoleField();
    const okRating = validateRatingField();
    const okApp = validateAppStatusField();
    const okComment = validateCommentField();

    if (!okRole || !okRating || !okApp || !okComment) {
      setBanner(
        formStatusEl,
        'error',
        '尚有必填欄位未完成或字數不足，請依紅色提示修正後再送出。'
      );
      const firstInvalid =
        (!okRole && roleSelect) ||
        (!okRating && formEl.querySelector('input[name="rating"]')) ||
        (!okApp && formEl.querySelector('input[name="appStatus"]')) ||
        (!okComment && commentTextarea);
      if (firstInvalid && typeof firstInvalid.focus === 'function') {
        firstInvalid.focus();
      }
      return;
    }

    const selectedUnits = Array.from(
      formEl.querySelectorAll('input[name="helpfulUnits"]:checked')
    ).map((el) => el.value);
    const ratingVal = Number(
      formEl.querySelector('input[name="rating"]:checked')?.value || 5
    );
    const appStatusVal =
      formEl.querySelector('input[name="appStatus"]:checked')?.value ||
      '課後會立即下載';

    const newEntry = normalizeEntry({
      nickname: nicknameInput.value.trim() || '熱心學員',
      role: roleSelect.value,
      rating: ratingVal,
      helpfulUnits: selectedUnits,
      appStatus: appStatusVal,
      comment: commentTextarea.value.trim(),
      createdAt: new Date().toISOString(),
      source: currentConfig.mode,
    });

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = '送出中……';
    if (postCtaEl) postCtaEl.hidden = true;
    setBanner(formStatusEl, 'info', '正在送出您的課後回饋……');

    try {
      if (currentConfig.mode === 'googleForm') {
        const validation = validateFeedbackConfig(currentConfig);
        if (!validation.valid) {
          throw new Error(`表單尚未完成設定：${validation.errors[0]}`);
        }
        await submitToGoogleForm(newEntry, currentConfig.googleForm);
        entries = [newEntry, ...entries];
        saveLocalEntries(entries);
        setBanner(
          formStatusEl,
          'success',
          '感謝您的回饋！已成功送達授課團隊，並同步留存於本裝置紀錄。'
        );
      } else if (currentConfig.mode === 'firebase') {
        const validation = validateFeedbackConfig(currentConfig);
        if (!validation.valid) {
          throw new Error(`雲端留言牆設定不完整：${validation.errors[0]}`);
        }
        const savedCloud = await postFirebaseEntry(
          newEntry,
          currentConfig.firebase
        );
        entries = [savedCloud || newEntry, ...entries];
        saveLocalEntries(entries);
        setBanner(
          formStatusEl,
          'success',
          '感謝您的回饋！已即時發布至雲端留言牆，所有裝置皆可同步看見。'
        );
      } else {
        entries = [newEntry, ...entries];
        saveLocalEntries(entries);
        setBanner(
          formStatusEl,
          'success',
          '感謝您的回饋！您的心得已留存於本裝置紀錄。'
        );
      }

      // 若學員尚未下載《急救先鋒》App，於送出成功後貼心顯示直達引導按鈕
      const shouldOfferAppCta =
        appStatusVal === '課後會立即下載' || appStatusVal === '暫時觀望中';
      if (postCtaEl) {
        postCtaEl.hidden = !shouldOfferAppCta;
      }

      formEl.reset();
      // 恢復預設 5 星與完整清除所有欄位驗證狀態
      const defaultStar = formEl.querySelector('#fb-rating-5');
      if (defaultStar) defaultStar.checked = true;
      syncStarHighlight();
      if (charCountEl) charCountEl.textContent = '0 / 500';
      setFieldValidity(roleSelect, containerEl.querySelector('#fb-role-error'), '');
      setFieldValidity(
        commentTextarea,
        containerEl.querySelector('#fb-comment-error'),
        ''
      );
      const ratingGroup = containerEl.querySelector('[data-fb-rating-group]');
      const appGroup = containerEl.querySelector('[data-fb-app-group]');
      if (ratingGroup) ratingGroup.classList.remove('is-invalid');
      if (appGroup) appGroup.classList.remove('is-invalid');
      const ratingErr = containerEl.querySelector('#fb-rating-error');
      const appErr = containerEl.querySelector('#fb-app-error');
      if (ratingErr) ratingErr.textContent = '';
      if (appErr) appErr.textContent = '';

      activeUnitFilter = 'all';
      renderAll();

      // 平滑捲動至送出成功橫幅，讓手機學員明確看到送達回饋
      if (formStatusEl && typeof formStatusEl.scrollIntoView === 'function') {
        formStatusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (err) {
      // 離線或逾時防呆：去重後暫存於本機並提示改用原頁連結或重試
      const latest = entries[0];
      const isDuplicate =
        latest &&
        latest.comment === newEntry.comment &&
        Date.now() - new Date(latest.createdAt).getTime() < 60000;
      if (!isDuplicate) {
        const fallbackEntry = { ...newEntry, source: 'local' };
        entries = [fallbackEntry, ...entries];
        saveLocalEntries(entries);
        renderAll();
      }
      const isTimeout = err && err.name === 'AbortError';
      setBanner(
        formStatusEl,
        'error',
        isTimeout
          ? '連線逾時（超過 10 秒），您的內容已先暫存於本裝置；請確認網路後再試一次，或點下方備援連結改由 Google 表單原頁填寫。'
          : '目前網路不穩未能傳送，您的內容已先暫存於本裝置；請稍後重試，或點下方備援連結改由 Google 表單原頁填寫。'
      );
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = '送出回饋與提問';
    }
  });

  /* ==========================================================================
   * Firebase 雲端資料載入與重新整理
   * ======================================================================== */

  async function syncFromFirebaseIfEnabled(announce = false) {
    if (currentConfig.mode !== 'firebase') return;
    const validation = validateFeedbackConfig(currentConfig);
    if (!validation.valid) return;

    if (refreshCloudBtn) {
      refreshCloudBtn.disabled = true;
      refreshCloudBtn.textContent = '同步中……';
    }

    try {
      const cloudEntries = await fetchFirebaseEntries(currentConfig.firebase);
      entries =
        cloudEntries.length > 0
          ? cloudEntries
          : DEMO_ENTRIES.map((item) => ({ ...item }));
      renderAll();
      if (announce) {
        setBanner(
          formStatusEl,
          'info',
          `已從 Firebase 同步最新 ${cloudEntries.length} 則學員留言。`
        );
      }
    } catch {
      if (announce) {
        setBanner(
          formStatusEl,
          'error',
          '目前無法讀取 Firebase 雲端資料，暫時顯示本機快取留言。'
        );
      }
    } finally {
      if (refreshCloudBtn) {
        refreshCloudBtn.disabled = false;
        refreshCloudBtn.textContent = '↻ 重新整理雲端留言';
      }
    }
  }

  if (refreshCloudBtn) {
    refreshCloudBtn.addEventListener('click', () => {
      syncFromFirebaseIfEnabled(true);
    });
  }

  /* ==========================================================================
   * 匯出 CSV（UTF-8 BOM，頁尾講師入口與設定視窗內皆可觸發）
   * ======================================================================== */

  containerEl.querySelectorAll('[data-fb-export-csv]').forEach((exportCsvBtn) => {
    exportCsvBtn.addEventListener('click', () => {
      exportEntriesAsCsv(entries);
      const targetBanner =
        settingsDialog && settingsDialog.open ? testResultEl : formStatusEl;
      setBanner(
        targetBanner,
        'info',
        `已匯出 ${entries.length} 筆本機回饋紀錄為 UTF-8 BOM CSV 檔案（Excel 開啟不亂碼）。`
      );
    });
  });

  /* ==========================================================================
   * 講師雲端串接設定原生 <dialog closedby="any">
   * ======================================================================== */

  function populateSettingsForm(cfg) {
    const modeRadio = settingsForm.querySelector(
      `input[name="cfgMode"][value="${cfg.mode}"]`
    );
    if (modeRadio) modeRadio.checked = true;

    settingsForm.elements.gfActionUrl.value = cfg.googleForm.actionUrl || '';
    settingsForm.elements.gfNickname.value = cfg.googleForm.entries.nickname || '';
    settingsForm.elements.gfRole.value = cfg.googleForm.entries.role || '';
    settingsForm.elements.gfRating.value = cfg.googleForm.entries.rating || '';
    settingsForm.elements.gfUnits.value = cfg.googleForm.entries.helpfulUnits || '';
    settingsForm.elements.gfApp.value = cfg.googleForm.entries.appStatus || '';
    settingsForm.elements.gfComment.value = cfg.googleForm.entries.comment || '';

    settingsForm.elements.fbProjectId.value = cfg.firebase.projectId || '';
    settingsForm.elements.fbCollection.value =
      cfg.firebase.collection || 'firstaid_feedback';
    settingsForm.elements.fbApiKey.value = cfg.firebase.apiKey || '';

    toggleSettingsPanels(cfg.mode);
  }

  function readSettingsForm() {
    const mode =
      settingsForm.querySelector('input[name="cfgMode"]:checked')?.value ||
      'local';
    return {
      mode,
      googleForm: {
        actionUrl: settingsForm.elements.gfActionUrl.value.trim(),
        entries: {
          nickname: settingsForm.elements.gfNickname.value.trim(),
          role: settingsForm.elements.gfRole.value.trim(),
          rating: settingsForm.elements.gfRating.value.trim(),
          helpfulUnits: settingsForm.elements.gfUnits.value.trim(),
          appStatus: settingsForm.elements.gfApp.value.trim(),
          comment: settingsForm.elements.gfComment.value.trim(),
        },
      },
      firebase: {
        projectId: settingsForm.elements.fbProjectId.value.trim(),
        collection:
          settingsForm.elements.fbCollection.value.trim() ||
          'firstaid_feedback',
        apiKey: settingsForm.elements.fbApiKey.value.trim(),
        databaseId: '(default)',
      },
    };
  }

  function toggleSettingsPanels(mode) {
    settingsForm.querySelectorAll('[data-fb-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.fbPanel !== mode;
    });
  }

  if (settingsDialog && settingsForm) {
    bindLightDismiss(settingsDialog);

    const prefillStatusEl = settingsDialog.querySelector('[data-fb-prefill-status]');
    const copyStatusEl = settingsDialog.querySelector('[data-fb-copy-status]');

    const openSettingsDialog = (preferredMode = null) => {
      populateSettingsForm(currentConfig);
      if (preferredMode && ['local', 'googleForm', 'firebase'].includes(preferredMode)) {
        const targetRadio = settingsForm.querySelector(
          `input[name="cfgMode"][value="${preferredMode}"]`
        );
        if (targetRadio) {
          targetRadio.checked = true;
          toggleSettingsPanels(preferredMode);
        }
      }
      if (settingsForm.elements.gfPrefillUrl) {
        settingsForm.elements.gfPrefillUrl.value = '';
      }
      setBanner(testResultEl, 'info', '');
      setBanner(prefillStatusEl, 'info', '');
      setBanner(copyStatusEl, 'info', '');

      if (typeof settingsDialog.showModal === 'function') {
        if (!settingsDialog.open) settingsDialog.showModal();
      } else {
        settingsDialog.setAttribute('open', '');
      }

      // 若為 Google 表單精靈模式，將焦點帶至預填連結輸入框以方便講師直接貼上
      const activeMode =
        settingsForm.querySelector('input[name="cfgMode"]:checked')?.value ||
        currentConfig.mode;
      if (activeMode === 'googleForm' && settingsForm.elements.gfPrefillUrl) {
        window.requestAnimationFrame(() => {
          settingsForm.elements.gfPrefillUrl.focus();
        });
      }
    };

    const openSettingsBtn = containerEl.querySelector('[data-fb-open-settings]');
    if (openSettingsBtn) {
      openSettingsBtn.addEventListener('click', () => openSettingsDialog());
    }

    // 監聽課程後台發出的全域自訂事件，讓講師一鍵直達 Google 表單串接設定視窗
    if (typeof window.__firstaidFeedbackConfigListener === 'function') {
      window.removeEventListener(
        'firstaid:open-feedback-config',
        window.__firstaidFeedbackConfigListener
      );
    }
    window.__firstaidFeedbackConfigListener = (customEvent) => {
      const requestedMode = customEvent?.detail?.mode;
      const targetMode =
        requestedMode ||
        (currentConfig.mode === 'firebase' ? 'firebase' : 'googleForm');
      openSettingsDialog(targetMode);
    };
    window.addEventListener(
      'firstaid:open-feedback-config',
      window.__firstaidFeedbackConfigListener
    );

    // 2 步驟啟用卡的「② 貼上預填連結一鍵綁定」快捷鈕
    const jumpPrefillBtn = settingsDialog.querySelector('[data-fb-jump-prefill]');
    if (jumpPrefillBtn) {
      jumpPrefillBtn.addEventListener('click', () => {
        const gfRadio = settingsForm.querySelector('input[name="cfgMode"][value="googleForm"]');
        if (gfRadio) {
          gfRadio.checked = true;
          toggleSettingsPanels('googleForm');
        }
        if (settingsForm.elements.gfPrefillUrl) {
          settingsForm.elements.gfPrefillUrl.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          settingsForm.elements.gfPrefillUrl.focus();
        }
      });
    }

    // 貼上 Google 表單預填連結一鍵自動解析
    const parsePrefillBtn = settingsDialog.querySelector('[data-fb-parse-prefill]');
    if (parsePrefillBtn) {
      parsePrefillBtn.addEventListener('click', () => {
        const rawUrl = settingsForm.elements.gfPrefillUrl?.value || '';
        const parsed = parseGoogleFormPrefillUrl(rawUrl);

        if (!parsed.ok) {
          setBanner(prefillStatusEl, 'error', parsed.message);
          return;
        }

        const fieldMap = [
          [settingsForm.elements.gfActionUrl, parsed.actionUrl],
          [settingsForm.elements.gfNickname, parsed.entries.nickname],
          [settingsForm.elements.gfRole, parsed.entries.role],
          [settingsForm.elements.gfRating, parsed.entries.rating],
          [settingsForm.elements.gfUnits, parsed.entries.helpfulUnits],
          [settingsForm.elements.gfApp, parsed.entries.appStatus],
          [settingsForm.elements.gfComment, parsed.entries.comment],
        ];

        fieldMap.forEach(([inputEl, val]) => {
          if (!inputEl) return;
          if (val) {
            inputEl.value = val;
            inputEl.classList.remove('is-parsed-highlight');
            // 觸發重繪以重播高亮動畫
            void inputEl.offsetWidth;
            inputEl.classList.add('is-parsed-highlight');
          }
        });

        setBanner(
          prefillStatusEl,
          parsed.foundCount > 0 ? 'success' : 'info',
          parsed.message
        );
      });
    }

    // 一鍵複製 Google Apps Script 建表腳本
    const copyScriptBtn = settingsDialog.querySelector('[data-fb-copy-script]');
    if (copyScriptBtn) {
      copyScriptBtn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
          } else {
            const tempArea = document.createElement('textarea');
            tempArea.value = GOOGLE_APPS_SCRIPT_TEMPLATE;
            tempArea.setAttribute('readonly', '');
            tempArea.style.position = 'fixed';
            tempArea.style.opacity = '0';
            document.body.appendChild(tempArea);
            tempArea.select();
            document.execCommand('copy');
            tempArea.remove();
          }
          setBanner(
            copyStatusEl,
            'success',
            '已複製 Google Apps Script 程式碼！請前往 script.google.com 貼上並執行。'
          );
        } catch {
          setBanner(
            copyStatusEl,
            'error',
            '自動複製未獲瀏覽器允許，請直接選取下方程式碼區塊手動複製。'
          );
        }
      });
    }

    settingsDialog.querySelectorAll('[data-fb-close-settings]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof settingsDialog.close === 'function') settingsDialog.close();
        else settingsDialog.removeAttribute('open');
      });
    });

    settingsForm.querySelectorAll('input[name="cfgMode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        toggleSettingsPanels(radio.value);
        setBanner(testResultEl, 'info', '');
      });
    });

    const testBtn = settingsDialog.querySelector('[data-fb-test-conn]');
    if (testBtn) {
      testBtn.addEventListener('click', async () => {
        const draft = readSettingsForm();
        testBtn.disabled = true;
        setBanner(testResultEl, 'info', '正在驗證設定與測試連線……');
        const result = await testFeedbackConnection(draft);
        setBanner(testResultEl, result.ok ? 'success' : 'error', result.message);
        testBtn.disabled = false;
      });
    }

    const resetBtn = settingsDialog.querySelector('[data-fb-reset-cfg]');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        currentConfig = resetFeedbackConfig();
        populateSettingsForm(currentConfig);
        entries = loadLocalEntries();
        renderAll();
        setBanner(
          testResultEl,
          'success',
          '已恢復為預設設定（課程專屬 Google 表單模式）。'
        );
      });
    }

    settingsForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const draft = readSettingsForm();
      const validation = validateFeedbackConfig(draft);
      if (!validation.valid) {
        setBanner(testResultEl, 'error', validation.errors.join(' '));
        return;
      }

      currentConfig = saveFeedbackConfig(draft);
      renderModeIndicator();

      if (currentConfig.mode === 'firebase') {
        await syncFromFirebaseIfEnabled(false);
      } else {
        entries = loadLocalEntries();
        renderAll();
      }

      if (typeof settingsDialog.close === 'function') settingsDialog.close();
      else settingsDialog.removeAttribute('open');

      const meta = getModeMeta(currentConfig.mode);
      setBanner(formStatusEl, 'success', `已切換並套用「${meta.label}」。`);
    });
  }

  // 初次渲染與（若已設定 Firebase）雲端同步
  renderAll();
  syncFromFirebaseIfEnabled(false);
}
