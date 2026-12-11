/**
 * liveConfig.js — 課堂即時互動（全員跳頁＋匿名文字雲）連線設定
 *
 * 遵循 instructor-tools-contract.md 第 6 節格式：
 * - 預設 enabled: false，自動以 BroadcastChannel('firstaid-live') 本機後備模式運作（同機多分頁可完整測試）
 * - 指揮官建立 Firebase Realtime Database（Spark 免費方案）並填入真實金鑰後，將 enabled 改為 true 即可啟用跨裝置雲端同步
 * - Firebase JS SDK 採 ES Module 動態 import（僅於實際建立或加入雲端教室時載入，零平時效能負擔）
 */

export const LIVE_CONFIG = {
  enabled: true, // 已完成 Firebase Realtime Database（asia-southeast1）設定並啟用雲端同步
  firebase: {
    apiKey: 'AIzaSyApnXgXW4NBEEgqQKIGgSgTnGyUVp_T378',
    authDomain: 'firstaid-taipei-live-2026.firebaseapp.com',
    databaseURL: 'https://firstaid-taipei-live-2026-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'firstaid-taipei-live-2026',
    appId: '1:488594070168:web:1adb40080126d247b68eed',
  },
  sdkVersion: '11.0.2',
};

/** 正式部署網站網址（用於產生學員掃碼加入連結） */
export const LIVE_PUBLIC_BASE_URL =
  'https://tdrake810.github.io/taipei-first-aid-teaching/';

/** 本機後備模式使用的 BroadcastChannel 名稱 */
export const LIVE_BROADCAST_CHANNEL = 'firstaid-live';

/** 講師教室代碼與密鑰儲存鍵 */
export const LIVE_HOST_STORAGE_KEY = 'firstaid_live_host_v1';

/** 學員每題作答次數上限儲存鍵 */
export const LIVE_STUDENT_QUOTA_KEY = 'firstaid_live_student_quota_v1';

/** 學員匿名提問次數儲存鍵 */
export const LIVE_STUDENT_QA_QUOTA_KEY = 'firstaid_live_student_qa_quota_v1';

/** 課堂互動預設題目與提問分類（套用至其他教材時可集中於此修改） */
export const LIVE_TEMPLATE_PRESETS = {
  exportPrefix: '急救課',
  cloudQuestions: [
    '上完課你最想記住的一個詞？',
    '遇到有人倒下你最擔心什麼？',
    '用一個詞形容今天的課',
  ],
  questionTags: ['一般提問', 'CPR + AED', '異物哽塞', '止血包紮'],
};

/**
 * 檢查是否已啟用並填妥 Firebase Realtime Database 雲端設定
 * @param {typeof LIVE_CONFIG} [cfg]
 * @returns {boolean}
 */
export function isCloudLiveConfigured(cfg = LIVE_CONFIG) {
  if (!cfg || cfg.enabled !== true) return false;
  const fb = cfg.firebase;
  if (!fb || typeof fb !== 'object') return false;
  return Boolean(
    String(fb.apiKey || '').trim() &&
      String(fb.databaseURL || '').trim() &&
      String(fb.projectId || '').trim()
  );
}
