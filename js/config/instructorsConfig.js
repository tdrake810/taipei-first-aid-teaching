/**
 * instructorsConfig.js — 網站預設協同教學團隊與講師帳號範本（選填）
 *
 * 使用說明：
 * 1. 平時您可直接於網頁右上角「🎛️ 課程後台 → 講師團隊管理」即時新增其他講師資訊與專屬 PIN 碼（立即存於該台裝置瀏覽器）。
 * 2. 若希望新加入的協同講師資料「永久公開」在 GitHub Pages 上讓所有學員都看到，可在後台點「📤 匯出團隊設定」，
 *    貼到下方 BUILTIN_TEAM_INSTRUCTORS 陣列中並推送部署即可！
 * 3. ⚠️ 注意：為保護隱私，請勿把私人 PIN 碼寫在公開原始碼中；各講師專屬 PIN 請在課堂電腦「課程後台」設定即可（預設主密碼 1190）。
 */

export const INSTRUCTOR_ROSTER_STORAGE_KEY = 'firstaid_instructor_roster_v1';

/**
 * 網站預設額外協同講師清單（預設為空，可隨時於後台新增或在此預填公開名單）
 * 欄位範例：
 * {
 *   id: 'inst-lin',
 *   name: '林志明',
 *   unit: '臺北市政府消防局・急救宣導團',
 *   role: 'EMT-P 高級救護技術員／BLS 講師',
 *   quote: '「多一雙願意伸出的手，就多一個家庭的希望。」',
 *   credentials: ['基本救命術指導講師', '社區與校園急救宣導教官'],
 *   contact: '單位分機或信箱',
 *   avatarUrl: '',
 *   visibleOnPage: true
 * }
 */
export const BUILTIN_TEAM_INSTRUCTORS = [];
