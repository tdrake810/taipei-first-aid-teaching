/**
 * adminBackend.js — 講師課程後台管理系統（原生 <dialog closedby="any">）
 * 導出：initAdminBackend(options)
 *
 * 核心功能：
 * 1. 課程內容顯示／遮蔽總控（大單元＋每個 data-slide-id 子區塊＋4 種一鍵教案預設）
 * 2. 本場次專屬分享連結產生器（?course=<base64url> 編碼遮蔽設定與講師簡介）
 * 3. 講師簡介即時編輯表單（含頭像網址／本機圖片縮圖預覽、localStorage 儲存與恢復預設）
 * 4. 快捷開啟 Google 表單串接精靈（發送 firstaid:open-feedback-config 事件）與選配簡易講師 PIN 鎖
 */

import {
  escapeHtml as defaultEscapeHtml,
  initAccessibleTabs as defaultInitTabs,
  setupLightDismissDialog as defaultSetupDialog
} from '../utils/dom.js';
import {
  DEFAULT_INSTRUCTOR_PROFILE,
  clearInstructorSessionOverride,
  exportPublicTeamJson,
  getVisibleCoInstructors,
  loadInstructorProfile,
  loadInstructorRoster,
  removeRosterInstructor,
  resetInstructorProfile,
  sanitizeAvatarSrc,
  saveInstructorProfile,
  setShowTeamOnPage,
  setTeamSessionOverride,
  switchActiveInstructor,
  upsertRosterInstructor,
  verifyInstructorPin
} from '../modules/instructorModule.js';

const HIDDEN_STORAGE_KEY = 'firstaid_admin_hidden_ids_v1';
const PIN_STORAGE_KEY = 'firstaid_admin_pin_v1';
const PIN_UNLOCKED_SESSION_KEY = 'firstaid_admin_pin_unlocked';
const DEFAULT_PIN = '1190';

/** 可由後台控管的大單元與細項子區塊結構清單（Phase 6 完整拆頁對齊） */
export const UNIT_SCHEMA = [
  {
    id: 'section-instructor',
    label: '講師簡介｜授課講師與專業資歷',
    subSlides: []
  },
  {
    id: 'section-metronome',
    label: '互動教具｜CPR 110 BPM 按壓節拍器',
    subSlides: []
  },
  {
    id: 'section-cpr',
    label: '單元一｜心肺復甦術 (12 頁：成人 CPR+AED → 小兒／嬰兒)',
    subSlides: [
      { id: 'cpr-golden', title: 'CPR｜黃金 4 分鐘與缺氧時序' },
      { id: 'cpr-chain', title: 'CPR｜OHCA 生命之鏈 6 環節' },
      { id: 'cpr-myths', title: 'CPR｜四大心理障礙與法律免責' },
      { id: 'cpr-steps', title: 'CPR｜成人民眾版叫叫壓電流程' },
      { id: 'cpr-breathing-dacpr', title: 'CPR｜瀕死式呼吸辨識與 DA-CPR' },
      { id: 'cpr-quality', title: 'CPR｜高品質壓胸 4 口訣與姿勢' },
      { id: 'cpr-aed', title: 'CPR｜AED 操作、貼片位置與停止時機' },
      { id: 'cpr-video-aed', title: 'CPR｜官方影片：民眾版 CPR+AED 教學' },
      { id: 'cpr-video-dacpr', title: 'CPR｜官方影片：消防署 DA-CPR 指導' },
      { id: 'cpr-child', title: 'CPR｜兒童心肺復甦術（1 歲至青春期）' },
      { id: 'cpr-infant', title: 'CPR｜嬰兒心肺復甦術（未滿 1 歲・雙拇指）' },
      { id: 'cpr-pediatric-summary', title: 'CPR｜成人・兒童・嬰兒速查比較表' }
    ]
  },
  {
    id: 'section-choking',
    label: '單元二｜異物哽塞排除法 (9 頁：成人 → 肥胖／孕婦 → 小兒／嬰兒)',
    subSlides: [
      { id: 'choking-signs', title: '哽塞｜輕度與重度辨識（2026 公版）' },
      { id: 'choking-adult-back', title: '哽塞｜成人重度處置：先背擊 5 次' },
      { id: 'choking-adult-abd', title: '哽塞｜成人重度處置：再腹推 5 次' },
      { id: 'choking-unconscious', title: '哽塞｜成人患者意識喪失處置流程' },
      { id: 'choking-special', title: '哽塞｜肥胖者與孕婦特殊處置（胸推）' },
      { id: 'choking-child', title: '哽塞｜兒童異物哽塞處置（1 歲以上）' },
      { id: 'choking-infant-back', title: '哽塞｜嬰兒異物哽塞：拍背 5 次' },
      { id: 'choking-infant-chest', title: '哽塞｜嬰兒異物哽塞：壓胸 5 次' },
      { id: 'choking-video', title: '哽塞｜官方與本機離線教學影片' }
    ]
  },
  {
    id: 'section-bleeding',
    label: '單元三｜止血與包紮 (8 頁：各自獨立成頁)',
    subSlides: [
      { id: 'bleeding-golden', title: '止血｜黃金 2-6 分鐘與自身防護' },
      { id: 'bleeding-signs', title: '止血｜消防署「噴、濕、斷」大出血辨識' },
      { id: 'bleeding-types', title: '止血｜動脈・靜脈・微血管出血比較' },
      { id: 'bleeding-venous', title: '止血｜靜脈出血與直接加壓止血' },
      { id: 'bleeding-tourniquet', title: '止血｜四肢大出血止血帶 4 步驟' },
      { id: 'bleeding-tourniquet-evidence', title: '止血｜止血帶迷思破解與實證安全' },
      { id: 'bleeding-torso', title: '止血｜軀幹／交界處傷口填塞與包紮' },
      { id: 'bleeding-video', title: '止血｜官方止血教學影片' }
    ]
  },
  {
    id: 'section-quiz',
    label: '隨堂演練｜急救情境小測驗',
    subSlides: [
      { id: 'quiz-main', title: '測驗｜課堂互動情境選擇題（8 題）' }
    ]
  },
  {
    id: 'section-pioneer-app',
    label: '全民守護｜急救先鋒 App (5 頁)',
    subSlides: [
      { id: 'pioneer-hero', title: '急救先鋒｜黃金 4 分鐘與四大安心保障' },
      { id: 'pioneer-workflow', title: '急救先鋒｜119 派遣推播與搶救動線' },
      { id: 'pioneer-steps', title: '急救先鋒｜三步驟加入與現場掃碼下載' },
      { id: 'pioneer-video-full', title: '急救先鋒｜官方影片：完整介紹版' },
      { id: 'pioneer-video-story', title: '急救先鋒｜官方影片：真實救援故事' }
    ]
  },
  {
    id: 'section-feedback',
    label: '課後交流｜課後回饋留言板 (2 頁)',
    subSlides: [
      { id: 'feedback-form', title: '課後回饋｜學員心得與提問表單' },
      { id: 'feedback-wall', title: '課後回饋｜學員回饋與 Q&A 留言牆' }
    ]
  }
];

const CONTROLLABLE_UNITS = UNIT_SCHEMA.map(({ id, label }) => ({ id, label }));
const KNOWN_SUBSLIDES_CATALOG = Object.fromEntries(
  UNIT_SCHEMA.filter((u) => u.subSlides.length > 0).map((u) => [u.id, u.subSlides])
);

