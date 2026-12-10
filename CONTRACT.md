# 民眾急救宣導上課教材網 — 團隊開發介面契約 (CONTRACT.md)

> 本文件由指揮官（`w6:pB`）制定，所有 4 個平行作業 Pane 嚴格遵守「檔案所有權」與「介面契約」，確保零衝突、一次整合成功。

## 專案根目錄
- 工作目錄：`/Users/kehan/Desktop/急救宣導/website/`
- 原始教材位於上層目錄：`/Users/kehan/Desktop/急救宣導/`
  - `2026基本救命術公版教材-局內教學.pptx`（54頁 + 53頁講師備忘錄）
  - `115年保母成長促進會急救宣導.pptx`（41頁，含小兒/嬰兒版本與講師曾科翰教材）
  - `1150107_韌性台灣，從一雙手開始.pptx`（29頁，臺北市消防局永吉高救隊褚偉基小隊長止血專題）
  - `警察自救互救急救訓練.pptx`（36頁，黃金時間與大出血止血數據）
  - `哈姆立克急救法_v01_1204.mp4`（本地影片，透過 `website/assets/video/heimlich-local.mp4` 軟連結或相對路徑 `../哈姆立克急救法_v01_1204.mp4` 存取）

## 語言與規範
- 所有介面文字、教材內容、程式註解一律使用 **繁體中文（台灣 zh-TW）**。
- 採用 **純靜態現代 HTML5 + CSS3 + ES6 Modules**（無須打包建置，可直接以靜態伺服器或 GitHub Pages / Vercel / Cloudflare Pages 部署）。
- **Modern Web Guidance 規範**：
  - 導覽列使用語意化 `<nav>` 與 `<a href="#...">`（不用 `role="tablist"` 做主導覽）；子切換分頁（如成人/小兒、YouTube/本地影片）使用標準 `role="tablist"` + `aria-selected` + 底線指示器（不單靠顏色）。
  - 彈跳視窗（如放大圖表、雲端串接設定、測驗結果）使用原生 `<dialog closedby="any">` + `showModal()`，並附 Safari light-dismiss JS fallback。
  - 表單使用原生驗證屬性、`min-height: 48px`、`font-size: max(1rem, 1em)`、`:user-invalid` / `:user-valid` 並同步 `aria-invalid` 與 `aria-describedby`；留言渲染一律使用 `textContent` 或嚴格跳脫防止 XSS。
  - 支援雙模式：**課堂簡報投影模式**（大字體、高對比、鍵盤左右鍵切換章節/步驟、簡潔無干擾）與 **民眾手機複習模式**（響應式卡片、快速檢索）。

---

## 各 Pane 檔案所有權（嚴禁跨區覆寫）

### Pane 1 (`firstaid-research` / `1-教材考據與官方影音`)
- `website/data/source-facts.json`：從 4 份 PPTX 完整萃取的結構化教材資料、53 頁講師備忘錄重點、官方 YouTube 影片清單（含從投影片 QR code 解碼出的真實網址或查證過的內政部消防署 / 消防局 / 衛福部公開影片）、急救先鋒 App 官方資訊。
- `website/data/instructor-notes.md`：整理好的講師備忘錄精華與教材出處對照表。
- `website/assets/slides/*`：從 4 份 PPTX 精選萃取出來的乾淨教學圖示與投影片圖片（檔名清楚語意化，例如 `cpr-chain.png`, `aed-pads.png`, `choking-backblows.png`, `tourniquet-steps.png`, `pioneer-app-qr.png` 等），並在 `website/data/media-manifest.json` 記錄每張圖的檔名、出處與圖說。
- `website/assets/video/heimlich-local.mp4`：建立指向 `/Users/kehan/Desktop/急救宣導/哈姆立克急救法_v01_1204.mp4` 的軟連結（symlink）。

