/**
 * 課後回饋與提問留言板 — 儲存、雲端串接與 Google 表單自動解析設定模組
 *
 * 支援三種運作模式：
 * 1. local      ：預設模式，使用瀏覽器 localStorage，開箱即用免後端。
 * 2. googleForm ：背景透過 no-cors 送出至 Google 表單（formResponse），
 *                 支援「貼上預填連結一鍵自動解析」與「Google Apps Script 10 秒自動建表單」。
 * 3. firebase   ：透過 Firebase Firestore REST API 實現跨裝置即時讀寫留言牆。
 *
 * 講師可直接修改下方 FEEDBACK_CONFIG 作為部署後的預設設定，
 * 或於網頁介面點擊「講師雲端串接設定」（或由課程後台一鍵開啟）即時覆寫並測試連線。
 */

export const FEEDBACK_STORAGE_KEYS = Object.freeze({
  config: 'firstaid_feedback_config_v2',
  entries: 'firstaid_feedback_entries_v1',
});

/**
 * 預先綁定的講師專屬 Google 表單常數
 */
export const DEFAULT_GOOGLE_FORM_ID =
  '1X7-eaxauidKN_xlRhOOjR3Xn2YK-KWyPW7x3uPsWYIU';
export const DEFAULT_GOOGLE_FORM_PUBLIC_ID =
  '1FAIpQLSeQ1XRyP0uEmON6xhlLFP8R8ZqXIqmv2McBKPiACihfCaZGrA';
export const DEFAULT_GOOGLE_FORM_SHORT_ID = '1FAIpQL...ZGrA';
export const defaultGoogleFormEditUrl =
  `https://docs.google.com/forms/d/${DEFAULT_GOOGLE_FORM_ID}/edit`;
export const defaultGoogleFormViewUrl =
  `https://docs.google.com/forms/d/e/${DEFAULT_GOOGLE_FORM_PUBLIC_ID}/viewform`;
export const defaultGoogleFormActionUrl =
  `https://docs.google.com/forms/d/e/${DEFAULT_GOOGLE_FORM_PUBLIC_ID}/formResponse`;

/**
 * 預設設定（已直接綁定講師專屬公開 Google 表單，開站即自動同步雲端試算表）
 */
export const FEEDBACK_CONFIG = {
  /** 運作模式：'local' | 'googleForm' | 'firebase' */
  mode: 'googleForm',

  /** Google 表單串接設定（已正式綁定公開 formResponse 與全部 6 欄位 entry ID） */
  googleForm: {
    /** 預綁定表單 ID 與直達連結 */
    formId: DEFAULT_GOOGLE_FORM_ID,
    publicFormId: DEFAULT_GOOGLE_FORM_PUBLIC_ID,
    defaultGoogleFormEditUrl,
    defaultGoogleFormViewUrl,
    /**
     * Google 表單公開提交端點，結尾必須為 /formResponse
     */
    actionUrl: defaultGoogleFormActionUrl,
    /**
     * 各表單欄位的 entry ID（已由公開預填連結實測驗證）
     */
    entries: {
      nickname: 'entry.2092471471',
      role: 'entry.1401299393',
      rating: 'entry.951984291',
      helpfulUnits: 'entry.1939237380',
      appStatus: 'entry.1034208016',
      comment: 'entry.1882185728',
    },
  },

  /** Firebase Firestore REST API 設定（mode === 'firebase' 時啟用） */
  firebase: {
    /** Firebase 專案 ID（例如：'taiwan-firstaid-class'） */
    projectId: '',
    /** Web API Key（選填；若專案已啟用 API Key 限制建議填入） */
    apiKey: '',
    /** Firestore 集合名稱（預設 'firstaid_feedback'） */
    collection: 'firstaid_feedback',
    /** Firestore 資料庫 ID（預設 '(default)'） */
    databaseId: '(default)',
  },
};

const VALID_MODES = new Set(['local', 'googleForm', 'firebase']);
const CANONICAL_ENTRY_KEYS = [
  'nickname',
  'role',
  'rating',
  'helpfulUnits',
  'appStatus',
  'comment',
];

