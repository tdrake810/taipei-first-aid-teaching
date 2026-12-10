# 民眾急救宣導上課教材網 — 3 分鐘極速部署與 Google 表單自動串接手冊

本網站採用 **純靜態現代 HTML5 + CSS3 + ES6 Modules**（已內建 `.nojekyll`），無須安裝套件或打包建置，3 分鐘即可免費上架並取得 HTTPS 公開網址，同時支援 **本機離線投影** 與 **民眾手機課後複習**。

---

## 一、本機啟動教學（課堂離線展示）

> **注意**：因使用原生 ES6 模組（`type="module"`），請勿直接雙擊 `index.html`（`file://` 協定會受瀏覽器安全限制）。請任選以下一種方式開啟本機伺服器：

- **Python（最推薦，macOS / Windows 內建）**：
  ```bash
  cd /Users/kehan/Desktop/急救宣導/website
  python3 -m http.server 8080
  ```
  瀏覽器開啟：`http://localhost:8080`
- **VS Code Live Server**：開啟 `website` 資料夾 → 安裝 Live Server → 點擊右下角 **Go Live**。
- **Node.js**：`npx serve -l 8080 .`

> **離線影片說明**：本機啟動時可離線播放 `assets/video/heimlich-local.mp4`；部署至雲端若未上傳大型 MP4 檔案，影音播放器會自動顯示 **內政部消防署／臺北市政府官方 YouTube 影片** 與明顯的官方超連結按鈕。

---

## 二、最簡 3 分鐘免費部署三方案（全自動 HTTPS）

部署前確認：`website/` 資料夾內已附有 **`.nojekyll`** 空檔案，可避免 GitHub Pages 誤啟 Jekyll 處理而略過底線開頭檔案或延遲佈署。

### 方案 A：Netlify Drop（免 Git、30 秒拖曳上架，課前急救首選）