/** 4 種一鍵教案預設 */
const COURSE_PRESETS = [
  {
    id: 'full',
    title: '完整 2 小時全套',
    desc: '顯示全部拆細單元與子投影片（CPR 12 頁、哽塞 9 頁、止血 8 頁、測驗、急救先鋒 5 頁與回饋）',
    hiddenIds: []
  },
  {
    id: 'cpr60',
    title: '60 分鐘成人 CPR 精華',
    desc: '聚焦成人 CPR+AED、110 BPM 節拍器、測驗與急救先鋒；預設遮蔽小兒 3 頁（cpr-child／cpr-infant／cpr-pediatric-summary）、哽塞與止血',
    hiddenIds: [
      'cpr-child',
      'cpr-infant',
      'cpr-pediatric-summary',
      'section-choking',
      'section-bleeding'
    ]
  },
  {
    id: 'nanny',
    title: '保母親子專場',
    desc: '聚焦 CPR（含兒童／嬰兒與速查表）與異物哽塞（含肥胖／孕婦與小兒嬰兒拍背壓胸），遮蔽大出血止血',
    hiddenIds: ['section-bleeding']
  },
  {
    id: 'bleeding',
    title: '韌性台灣止血專場',
    desc: '聚焦大出血止血包紮（8 頁完整拆解）、隨堂測驗與急救先鋒，遮蔽節拍器、CPR 與異物哽塞',
    hiddenIds: ['section-metronome', 'section-cpr', 'section-choking']
  }
];

/* --------------------------------------------------------------------------
   UTF-8 安全 Base64URL 編碼／解碼工具（支援繁體中文）
   -------------------------------------------------------------------------- */
function encodeBase64Url(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const padded = encoded
      .replaceAll('-', '+')
      .replaceAll('_', '/')
      .padEnd(Math.ceil(encoded.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * 展開精簡 diff 編碼的講師資料（同時向下相容舊版完整鍵名）
 * @param {Record<string, unknown>} rawP
 */
function expandCompactProfile(rawP) {
  if (!rawP || typeof rawP !== 'object') return null;
  const merged = {
    name: rawP.n ?? rawP.name ?? DEFAULT_INSTRUCTOR_PROFILE.name,
    unit: rawP.u ?? rawP.unit ?? DEFAULT_INSTRUCTOR_PROFILE.unit,
    role: rawP.r ?? rawP.role ?? DEFAULT_INSTRUCTOR_PROFILE.role,
    quote: rawP.q ?? rawP.quote ?? DEFAULT_INSTRUCTOR_PROFILE.quote,
    credentials: rawP.c ?? rawP.credentials ?? [...DEFAULT_INSTRUCTOR_PROFILE.credentials],
    contact: rawP.t ?? rawP.contact ?? DEFAULT_INSTRUCTOR_PROFILE.contact,
    avatarUrl: rawP.a ?? rawP.avatarUrl ?? DEFAULT_INSTRUCTOR_PROFILE.avatarUrl
  };
  return merged;
}

/**
 * 將講師資料與預設範本做 diff 精簡編碼，大幅縮短分享網址與 QR Code 密度（P1-6）
 * @param {Record<string, unknown>} profile
 */
function buildCompactProfileDiff(profile) {
  const diff = {};
  let omittedLocalAvatar = false;

  if (profile.name && profile.name !== DEFAULT_INSTRUCTOR_PROFILE.name) diff.n = profile.name;
  if (profile.unit && profile.unit !== DEFAULT_INSTRUCTOR_PROFILE.unit) diff.u = profile.unit;
  if (profile.role && profile.role !== DEFAULT_INSTRUCTOR_PROFILE.role) diff.r = profile.role;
  if (profile.quote && profile.quote !== DEFAULT_INSTRUCTOR_PROFILE.quote) diff.q = profile.quote;
  if (profile.contact && profile.contact !== DEFAULT_INSTRUCTOR_PROFILE.contact) diff.t = profile.contact;

  const defCred = DEFAULT_INSTRUCTOR_PROFILE.credentials.join('\n');
  const curCred = Array.isArray(profile.credentials) ? profile.credentials.join('\n') : '';
  if (curCred && curCred !== defCred) {
    diff.c = profile.credentials;
  }

  if (profile.avatarUrl) {
    if (profile.avatarUrl.startsWith('data:')) {
      omittedLocalAvatar = true;
    } else if (profile.avatarUrl !== DEFAULT_INSTRUCTOR_PROFILE.avatarUrl) {
      diff.a = profile.avatarUrl;
    }
  }

  return { diff, omittedLocalAvatar };
}

/**
 * 解析網址中的 ?course=... 分享參數（支援精簡 diff 鍵名與空陣列 h: []）
 */
export function parseCourseUrlParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('course');
    if (!raw) return null;
    const payload = decodeBase64Url(raw);
    if (!payload) return null;
    return {
      hasHidden: Array.isArray(payload.h),
      hiddenIds: Array.isArray(payload.h)
        ? payload.h.map((id) => String(id).trim()).filter(Boolean)
        : [],
      profile: payload.p && typeof payload.p === 'object' ? expandCompactProfile(payload.p) : null,
      team: Array.isArray(payload.t) ? payload.t.map((item) => expandCompactProfile(item)).filter(Boolean) : null
    };
  } catch {
    return null;
  }
}

/**
 * 將使用者上傳的本機圖片壓縮為安全尺寸的 DataURL，避免超過 localStorage 上限
 * @param {File} file
 * @returns {Promise<string>}
 */
function resizeImageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式無法解析'));
      img.onload = () => {
        const maxSide = 360;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function loadPinConfig() {
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: Boolean(parsed?.enabled),
        pin: typeof parsed?.pin === 'string' && /^\d{4,8}$/.test(parsed.pin)
          ? parsed.pin
          : DEFAULT_PIN
      };
    }
  } catch {
    // 忽略讀取錯誤
  }
  return { enabled: false, pin: DEFAULT_PIN };
}

function savePinConfig(config) {
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // 忽略儲存限制
  }
}

function loadSavedHiddenIds() {
  try {
    const raw = window.localStorage.getItem(HIDDEN_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return new Set(arr.map((s) => String(s).trim()).filter(Boolean));
      }
    }
  } catch {
    // 忽略讀取錯誤
  }
  return new Set();
}

function saveHiddenIds(idSet) {
  try {
    window.localStorage.setItem(HIDDEN_STORAGE_KEY, JSON.stringify(Array.from(idSet)));
  } catch {
    // 忽略寫入錯誤
  }
}

/**
 * 初始化講師課程後台管理系統
 * @param {{ presentation?: { refresh?: () => void }, setupLightDismissDialog?: Function, initAccessibleTabs?: Function, escapeHtml?: Function }} [options]
 */
