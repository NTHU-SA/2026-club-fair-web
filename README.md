# 清大社博闖關

無框架的靜態闖關網站，使用 HTML、CSS、JavaScript，核銷由另外部署的 Google Apps Script 寫入 Google Sheet。免安裝 Node.js 或 npm，直接用瀏覽器開啟 [index.html](index.html) 即可預覽。圖示、地圖、題庫與 QR 函式庫均在本機，不需要外部 CDN。核銷設定與部署請見 [apps-script/DEPLOY.md](apps-script/DEPLOY.md)。

## 闖關規則

- 第一次進站有五步教學：挑選題卡、通關規則、填寫 9 碼學號、掃碼核銷及關注學生會 IG（天候與排隊調整提醒）。教學步驟也會保存，可由「玩法」重新查看。
- 一次只顯示一題。40 題預先洗牌並固定順序，左右滑動 80px 或按「換一題」將題卡移至牌尾；略過一輪會回到尚未收下的題目，不會耗盡或重新洗牌。垂直滑動仍可捲動頁面。
- 選答案是草稿，按「收下這題」才正式計入。收齊五題後進入確認頁，可修改答案再交卷，不能加入第六題。
- 教學、牌組順序、略過結果、草稿及已收下的題目都立即寫入 `localStorage`，刷新或網路重連不會重抽。
- 答對 4 或 5 題：保存過關編號、成績及完成時間，顯示過關頁。QR Code 直接在前端產生，網址含明文學號與公開活動 key，請勿公開分享。
- 工作人員掃碼進入 Apps Script，輸入密碼後查詢 Google Sheet。學號已存在則顯示「已兌換」；不存在則核對學生證、確認後寫入學號與台北核銷時間。核銷不清除本機紀錄，兌換結果以 Sheet 為準。
- 答對 0 到 3 題：顯示再試一次彈窗。只有按下彈窗的「再試一次」才重新抽題；關閉彈窗、刷新、關閉分頁再進入或網路重連均不會自動重抽。
- 成功後再次進站直接顯示原證明，不另建挑戰；跨分頁會同步本機狀態。
- 儲存遭封鎖、容量不足或紀錄損壞時顯示錯誤，不會默默丟掉紀錄。重設操作需要二次確認。
- 沿用原儲存鍵並自動升級作答資料版本。序號格式為 `SA26-` 加上 ID 前六碼；舊十二碼序號不相容，會顯示紀錄錯誤，不會自動刪除資料。

## 題庫整理

原始投稿 CSV 共 42 筆資料列。轉檔不修改來源，以 PowerShell 內建 `Import-Csv` 解析引號與跨行欄位，再解析 `A.` 及 `(A)` 兩種選項格式，輸出：

- [data/questions.json](data/questions.json)：40 題，每題包含 `id`、`club`、`question`、`options`、`answer`，移除電子郵件與投稿時間。
- [data/questions.js](data/questions.js)：同一份資料的瀏覽器載入版本，避免直接開啟 HTML 時 `fetch` 遭到本機檔案限制。不可獨立編輯，請重新執行轉檔。

合併決策（資料列從 1 起算，不含標題）：

| 重複投稿 | 保留 | 排除 |
| --- | --- | --- |
| 劍道社 | 第 14 筆，題目明確寫出「清大劍道社」 | 第 13 筆 |
| 心窩志工團 | 第 39 筆，原始完整投稿 | 第 42 筆，尾端重複補登 |

第 20 筆 `club` 是原始填寫的「譚帆安」，但題目內容為人聲樂創兼阿卡貝拉社；目前忠實保留，建議主辦確認。答案也保持投稿原值，例如第 34 筆管樂社的 `fortessimo` 題與 D 答案，未擅自更正。

目前轉檔腳本固定核對 42 筆來源及 40 筆輸出。若重新排序、增減投稿，請先更新 [scripts/convert-questions.ps1](scripts/convert-questions.ps1) 的重複資料決策。網站上線後避免修改同屆題目的 ID 或答案，否則既有紀錄可能無法驗證。

