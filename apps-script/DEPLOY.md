# Google Sheet 掃碼核銷

本目錄需另外部署到 Google Apps Script，目前沒有連接真實 Google 帳號或試算表。

## 流程

1. 參加者填入 9 碼學號並通關後，網站直接產生 QR Code，不再向後端領票或送答案。
2. QR 網址格式：`https://script.google.com/macros/s/部署ID/exec?studentId=110000114&key=活動key`。學號為明文，key 由 URLSearchParams 編碼。
3. 工作人員掃碼進入 Apps Script，先輸入核銷密碼，伺服器驗證密碼、學號及活動 key 後才查詢 Google Sheet。
4. 學號已存在於 `Redemptions` 工作表：顯示「已兌換」、完整學號及原核銷時間，不提供再次核銷。舊紀錄沒有時間時顯示「未記錄」。
5. 學號不存在：顯示完整學號及「尚未核銷」，工作人員核對學生證並按「確認核銷」，寫入學號與伺服器產生的台北時間，並顯示核銷紀錄。

開頁、掃碼及查詢不會寫入。確認時在 ScriptLock 內重新查重，避免兩名工作人員先後確認或連點新增重複紀錄。核銷判定僅以學號為準，不因重作答、換裝置或換活動 key 而允許再次兌換。

## 設定 Google Sheet

1. 使用活動管理帳號建立非公開 Google 試算表，記下網址 `/d/` 後的 ID。
2. 建立獨立 Apps Script 專案，加入本目錄的 [Code.gs](Code.gs) 及 [Staff.html](Staff.html)。核銷介面的 CSS 與 JavaScript 均內嵌於單一 HTML，沿用前台配色與票券風格，不需額外前端檔案。不需要 Google 表單、伺服器題庫或 QR 函式庫。
3. 專案設定開啟顯示資訊清單，使用 [appsscript.json](appsscript.json)，時區 Asia/Taipei，僅要求試算表權限。
4. 在「專案設定 → 指令碼屬性」設定下表。工作人員密碼直接填在 Google 後台，不要貼到聊天、Git 或前端。

| 屬性 | 值 |
| --- | --- |
| `LEDGER_ID` | 非公開 Google 試算表 ID |
| `QR_KEY` | 本次活動的公開識別 key，例如 `nthusa-2026-club-fair`，最多 128 字元 |
| `STAFF_PASSWORD` | 自訂非空密碼，程式不限制長度或字元格式，僅提供工作人員；不可與公開 `QR_KEY` 相同 |

執行 `setup_` 並完成 Google 授權。它會建立 `Redemptions` 工作表，A 欄為 `studentId`、B 欄為 `redeemedAt`，兩欄均為文字格式；不覆蓋既有資料。學號保留前導零，時間格式為 `yyyy/MM/dd HH:mm:ss`（台北）。

**只要 `Redemptions` A 欄已存在完整學號，就視為已兌換，即使 B 欄時間為空。** 不要把未兌換者名單預填到此工作表；可使用另外一張工作表保存名單。勿讓其他程式或人員同時直接修改核銷表，ScriptLock 只能約束同一個 Apps Script 專案的操作。

## 部署與連接

1. 「部署 → 新增部署 → 網頁應用程式」，執行身分選「我」，存取權選「所有人」。管理帳號需能修改該 Sheet；若組織政策禁止公開 Web App，請洽管理員，不要跳過政策。
2. 將正式 `/exec` 網址填到網站 [config.js](../config.js) 的 `redemptionUrl`，將同一個 `QR_KEY` 值填入 `qrKey`。
3. 靜態網站发布必須包含 [qrcode.js](../qrcode.js) 與 [config.js](../config.js)。不要發布 `apps-script/`、`tests/` 或任何密碼。QR 函式庫為 qrcode-generator 1.4.4，保留 MIT 授權標示，執行時不依賴第三方 QR 圖片服務。
4. 後續更新 Apps Script 以「管理部署 → 編輯 → 新版本」更新既有部署，保留 `/exec` URL。不要使用 `/dev` 或 googleusercontent 暫時轉址。

```javascript
globalThis.CLUB_FAIR_CONFIG = Object.freeze({
	redemptionUrl: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
	qrKey: "nthusa-2026-club-fair",
});
```

網址與 key 預設留空，填妥之前網站會顯示「線上核銷尚未啟用」，不會產生假的 QR Code。

## 舊版切換

本版本不再使用 Google Form、`Tickets`、`FORM_ID`、表單欄位 ID 或 `TOKEN_KEY`。舊的 `?ticket=...` QR 不支援，參加者須重新開啟網站產生新 QR。

舊 Google 表單和 `Tickets` 不會自動刪除或搬移。若曾正式兌換，**上線前須由管理員將已兌換學號及時間移入 `Redemptions`，否則新表無法判定那些人已兌換。** 遷移時保留學號前導零，不要將未兌換的發票列移入。確認備份與保存規範後，再移除部署專案中的舊 `Page.html`、`QrLibrary.html`、`QuestionBank.html` 及不用的指令碼屬性。

## 安全與個資

網址中的 key 是公開活動識別，**不是秘密、防偽簽章或工作人員密碼**。它可從原始碼及 QR 讀取，不能防止改學號或偽造通關。系統會拒絕將 `QR_KEY` 與 `STAFF_PASSWORD` 設成相同值。

完整學號會出現在 QR、URL、瀏覽紀錄，以及 Google 處理的請求中。網站已告知使用者；請勿公開分享 QR。密碼只透過 Apps Script RPC 傳送，不放 URL，不持久儲存在瀏覽器，也不記入 Sheet。每次查詢與核銷皆重新由伺服器驗證密碼，未登入不提供 Sheet 的兌換狀態。

這不是學號身分驗證或真人答题證明；現場必須核對學生證與過關頁。共用密碼沒有個別工作人員稽核，也沒有 CAPTCHA、登入限流或大流量保證。請使用真正隨機長密碼、限制分發與 Sheet 編輯權限，活動結束撤下部署，依核定期限清理學號個資。若要求更高保障，需具名帳號、限流及防偽票券。

## 失敗與驗收

Sheet 寫入失敗不顯示成功。若伺服器已寫入但回覆中斷，重新登入查詢會顯示「已兌換」，重試確認也不新增第二筆。結果不明時以 Sheet 實際紀錄及現場情況核對，不要直接再次提供兌換。

核銷不刪除參加者手機的 localStorage，也不自動更新原過關頁；工作人員的登入查詢及 Google Sheet 是最終依據。同學號重新作答或清除本機紀錄，不會清掉 Sheet 的核銷紀錄。

本機 [tests/sheets.html](../tests/sheets.html) 使用記憶體服務替身，驗證密碼、key、格式、查重、前導零、伺服器時間、鎖與失敗處理；摘要演算法替身只測資料流，不是密碼學測試。[tests/redemption.html](../tests/redemption.html) 驗證教學、學號與本機紀錄。

正式使用前，請用獨立測試 Sheet 驗證：實際手機掃碼、正確／錯誤密碼、錯誤 key、取消不寫入、首次核銷新增一列、重複學號顯示已兌換、兩支手機同時確認只新增一列、台北時間、前導零、失去網路後重新查詢。未完成 Google 授權與部署前，不能視為真實 Sheet 寫入已驗證。