export function initAdminBackend(options = {}) {
  const presentation = options.presentation || null;
  const setupDialog = typeof options.setupLightDismissDialog === 'function'
    ? options.setupLightDismissDialog
    : defaultSetupDialog;
  const initTabs = typeof options.initAccessibleTabs === 'function'
    ? options.initAccessibleTabs
    : defaultInitTabs;
  const esc = typeof options.escapeHtml === 'function'
    ? options.escapeHtml
    : defaultEscapeHtml;

  // 檢查是否由網址 ?course= 帶入本場次分享設定（P0-3：開啟分享連結時絕不混入舊 localStorage 遮蔽）
  const urlPayload = parseCourseUrlParam();
  let isViewingSharedCourse = Boolean(urlPayload);
  let hiddenIds = urlPayload
    ? new Set(urlPayload.hiddenIds)
    : loadSavedHiddenIds();

  if (urlPayload?.profile) {
    saveInstructorProfile(urlPayload.profile, {
      persist: false,
      isSessionOverride: true
    });
  }
  if (urlPayload?.team) {
    setTeamSessionOverride(urlPayload.team);
  }

  let pinConfig = loadPinConfig();
  let isPinUnlocked = !pinConfig.enabled || window.sessionStorage.getItem(PIN_UNLOCKED_SESSION_KEY) === '1';

  // 建立原生 <dialog closedby="any">
  const dialogEl = document.createElement('dialog');
  dialogEl.id = 'admin-backend-dialog';
  dialogEl.className = 'app-dialog app-dialog--admin';
  dialogEl.setAttribute('closedby', 'any');
  dialogEl.setAttribute('aria-labelledby', 'admin-dialog-title');

  dialogEl.innerHTML = `
    <div class="app-dialog-header">
      <h2 class="app-dialog-title" id="admin-dialog-title">🎛️ 講師課程後台管理系統</h2>
      <button type="button" class="app-dialog-close" data-dialog-close aria-label="關閉課程後台視窗">×</button>
    </div>

    <div class="app-dialog-body admin-dialog-body">
      <!-- 網址分享課綱提示列 -->
      <div class="admin-url-banner" data-role="url-banner" ${isViewingSharedCourse ? '' : 'hidden'}>
        <span>📌 目前正套用本場次分享連結（<code>?course=</code>）的課綱與講師設定。</span>
        <button type="button" class="btn btn-outline btn-sm" data-role="clear-url-course">
          解除連結覆寫並載入本機設定
        </button>
      </div>

      <!-- 簡易講師 PIN 鎖驗證（預設關閉，啟用後才會出現） -->
      <section class="admin-pin-gate" data-role="pin-gate" hidden aria-label="講師後台 PIN 驗證">
        <div style="font-size: 2.2rem;" aria-hidden="true">🔐</div>
        <div>
          <h3 style="margin-bottom: 0.25rem;">此課程後台已啟用講師 PIN 保護</h3>
          <p class="admin-section-intro" style="margin: 0;">請輸入 4–8 位數講師 PIN 碼以開啟課綱與講師編輯功能。</p>
        </div>
        <form class="admin-pin-form" data-role="pin-unlock-form">
          <label class="visually-hidden" for="admin-pin-verify-input">輸入講師 PIN 碼</label>
          <input
            id="admin-pin-verify-input"
            class="admin-pin-input"
            type="password"
            inputmode="numeric"
            pattern="[0-9]{4,8}"
            maxlength="8"
            placeholder="輸入 PIN 碼"
            required
            data-role="pin-verify-input"
          >
          <button type="submit" class="btn btn-secondary">解鎖後台</button>
        </form>
        <p class="field-error" data-role="pin-error" hidden>PIN 碼不正確，請重新輸入。</p>
      </section>

      <!-- 後台主工作區 -->
      <div class="admin-workspace accessible-tabs" data-role="admin-workspace">
        <div role="tablist" aria-label="講師後台功能分頁" data-role="admin-tablist">
          <button type="button" role="tab" id="admin-tab-syllabus" aria-controls="admin-panel-syllabus" aria-selected="true" data-tab-key="syllabus">
            📋 課綱顯示／遮蔽
          </button>
          <button type="button" role="tab" id="admin-tab-instructor" aria-controls="admin-panel-instructor" aria-selected="false" data-tab-key="instructor">
            👨‍🏫 講師簡介編輯
          </button>
          <button type="button" role="tab" id="admin-tab-share" aria-controls="admin-panel-share" aria-selected="false" data-tab-key="share">
            🔗 場次分享連結
          </button>
          <button type="button" role="tab" id="admin-tab-settings" aria-controls="admin-panel-settings" aria-selected="false" data-tab-key="settings">
            ⚙️ 串接精靈與安全鎖
          </button>
        </div>

        <div class="admin-toast" data-role="admin-toast" role="status" aria-live="polite" hidden></div>

        <!-- 分頁 1：課綱顯示／遮蔽總控 -->
        <div role="tabpanel" id="admin-panel-syllabus" aria-labelledby="admin-tab-syllabus">
          <p class="admin-section-intro">
            依本場次授課時數與對象，一鍵套用教案或細部開關每個單元與投影片子區塊；遮蔽後將同步隱藏導覽列、首頁快捷卡，且「課堂簡報投影模式」會自動略過已遮蔽頁面。
          </p>

          <div class="admin-presets-grid" data-role="presets-grid"></div>

          <div class="admin-visibility-summary">
            <span data-role="visibility-counter">掃描課程投影片中…</span>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <button type="button" class="btn btn-outline btn-sm" data-role="show-all-btn">全部顯示</button>
              <button type="button" class="btn btn-outline btn-sm" data-role="refresh-tree-btn">重新掃描區塊</button>
            </div>
          </div>

          <div class="admin-tree-list" data-role="unit-tree"></div>
        </div>

        <!-- 分頁 2：講師簡介與多位講師團隊編輯 -->
        <div role="tabpanel" id="admin-panel-instructor" aria-labelledby="admin-tab-instructor" hidden="until-found">
          <p class="admin-section-intro">
            支援管理多位講師簡介與各自專屬的 4–8 位數講師 PIN 碼（任一講師以專屬 PIN 即可解鎖工具箱與後台）；點擊「設為主講」可即時切換本場次主講卡。
          </p>

          <!-- 多講師團隊名冊 -->
          <section class="admin-roster-box" aria-label="多位講師團隊與 PIN 名冊">
            <div class="admin-roster-head">
              <div>
                <h3 style="margin: 0; font-size: 1rem;">👥 講師團隊名冊與專屬 PIN</h3>
                <label class="admin-share-check" style="margin-top: 0.35rem;">
                  <input type="checkbox" class="admin-toggle-checkbox" data-role="team-visible-toggle">
                  <span>於網頁「授課講師簡介」專區同時展示其他協同講師卡片</span>
                </label>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 0.45rem;">
                <button type="button" class="btn btn-primary btn-sm" data-role="add-instructor-btn">
                  ＋ 新增其他講師
                </button>
                <button type="button" class="btn btn-outline btn-sm" data-role="export-team-btn" title="複製不含 PIN 的公開講師設定 JSON">
                  📤 複製公開團隊 JSON
                </button>
              </div>
            </div>
            <div class="admin-roster-list" data-role="roster-list"></div>
          </section>

          <form data-role="instructor-form" novalidate>
            <div class="admin-roster-editing-bar" data-role="editing-badge">
              正在編輯主講講師資料（即時自動儲存）
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label for="admin-inst-name">講師姓名</label>
                <input id="admin-inst-name" name="name" type="text" required placeholder="例如：曾科翰">
              </div>

              <div class="admin-field">
                <label for="admin-inst-unit">所屬單位</label>
                <input id="admin-inst-unit" name="unit" type="text" required placeholder="例如：臺北市政府消防局">
              </div>

              <div class="admin-field admin-field--full">
                <label for="admin-inst-role">職稱／授課身分</label>
                <input id="admin-inst-role" name="role" type="text" placeholder="例如：高級救護技術員／基本救命術指導講師">
              </div>

              <div class="admin-field">
                <label for="admin-inst-pin">此講師專屬 PIN 碼（選填，4–8 位數字）</label>
                <input
                  id="admin-inst-pin"
                  name="pin"
                  type="password"
                  inputmode="numeric"
                  pattern="[0-9]{4,8}"
                  maxlength="8"
                  autocomplete="new-password"
                  placeholder="留空不設定；設定後可憑此碼解鎖工具箱與後台"
                >
              </div>

              <div class="admin-field" style="justify-content: flex-end;">
                <label class="admin-share-check" style="min-height: 44px;">
                  <input type="checkbox" name="visibleOnPage" class="admin-toggle-checkbox" checked>
                  <span>於網頁團隊列公開顯示此講師</span>
                </label>
              </div>

              <div class="admin-field admin-field--full">
                <label for="admin-inst-avatar-url">講師頭像（支援圖片網址或本機選擇圖片）</label>
                <div class="admin-avatar-upload-row">
                  <div class="admin-avatar-preview" data-role="avatar-preview">講</div>
                  <div style="flex: 1 1 220px; display: flex; flex-direction: column; gap: 0.5rem;">
                    <input
                      id="admin-inst-avatar-url"
                      name="avatarUrl"
                      type="url"
                      placeholder="貼上 https://... 圖片網址（留空顯示預設單字徽章）"
                    >
                    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
                      <label class="btn btn-outline btn-sm" for="admin-inst-avatar-file" style="margin: 0; cursor: pointer;">
                        📷 選擇本機圖片預覽
                      </label>
                      <input id="admin-inst-avatar-file" type="file" accept="image/*" class="visually-hidden" data-role="avatar-file">
                      <button type="button" class="btn btn-ghost btn-sm" data-role="clear-avatar-btn">清除頭像</button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="admin-field admin-field--full">
                <label for="admin-inst-quote">教學理念引言</label>
                <textarea id="admin-inst-quote" name="quote" rows="2"></textarea>
              </div>

              <div class="admin-field admin-field--full">
                <label for="admin-inst-credentials">專業證照與教學經歷（每行一項）</label>
                <textarea id="admin-inst-credentials" name="credentials" rows="4"></textarea>
              </div>

              <div class="admin-field admin-field--full">
                <label for="admin-inst-contact">聯絡與宣導預約資訊</label>
                <textarea id="admin-inst-contact" name="contact" rows="3"></textarea>
              </div>
            </div>

            <div class="admin-form-actions">
              <button type="button" class="btn btn-outline" data-role="reset-instructor-btn">
                ↺ 一鍵恢復預設範本
              </button>
              <button type="submit" class="btn btn-primary">
                💾 儲存並更新講師簡介
              </button>
            </div>
          </form>
        </div>

        <!-- 分頁 3：場次專屬分享連結產生器 -->
        <div role="tabpanel" id="admin-panel-share" aria-labelledby="admin-tab-share" hidden="until-found">
          <div class="admin-share-box">
            <p class="admin-section-intro" style="margin: 0;">
              部署至雲端（GitHub Pages / Vercel / Cloudflare Pages）後，將下方的場次專屬連結製作成 QR Code 或傳送給學員，學員打開即可自動套用您為本場次客製化的課綱遮蔽與講師簡介。
            </p>

            <div class="admin-share-options">
              <label class="admin-share-check">
                <input type="checkbox" class="admin-toggle-checkbox" checked data-role="share-inc-hidden">
                <span>包含目前課綱遮蔽設定（<strong data-role="share-hidden-count">0</strong> 項遮蔽）</span>
              </label>
              <label class="admin-share-check">
                <input type="checkbox" class="admin-toggle-checkbox" checked data-role="share-inc-profile">
                <span>包含授課講師簡介資料</span>
              </label>
            </div>

            <p class="admin-field-help" data-role="share-avatar-note" hidden>
              💡 提醒：本機上傳的頭像檔案體積較大，不會寫入分享網址中；若希望學員端也顯示頭像，請改填入公開的 <code>https://</code> 圖片網址。
            </p>

            <div class="admin-field">
              <label for="admin-share-url">本場次專屬分享網址（含 ?course= 參數）</label>
              <textarea id="admin-share-url" class="admin-share-url-output" readonly data-role="share-url-output"></textarea>
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
              <button type="button" class="btn btn-primary" data-role="copy-share-btn">
                📋 一鍵複製分享連結
              </button>
              <a
                class="btn btn-outline"
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                data-role="preview-share-link"
              >
                ↗ 新分頁預覽學員視角
              </a>
            </div>
          </div>
        </div>

        <!-- 分頁 4：串接精靈與簡易 PIN 安全鎖 -->
        <div role="tabpanel" id="admin-panel-settings" aria-labelledby="admin-tab-settings" hidden="until-found">
          <div class="admin-settings-stack">
            <div class="admin-tool-card admin-tool-card--accent">
              <h3 style="margin: 0;">📊 課後回饋雲端串接精靈（Google 表單 / Firebase）</h3>
              <p style="margin: 0; font-size: var(--text-sm); color: var(--color-text-muted);">
                快速前往設定 Google 表單 <code>actionUrl</code> 與欄位 <code>entry.*</code>，或檢視課後留言收集模式，讓現場學員掃碼填寫的心得即時同步回 Google 試算表。
              </p>
              <div>
                <button type="button" class="btn btn-secondary" data-role="open-feedback-wizard-btn">
                  🚀 開啟 Google 表單串接精靈
                </button>
              </div>
            </div>

            <div class="admin-tool-card">
              <h3 style="margin: 0;">🔐 簡易講師 PIN 鎖保護（選配，預設關閉）</h3>
              <p style="margin: 0; font-size: var(--text-sm); color: var(--color-text-muted);">
                若擔心課堂中或手機端學員誤開課程後台，可開啟簡易 PIN 碼鎖定（4–8 位數字；設定後不會於投影大螢幕明文顯示密碼）。
              </p>

              <form data-role="pin-settings-form" class="stack">
                <label class="admin-share-check">
                  <input type="checkbox" class="admin-toggle-checkbox" data-role="pin-enable-toggle">
                  <span>啟用簡易講師 PIN 鎖保護</span>
                </label>

                <div class="admin-form-grid">
                  <div class="admin-field">
                    <label for="admin-pin-custom">自訂講師 PIN 碼（4–8 位數字）</label>
                    <input
                      id="admin-pin-custom"
                      type="password"
                      inputmode="numeric"
                      pattern="[0-9]{4,8}"
                      maxlength="8"
                      placeholder="輸入 4–8 位數字（預設 1190）"
                      data-role="pin-custom-input"
                    >
                  </div>
                </div>

                <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
                  <button type="submit" class="btn btn-secondary btn-sm">儲存 PIN 設定</button>
                  <button type="button" class="btn btn-outline btn-sm" data-role="pin-lock-now-btn">🔒 立即上鎖</button>
                </div>
              </form>
            </div>

            <div class="admin-tool-card">
              <h3 style="margin: 0;">🧹 重設全部後台本機設定</h3>
              <p style="margin: 0; font-size: var(--text-sm); color: var(--color-text-muted);">
                恢復全部課程區塊顯示、重設講師簡介範本並關閉 PIN 鎖。
              </p>
              <div>
                <button type="button" class="btn btn-outline btn-sm" data-role="reset-all-admin-btn">
                  恢復出廠預設設定
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(dialogEl);
  setupDialog(dialogEl);

  const tabController = initTabs(dialogEl.querySelector('[data-role="admin-workspace"]'));

  // DOM 參照
  const urlBannerEl = dialogEl.querySelector('[data-role="url-banner"]');
  const clearUrlBtn = dialogEl.querySelector('[data-role="clear-url-course"]');
  const pinGateEl = dialogEl.querySelector('[data-role="pin-gate"]');
  const pinUnlockForm = dialogEl.querySelector('[data-role="pin-unlock-form"]');
  const pinVerifyInput = dialogEl.querySelector('[data-role="pin-verify-input"]');
  const pinErrorEl = dialogEl.querySelector('[data-role="pin-error"]');
  const workspaceEl = dialogEl.querySelector('[data-role="admin-workspace"]');
  const toastEl = dialogEl.querySelector('[data-role="admin-toast"]');
  const presetsGridEl = dialogEl.querySelector('[data-role="presets-grid"]');
  const visibilityCounterEl = dialogEl.querySelector('[data-role="visibility-counter"]');
  const unitTreeEl = dialogEl.querySelector('[data-role="unit-tree"]');
  const showAllBtn = dialogEl.querySelector('[data-role="show-all-btn"]');
  const refreshTreeBtn = dialogEl.querySelector('[data-role="refresh-tree-btn"]');
  const rosterListEl = dialogEl.querySelector('[data-role="roster-list"]');
  const teamVisibleToggle = dialogEl.querySelector('[data-role="team-visible-toggle"]');
  const addInstructorBtn = dialogEl.querySelector('[data-role="add-instructor-btn"]');
  const exportTeamBtn = dialogEl.querySelector('[data-role="export-team-btn"]');
  const editingBadgeEl = dialogEl.querySelector('[data-role="editing-badge"]');
  const instructorForm = dialogEl.querySelector('[data-role="instructor-form"]');
  const avatarPreviewEl = dialogEl.querySelector('[data-role="avatar-preview"]');
  const avatarFileInput = dialogEl.querySelector('[data-role="avatar-file"]');
  const clearAvatarBtn = dialogEl.querySelector('[data-role="clear-avatar-btn"]');
  const resetInstructorBtn = dialogEl.querySelector('[data-role="reset-instructor-btn"]');
  const shareIncHiddenEl = dialogEl.querySelector('[data-role="share-inc-hidden"]');
  const shareIncProfileEl = dialogEl.querySelector('[data-role="share-inc-profile"]');
  const shareHiddenCountEl = dialogEl.querySelector('[data-role="share-hidden-count"]');
  const shareAvatarNoteEl = dialogEl.querySelector('[data-role="share-avatar-note"]');
  const shareUrlOutputEl = dialogEl.querySelector('[data-role="share-url-output"]');
  const copyShareBtn = dialogEl.querySelector('[data-role="copy-share-btn"]');
  const previewShareLink = dialogEl.querySelector('[data-role="preview-share-link"]');
  const openFeedbackWizardBtn = dialogEl.querySelector('[data-role="open-feedback-wizard-btn"]');
  const pinSettingsForm = dialogEl.querySelector('[data-role="pin-settings-form"]');
  const pinEnableToggle = dialogEl.querySelector('[data-role="pin-enable-toggle"]');
  const pinCustomInput = dialogEl.querySelector('[data-role="pin-custom-input"]');
  const pinLockNowBtn = dialogEl.querySelector('[data-role="pin-lock-now-btn"]');
  const resetAllAdminBtn = dialogEl.querySelector('[data-role="reset-all-admin-btn"]');

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  /**
   * 掃描頁面中的大單元與每個 data-slide-id 子區塊
   * 若子投影片尚無 data-slide-id，自動補上穩定 ID，確保全部子區塊都能細粒度控制
   */
  function discoverUnitRegistry() {
    return CONTROLLABLE_UNITS.map((unit) => {
      const sectionEl = document.getElementById(unit.id);
      if (!sectionEl) return null;

      if (!sectionEl.getAttribute('data-slide-id')) {
        sectionEl.setAttribute('data-slide-id', unit.id);
      }

      const nestedSlides = Array.from(sectionEl.querySelectorAll('.slide-section'))
        .filter((el) => el !== sectionEl && !el.querySelector('.slide-section'));

      const domSlideMap = new Map();
      const orderedDomSlides = nestedSlides.map((subEl, idx) => {
        let slideId = subEl.getAttribute('data-slide-id');
        if (!slideId) {
          slideId = `${unit.id}-sub-${idx + 1}`;
          subEl.setAttribute('data-slide-id', slideId);
        }
        const title =
          subEl.getAttribute('data-slide-title') ||
          subEl.querySelector('h2, h3, h4')?.textContent?.trim() ||
          `子投影片 ${idx + 1}`;
        const item = { id: slideId, title, el: subEl };
        domSlideMap.set(slideId, item);
        return item;
      });

      // 依標準順序對齊（若 DOM 已存在該 ID 優先取即時 DOM 標題與節點；同時保留任何額外 DOM 子投影片）
      const catalog = KNOWN_SUBSLIDES_CATALOG[unit.id] || [];
      const subSlides = [];
      const seen = new Set();

      catalog.forEach((spec) => {
        if (domSlideMap.has(spec.id)) {
          subSlides.push(domSlideMap.get(spec.id));
          seen.add(spec.id);
        } else if (orderedDomSlides.length === 0) {
          // 模組尚未掛載時仍呈現標準子區塊清單，方便預先勾選或檢視
          subSlides.push({ id: spec.id, title: spec.title, el: null });
          seen.add(spec.id);
        }
      });

      orderedDomSlides.forEach((item) => {
        if (!seen.has(item.id)) {
          subSlides.push(item);
          seen.add(item.id);
        }
      });

      return {
        id: unit.id,
        label: unit.label,
        el: sectionEl,
        subSlides
      };
    }).filter(Boolean);
  }

  /**
   * 套用遮蔽狀態至 DOM、導覽列、首頁快捷卡，並通知簡報模式 refresh()
   * P0-4：當某大單元底下全部子區塊皆遮蔽時，同步隱藏大單元外框、導覽連結與首頁快捷卡
   */
  function applyHiddenState() {
    const registry = discoverUnitRegistry();

    // 清除先前標記
    document.querySelectorAll('.is-hidden-by-admin').forEach((el) => {
      el.classList.remove('is-hidden-by-admin');
    });

    // 套用大單元與子投影片遮蔽
    registry.forEach((unit) => {
      const allSubsHidden =
        unit.subSlides.length > 0 &&
        unit.subSlides.every((sub) => hiddenIds.has(sub.id));
      const isUnitEffectivelyHidden = hiddenIds.has(unit.id) || allSubsHidden;

      if (isUnitEffectivelyHidden) {
        unit.el.classList.add('is-hidden-by-admin');
      }

      // 同步隱藏／顯示導覽列項目與首頁快捷卡
      document
        .querySelectorAll(
          `[data-nav-item="${CSS.escape(unit.id)}"], [data-quick-target="${CSS.escape(unit.id)}"]`
        )
        .forEach((el) => {
          el.classList.toggle('is-hidden-by-admin', isUnitEffectivelyHidden);
        });

      unit.subSlides.forEach((sub) => {
        if (sub.el && hiddenIds.has(sub.id)) {
          sub.el.classList.add('is-hidden-by-admin');
        }
      });
    });

    // 若有其他非標準位置但帶 data-slide-id 的區塊也在 hiddenIds 中，一併遮蔽
    hiddenIds.forEach((id) => {
      document.querySelectorAll(`[data-slide-id="${CSS.escape(id)}"]`).forEach((el) => {
        el.classList.add('is-hidden-by-admin');
      });
    });

    if (presentation && typeof presentation.refresh === 'function') {
      presentation.refresh();
    }

    updateShareUrl();
  }

  function persistHiddenChanges() {
    if (isViewingSharedCourse) {
      isViewingSharedCourse = false;
      if (urlBannerEl) urlBannerEl.hidden = true;
    }
    saveHiddenIds(hiddenIds);
  }

  function renderPresets() {
    presetsGridEl.innerHTML = '';
    const currentSignature = Array.from(hiddenIds).sort().join(',');

    COURSE_PRESETS.forEach((preset) => {
      const presetSig = [...preset.hiddenIds].sort().join(',');
      const isMatch = currentSignature === presetSig;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `admin-preset-card${isMatch ? ' is-selected' : ''}`;
      btn.innerHTML = `
        <span class="admin-preset-title">${esc(preset.title)}</span>
        <span class="admin-preset-desc">${esc(preset.desc)}</span>
      `;
      btn.addEventListener('click', () => {
        hiddenIds = new Set(preset.hiddenIds);
        persistHiddenChanges();
        applyHiddenState();
        renderPresets();
        syncUnitTreeUi();
        showToast(`已套用「${preset.title}」教案預設！`);
      });
      presetsGridEl.appendChild(btn);
    });
  }

  // 原地更新單元樹狀態（P1-2：勾選時不重建 DOM，完整保留鍵盤焦點與捲動位置）
  let renderedTreeSignature = '';
  const renderedUnitRefs = [];

  function syncUnitTreeUi() {
    let totalLeafSlides = 0;
    let visibleLeafSlides = 0;

    renderedUnitRefs.forEach((ref) => {
      const isDirectUnitHidden = hiddenIds.has(ref.id);
      const totalSubs = ref.subRefs.length;
      const hiddenSubCount = ref.subRefs.filter((s) => hiddenIds.has(s.id)).length;
      const allSubsHidden = totalSubs > 0 && hiddenSubCount === totalSubs;
      const someSubsHidden = hiddenSubCount > 0 && hiddenSubCount < totalSubs;
      const isEffectivelyHidden = isDirectUnitHidden || allSubsHidden;

      if (totalSubs === 0) {
        totalLeafSlides += 1;
        if (!isEffectivelyHidden) visibleLeafSlides += 1;
      } else {
        totalLeafSlides += totalSubs;
        if (!isDirectUnitHidden) {
          visibleLeafSlides += totalSubs - hiddenSubCount;
        }
      }

      ref.groupEl.classList.toggle('is-masked', isEffectivelyHidden);
      ref.unitCheckbox.checked = !isEffectivelyHidden;
      ref.unitCheckbox.indeterminate = !isDirectUnitHidden && someSubsHidden;

      if (isEffectivelyHidden) {
        ref.statusTag.className = 'admin-status-tag admin-status-tag--off';
        ref.statusTag.textContent = '已遮蔽';
      } else if (someSubsHidden) {
        ref.statusTag.className = 'admin-status-tag admin-status-tag--on';
        ref.statusTag.textContent = `部分顯示 (${totalSubs - hiddenSubCount}/${totalSubs})`;
      } else {
        ref.statusTag.className = 'admin-status-tag admin-status-tag--on';
        ref.statusTag.textContent = '顯示中';
      }

      ref.subRefs.forEach((subRef) => {
        const isSubHidden = hiddenIds.has(subRef.id);
        subRef.checkboxEl.checked = !isSubHidden;
        subRef.checkboxEl.disabled = isDirectUnitHidden;
        subRef.labelEl.classList.toggle('is-disabled', isDirectUnitHidden);
      });
    });

    visibilityCounterEl.textContent = `目前顯示 ${visibleLeafSlides} / ${totalLeafSlides} 個課程投影片區塊（首頁總覽固定保留）`;
  }

  function renderUnitTree(forceRebuild = false) {
    const registry = discoverUnitRegistry();
    const signature = registry
      .map((u) => `${u.id}:${u.subSlides.map((s) => s.id).join(',')}`)
      .join('|');

    if (!forceRebuild && signature === renderedTreeSignature && renderedUnitRefs.length > 0) {
      syncUnitTreeUi();
      return;
    }

    renderedTreeSignature = signature;
    renderedUnitRefs.length = 0;
    unitTreeEl.innerHTML = '';

    registry.forEach((unit) => {
      const groupEl = document.createElement('div');
      groupEl.className = 'admin-unit-group';

      const headerEl = document.createElement('div');
      headerEl.className = 'admin-unit-header';

      const unitLabel = document.createElement('label');
      unitLabel.className = 'admin-toggle-label';

      const unitCheckbox = document.createElement('input');
      unitCheckbox.type = 'checkbox';
      unitCheckbox.className = 'admin-toggle-checkbox';
      unitCheckbox.addEventListener('change', () => {
        if (unitCheckbox.checked) {
          hiddenIds.delete(unit.id);
          // 若先前是所有子區塊被逐一遮蔽，勾選父層恢復時一併全數打開
          if (unit.subSlides.length > 0 && unit.subSlides.every((s) => hiddenIds.has(s.id))) {
            unit.subSlides.forEach((s) => hiddenIds.delete(s.id));
          }
        } else {
          hiddenIds.add(unit.id);
        }
        persistHiddenChanges();
        applyHiddenState();
        renderPresets();
        syncUnitTreeUi();
      });

      const unitText = document.createElement('span');
      unitText.textContent = unit.label;

      unitLabel.append(unitCheckbox, unitText);

      const statusTag = document.createElement('span');
      statusTag.className = 'admin-status-tag admin-status-tag--on';

      headerEl.append(unitLabel, statusTag);
      groupEl.appendChild(headerEl);

      const subRefs = [];
      if (unit.subSlides.length > 0) {
        const subWrap = document.createElement('div');
        subWrap.className = 'admin-subslides-list';

        unit.subSlides.forEach((sub) => {
          const subLabel = document.createElement('label');
          subLabel.className = 'admin-subslide-item';

          const subCheckbox = document.createElement('input');
          subCheckbox.type = 'checkbox';
          subCheckbox.className = 'admin-subslide-checkbox';
          subCheckbox.addEventListener('change', () => {
            if (subCheckbox.checked) {
              hiddenIds.delete(sub.id);
              hiddenIds.delete(unit.id);
            } else {
              hiddenIds.add(sub.id);
            }
            persistHiddenChanges();
            applyHiddenState();
            renderPresets();
            syncUnitTreeUi();
          });

          const subText = document.createElement('span');
          subText.textContent = sub.title;

          subLabel.append(subCheckbox, subText);
          subWrap.appendChild(subLabel);
          subRefs.push({ id: sub.id, labelEl: subLabel, checkboxEl: subCheckbox });
        });

        groupEl.appendChild(subWrap);
      }

      unitTreeEl.appendChild(groupEl);
      renderedUnitRefs.push({ id: unit.id, groupEl, unitCheckbox, statusTag, subRefs });
    });

    syncUnitTreeUi();
  }

  /* --------------------------------------------------------------------------
     多位講師團隊與專屬 PIN 碼名冊管理 ＋ 表單同步預覽
     -------------------------------------------------------------------------- */
  let editingInstructorId = null;

  function updateAvatarPreview(avatarUrl, name) {
    const safeUrl = sanitizeAvatarSrc(avatarUrl);
    if (safeUrl) {
      avatarPreviewEl.innerHTML = `<img src="${esc(safeUrl)}" alt="講師頭像預覽">`;
    } else {
      const initial = Array.from(String(name || DEFAULT_INSTRUCTOR_PROFILE.name))[0] || '講';
      avatarPreviewEl.textContent = initial;
    }
  }

  function renderRosterList() {
    const roster = loadInstructorRoster();
    if (!editingInstructorId || (editingInstructorId !== '__NEW__' && !roster.items.some((i) => i.id === editingInstructorId))) {
      editingInstructorId = roster.activeId;
    }
    if (teamVisibleToggle) {
      teamVisibleToggle.checked = roster.showTeamOnPage !== false;
    }
    if (!rosterListEl) return;
    rosterListEl.innerHTML = roster.items
      .map((item) => {
        const isActive = item.id === roster.activeId;
        const isEditing = item.id === editingInstructorId;
        return `
          <div class="admin-roster-row${isEditing ? ' is-editing' : ''}" data-inst-id="${esc(item.id)}">
            <div class="admin-roster-info">
              <strong>${esc(item.name)}</strong>
              <span class="admin-roster-unit">${esc(item.unit)}</span>
              <div class="admin-roster-badges">
                ${isActive ? '<span class="admin-badge admin-badge--primary">★ 目前主講</span>' : ''}
                ${item.pin ? '<span class="admin-badge admin-badge--pin">🔐 已設專屬 PIN</span>' : ''}
                ${item.visibleOnPage !== false ? '<span class="admin-badge">網頁顯示</span>' : '<span class="admin-badge">僅存後台</span>'}
              </div>
            </div>
            <div class="admin-roster-actions">
              ${isActive ? '' : `<button type="button" class="btn btn-primary btn-sm" data-roster-action="activate" data-id="${esc(item.id)}">設為主講</button>`}
              <button type="button" class="btn btn-outline btn-sm" data-roster-action="edit" data-id="${esc(item.id)}">編輯</button>
              <button type="button" class="btn btn-ghost btn-sm" data-roster-action="delete" data-id="${esc(item.id)}" ${roster.items.length <= 1 ? 'disabled' : ''}>刪除</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function populateInstructorForm(profile, targetId = null) {
    const roster = loadInstructorRoster();
    const resolvedId = targetId || editingInstructorId || roster.activeId;
    editingInstructorId = resolvedId;

    const matched = resolvedId === '__NEW__'
      ? null
      : roster.items.find((i) => i.id === resolvedId) || roster.items[0];
    const data = resolvedId === '__NEW__'
      ? {
          name: '',
          unit: profile?.unit || DEFAULT_INSTRUCTOR_PROFILE.unit,
          role: '急救宣導協同講師',
          avatarUrl: '',
          quote: '',
          credentials: ['基本救命術（BLS）指導講師'],
          contact: '',
          pin: '',
          visibleOnPage: true
        }
      : matched || profile || loadInstructorProfile();

    instructorForm.elements.name.value = data.name || '';
    instructorForm.elements.unit.value = data.unit || '';
    instructorForm.elements.role.value = data.role || '';
    instructorForm.elements.avatarUrl.value = data.avatarUrl || '';
    instructorForm.elements.quote.value = data.quote || '';
    instructorForm.elements.credentials.value = Array.isArray(data.credentials) ? data.credentials.join('\n') : '';
    instructorForm.elements.contact.value = data.contact || '';
    if (instructorForm.elements.pin) {
      instructorForm.elements.pin.value = data.pin || '';
    }
    if (instructorForm.elements.visibleOnPage) {
      instructorForm.elements.visibleOnPage.checked = data.visibleOnPage !== false;
    }

    if (editingBadgeEl) {
      if (resolvedId === '__NEW__') {
        editingBadgeEl.textContent = '✨ 正在新增其他講師（填寫後請按下方「💾 儲存並更新講師簡介」）';
      } else if (matched && matched.id === roster.activeId) {
        editingBadgeEl.textContent = `★ 正在編輯主講講師：${matched.name}（即時自動儲存）`;
      } else if (matched) {
        editingBadgeEl.textContent = `✏️ 正在編輯協同講師：${matched.name}`;
      }
    }

    updateAvatarPreview(data.avatarUrl, data.name || '講');
    renderRosterList();
  }

  function collectInstructorForm() {
    const rawPin = instructorForm.elements.pin ? instructorForm.elements.pin.value.trim() : '';
    return {
      ...(editingInstructorId && editingInstructorId !== '__NEW__' ? { id: editingInstructorId } : {}),
      name: instructorForm.elements.name.value.trim(),
      unit: instructorForm.elements.unit.value.trim(),
      role: instructorForm.elements.role.value.trim(),
      avatarUrl: instructorForm.elements.avatarUrl.value.trim(),
      quote: instructorForm.elements.quote.value.trim(),
      credentials: instructorForm.elements.credentials.value
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      contact: instructorForm.elements.contact.value.trim(),
      pin: /^\d{4,8}$/.test(rawPin) ? rawPin : '',
      visibleOnPage: instructorForm.elements.visibleOnPage ? instructorForm.elements.visibleOnPage.checked : true
    };
  }

  // P1-1：編輯既有講師時 300ms debounce 自動儲存（新增中需等按儲存鈕，避免誤存空白草稿）
  let instructorAutosaveTimer = null;
  let instructorDirty = false;

  function flushInstructorAutosave(withToast = false) {
    if (instructorAutosaveTimer) {
      window.clearTimeout(instructorAutosaveTimer);
      instructorAutosaveTimer = null;
    }
    if (!instructorDirty && !withToast) return;
    if (editingInstructorId === '__NEW__' && !withToast) return;

    const collected = collectInstructorForm();
    const rawPinInput = instructorForm.elements.pin ? instructorForm.elements.pin.value.trim() : '';
    if (withToast && rawPinInput && !/^\d{4,8}$/.test(rawPinInput)) {
      showToast('⚠️ 講師專屬 PIN 需為 4 至 8 位純數字（或留空不設定）。');
      instructorForm.elements.pin?.focus();
      return;
    }
    if (editingInstructorId === '__NEW__' && !collected.name) {
      if (withToast) {
        showToast('⚠️ 請至少輸入新增講師的姓名。');
        instructorForm.elements.name?.focus();
      }
      return;
    }

    instructorDirty = false;
    const isCreatingNew = editingInstructorId === '__NEW__';
    const nextRoster = upsertRosterInstructor(collected);
    if (isCreatingNew) {
      const latest = nextRoster.items[nextRoster.items.length - 1];
      editingInstructorId = latest?.id || nextRoster.activeId;
      populateInstructorForm(latest, editingInstructorId);
    } else {
      renderRosterList();
    }
    updateAvatarPreview(collected.avatarUrl, collected.name);
    updateShareUrl();
    if (withToast) {
      showToast(isCreatingNew ? `✅ 已新增講師「${collected.name}」至團隊名冊！` : '✅ 講師簡介與 PIN 設定已儲存！');
    }
  }

  rosterListEl?.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('[data-roster-action]') : null;
    if (!btn) return;
    const action = btn.getAttribute('data-roster-action');
    const id = btn.getAttribute('data-id');
    if (!id) return;

    if (action === 'activate') {
      const updated = switchActiveInstructor(id);
      editingInstructorId = id;
      const activeItem = updated.items.find((i) => i.id === id);
      populateInstructorForm(activeItem, id);
      updateShareUrl();
      showToast(`★ 已切換本場次主講講師為「${activeItem?.name || ''}」！`);
    } else if (action === 'edit') {
      flushInstructorAutosave(false);
      editingInstructorId = id;
      const roster = loadInstructorRoster();
      const found = roster.items.find((i) => i.id === id);
      populateInstructorForm(found, id);
    } else if (action === 'delete') {
      const updated = removeRosterInstructor(id);
      if (editingInstructorId === id) {
        editingInstructorId = updated.activeId;
      }
      const nextItem = updated.items.find((i) => i.id === editingInstructorId) || updated.items[0];
      populateInstructorForm(nextItem, nextItem?.id || null);
      updateShareUrl();
      showToast('已從本機講師團隊名冊移除該講師。');
    }
  });

  teamVisibleToggle?.addEventListener('change', () => {
    setShowTeamOnPage(teamVisibleToggle.checked);
    updateShareUrl();
    showToast(teamVisibleToggle.checked ? '已開啟於網頁顯示其他協同講師。' : '已隱藏網頁其他協同講師列（僅顯示主講）。');
  });

  addInstructorBtn?.addEventListener('click', () => {
    flushInstructorAutosave(false);
    editingInstructorId = '__NEW__';
    populateInstructorForm(null, '__NEW__');
    instructorForm.elements.name?.focus();
  });

  exportTeamBtn?.addEventListener('click', async () => {
    const jsonStr = exportPublicTeamJson();
    try {
      await navigator.clipboard.writeText(jsonStr);
      showToast('📤 已複製公開講師團隊 JSON（不含 PIN，可貼入 instructorsConfig.js）。');
    } catch {
      showToast('⚠️ 無法自動複製，請確認瀏覽器剪貼簿權限。');
    }
  });

  instructorForm.addEventListener('input', () => {
    instructorDirty = true;
    updateAvatarPreview(
      instructorForm.elements.avatarUrl.value,
      instructorForm.elements.name.value
    );
    window.clearTimeout(instructorAutosaveTimer);
    instructorAutosaveTimer = window.setTimeout(() => {
      flushInstructorAutosave(false);
    }, 300);
  });

  instructorForm.addEventListener('submit', (event) => {
    event.preventDefault();
    instructorDirty = true;
    flushInstructorAutosave(true);
  });

  workspaceEl.addEventListener('tabs:change', () => {
    flushInstructorAutosave(false);
  });

  dialogEl.addEventListener('close', () => {
    flushInstructorAutosave(false);
  });

  avatarFileInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      instructorForm.elements.avatarUrl.value = dataUrl;
      updateAvatarPreview(dataUrl, instructorForm.elements.name.value);
      instructorDirty = true;
      flushInstructorAutosave(false);
      showToast('📷 已套用本機頭像圖片預覽！');
    } catch {
      showToast('⚠️ 無法讀取該圖片檔案，請改選 JPG / PNG 圖片。');
    } finally {
      avatarFileInput.value = '';
    }
  });

  clearAvatarBtn.addEventListener('click', () => {
    instructorForm.elements.avatarUrl.value = '';
    updateAvatarPreview('', instructorForm.elements.name.value);
    instructorDirty = true;
    flushInstructorAutosave(false);
    showToast('已清除頭像，恢復預設單字徽章。');
  });

  resetInstructorBtn.addEventListener('click', () => {
    const def = resetInstructorProfile();
    editingInstructorId = null;
    populateInstructorForm(def);
    updateShareUrl();
    showToast('↺ 已恢復講師簡介預設範本。');
  });

  /* --------------------------------------------------------------------------
     場次專屬分享連結產生器 (?course=...) — P0-3 + P1-6 diff 精簡編碼
     -------------------------------------------------------------------------- */
  function updateShareUrl() {
    const incHidden = shareIncHiddenEl.checked;
    const incProfile = shareIncProfileEl.checked;
    const payload = {};
    let omittedLocalAvatar = false;

    shareHiddenCountEl.textContent = String(hiddenIds.size);

    // P0-3：只要勾選遮蔽設定，即一律寫入 h 陣列（含 0 項遮蔽之空陣列 []），徹底避免學員舊快取汙染
    if (incHidden) {
      payload.h = Array.from(hiddenIds);
    }

    // P1-6：採用 diff 精簡短鍵編碼，將網址與 QR Code 密度大幅壓縮（絕不將 PIN 寫入分享網址）
    if (incProfile) {
      const profile = loadInstructorProfile();
      const { diff, omittedLocalAvatar: omitted } = buildCompactProfileDiff(profile);
      omittedLocalAvatar = omitted;
      if (Object.keys(diff).length > 0) {
        payload.p = diff;
      }
      const visibleCo = getVisibleCoInstructors();
      if (visibleCo.length > 0) {
        payload.t = visibleCo.map((co) => buildCompactProfileDiff(co).diff).filter((d) => Object.keys(d).length > 0);
      }
    }

    shareAvatarNoteEl.hidden = !omittedLocalAvatar;

    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const hasData = Object.keys(payload).length > 0;
    const finalUrl = hasData ? `${baseUrl}?course=${encodeBase64Url(payload)}` : baseUrl;

    shareUrlOutputEl.value = finalUrl;
    previewShareLink.href = finalUrl;
  }

  shareIncHiddenEl.addEventListener('change', updateShareUrl);
  shareIncProfileEl.addEventListener('change', updateShareUrl);

  copyShareBtn.addEventListener('click', async () => {
    const url = shareUrlOutputEl.value;
    try {
      await navigator.clipboard.writeText(url);
      showToast('📋 已複製本場次專屬分享連結！');
    } catch {
      shareUrlOutputEl.focus();
      shareUrlOutputEl.select();
      document.execCommand('copy');
      showToast('📋 已選取並複製分享連結！');
    }
  });

  /* --------------------------------------------------------------------------
     串接精靈快捷按鈕與簡易 PIN 鎖保護
     -------------------------------------------------------------------------- */
  function syncPinUi() {
    pinEnableToggle.checked = pinConfig.enabled;
    pinCustomInput.value = pinConfig.pin;
    pinLockNowBtn.disabled = !pinConfig.enabled;

    const needUnlock = pinConfig.enabled && !isPinUnlocked;
    pinGateEl.hidden = !needUnlock;
    workspaceEl.hidden = needUnlock;
    if (needUnlock) {
      pinErrorEl.hidden = true;
      pinVerifyInput.value = '';
    }
  }

  pinUnlockForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const auth = verifyInstructorPin(pinVerifyInput.value.trim());
    if (auth.valid) {
      isPinUnlocked = true;
      window.sessionStorage.setItem(PIN_UNLOCKED_SESSION_KEY, '1');
      pinErrorEl.hidden = true;
      syncPinUi();
      showToast(`🔓 歡迎「${auth.label}」PIN 驗證成功！`);
    } else {
      pinErrorEl.hidden = false;
      pinVerifyInput.focus();
      pinVerifyInput.select();
    }
  });

  pinSettingsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawPin = pinCustomInput.value.trim() || DEFAULT_PIN;
    if (!/^\d{4,8}$/.test(rawPin)) {
      showToast('⚠️ PIN 碼需為 4 至 8 位純數字。');
      pinCustomInput.focus();
      return;
    }
    pinConfig = {
      enabled: pinEnableToggle.checked,
      pin: rawPin
    };
    savePinConfig(pinConfig);
    if (!pinConfig.enabled) {
      isPinUnlocked = true;
      window.sessionStorage.removeItem(PIN_UNLOCKED_SESSION_KEY);
    }
    syncPinUi();
    showToast(
      pinConfig.enabled
        ? '🔐 已啟用講師 PIN 保護（請妥善記住您設定的 PIN 碼）。'
        : '🔓 已關閉講師 PIN 鎖保護。'
    );
  });

  pinLockNowBtn.addEventListener('click', () => {
    if (!pinConfig.enabled) return;
    isPinUnlocked = false;
    window.sessionStorage.removeItem(PIN_UNLOCKED_SESSION_KEY);
    syncPinUi();
    pinVerifyInput.focus();
  });

  openFeedbackWizardBtn.addEventListener('click', () => {
    if (dialogEl.open) {
      dialogEl.close('feedback-wizard');
    }
    window.dispatchEvent(new CustomEvent('firstaid:open-feedback-config'));
  });

  resetAllAdminBtn.addEventListener('click', () => {
    hiddenIds = new Set();
    saveHiddenIds(hiddenIds);
    isViewingSharedCourse = false;
    if (urlBannerEl) urlBannerEl.hidden = true;

    const defProfile = resetInstructorProfile();
    editingInstructorId = null;
    populateInstructorForm(defProfile);

    pinConfig = { enabled: false, pin: DEFAULT_PIN };
    savePinConfig(pinConfig);
    isPinUnlocked = true;
    window.sessionStorage.removeItem(PIN_UNLOCKED_SESSION_KEY);

    applyHiddenState();
    renderPresets();
    renderUnitTree();
    syncPinUi();
    showToast('🧹 已重設所有後台設定為預設狀態。');
  });

  clearUrlBtn.addEventListener('click', () => {
    isViewingSharedCourse = false;
    if (urlBannerEl) urlBannerEl.hidden = true;
    hiddenIds = loadSavedHiddenIds();
    clearInstructorSessionOverride();
    populateInstructorForm(loadInstructorProfile());
    applyHiddenState();
    renderPresets();
    renderUnitTree();
    try {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    } catch {
      // 忽略 history 限制
    }
    showToast('已解除網址覆寫，載入本機設定。');
  });

  showAllBtn.addEventListener('click', () => {
    hiddenIds = new Set();
    persistHiddenChanges();
    applyHiddenState();
    renderPresets();
    renderUnitTree();
    showToast('已恢復顯示全部課程單元與子投影片。');
  });

  refreshTreeBtn.addEventListener('click', () => {
    renderPresets();
    renderUnitTree(true);
    showToast('已重新掃描所有課程區塊。');
  });

  /* --------------------------------------------------------------------------
     開啟／關閉控制與外部觸發綁定
     -------------------------------------------------------------------------- */
  const tabKeyToIndex = { syllabus: 0, instructor: 1, share: 2, settings: 3 };

  function open(tabKey) {
    renderPresets();
    renderUnitTree();
    populateInstructorForm(loadInstructorProfile());
    updateShareUrl();
    syncPinUi();

    if (tabKey && tabController && typeof tabController.activateTab === 'function') {
      const idx = tabKeyToIndex[tabKey];
      if (typeof idx === 'number') {
        tabController.activateTab(idx, { focus: false });
      }
    }

    if (!dialogEl.open) {
      dialogEl.showModal();
    }

    if (pinConfig.enabled && !isPinUnlocked) {
      pinVerifyInput.focus();
    }
  }

  function close() {
    if (dialogEl.open) {
      dialogEl.close('programmatic');
    }
  }

  const headerAdminBtn = document.getElementById('btn-open-admin');
  if (headerAdminBtn) {
    headerAdminBtn.addEventListener('click', () => open('syllabus'));
  }

  // 支援手機抽屜等處之 [data-action="open-admin"] 觸發按鈕
  document.addEventListener('click', (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-action="open-admin"]')
      : null;
    if (trigger) {
      event.preventDefault();
      open(trigger.getAttribute('data-admin-tab') || 'syllabus');
    }
  });

  window.addEventListener('firstaid:open-admin', (event) => {
    open(event.detail?.tab || 'syllabus');
  });

  // 立即套用一次現有遮蔽設定
  applyHiddenState();

  return {
    open,
    close,
    applyHiddenState,
    refreshRegistry: () => {
      applyHiddenState();
      renderPresets();
      renderUnitTree();
    },
    getHiddenIds: () => Array.from(hiddenIds),
    isViewingSharedCourse: () => isViewingSharedCourse
  };
}
