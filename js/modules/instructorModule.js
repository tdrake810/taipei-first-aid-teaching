/**
 * instructorModule.js — 授課講師簡介預留專區模組
 * 導出：mountInstructorModule、DEFAULT_INSTRUCTOR_PROFILE、loadInstructorProfile、saveInstructorProfile、resetInstructorProfile
 */

import { escapeHtml as defaultEscapeHtml } from '../utils/dom.js';
import {
  BUILTIN_TEAM_INSTRUCTORS,
  INSTRUCTOR_ROSTER_STORAGE_KEY,
} from '../config/instructorsConfig.js';

export const INSTRUCTOR_STORAGE_KEY = 'firstaid_instructor_profile_v1';
const ADMIN_PIN_STORAGE_KEY = 'firstaid_admin_pin_v1';
const FALLBACK_ADMIN_PIN = '1190';

export const DEFAULT_INSTRUCTOR_PROFILE = Object.freeze({
  name: '曾科翰（請於後台自訂）',
  unit: '臺北市政府消防局・急救宣導講師（可於後台修改）',
  role: '高級救護技術員／民眾基本救命術與急救推廣講師',
  quote: '「急救不是專業人員的專利，而是每個人在黃金 4 分鐘內，為家人與社會守住生命希望的第一道防線。」',
  credentials: [
    '基本救命術（BLS）暨心肺復甦術（CPR + AED）指導講師',
    '社區民眾、校園與保母托育人員急救實作宣導教學經驗',
    '異物哽塞排除（成人／兒童／嬰兒）與大出血止血包紮專題授課',
    '（以上為預留範本，點擊右上角「🎛️ 課程後台 → 講師簡介編輯」即可即時修改）'
  ],
  contact: '宣導講座預約／課後諮詢（預留欄位）\n聯絡信箱或單位分機：請於「課程後台」填寫您的聯絡資訊',
  avatarUrl: ''
});

// 若網址帶入 ?course=... 分享的講師資料，優先用於本場次顯示（不覆蓋本機草稿）
let sessionOverrideProfile = null;
let sessionOverrideTeam = null;

/**
 * 驗證頭像圖片網址或本機預覽 DataURL（僅允許安全協定與影像類型）
 * @param {unknown} src
 * @returns {string}
 */