/**
 * 10 秒自動建立 Google 表單＋連結試算表＋輸出預填連結之 Google Apps Script 範本
 * 講師貼至 https://script.google.com 執行後，複製執行記錄中的預填網址貼回本網站即可一鍵完成串接。
 */
export const GOOGLE_APPS_SCRIPT_TEMPLATE = `/**
 * 民眾急救宣導課後回饋表單 — 10 秒自動建立腳本
 * 使用步驟：
 * 1. 前往 https://script.google.com 點選「新專案」
 * 2. 將此程式碼完整貼上並取代原本內容，按上方「執行」並允許權限
 * 3. 在下方「執行記錄」複製「預先填入的連結」，回到教材網「一鍵自動解析」貼上即完成！
 */
function createFirstAidFeedbackForm() {
  var form = FormApp.create('民眾急救宣導｜課後回饋與提問表單');
  form.setDescription('感謝參與本次急救宣導課程！歡迎留下學習心得與提問，協助我們持續精進教學內容。');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  if (typeof form.setRequireLogin === 'function') {
    form.setRequireLogin(false);
  }

  // 1. 暱稱
  var qNickname = form.addTextItem()
    .setTitle('暱稱（選填）')
    .setRequired(false);

  // 2. 參與身份
  var qRole = form.addListItem()
    .setTitle('參與身份')
    .setChoiceValues([
      '社區民眾',
      '托育人員／保母',
      '學校師生',
      '企業／機關員工',
      '志工／社區守望相助',
      '醫護／救護相關人員',
      '其他'
    ])
    .setRequired(true);

  // 3. 1-5 星課程整體評分
  var qRating = form.addScaleItem()
    .setTitle('課程整體滿意度（1-5星）')
    .setBounds(1, 5)
    .setLabels('仍有改進空間', '非常滿意')
    .setRequired(true);

  // 4. 最有收穫單元（複選）
  var qUnits = form.addCheckboxItem()
    .setTitle('最有收穫的教學單元（可複選）')
    .setChoiceValues([
      'CPR 與 AED 操作',
      '哈姆立克異物哽塞',
      '大出血壓迫與止血帶',
      '急救先鋒 App 認識',
      '互動情境測驗'
    ])
    .setRequired(false);

  // 5. 是否已下載急救先鋒 App（單選）
  var qApp = form.addMultipleChoiceItem()
    .setTitle('是否已下載《急救先鋒》App？')
    .setChoiceValues([
      '已下載並準備註冊',
      '課後會立即下載',
      '本來就已安裝',
      '暫時觀望中'
    ])
    .setRequired(true);

  // 6. 學習心得或課後提問（必填）
  var qComment = form.addParagraphTextItem()
    .setTitle('學習心得或課後提問')
    .setRequired(true);

  // 自動建立並連結 Google 試算表收集所有學員回饋
  var ss = SpreadsheetApp.create('民眾急救宣導｜課後回饋彙整表');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  // 產生內含 6 欄位辨識樣本的預填連結，供教材網站「一鍵自動解析」
  var sampleResponse = form.createResponse();
  sampleResponse.withItemResponse(qNickname.createResponse('學員暱稱'));
  sampleResponse.withItemResponse(qRole.createResponse('社區民眾'));
  sampleResponse.withItemResponse(qRating.createResponse(5));
  sampleResponse.withItemResponse(qUnits.createResponse(['CPR 與 AED 操作']));
  sampleResponse.withItemResponse(qApp.createResponse('已下載並準備註冊'));
  sampleResponse.withItemResponse(qComment.createResponse('學習心得與課後提問範例'));

  var prefilledUrl = sampleResponse.toPrefilledUrl();

  Logger.log('==================================================');
  Logger.log('✅ 建立完成！請複製下方【預先填入的連結】貼回教材網：');
  Logger.log(prefilledUrl);
  Logger.log('--------------------------------------------------');
  Logger.log('📊 課後回饋試算表網址：' + ss.getUrl());
  Logger.log('📝 表單編輯網址：' + form.getEditUrl());
  Logger.log('==================================================');
}`;

/**
 * 深拷貝並與預設設定安全合併，避免缺漏欄位導致執行期錯誤
 * @param {object} [override]
 * @returns {typeof FEEDBACK_CONFIG}
 */
