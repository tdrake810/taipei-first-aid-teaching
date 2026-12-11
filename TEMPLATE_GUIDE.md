# 教學網站模板與上課工具套用指南

本專案的 **16:9 簡報投影、課程後台、多講師與專屬 PIN 管理、講師工具箱（畫筆／不重複抽籤／計時器／全員同步跳頁／獨立文字雲／匿名提問佇列）** 皆已模組化拆離教材內容，未來制作新課程網站（例如防災宣導、急救複訓、護理衛教、消防專業訓練等）時，可直接整包複製此資料夾套用！

---

## 一、哪些檔案可直接免改整包沿用？

以下檔案與「急救內容」完全無關，新教材網站直接保留即可：

- **樣式引擎**：
  - `css/tokens.css`、`css/base.css`、`css/components.css`、`css/presentation.css`、`css/admin.css`
  - `css/instructor-tools.css`、`css/live.css`
- **簡報與後台核心**：
  - `js/components/presentationMode.js`（16:9 投影、全螢幕、黑屏、智慧縮放）
  - `js/components/adminBackend.js`（單元遮蔽開關、`?course=` 場次連結、多講師團隊與 PIN）
  - `js/components/instructorToolbox.js`（PIN 驗證、可拖曳浮動工具箱）
  - `js/components/videoPlayer.js`（YouTube / 本機影片雙分頁播放器）
- **上課小工具與即時互動**：
  - `js/tools/annotation.js`（畫筆／螢光筆／雷射筆／換頁自動清除）
  - `js/tools/randomPicker.js`（不重複隨機抽籤器）
  - `js/tools/classTimer.js`（倒數計時）
  - `js/live/liveSession.js`、`js/live/livePanel.js`、`js/live/liveFloatingDocks.js`、`js/live/liveStudent.js`、`js/live/wordCloud.js`
  - （註：QR 碼連結會自動偵測新網站部署後的實際 HTTPS 網址，無需額外修改程式！）

---

## 二、新教材內容只要遵守 1 個 HTML 規則即可自動支援全部工具

無論是直接寫在 `index.html`，或是動態掛載模組：

1. **每一頁投影片外層加上 `slide-section` 與兩個屬性**：
   ```html
   <section
     class="slide-section"
     data-slide-id="new-topic-01"
     data-slide-title="章節｜簡報顯示標題"
   >
     <!-- 投影片內容 -->
   </section>
   ```
   - 只要加上這三個屬性，**簡報投影換頁、課程後台逐頁遮蔽、學員「全員跳頁／跟上老師」** 就會自動抓到這一頁！
2. **雙模式文案（選用）**：
   - 想在電腦投影顯示精簡大字、手機顯示詳細文字，只要在元素加上 `.pres-only`（只於簡報模式顯示）與 `.pres-hide`（簡報模式隱藏、手機保留）。

---

## 三、做新課程時只需要替換哪 4 個地方？

1. **課程內容單元**：
   - 替換或新增 `js/modules/*Module.js` 與 `assets/slides/*` 圖片，並在 `js/app.js` 的 `moduleRegistry` 註冊掛載點；若新課程不需要「急救先鋒／節拍器」，將該區塊或 `CONTROLLABLE_UNITS` 移除即可。
2. **即時互動預設題目與標籤（`js/config/liveConfig.js`）**：
   - 修改 `LIVE_TEMPLATE_PRESETS` 內的 `exportPrefix`、`cloudQuestions`（3 題範本）與 `questionTags`（學員提問分類標籤）。
   - **Firebase 資料庫可直接沿用同一組 `firebase` 設定**（因為每場次都有獨立的 6 碼教室代碼 `rooms/$room`，跨課程完全隔離互不干擾），或自行建立新 Firebase 專案再換掉 `firebase` 物件並部署 `database.rules.json`。
3. **課後回饋 Google 表單（`js/config/feedbackConfig.js`）**：
   - 替換為新課程對應的 Google 表單網址與 `entry.*` 欄位代號。
4. **公開預設講師團隊名單（`js/config/instructorsConfig.js`）**：
   - 平時可直接在網站後台新增（存於該台電腦瀏覽器）；若要新網頁預設就內建多位講師介紹，將後台「📤 複製公開團隊 JSON」的結果貼入 `BUILTIN_TEAM_INSTRUCTORS` 即可。