export function sanitizeAvatarSrc(src) {
  if (typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|assets\/)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

/**
 * 正規化講師資料物件，確保各欄位型別安全且皆有保底值
 * @param {Record<string, unknown> | null | undefined} raw
 */
export function normalizeInstructorProfile(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const credentials = Array.isArray(source.credentials)
    ? source.credentials.map((item) => String(item).trim()).filter(Boolean)
    : typeof source.credentials === 'string'
      ? source.credentials.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
      : [...DEFAULT_INSTRUCTOR_PROFILE.credentials];

  return {
    name: typeof source.name === 'string' && source.name.trim()
      ? source.name.trim()
      : DEFAULT_INSTRUCTOR_PROFILE.name,
    unit: typeof source.unit === 'string' && source.unit.trim()
      ? source.unit.trim()
      : DEFAULT_INSTRUCTOR_PROFILE.unit,
    role: typeof source.role === 'string' && source.role.trim()
      ? source.role.trim()
      : DEFAULT_INSTRUCTOR_PROFILE.role,
    quote: typeof source.quote === 'string' && source.quote.trim()
      ? source.quote.trim()
      : DEFAULT_INSTRUCTOR_PROFILE.quote,
    credentials: credentials.length > 0 ? credentials : [...DEFAULT_INSTRUCTOR_PROFILE.credentials],
    contact: typeof source.contact === 'string' && source.contact.trim()
      ? source.contact.trim()
      : DEFAULT_INSTRUCTOR_PROFILE.contact,
    avatarUrl: sanitizeAvatarSrc(source.avatarUrl)
  };
}

/**
 * 讀取目前生效的講師簡介（優先序：場次分享覆寫 > localStorage > 預設範本）
 */
export function loadInstructorProfile() {
  if (sessionOverrideProfile) {
    return normalizeInstructorProfile(sessionOverrideProfile);
  }
  try {
    const stored = window.localStorage.getItem(INSTRUCTOR_STORAGE_KEY);
    if (stored) {
      return normalizeInstructorProfile(JSON.parse(stored));
    }
  } catch {
    // 忽略儲存區讀取異常，回傳預設值
  }
  return normalizeInstructorProfile(DEFAULT_INSTRUCTOR_PROFILE);
}

/**
 * 儲存講師簡介並通知頁面即時重繪
 * @param {Record<string, unknown>} profile
 * @param {{ persist?: boolean, isSessionOverride?: boolean }} [options]
 */
export function saveInstructorProfile(profile, options = {}) {
  const { persist = true, isSessionOverride = false } = options;
  const normalized = normalizeInstructorProfile(profile);

  if (isSessionOverride) {
    sessionOverrideProfile = normalized;
  } else {
    sessionOverrideProfile = null;
    if (persist) {
      try {
        window.localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // 若頭像 DataURL 過大超出容量，嘗試去掉頭像後再存一次
        try {
          const fallback = { ...normalized, avatarUrl: '' };
          window.localStorage.setItem(INSTRUCTOR_STORAGE_KEY, JSON.stringify(fallback));
        } catch {
          // 忽略寫入失敗
        }
      }
    }
  }

  window.dispatchEvent(
    new CustomEvent('firstaid:instructor-updated', {
      detail: { profile: normalized, isSessionOverride }
    })
  );
  return normalized;
}

/**
 * 清除場次分享覆寫（若有）並恢復預設講師範本
 */
export function resetInstructorProfile() {
  sessionOverrideProfile = null;
  sessionOverrideTeam = null;
  try {
    window.localStorage.removeItem(INSTRUCTOR_STORAGE_KEY);
    window.localStorage.removeItem(INSTRUCTOR_ROSTER_STORAGE_KEY);
  } catch {
    // 忽略清除異常
  }
  const normalized = normalizeInstructorProfile(DEFAULT_INSTRUCTOR_PROFILE);
  window.dispatchEvent(
    new CustomEvent('firstaid:instructor-updated', {
      detail: { profile: normalized, isReset: true }
    })
  );
  return normalized;
}

/**
 * 清除 URL 分享覆寫，回復讀取本機 localStorage 設定
 */
export function clearInstructorSessionOverride() {
  sessionOverrideProfile = null;
  sessionOverrideTeam = null;
  const current = loadInstructorProfile();
  window.dispatchEvent(
    new CustomEvent('firstaid:instructor-updated', {
      detail: { profile: current, isSessionOverride: false }
    })
  );
  return current;
}

/* --------------------------------------------------------------------------
 * 多講師團隊與專屬 PIN 碼名冊管理（Phase 9）
 * -------------------------------------------------------------------------- */

function sanitizePin(rawPin) {
  if (typeof rawPin !== 'string' && typeof rawPin !== 'number') return '';
  const cleaned = String(rawPin).trim();
  return /^\d{4,8}$/.test(cleaned) ? cleaned : '';
}

function normalizeRosterItem(raw, fallbackId = null) {
  const base = normalizeInstructorProfile(raw);
  const rawId = typeof raw?.id === 'string' && raw.id.trim()
    ? raw.id.trim().replace(/[^a-zA-Z0-9_-]/g, '')
    : '';
  return {
    id: rawId || fallbackId || `inst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ...base,
    pin: sanitizePin(raw?.pin),
    visibleOnPage: raw?.visibleOnPage !== false
  };
}

/**
 * 讀取多講師團隊名冊（自動銜接既有單一講師設定與 BUILTIN_TEAM_INSTRUCTORS）
 */
export function loadInstructorRoster() {
  let stored = null;
  try {
    const raw = window.localStorage.getItem(INSTRUCTOR_ROSTER_STORAGE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = null;
  }

  const activeProfile = loadInstructorProfile();
  const items = [];
  const seenIds = new Set();

  if (Array.isArray(stored?.items) && stored.items.length > 0) {
    stored.items.forEach((item, idx) => {
      const norm = normalizeRosterItem(item, `inst_${idx + 1}`);
      if (!seenIds.has(norm.id)) {
        seenIds.add(norm.id);
        items.push(norm);
      }
    });
  } else {
    items.push(normalizeRosterItem(activeProfile, 'lead-default'));
    seenIds.add('lead-default');
  }

  // 合併 BUILTIN_TEAM_INSTRUCTORS（供寫死於網站設定檔之公開協同講師自動加入）
  if (Array.isArray(BUILTIN_TEAM_INSTRUCTORS)) {
    BUILTIN_TEAM_INSTRUCTORS.forEach((builtin, idx) => {
      const norm = normalizeRosterItem(builtin, `builtin_${idx + 1}`);
      if (!seenIds.has(norm.id)) {
        seenIds.add(norm.id);
        items.push(norm);
      }
    });
  }

  const activeId = items.some((i) => i.id === stored?.activeId) ? stored.activeId : items[0].id;
  return {
    activeId,
    showTeamOnPage: stored?.showTeamOnPage !== false,
    items
  };
}

export function saveInstructorRoster(roster, { syncActiveProfile = true, dispatch = true } = {}) {
  const safeItems = Array.isArray(roster?.items) && roster.items.length > 0
    ? roster.items.map((item, idx) => normalizeRosterItem(item, `inst_${idx + 1}`))
    : [normalizeRosterItem(DEFAULT_INSTRUCTOR_PROFILE, 'lead-default')];

  const activeId = safeItems.some((i) => i.id === roster?.activeId) ? roster.activeId : safeItems[0].id;
  const normalized = {
    activeId,
    showTeamOnPage: roster?.showTeamOnPage !== false,
    items: safeItems
  };

  try {
    window.localStorage.setItem(INSTRUCTOR_ROSTER_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // 忽略儲存限制（例如過大圖片）
  }

  const activeItem = safeItems.find((i) => i.id === activeId) || safeItems[0];
  if (syncActiveProfile && activeItem) {
    saveInstructorProfile(activeItem, { persist: true });
  } else if (dispatch) {
    window.dispatchEvent(
      new CustomEvent('firstaid:instructor-updated', {
        detail: { profile: loadInstructorProfile(), roster: normalized }
      })
    );
  }
  return normalized;
}

export function upsertRosterInstructor(entry, { makeActive = false } = {}) {
  const roster = loadInstructorRoster();
  const nextItem = normalizeRosterItem(entry);
  const idx = roster.items.findIndex((i) => i.id === nextItem.id);
  if (idx >= 0) {
    // 保留既有 PIN（若表單留空且明確傳 keepExistingPin）
    roster.items[idx] = nextItem;
  } else {
    roster.items.push(nextItem);
  }
  if (makeActive) {
    roster.activeId = nextItem.id;
  }
  return saveInstructorRoster(roster, {
    syncActiveProfile: makeActive || roster.activeId === nextItem.id,
    dispatch: true
  });
}

export function removeRosterInstructor(id) {
  const roster = loadInstructorRoster();
  if (roster.items.length <= 1) {
    return roster;
  }
  const nextItems = roster.items.filter((i) => i.id !== id);
  const nextActiveId = roster.activeId === id ? nextItems[0].id : roster.activeId;
  return saveInstructorRoster(
    { ...roster, activeId: nextActiveId, items: nextItems },
    { syncActiveProfile: roster.activeId === id, dispatch: true }
  );
}

export function switchActiveInstructor(id) {
  const roster = loadInstructorRoster();
  if (!roster.items.some((i) => i.id === id)) return roster;
  return saveInstructorRoster({ ...roster, activeId: id }, { syncActiveProfile: true, dispatch: true });
}

export function setShowTeamOnPage(flag) {
  const roster = loadInstructorRoster();
  return saveInstructorRoster(
    { ...roster, showTeamOnPage: Boolean(flag) },
    { syncActiveProfile: false, dispatch: true }
  );
}

export function setTeamSessionOverride(teamList) {
  sessionOverrideTeam = Array.isArray(teamList)
    ? teamList.map((item, idx) => normalizeRosterItem({ ...item, pin: '' }, `shared_${idx + 1}`))
    : null;
  window.dispatchEvent(
    new CustomEvent('firstaid:instructor-updated', {
      detail: { profile: loadInstructorProfile(), isSessionOverride: true }
    })
  );
}

/**
 * 取得應顯示於網頁專區的「其他協同講師」名單（不含 PIN 碼）
 */
export function getVisibleCoInstructors() {
  if (Array.isArray(sessionOverrideTeam)) {
    return sessionOverrideTeam.filter((i) => i.visibleOnPage !== false);
  }
  const roster = loadInstructorRoster();
  if (!roster.showTeamOnPage) return [];
  return roster.items
    .filter((i) => i.id !== roster.activeId && i.visibleOnPage !== false)
    .map(({ pin: _pin, ...publicInfo }) => publicInfo);
}

/**
 * 統一驗證講師 PIN 碼（主管理員 PIN ＋ 名冊內任一講師個人專屬 PIN）
 * @param {string} enteredPin
 * @returns {{ valid: boolean, role: 'admin' | 'instructor' | null, label: string, instructorId: string | null }}
 */
export function verifyInstructorPin(enteredPin) {
  const cleaned = String(enteredPin || '').trim();
  if (!cleaned) {
    return { valid: false, role: null, label: '', instructorId: null };
  }

  let primaryPin = FALLBACK_ADMIN_PIN;
  try {
    const raw = window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (/^\d{4,8}$/.test(String(parsed?.pin || ''))) {
        primaryPin = String(parsed.pin);
      }
    }
  } catch {
    // 沿用預設密碼 1190
  }

  if (cleaned === primaryPin) {
    return { valid: true, role: 'admin', label: '主管理員', instructorId: null };
  }

  const roster = loadInstructorRoster();
  const matched = roster.items.find((item) => item.pin && item.pin === cleaned);
  if (matched) {
    return {
      valid: true,
      role: 'instructor',
      label: matched.name,
      instructorId: matched.id
    };
  }

  return { valid: false, role: null, label: '', instructorId: null };
}

/**
 * 匯出無 PIN 的公開講師團隊 JSON（可直接貼入 instructorsConfig.js）
 */
export function exportPublicTeamJson() {
  const roster = loadInstructorRoster();
  const sanitized = roster.items
    .filter((i) => i.id !== roster.activeId)
    .map(({ pin: _pin, avatarUrl, ...rest }) => ({
      ...rest,
      avatarUrl: avatarUrl && !avatarUrl.startsWith('data:') ? avatarUrl : ''
    }));
  return JSON.stringify(sanitized, null, 2);
}

/**
 * 掛載授課講師簡介專區
 * @param {HTMLElement | null} containerEl
 * @param {object} [context]
 */
export function mountInstructorModule(containerEl, context = {}) {
  if (!(containerEl instanceof HTMLElement)) return null;

  const esc = typeof context.escapeHtml === 'function' ? context.escapeHtml : defaultEscapeHtml;

  function render(profileData) {
    const profile = normalizeInstructorProfile(profileData || loadInstructorProfile());
    const firstChar = Array.from(profile.name)[0] || '講';

    const avatarHtml = profile.avatarUrl
      ? `<img class="instructor-avatar-img" src="${esc(profile.avatarUrl)}" alt="${esc(profile.name)} 講師頭像">`
      : `
        <div class="instructor-avatar-monogram" aria-label="講師頭像預留區">
          <span class="instructor-avatar-initial" aria-hidden="true">${esc(firstChar)}</span>
          <span class="instructor-avatar-hint">講師頭像預留區<br>可於後台更換照片</span>
        </div>
      `;

    const credItemsHtml = profile.credentials
      .map((item) => `<li>${esc(item)}</li>`)
      .join('');

    const coInstructors = getVisibleCoInstructors();
    const teamHtml = coInstructors.length > 0
      ? `
        <div class="instructor-team-section" aria-label="協同教學團隊講師">
          <div class="instructor-team-head">
            <h3 class="instructor-team-title">👥 協同教學團隊與其他講師介紹</h3>
            <span class="badge badge-secondary">共 ${coInstructors.length} 位協同講師</span>
          </div>
          <div class="instructor-team-grid">
            ${coInstructors
              .map((co) => {
                const coChar = Array.from(co.name)[0] || '講';
                const coAvatar = co.avatarUrl
                  ? `<img class="instructor-team-avatar-img" src="${esc(co.avatarUrl)}" alt="${esc(co.name)} 頭像">`
                  : `<span class="instructor-team-avatar-char" aria-hidden="true">${esc(coChar)}</span>`;
                const coCreds = (co.credentials || [])
                  .slice(0, 3)
                  .map((c) => `<li>${esc(c)}</li>`)
                  .join('');
                return `
                  <article class="instructor-team-card">
                    <div class="instructor-team-card-top">
                      <div class="instructor-team-avatar">${coAvatar}</div>
                      <div>
                        <h4 class="instructor-team-name">${esc(co.name)}</h4>
                        <p class="instructor-team-unit">${esc(co.unit)}</p>
                        <p class="instructor-team-role">${esc(co.role)}</p>
                      </div>
                    </div>
                    ${co.quote ? `<blockquote class="instructor-team-quote">${esc(co.quote)}</blockquote>` : ''}
                    ${coCreds ? `<ul class="instructor-team-creds">${coCreds}</ul>` : ''}
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

    containerEl.innerHTML = `
      <div class="section-header">
        <span class="section-eyebrow">授課講師介紹</span>
        <h2 class="section-title">本場次授課講師簡介</h2>
        <p class="section-desc">
          認識今日帶領實作演練的專業急救講師；本區所有文字與頭像皆可由講師於「課程後台」即時客製化編輯。
        </p>
      </div>

      <article class="instructor-card" aria-label="授課講師個人簡介">
        <div class="instructor-top-bar">
          <span class="instructor-unit-badge">🚒 ${esc(profile.unit)}</span>
          <button
            type="button"
            class="btn btn-outline btn-sm no-print"
            data-role="edit-instructor-btn"
          >
            <span aria-hidden="true">✏️</span>
            <span>於後台編輯講師簡介</span>
          </button>
        </div>

        <div class="instructor-layout">
          <div class="instructor-avatar-col">
            <div class="instructor-avatar-frame" data-role="avatar-frame">
              ${avatarHtml}
            </div>
            <span class="badge badge-secondary">急救推廣講師</span>
          </div>

          <div>
            <h3 class="instructor-name">${esc(profile.name)}</h3>
            <p class="instructor-role">${esc(profile.role)}</p>

            <blockquote class="instructor-quote">
              ${esc(profile.quote)}
            </blockquote>

            <div class="instructor-detail-grid">
              <div>
                <h4 class="instructor-block-title">
                  <span aria-hidden="true">🏅</span>
                  <span>專業證照與教學經歷</span>
                </h4>
                <ul class="instructor-cred-list">
                  ${credItemsHtml}
                </ul>
              </div>

              <div>
                <h4 class="instructor-block-title">
                  <span aria-hidden="true">📬</span>
                  <span>聯絡與宣導預約資訊</span>
                </h4>
                <div class="instructor-contact-box">${esc(profile.contact)}</div>
              </div>
            </div>
          </div>
        </div>
      </article>
      ${teamHtml}
    `;

    // 若頭像圖片網址失效，優雅退回單字徽章
    const imgEl = containerEl.querySelector('.instructor-avatar-img');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        const frame = containerEl.querySelector('[data-role="avatar-frame"]');
        if (frame) {
          frame.innerHTML = `
            <div class="instructor-avatar-monogram" aria-label="頭像載入失敗，顯示預設徽章">
              <span class="instructor-avatar-initial" aria-hidden="true">${esc(firstChar)}</span>
              <span class="instructor-avatar-hint">照片無法載入<br>請至後台檢查網址</span>
            </div>
          `;
        }
      });
    }

    const editBtn = containerEl.querySelector('[data-role="edit-instructor-btn"]');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        window.dispatchEvent(
          new CustomEvent('firstaid:open-admin', { detail: { tab: 'instructor' } })
        );
      });
    }
  }

  // 監聽後台更新或 ?course= 套用事件，即時重繪
  const onUpdate = (event) => {
    render(event.detail?.profile || loadInstructorProfile());
  };
  window.addEventListener('firstaid:instructor-updated', onUpdate);

  render();

  return {
    render,
    destroy: () => window.removeEventListener('firstaid:instructor-updated', onUpdate)
  };
}