export function mergeFeedbackConfig(override = {}) {
  const safeOverride = override && typeof override === 'object' ? override : {};
  const mode = VALID_MODES.has(safeOverride.mode)
    ? safeOverride.mode
    : FEEDBACK_CONFIG.mode;

  const rawGoogle = safeOverride.googleForm && typeof safeOverride.googleForm === 'object'
    ? safeOverride.googleForm
    : {};
  const rawEntries = rawGoogle.entries && typeof rawGoogle.entries === 'object'
    ? rawGoogle.entries
    : {};

  const rawFirebase = safeOverride.firebase && typeof safeOverride.firebase === 'object'
    ? safeOverride.firebase
    : {};

  return {
    mode,
    googleForm: {
      formId: String(rawGoogle.formId ?? FEEDBACK_CONFIG.googleForm.formId).trim() || DEFAULT_GOOGLE_FORM_ID,
      defaultGoogleFormEditUrl:
        String(rawGoogle.defaultGoogleFormEditUrl ?? defaultGoogleFormEditUrl).trim() ||
        defaultGoogleFormEditUrl,
      defaultGoogleFormViewUrl:
        String(rawGoogle.defaultGoogleFormViewUrl ?? defaultGoogleFormViewUrl).trim() ||
        defaultGoogleFormViewUrl,
      actionUrl: String(rawGoogle.actionUrl ?? FEEDBACK_CONFIG.googleForm.actionUrl).trim(),
      entries: {
        nickname: String(rawEntries.nickname ?? FEEDBACK_CONFIG.googleForm.entries.nickname).trim(),
        role: String(rawEntries.role ?? FEEDBACK_CONFIG.googleForm.entries.role).trim(),
        rating: String(rawEntries.rating ?? FEEDBACK_CONFIG.googleForm.entries.rating).trim(),
        helpfulUnits: String(rawEntries.helpfulUnits ?? FEEDBACK_CONFIG.googleForm.entries.helpfulUnits).trim(),
        appStatus: String(rawEntries.appStatus ?? FEEDBACK_CONFIG.googleForm.entries.appStatus).trim(),
        comment: String(rawEntries.comment ?? FEEDBACK_CONFIG.googleForm.entries.comment).trim(),
      },
    },
    firebase: {
      projectId: String(rawFirebase.projectId ?? FEEDBACK_CONFIG.firebase.projectId).trim(),
      apiKey: String(rawFirebase.apiKey ?? FEEDBACK_CONFIG.firebase.apiKey).trim(),
      collection: String(
        rawFirebase.collection ?? FEEDBACK_CONFIG.firebase.collection
      ).trim() || 'firstaid_feedback',
      databaseId: String(
        rawFirebase.databaseId ?? FEEDBACK_CONFIG.firebase.databaseId
      ).trim() || '(default)',
    },
  };
}

/**
 * 讀取目前生效的回饋設定（優先讀取講師在瀏覽器儲存的覆寫值）
 * @returns {typeof FEEDBACK_CONFIG}
 */
export function getFeedbackConfig() {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEYS.config);
    if (!raw) {
      return mergeFeedbackConfig();
    }
    const parsed = JSON.parse(raw);
    return mergeFeedbackConfig(parsed);
  } catch {
    return mergeFeedbackConfig();
  }
}

/**
 * 儲存講師在介面修改的設定至 localStorage
 * @param {object} nextConfig
 * @returns {typeof FEEDBACK_CONFIG}
 */
export function saveFeedbackConfig(nextConfig) {
  const merged = mergeFeedbackConfig(nextConfig);
  try {
    window.localStorage.setItem(
      FEEDBACK_STORAGE_KEYS.config,
      JSON.stringify(merged)
    );
  } catch {
    // 隱私瀏覽模式或空間已滿時仍回傳記憶體設定
  }
  return merged;
}

/**
 * 清除瀏覽器覆寫設定，恢復為檔案預設值
 * @returns {typeof FEEDBACK_CONFIG}
 */
export function resetFeedbackConfig() {
  try {
    window.localStorage.removeItem(FEEDBACK_STORAGE_KEYS.config);
  } catch {
    // 略過儲存錯誤
  }
  return mergeFeedbackConfig();
}