### Pane 2 (`firstaid-arch` / `2-網站架構與互動教具`)
- `website/index.html`：主頁面入口，載入所有 CSS 與 ES module，定義標準掛載點 ID。
- `website/css/tokens.css`：色彩、字級、間距、圓角、投影高對比模式與深色/淺色變數。
- `website/css/base.css`：Reset、排版、輔助工具類（`.visually-hidden`, `.container`, `.card`, `.btn`, `.badge` 等）。
- `website/css/components.css`：頂部導覽列、Hero 區、110 BPM CPR 節拍器、影音雙來源播放器、通用 `<dialog>` 樣式。
- `website/css/presentation.css`：課堂簡報投影模式（`body.presentation-mode`）樣式與快速鍵提示列。
- `website/js/app.js`：主控台，負責初始化導覽、載入 `source-facts.json`（若存在）並依序呼叫各模組的 `mount*` 函式、綁定全域 dialog fallback 與列印/簡報切換。
- `website/js/components/metronome.js`：導出 `mountMetronome(containerEl)`，使用 Web Audio API 產生精準 100–120 BPM（預設 110 BPM，每秒約 2 下）CPR 節拍聲＋視覺脈衝動畫＋30下計數器＋「給我感覺」節奏參考提示。
- `website/js/components/videoPlayer.js`：導出 `createVideoPlayer(options)`，支援「內政部消防署／官方 YouTube 影片」與「本機離線影片（`assets/video/heimlich-local.mp4`）」切換分頁，內建 `youtube-nocookie.com` 嵌入、另開 YouTube 備援連結，以及當部署到雲端無本地 MP4 時的優雅提示。
- `website/js/components/presentationMode.js`：導出 `initPresentationMode()`，支援一鍵切換「課堂投影模式」、調整字體縮放（A-/A+）、鍵盤左右鍵在各教學區塊（`.slide-section`）間跳轉並顯示進度條。
- `website/js/utils/dom.js`：導出 `setupLightDismissDialog(dialogEl)`、`initAccessibleTabs(rootEl)`、`escapeHtml(str)`。

### Pane 3 (`firstaid-units` / `3-三大急救教材單元`)
- `website/js/modules/cprModule.js`：導出 `mountCprModule(containerEl, context)`
- `website/js/modules/chokingModule.js`：導出 `mountChokingModule(containerEl, context)`
- `website/js/modules/bleedingModule.js`：導出 `mountBleedingModule(containerEl, context)`
- `website/js/modules/quizModule.js`：導出 `mountQuizModule(containerEl, context)`
- `website/css/modules.css`：三大單元與互動情境測驗專屬樣式。

### Pane 4 (`firstaid-promo` / `4-急救先鋒與回饋留言板`)
- `website/js/config/feedbackConfig.js`：導出 `FEEDBACK_CONFIG` 與設定讀寫函式，預留 Google Forms (`actionUrl`, `entries`) 與 Firebase Firestore REST/SDK 串接設定，預設為 `local` 模式（`localStorage`）並可於網站內「講師設定」視窗即時切換/測試。
- `website/js/modules/pioneerAppModule.js`：導出 `mountPioneerAppModule(containerEl, context)`
- `website/js/modules/feedbackModule.js`：導出 `mountFeedbackModule(containerEl, context)`
- `website/css/promo-feedback.css`：急救先鋒推廣區與回饋留言板專屬樣式。
- `website/DEPLOYMENT_GUIDE.md`：繁體中文完整部署與 Google 表單 / Firebase 串接教學手冊。

---

## DOM 掛載點 ID 與函式簽章契約

`website/index.html` 必須提供以下語意化容器與 ID：
- `#mount-metronome` → `mountMetronome(el)`（放在 CPR 單元內或共用浮動/頂部教具區，且 `#mount-cpr` 內亦可呼叫或連結開啟）
- `#mount-cpr` → `mountCprModule(el, context)`
- `#mount-choking` → `mountChokingModule(el, context)`
- `#mount-bleeding` → `mountBleedingModule(el, context)`
- `#mount-quiz` → `mountQuizModule(el, context)`
- `#mount-pioneer-app` → `mountPioneerAppModule(el, context)`
- `#mount-feedback` → `mountFeedbackModule(el, context)`

`context` 物件由 `app.js` 傳入，結構為：
```js
{
  facts,            // 讀取自 data/source-facts.json（若尚未載入或失敗則為 null，各模組內建完整預設資料保底！）
  mediaManifest,    // 讀取自 data/media-manifest.json（若無則為 null）
  createVideoPlayer,// 來自 components/videoPlayer.js
  initAccessibleTabs,// 來自 utils/dom.js
  setupLightDismissDialog, // 來自 utils/dom.js
  escapeHtml        // 來自 utils/dom.js
}
```
> **重要保底原則**：每個模組都必須有「立即可獨立運作」的完整內建預設教材資料（根據 4 份 PPTX 內容），同時優先合併讀取 `context.facts` 與 `context.mediaManifest`（若存在則自動套用 Pane 1 萃取的最新圖檔與查證影片網址），保證平行開發不會互相卡死！

