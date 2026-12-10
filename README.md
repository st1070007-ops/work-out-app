# 健身紀錄 Workout Tracker

個人專用的健身訓練紀錄網站。純 HTML / CSS / JavaScript，沒有後端、沒有帳號、不需要建置工具，手機優先的深色介面。

## 主要功能

- **首頁**：今天日期、本週訓練次數與總量、最近訓練、快速開始、課表入口、今天體重快速記錄
- **體重快速記錄**：首頁與訓練畫面都有「記錄今天體重」，輸入數字（或用 − ＋ 從上次微調）即可，可順便填體脂率；同一天再記會更新，資料會出現在「進步 → 身體數據」的折線圖
- **開始訓練**：用課表或自由訓練；每組獨立重量／次數／完成／備註／RPE（或 RIR）；自動顯示上次紀錄；一鍵複製上一組；組間休息計時（可自訂、可 ±15 秒）；暫停；即時存檔（重新整理或關掉網頁都不會遺失）；結束時顯示總量、動作數、組數與新紀錄 (PR)
- **我的課表**：新增、複製、修改、刪除、排序動作，設定預設組數與目標次數；可從完成的訓練直接存成課表
- **訓練歷史**：日曆與列表兩種檢視、搜尋動作歷史、修改或刪除過去紀錄、補登
- **進步分析**：每週次數與總量、各動作重量／預估 1RM／次數／總量變化、個人紀錄 PR、部位分布、身體數據（體重、體脂率、骨骼肌量、圍度）
- **器材與動作圖鑑**：約 100 個內建動作（附圖片），可依部位／器材／姿勢篩選；「不知道名稱？看圖片選擇」入口；自訂動作可上傳器材照片
- **資料**：匯出 JSON／CSV、匯入備份還原、示範資料可一鍵清除、刪除前都會再次確認

## 部署到 GitHub Pages

1. 在 GitHub 建立新的 repository（例如 `workout-tracker`，Public）。
2. 把這個資料夾**裡面的所有檔案**上傳到 repository 根目錄（`index.html` 要在最外層）。
   - 網頁操作：repository 頁面 → **Add file → Upload files** → 把檔案與資料夾拖進去 → **Commit changes**。
   - 或用 git：`git init && git add . && git commit -m "init" && git branch -M main && git remote add origin <你的 repo 網址> && git push -u origin main`
3. 到 repository 的 **Settings → Pages**。
4. **Source** 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/ (root)**，按 **Save**。
5. 等 1～2 分鐘，網址會是 `https://<你的帳號>.github.io/<repo 名稱>/`。
6. 手機開啟網址後，可「加入主畫面」，就會像 App 一樣全螢幕開啟（iPhone：Safari 分享 → 加入主畫面；Android：Chrome 選單 → 安裝應用程式）。

所有路徑都是相對路徑，放在子路徑（`/<repo>/`）下也能正常運作。

## 資料儲存（請務必看）

- 資料存在**這台裝置、這個瀏覽器**的 IndexedDB（無法使用時自動退回 localStorage）。
- **手機與電腦的資料不會自動同步**，本站沒有雲端帳號或伺服器。
- 清除瀏覽器資料、無痕模式、換瀏覽器或換手機，資料都可能消失。
- 請定期到 **設定 → 匯出完整備份（JSON）**。換裝置時，在新裝置到 **設定 → 從備份檔匯入**。
- iPhone Safari 若超過 7 天沒開啟網站，可能清除網站資料；把網站「加入主畫面」可大幅降低這個風險，但仍建議定期備份。

## 動作圖片

內建動作圖片來自公有領域的 [free-exercise-db](https://github.com/yuhonas/free-exercise-db)（Unlicense），由 GitHub 載入，需要網路。

- 圖片載入失敗時，會先自動用名稱比對修正檔名（第一次需連網，之後快取）；仍失敗就顯示替代圖，其他功能不受影響。
- 看過的圖片會由 Service Worker 快取，之後離線也能顯示。
- 自訂動作的照片在手機上縮成最長邊 800px 後存在本機。

## 新增內建動作

編輯 `js/data.js` 的 `ROWS`，在最後加一行，欄位以 `|` 分隔：

```
key|中文名|英文名|圖片資料庫資料夾名|主要部位|器材|次要部位(逗號)|姿勢|外觀特徵|動作說明
```

- 器材：`machine` `dumbbell` `barbell` `cable` `bodyweight` `other`
- 姿勢：`sit` `lie` `stand` `hang` `floor`
- `key` 一旦用在訓練紀錄後就不要再改，否則舊紀錄會找不到動作。

## 檔案結構

```
index.html        頁面骨架
manifest.json     可安裝成 App 的設定
sw.js             離線快取
css/style.css     樣式
js/util.js        工具、對話框、底部面板、圖示
js/db.js          IndexedDB 儲存層
js/data.js        內建動作資料庫
js/store.js       狀態、統計、訓練流程、匯出入、示範資料
js/charts.js      SVG 圖表
js/library.js     圖鑑、看圖選擇、動作詳細、自訂動作
js/views1.js      首頁、開始訓練、課表
js/views2.js      歷史、進步分析、設定
js/app.js         路由與全域事件
```

## 在電腦上本機測試

建議用本機伺服器開啟（直接雙擊 `index.html` 的檔案模式，不同瀏覽器對本機儲存的支援不一定）：在資料夾內執行 `python3 -m http.server 8000`，再開啟 `http://localhost:8000`。