/**
 * 解析 Google 表單「預先填入的連結（viewform?usp=pp_url&entry.xxx=...）」
 * 自動轉換為 /formResponse 提交網址，並智慧對應 6 個欄位的 entry.xxx ID。
 *
 * @param {string} rawUrl
 * @returns {{
 *   ok: boolean,
 *   actionUrl: string,
 *   entries: Record<string, string>,
 *   foundCount: number,
 *   message: string
 * }}
 */
export function parseGoogleFormPrefillUrl(rawUrl) {
  const emptyEntries = {
    nickname: '',
    role: '',
    rating: '',
    helpfulUnits: '',
    appStatus: '',
    comment: '',
  };

  const trimmed = String(rawUrl || '').trim().replace(/\s+/g, '');
  if (!trimmed) {
    return {
      ok: false,
      actionUrl: '',
      entries: emptyEntries,
      foundCount: 0,
      message: '請先貼上 Google 表單的「預先填入的連結」。',
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      ok: false,
      actionUrl: '',
      entries: emptyEntries,
      foundCount: 0,
      message: '網址格式無效，請確認已完整複製以 https://docs.google.com/forms/ 開頭的連結。',
    };
  }

  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname !== 'docs.google.com' ||
    !parsedUrl.pathname.includes('/forms/')
  ) {
    return {
      ok: false,
      actionUrl: '',
      entries: emptyEntries,
      foundCount: 0,
      message: '這不是有效的 Google 表單連結（請貼上 docs.google.com/forms/... 網址）。',
    };
  }

  // 將結尾的 /viewform 或 /edit 正規化為 /formResponse
  let cleanPath = parsedUrl.pathname.replace(/\/+$/, '');
  if (/\/(viewform|formResponse|edit)$/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/\/(viewform|formResponse|edit)$/i, '/formResponse');
  } else {
    cleanPath = `${cleanPath}/formResponse`;
  }
  const actionUrl = `${parsedUrl.origin}${cleanPath}`;

  // 依出現順序蒐集所有唯一 entry.<數字> 與其預填樣本值
  const entryMap = new Map();
  for (const [key, value] of parsedUrl.searchParams.entries()) {
    if (!/^entry\.\d+$/.test(key)) continue;
    if (!entryMap.has(key)) {
      entryMap.set(key, []);
    }
    entryMap.get(key).push(String(value || '').trim());
  }

  const orderedEntries = Array.from(entryMap.entries()).map(([id, values]) => ({
    id,
    sample: values.join(' '),
  }));

  if (orderedEntries.length === 0) {
    const isEditUrl = /\/edit$/i.test(parsedUrl.pathname) && !parsedUrl.pathname.includes('/d/e/');
    return {
      ok: !isEditUrl,
      actionUrl: isEditUrl ? '' : actionUrl,
      entries: emptyEntries,
      foundCount: 0,
      message: isEditUrl
        ? '您貼上的是表單「編輯頁（/edit）」網址，尚不包含公開提交端點（/d/e/1FAIpQL...）與欄位 entry ID。請先開啟表單設定公開回應，再點表單右上角「⋮ → 取得預先填入的連結」複製貼上！'
        : '已成功轉換 formResponse 提交網址，但連結中未包含 entry.xxx 參數。請在 Google 表單右上角「⋮ → 取得預先填入的連結」於各題先填寫範例文字再按「取得連結」。',
    };
  }

  // 第一階段：根據預填範例文字智慧對應 6 個標準欄位
  const assigned = { ...emptyEntries };
  const usedIds = new Set();

  const matchers = [
    {
      field: 'rating',
      test: (s) => /^[1-5]$/.test(s) || /(評分|滿意|星|rating|rate|score)/i.test(s),
    },
    {
      field: 'helpfulUnits',
      test: (s) => /(cpr|aed|哈姆立克|梗塞|止血|止血帶|情境測驗|單元|unit)/i.test(s),
    },
    {
      field: 'appStatus',
      test: (s) => /(已下載|立即下載|已安裝|觀望|急救先鋒|app)/i.test(s),
    },
    {
      field: 'role',
      test: (s) => /(社區民眾|保母|托育|師生|員工|志工|醫護|身份|身分|role)/i.test(s),
    },
    {
      field: 'comment',
      test: (s) => /(心得|提問|建議|問題|意見|comment|feedback)/i.test(s),
    },
    {
      field: 'nickname',
      test: (s) => /(暱稱|姓名|稱呼|學員|nick|name)/i.test(s),
    },
  ];

  for (const rule of matchers) {
    const hit = orderedEntries.find(
      (item) => !usedIds.has(item.id) && rule.test(item.sample)
    );
    if (hit) {
      assigned[rule.field] = hit.id;
      usedIds.add(hit.id);
    }
  }

  // 第二階段：其餘未命中關鍵字的 entry ID，依表單題目出現順序自動補齊空位
  const remaining = orderedEntries.filter((item) => !usedIds.has(item.id));
  for (const field of CANONICAL_ENTRY_KEYS) {
    if (!assigned[field] && remaining.length > 0) {
      const next = remaining.shift();
      assigned[field] = next.id;
      usedIds.add(next.id);
    }
  }

  const foundCount = Object.values(assigned).filter(Boolean).length;
  return {
    ok: true,
    actionUrl,
    entries: assigned,
    foundCount,
    message:
      foundCount >= 6
        ? '解析完成！已自動抽出 formResponse 提交網址與全部 6 組欄位 entry ID，請按下方「儲存並套用設定」即刻啟用。'
        : `已自動抽出 formResponse 提交網址與 ${foundCount} 組欄位 entry ID，請確認對應欄位無誤後儲存設定。`,
  };
}