## CSS 設計系統變數契約 (`tokens.css`)
- `--color-primary: #c81e1e;`（消防救援紅，高對比）
- `--color-primary-dark: #991b1b;`
- `--color-secondary: #0f4c81;`（專業醫療急救藍）
- `--color-accent: #d97706;`（警示琥珀黃）
- `--color-success: #15803d;`（安全/正確綠）
- `--color-bg: #f8fafc;`
- `--color-surface: #ffffff;`
- `--color-text: #0f172a;`
- `--color-text-muted: #475569;`
- `--color-border: #cbd5e1;`
- `--radius-md: 12px;` / `--radius-lg: 20px;`
- `--shadow-sm` / `--shadow-md`
- 每個主要教學卡片區塊加上 `.slide-section` class 與 `data-slide-title="..."`，供簡報投影模式自動納入翻頁導覽！


---

## 第二階段升級契約（Phase 2：北市與消防署純化 × Color Hunt 投影配色 × 講師簡介 × 課程後台 × Google 表單精靈）

### 1. 教材與影音來源嚴格規定
- **僅限「臺北市政府消防局 / 臺北市政府（臺北e大）」與「內政部消防署」**（以及臺北市 2026 公版教材第 27 頁 QR Code 指定之衛福部民眾版 CPR+AED 影片 `CKqW5FScAD8`）。
- **嚴禁出現任何其他縣市消防局或警政單位**（例如必須完全移除新北市政府消防局 `jnmspkaZC0c`、新北市政府警察局、臺中市、屏東縣等字樣與影片）。
- 每個教材單元皆須同時提供：**內嵌播放器（YouTube `youtube-nocookie.com` iframe，異物哽塞另含本機 MP4 切換）**＋**明顯可點擊的官方超連結按鈕（另開視窗觀看）**。

### 2. Color Hunt 投影黃金配色（60-30-10）
- 背景底色（60% 護眼暖象牙白）：`--color-bg: #F6F3EC;`
- 卡片表面（柔白紙感）：`--color-surface: #FFFDF9;` / `--color-surface-alt: #EFECE3;`
- 主結構色（30% Color Hunt 經典海軍藍）：`--color-secondary: #1B3C73;` / `--color-secondary-dark: #102542;` / `--color-slate-blue: #40679E;`
- 強調與警示色（10% 救援緋紅）：`--color-primary: #C81E1E;` / `--color-primary-dark: #991B1B;`
- 溫潤重點色（琥珀金）：`--color-accent: #D97706;` / `--color-accent-soft: #FEF3C7;`
- 正確／安全綠：`--color-success: #15803D;`
- 主要文字深海藍墨：`--color-text: #102542;` / `--color-text-muted: #475569;`
- 課堂簡報投影模式（`body.presentation-mode`）：深邃午夜海軍藍畫布 `#0D1B36`，搭配高對比柔白投影片 `#FFFDF8` 與深藍 `#102542` 大字標題。

### 3. 新增掛載點與後台控制契約
- `index.html` 新增講師簡介區塊：`<section id="section-instructor" class="content-section slide-section" data-slide-id="section-instructor" data-slide-title="講師簡介｜授課講師與專業資歷"><div class="container"><div id="mount-instructor"></div></div></section>`
- 所有主要教學卡片與子區塊 `.slide-section` 必須加上唯一語意化 `data-slide-id="..."`（例如 `cpr-golden`, `cpr-myths`, `cpr-steps`, `cpr-aed`, `cpr-age`, `cpr-video`, `choking-signs`, `choking-actions`, `choking-unconscious`, `choking-video`, `bleeding-golden`, `bleeding-signs`, `bleeding-actions`, `bleeding-video`, `quiz-main`, `pioneer-hero`, `pioneer-steps`, `pioneer-video`, `feedback-form`, `feedback-wall`），供 `adminBackend.js` 細粒度顯示／遮蔽控制！
- 後台系統（Pane 2 擁有 `js/components/adminBackend.js`、`css/admin.css`、`js/modules/instructorModule.js`）：
  - 對被遮蔽的區塊加上 class `.is-hidden-by-admin`（CSS: `.is-hidden-by-admin { display: none !important; }`），同步隱藏對應導覽列連結與首頁快捷卡，並呼叫 `presentation.refresh()` 使簡報模式自動略過被遮蔽投影片。
  - 支援 URL 參數 `?course=<base64url>` 分享本場次隱藏設定與講師簡介。
  - 預留呼叫全域函式或事件 `window.dispatchEvent(new CustomEvent('firstaid:open-feedback-config'))` 以從後台直達 Google 表單串接精靈。
