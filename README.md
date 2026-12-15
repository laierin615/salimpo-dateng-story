# 讓山海間的味道流動｜寫給八桑安文化健康站

寧埔國小（臺東縣長濱鄉 Salimpo 阿美山海文化實驗小學）寫給八桑安文化健康站負責人與照服員的一頁式網頁：介紹孩子的野菜計畫從哪裡來、這幾年怎麼發展、2027 年 1–6 月要做什麼、長輩在計畫裡的位置，並邀請站上一起規劃。

- 網址：https://laierin615.github.io/salimpo-dateng-story/
- 頁面設定不讓搜尋引擎收錄（`noindex`），拿到網址的人才看得到。
- 照片含孩子影像，請勿轉載。

## 怎麼改字

網頁上所有文字都在 **`story.json`**，網頁打開時會讀這個檔。

- **在 claude.ai 的私人網頁上改**：按「改字」→ 點文字修改 →「儲存」。要更新這個 GitHub 網址，按「複製給 GitHub」，再打開這裡的 `story.json` → 鉛筆圖示 → 全選貼上 → Commit changes。
- **直接在 GitHub 改**：打開 `story.json` → 鉛筆圖示 → 只改引號 `"…"` 裡的字，不要刪掉引號、逗號 → Commit changes。約一分鐘後網址更新。

`index.html` 裡也內嵌一份文字（讀不到 `story.json` 時用）。要同步它，在本機執行 `node build.js`。

## 檔案

| 檔案 | 用途 |
|---|---|
| story.json | 全部文字（改字改這裡） |
| app.js | 依 story.json 排版；在 claude.ai 上提供改字模式 |
| style.css | 版面樣式 |
| index.html | 網頁本體（由 build.js 產生） |
| build.js | `node build.js`：由 story.json 重新產生 index.html |
| img/ | 照片 |