1. 開啟 [https://app.netlify.com/drop](https://app.netlify.com/drop)。
2. 直接將電腦裡的整個 `website` 資料夾拖曳進網頁虛線框。
3. 等待約 15 秒即自動產生公開 HTTPS 網址（可登入免費帳號自訂好記網域並做成課堂 QR Code）。

### 方案 B：GitHub Pages（最推薦長期維護、完全免費）

1. 登入 [GitHub](https://github.com/) → 建立公開（Public）新專案，例如 `firstaid-education`。
2. 終端機於 `website/` 資料夾執行（`.nojekyll` 會一併提交）：
   ```bash
   cd /Users/kehan/Desktop/急救宣導/website
   git init
   git add .
   git commit -m "發佈民眾急救宣導上課教材網"
   git branch -M main
   git remote add origin https://github.com/<您的帳號>/firstaid-education.git
   git push -u origin main
   ```
3. 進入 GitHub 專案 **Settings** → **Pages** → **Source** 選擇 **Deploy from a branch** → Branch 選 **`main`**、資料夾選 **`/ (root)`** → 點選 **Save**。
4. 約 1 分鐘後即可於 `https://<您的帳號>.github.io/firstaid-education/` 瀏覽！

### 方案 C：Cloudflare Pages（台灣連線速度最快、免費無限流量）

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左側點選 **Workers & Pages** → **Create** → **Pages**。
2. 任選其一：
   - **直接上傳（免 Git）**：點選 **Upload assets** → 輸入專案名稱 → 拖曳整個 `website` 資料夾 → **Deploy site**。
   - **連結 GitHub 自動發佈**：點選 **Connect to Git** → 選擇專案 → **Framework preset** 選 `None`、**Build command** 留空、**Build output directory** 填 `/` → **Save and Deploy**。
3. 立即取得免費 HTTPS 網址（`https://<專案名>.pages.dev`）。

---

## 三、課後回饋留言板：貼上預填連結一鍵自動串接 Google 表單

本網站提供 **本機模式（`local`）**、**Google 表單串接（`googleForm`）** 與 **Firebase 即時牆（`firebase`）** 三種模式。您可從 **「課程後台」一鍵開啟**，或直接點擊留言板右上角 **「⚙ 講師雲端串接設定」** 進入串接精靈！

### 方法 1（最極速・10 秒完成）：使用內建 Google Apps Script 自動建表單＋試算表

1. 打開網站 **「⚙ 講師雲端串接設定」** → 選擇 **Google 表單串接（formResponse）**。
2. 展開 **「🚀 還沒有 Google 表單？10 秒自動建立表單＋試算表（Google Apps Script）」** 折疊區。
3. 點擊 **「📋 一鍵複製 Apps Script 程式碼」**，再點 **「↗ 前往 script.google.com」** 建立新專案。
4. 貼上程式碼取代原內容，按上方 **▶ 執行**（首次授權請選擇您的帳號 → 進階 → 前往未命名專案 → 允許）。
5. 10 秒內下方「執行記錄」會印出：
   - **預先填入的連結**（已自動建立好 6 題表單並綁定 Google 試算表！）
   - 課後回饋試算表網址
6. 複製該條 **預先填入的連結**，貼回網站的 **「⚡ 貼上預填連結一鍵自動解析」** 框 → 按 **「⚡ 一鍵自動解析並填入下方欄位」** → 按 **「儲存並套用設定」**，立刻完成！

### 方法 2（既有手動 Google 表單）：貼上預填連結一鍵自動解析

如果您已自行在 [Google Forms](https://forms.google.com/) 建立好 6 個題目（暱稱、參與身份、1–5 星評分、最有收穫單元、是否已下載急救先鋒 App、心得或提問；且已關閉「限制只能回覆 1 次／僅限登入」）：

1. 點選 Google 表單右上角 **⋮（更多）** → **取得預先填入的連結（Get pre-filled link）**。
2. 在 6 題中隨意填入代表文字（例如：`學員暱稱`、`社區民眾`、`5`、勾選 `CPR 與 AED 操作`、`已下載並準備註冊`、`心得提問`），滑到底下按 **取得連結** → **複製連結**。
3. 回到教材網開啟 **「⚙ 講師雲端串接設定」** → 選取 **Google 表單串接** → 將整段網址直接貼入 **「⚡ 貼上預填連結一鍵自動解析」** → 按下 **「⚡ 一鍵自動解析並填入下方欄位」**。
4. 系統會自動：
   - 將 `viewform` 轉為 `formResponse` 提交網址
   - 自動抽取並智慧對應全部 6 組 `entry.xxx` 欄位 ID
5. 按下 **「儲存並套用設定」**，並送出一則測試回饋即可在 Google 試算表即時驗收！

> **讓全場學員手機都自動套用同一個 Google 表單**：
> 解析完成後，將設定框內的 `formResponse` 網址與 6 組 `entry.xxx` 複製貼入 `website/js/config/feedbackConfig.js` 的 `FEEDBACK_CONFIG` 預設值（將 `mode` 改為 `'googleForm'`）再重新部署即可。

---

## 四、進階選配：Firebase Firestore 跨裝置即時留言牆（`firebase` 模式）

若希望全場學員用手機送出回饋後，**講師投影幕與所有學員手機即時共享同一面留言牆**：

1. 前往 [Firebase Console](https://console.firebase.google.com/) 建立專案 → 左側 **建構** → **Firestore Database** → 建立資料庫（位置建議選 **`asia-east1` 台灣彰化**）。
2. 切換至 Firestore **規則（Rules）** 分頁，貼上以下防竄改規則並 **發佈**：
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /firstaid_feedback/{docId} {
         allow read: if true;
         allow create: if request.resource.data.keys().hasOnly([
             'nickname', 'role', 'rating', 'helpfulUnits',
             'appStatus', 'comment', 'createdAt'
           ])
           && request.resource.data.nickname is string
           && request.resource.data.nickname.size() <= 30
           && request.resource.data.role is string
           && request.resource.data.role.size() <= 40
           && request.resource.data.rating is int
           && request.resource.data.rating >= 1
           && request.resource.data.rating <= 5
           && request.resource.data.comment is string
           && request.resource.data.comment.size() >= 5
           && request.resource.data.comment.size() <= 500;
         allow update, delete: if false;
       }
     }
   }
   ```
3. 於「專案設定」取得 **Project ID** 與 Web **apiKey**，填入網站設定視窗（或 `feedbackConfig.js`）並按 **「測試連線」** 即可啟用！

---

## 五、課堂投影與常見問題排解（FAQ）

1. **後排學員掃不到《急救先鋒》App QR Code 怎麼辦？**
   - 點擊《急救先鋒》區塊的 **「放大投影 QR Code（全場掃碼）」** 開啟高對比向量投影視窗，並可切換「超大 iOS」與「超大 Android」單獨放大；條碼為純向量離線生成，無網路時依然清晰可掃。
2. **學校或機關網路封鎖 YouTube 內嵌播放怎麼辦？**
   - 每個影音區塊皆同時提供 **內嵌播放器** 與 **明顯的官方 YouTube 超連結按鈕**，可直接另開視窗觀看內政部消防署／臺北市政府官方影片。
3. **匯出的 CSV 用 Excel 開啟會中文亂碼嗎？**
   - 不會。匯出按鈕已內建 **UTF-8 BOM（`\uFEFF`）** 檔頭與試算表公式注入安全跳脫，Windows / macOS Excel 雙擊開啟皆正常顯示繁體中文。
4. **中文輸入法按 Enter 選字會誤送表單嗎？**
   - 不會。表單已加入 IME `isComposing` 保護，選字按 Enter 絕不誤送；需快捷送出時請按 `Ctrl + Enter`（Mac 為 `⌘ + Enter`）。