/**
 * 取得模式中文標籤與簡短說明
 * @param {'local'|'googleForm'|'firebase'} mode
 */
export function getModeMeta(mode) {
  switch (mode) {
    case 'googleForm':
      return {
        label: 'Google 表單串接',
        shortLabel: 'Google 表單',
        badgeClass: 'fb-badge--cloud',
        description: '送出時背景同步傳送至指定 Google 表單，並於本機即時顯示學員留言。',
      };
    case 'firebase':
      return {
        label: 'Firebase 雲端即時牆',
        shortLabel: 'Firebase 即時',
        badgeClass: 'fb-badge--realtime',
        description: '透過 Firestore REST API 跨裝置即時同步，所有學員手機與投影幕共享同一面留言牆。',
      };
    case 'local':
    default:
      return {
        label: '本機儲存模式',
        shortLabel: '本機模式',
        badgeClass: 'fb-badge--local',
        description: '資料儲存於目前裝置瀏覽器（localStorage），免設定即可展示並匯出 CSV。',
      };
  }
}

/**
 * 驗證指定模式設定是否齊全且格式正確
 * @param {object} config
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateFeedbackConfig(config) {
  const merged = mergeFeedbackConfig(config);
  const errors = [];

  if (merged.mode === 'googleForm') {
    const { actionUrl, entries } = merged.googleForm;
    if (!actionUrl) {
      errors.push('請填入 Google 表單的 formResponse 提交網址（或使用上方預填連結一鍵解析）。');
    } else {
      try {
        const url = new URL(actionUrl);
        const isGoogleForms =
          url.protocol === 'https:' &&
          url.hostname === 'docs.google.com' &&
          url.pathname.includes('/forms/') &&
          url.pathname.endsWith('/formResponse');
        if (!isGoogleForms) {
          errors.push(
            'Google 表單網址需為 https://docs.google.com/forms/.../formResponse 格式（請將 viewform 改為 formResponse）。'
          );
        }
      } catch {
        errors.push('Google 表單提交網址格式無效。');
      }
    }

    const filledEntries = Object.entries(entries).filter(([, val]) => Boolean(val));
    if (filledEntries.length === 0) {
      errors.push('請至少填入一個表單欄位對應 ID（例如 entry.123456789）。');
    } else {
      for (const [field, val] of filledEntries) {
        if (!/^entry\.\d+$/.test(val)) {
          errors.push(`欄位「${field}」的 ID 格式應為 entry.數字（目前為：${val}）。`);
        }
      }
    }
  }

  if (merged.mode === 'firebase') {
    const { projectId, collection } = merged.firebase;
    if (!projectId) {
      errors.push('請填入 Firebase 專案 ID（Project ID）。');
    } else if (!/^[a-z0-9-]+$/i.test(projectId)) {
      errors.push('Firebase 專案 ID 僅能包含英文字母、數字與連字號（-）。');
    }
    if (!collection || !/^[a-zA-Z0-9_-]+$/.test(collection)) {
      errors.push('Firestore 集合名稱僅能包含英數、底線與連字號（預設為 firstaid_feedback）。');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 組合 Firebase Firestore REST API 集合端點網址
 * @param {typeof FEEDBACK_CONFIG.firebase} firebaseConfig
 * @returns {string}
 */