需要重新轉檔時，先將原始題庫放回專案根目錄，檔名為 `question.csv`，再於 PowerShell 執行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
./scripts/convert-questions.ps1
```

執行政策只對目前終端生效，不需要管理員權限，也不更改永久設定。

## 攤位資料

[data/booths.json](data/booths.json) 包含 91 個社團的位置、空地及半攤資訊。原表的「放棄」代表放棄原選位；旁邊無標題欄的備註是新攤位，轉檔優先採用這 17 筆新位置，不代表退出活動。

[scripts/convert-booths.ps1](scripts/convert-booths.ps1) 會同步輸出瀏覽器用的 [data/booths.js](data/booths.js)。社團名稱差異使用 [data/booth-aliases.json](data/booth-aliases.json) 對應；ACGN 與光畫共用同一筆位置。題目及地圖搜尋名單以 CSV 為準，地圖圖片上的文字如有差異，需由主辦更新圖片。

```powershell
./scripts/convert-booths.ps1
./tests/booths.test.ps1
```

測試會逐筆核對 91 個社團、17 筆新位置及 40 題社團對應。頁首使用 [data/banner.png](data/banner.png)，攤位地圖使用 [data/map.png](data/map.png)，主色為 `#b081b7`，搭配淺綠與半透明玻璃效果。

## 部署

請先依 [apps-script/DEPLOY.md](apps-script/DEPLOY.md) 設定 Google Sheet 與 Apps Script，再填入 [config.js](config.js) 的 `redemptionUrl`、`qrKey`。靜態發布資源須包含 [config.js](config.js) 與 [qrcode.js](qrcode.js)，但不包含 Apps Script 專案、測試或工作人員密碼。

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
./scripts/publish.ps1
```

部署腳本直接驗證現有 JSON 並同步瀏覽器題庫，不需要原始 CSV。把產生的 `dist` **內容**上傳到任意 HTTPS 靜態主機，例如 Cloudflare Pages 或 Netlify 的手動部署。入口是 `index.html`，資源採相對路徑，支援子目錄部署。輸出採白名單，不包含原始投稿 CSV、測試與腳本；如果 `dist` 中出現不明檔案，腳本會停止，要求先檢查。

**不要直接公開整個專案根目錄。原始 CSV 含投稿電子郵件，已加入 Git 忽略清單。** 若曾提交到公開 Git 歷史，忽略清單不能移除既有歷史資料。

正式活動請固定使用同一個 HTTPS 網址。紀錄只保存在同一裝置、同一瀏覽器、同一來源的 `localStorage`；改網址、換瀏覽器、清除網站資料或結束無痕模式，都可能失去紀錄。本機 `file://` 預覽的儲存行為依瀏覽器而異，不適合作為正式活動入口。已載入的頁面可離線作答；從網路重新開啟或重新整理網站仍需網路，沒有安裝離線快取服務。

紀錄沒有自動到期時間，一般重新整理或關閉分頁不會刪除。瀏覽器的儲存空間回收與隱私政策仍可能清除資料，且本站沒有後端備份，無法保證永久保存。請避免活動中修改題目 ID、答案或紀錄驗證規則，否則原紀錄可能無法讀取。

## 核對與限制

這是**前端闖關搭配後端核銷，不是防偽票券系統**。題庫、答案及活動 key 會下載到瀏覽器，網址學號與本機紀錄可修改；key 不可當成秘密。工作人員密碼僅設於 Apps Script，不會出現在 QR 或前端。

核銷後端以學號查重，使用 ScriptLock 防止同一專案的並發重複寫入。現場仍須核對學生證與過關頁，避免冒用學號。共用密碼沒有個別人員稽核或防暴力猜測限流；上線前應評估風險、限制密碼分發與 Sheet 編輯權限。

## 測試

直接開啟 [tests/redemption.html](tests/redemption.html) 驗證學號、五步教學、六碼序號與儲存；[tests/sheets.html](tests/sheets.html) 驗證 Google Sheet 核銷契約。兩者均使用記憶體替身，不會修改真實學號紀錄或連線 Google。真實 Google 授權、寫入與手機掃碼必須部署後驗收。

直接在瀏覽器開啟 [tests/index.html](tests/index.html)，會執行 21 項邏輯測試，包括題庫驗證、100 次建立牌組、教學與草稿保存、略過一輪與不重複收題、五題限制、0 到 5 題計分、明確重試、跨分頁、儲存異常，以及舊版作答／過關證明遷移。

實際介面另驗證：教學往返及刷新、單張卡片、滑動略過、草稿／收題保存、五題確認頁、3 題失敗及重試、4 題成功、兌換證明保存與攤位搜尋。桌面與手機版分別限制橫幅高度為 30px／25px，支援減少動態效果設定。正式活動前請用目標手機的 Safari／Chrome 確認觸控手勢及工作人員核銷流程。