export function buildFirestoreCollectionUrl(firebaseConfig) {
  const projectId = encodeURIComponent(firebaseConfig.projectId);
  const databaseId = encodeURIComponent(firebaseConfig.databaseId || '(default)');
  const collection = encodeURIComponent(firebaseConfig.collection || 'firstaid_feedback');
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/${collection}`;
  return firebaseConfig.apiKey
    ? `${base}?key=${encodeURIComponent(firebaseConfig.apiKey)}`
    : base;
}

/**
 * 測試目前設定的連線或格式有效性（供「講師雲端串接設定」對話框呼叫）
 * @param {object} config
 * @returns {Promise<{ ok: boolean, message: string }>}
 */
export async function testFeedbackConnection(config) {
  const merged = mergeFeedbackConfig(config);
  const validation = validateFeedbackConfig(merged);

  if (!validation.valid) {
    return {
      ok: false,
      message: validation.errors.join(' '),
    };
  }

  if (merged.mode === 'local') {
    try {
      const probeKey = '__firstaid_ls_probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return {
        ok: true,
        message: '本機儲存（localStorage）讀寫正常，開箱即可記錄學員回饋並匯出 CSV。',
      };
    } catch {
      return {
        ok: false,
        message: '瀏覽器目前封鎖 localStorage（可能處於無痕或嚴格隱私模式），重新整理後資料將無法保留。',
      };
    }
  }

  if (merged.mode === 'googleForm') {
    const mappedCount = Object.values(merged.googleForm.entries).filter(Boolean).length;
    return {
      ok: true,
      message: `Google 表單網址與 ${mappedCount} 組 entry ID 格式驗證通過。因瀏覽器跨網域（no-cors）安全限制，無法預先讀取 Google 伺服器回應，建議儲存後實際送出一則測試回饋並在 Google 試算表確認入帳。`,
    };
  }

  // Firebase Firestore REST API 實際連通性測試
  const baseUrl = buildFirestoreCollectionUrl(merged.firebase);
  const separator = baseUrl.includes('?') ? '&' : '?';
  const testUrl = `${baseUrl}${separator}pageSize=1`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(testUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const count = Array.isArray(data.documents) ? data.documents.length : 0;
      return {
        ok: true,
        message: `Firebase Firestore 連線成功！集合「${merged.firebase.collection}」可正常讀取${count > 0 ? '（已有既有資料）' : '（目前為空集合，等待第一則留言）'}。`,
      };
    }

    if (res.status === 403) {
      return {
        ok: false,
        message: '連線遭拒（HTTP 403）：請檢查 Firebase Console 的 Firestore Security Rules 是否已允許此集合的 read/create 權限。',
      };
    }
    if (res.status === 404) {
      return {
        ok: false,
        message: '找不到專案或資料庫（HTTP 404）：請確認 Firebase Project ID 是否正確且已建立 Cloud Firestore 資料庫。',
      };
    }

    return {
      ok: false,
      message: `Firebase 回傳異常狀態（HTTP ${res.status}），請確認專案設定與網路連線。`,
    };
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err && err.name === 'AbortError') {
      return {
        ok: false,
        message: '連線逾時（超過 8 秒），請確認目前網路環境是否可連線至 firestore.googleapis.com。',
      };
    }
    return {
      ok: false,
      message: '無法連線至 Firebase（可能處於離線狀態或受防火牆阻擋）。',
    };
  }
}
