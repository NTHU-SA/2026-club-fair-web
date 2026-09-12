# Soft Glass Design System

以薄荷綠背景、柔紫操作色、半透明玻璃表面及聚焦單一任務的版面為核心。由目前活動網站整理而成，可用於報名、問卷、測驗、預約及輕量流程型工具，不依賴特定前端框架。

本文件區分三種內容：

- **現況基準**：目前前台樣式最終生效的數值與互動模式。
- **移植規範**：其他專案採用時應遵守的設計與驗收要求，不代表原網站已全部達成。
- **選用模式**：引導、滑動卡片、票券及地圖等，只有業務需要時才加入。

## 1. 設計原則

1. **任務優先**：首屏直接進入主要流程。必要時才加入簡短引導，不預設建立行銷首頁。
2. **柔和背景、清楚操作**：背景低彩度；正文使用深墨色；主要操作使用較深的紫色，不使用淡紫底配白字作為預設主按鈕。
3. **玻璃有層級**：玻璃用於題卡、對話框等有界線的單元，不把每個區段都包成卡片，也不在玻璃卡內再堆疊玻璃卡。
4. **一次一個重點**：主要操作區保留一個最明確的下一步；次要操作降低視覺權重，破壞性操作另作確認。
5. **狀態可辨識**：選取、處理中、完成與錯誤均提供文字或圖示，不只改變顏色。
6. **動態服務互動**：動畫用於入場與狀態轉換；不可阻止操作，也不可成為理解資訊的唯一途徑。

### 適用邊界

適合低至中資訊密度、以手機為主的短流程。若用於管理後台、CRM 或大量表格，保留色彩、字體與控制項語言，但改用較實心的表面及緊湊版面，不照搬窄版單卡流程。

## 2. 色彩與語意 Token

### 現況基準

| 建議語意名稱 | 值 | 用途 | 原專案變數 |
| --- | --- | --- | --- |
| `--color-brand` | `#b081b7` | 品牌點綴、選取邊線 | `--brand` |
| `--color-canvas` | `#d6ebe7` | 頁面底色 | `--mint` |
| `--color-text` | `#303b39` | 正文與標題 | `--ink` |
| `--color-text-muted` | `#5c6c67` | 次要資訊 | `--muted` |
| `--color-action` | `#75507c` | 主按鈕、選取標記、連結、進度 | `--green` |
| `--color-action-hover` | `#603c67` | 主操作 hover | `--green-dark` |
| `--color-accent` | `#875d8e` | 焦點框、小標與重點圖示 | `--coral` |
| `--color-on-action` | `#ffffff` | 深色操作表面的文字 | 無獨立變數 |
| `--surface-glass` | `rgba(255, 255, 255, .32)` | 玻璃底層 | `--glass` |
| `--color-line` | `rgba(91, 104, 98, .19)` | 低強度分隔線 | `--line` |
| `--surface-option` | `#ffffff40` | 未選取選項 | 無獨立變數 |
| `--surface-selected` | `#eee5f1b0` | 選取選項 | 無獨立變數 |
| `--surface-dialog` | `#f5f8f3d9` | 對話框底色 | 無獨立變數 |

原本的 `--green`、`--green-dark`、`--coral` 現在實際都是紫色系。新專案採用語意名稱，避免換品牌色後名稱失真；本文件不要求重新命名原專案程式碼。

### 配色規範

- 大面積使用薄荷綠與白色，紫色集中於互動與少量識別元素。
- 換品牌時成組調整品牌色、操作色、hover、選取表面與焦點色，不只替換一個色碼。
- 成功、警告與錯誤應另設 `--color-success`、`--color-warning`、`--color-danger` 及其表面色；這些是新專案需定義的語意，不是本專案已有的完整色票。
- 透明色必須以實際背景合成後檢查對比。一般文字至少 4.5:1，大字至少 3:1；必要的控制項邊界、狀態與焦點指示至少 3:1。
- `--color-line` 是裝飾性分隔線，不保證足以單獨標示輸入框邊界。必要時另外提供較深的控制項邊框。

## 3. 字體與文字層級

### 字體

```css
--font-body: "Microsoft JhengHei", "PingFang TC", "Heiti TC", sans-serif;
--font-display: "Bahnschrift", "Aptos", "Microsoft JhengHei", sans-serif;
```

正文與中文標題使用 `--font-body`；數字、小型英文標籤及進度使用 `--font-display`。不依賴外部字體下載，跨平台字形仍需實機確認。若品牌另有字體，先確認授權、繁中字集與載入失敗的替代字體。

### 現況字級

| 角色 | 桌面 | 手機（寬度 ≤ 620px） | 行高／補充 |
| --- | --- | --- | --- |
| 主要流程標題 | 30px | 25px | 1.35、700 |
| 引導標題 | 30px | 26px | 1.35、700 |
| 結果標題 | 32px | 27px | 1.35、700 |
| 題目標題 | 18px | 16px | 1.7、700 |
| 選項文字 | 13px | 13px | 1.8 |
| 引導說明 | 14px | 13px | 1.95 |
| 主／次按鈕 | 13px | 13px | 1.5、600 |
| 進度數字 | 30px | 30px | 1.15、400 |
| 票券成績 | 68px | 58px | 1.2、400 |

### 移植規範

- 全站 `letter-spacing: 0`。使用固定字級配合斷點，不依視窗寬度連續縮放文字。
- 原站部分輔助標籤為 9–12px，屬既有緊湊呈現，不作為新專案可讀性標準。新專案正文建議 14–16px，輔助資訊至少 12px，依受眾調整。
- 長標題及選項可換行；彈性或網格子項加 `min-width: 0`，必要時使用 `overflow-wrap: anywhere`。
- 編號、時間與需對齊的數字使用 `font-variant-numeric: tabular-nums`；不可只靠字體名稱假定是等寬字。
- 重要內容不得只以小字呈現；200% 縮放時仍可閱讀與操作。

## 4. 版面、間距與圓角

### 版面基準

| 區域 | 現況規格 |
| --- | --- |
| 頁首容器 | 最大 1160px；桌面最小高度 74px；手機 64px |
| 主內容外容器 | 最大 1080px，置中 |
| 主要單任務流程 | 最大 620px，置中，各尺寸皆單欄 |
| 引導內容 | 最大 570px |
| 結果內容 | 最大 590px |
| 頁面水平內距 | 桌面 40px；≤ 800px 為 24px；≤ 620px 為 20px |
| 題卡內距 | 桌面 26px；手機垂直 22px、水平 19px |
| 題卡操作列 | 兩欄比例 `1fr 1.3fr`；桌面間距 12px、手機 10px |
| 確認列表 | 卡片間距 18px |
| 地圖對話框 | 寬度 980px，上限 `calc(100% - 32px)` |
| 結果對話框 | 寬度 410px，上限同上 |

以上寬度均受父容器限制。使用 `box-sizing: border-box`，主容器最大寬度包含自身左右內距，不應將 1080px 當作可用內容寬度再外加 padding。

### 間距系統（移植建議）

以 `4 / 8 / 12 / 16 / 20 / 24 / 28 / 32 / 40 / 48px` 作為常用刻度。圖示與文字通常相隔 8–12px，欄位之間 16–24px，區段之間 32–48px。這是整理後的尺度，不代表原站每個間距都已 token 化。

### 圓角基準

| 角色 | 圓角 |
| --- | --- |
| 玻璃題卡、一般玻璃對話框 | 28px |
| 提交操作區 | 22px |
| 搜尋框 | 18px |
| 選項列 | 16px |
| 輸入框、票券 | 8px |
| 主／次按鈕 | 999px，膠囊形 |
| 圖示按鈕、選項字母 | 50%，圓形 |

28px 是本套柔和視覺的特徵，不代表所有元素都使用大圓角。資料密集的衍生產品可將卡片收斂到 8px，但應整套一致調整。

## 5. 表面與背景

### 玻璃表面基準

- 白色透明底，疊加白色高光與極淡紫色漸層。
- 1px 半透明白邊；柔和外陰影加上內側高光，避免深重的浮起效果。
- `backdrop-filter: blur(32px) saturate(165%)`，並提供 WebKit 前綴。
- 對話框使用更不透明的底色，遮罩為 `#243f3955` 搭配 9px 背景模糊，保持閱讀層級。
- 避免大範圍多層模糊。長列表不預設讓每一列都執行 backdrop blur。

### 背景基準

頁面以薄荷綠、淡白與微量紫色的線性漸層構成，搭配一條斜向光帶。原站背景以 20 秒往返移動；靜態漸層也能保留風格，新專案可優先採用靜態版本。

不加入裝飾性光球或大量無意義圖案。背景必須襯托任務，不可讓正文、控制項或實際圖片難以辨識。

## 6. 元件契約

### 按鈕

| 類型 | 視覺／尺寸 | 用途 |
| --- | --- | --- |
| Primary | 深紫底、白字、最小高 48px、水平內距 24px | 下一步、確認、送出 |
| Secondary | 半透明白底、紫字、細邊框、同主按鈕高度 | 返回、切換、其他替代操作 |
| Text | 透明底、紫字、最小高 44px | 輔助連結、低優先操作 |
| Icon | 圓形、44 × 44px；引導返回為 48 × 48px | 關閉、返回等清楚的工具操作 |
| 卡片操作列 | 按鈕最小高 52px | 主要流程底部固定角色的操作 |

必備狀態：default、hover、focus-visible、disabled；非同步操作另外提供 loading。原站主按鈕 disabled 使用 `#dde5df` 底與 `#75827b` 字，loading 視覺則需由新專案補上。

移植時停用按鈕保留可理解的原因或上下文；處理中保留尺寸並防止重複提交，不讓文字與圖示切換造成版面跳動。純圖示按鈕需有可存取名稱及 tooltip，tooltip 不能是唯一名稱來源。

### 單選選項

- 整列可點擊，內含原生 radio 與 label，避免用一般 `div` 重做表單控制項。
- 高度至少 54px，內距 13px 15px；字母標記 28 × 28px，選取勾號 16px。
- default 使用淡白表面；hover 提高不透明度；selected 同時改變背景、邊框、字母標記並顯示勾號。
- 鍵盤焦點顯示在整列，不因 input 視覺隱藏而消失；多行答案保持完整，不截斷。
- 多選任務改用 checkbox，不沿用 radio 的資料語意。

### 輸入與搜尋

- 一般輸入最小高 48px、內距 10px 14px、圓角 8px，label 保持可見。
- 搜尋使用左側圖示與可伸縮 input；現況 input 最小高 46px，容器圓角 18px。
- 錯誤訊息放在欄位附近，搭配 `aria-invalid` 與 `aria-describedby`；不可只靠 placeholder 或變紅表示錯誤。
- 搜尋提供結果數與空結果訊息；新專案有非同步搜尋時另加 loading、失敗與重試。
- 只收集當前任務必要資料。敏感識別資料、網址與 QR 不因套用本設計而自動具備安全性。

### 進度

使用原生 `progress`、已完成數／總數及文字狀態共同表達。現況進度條高 5px，數字 30px，位於主內容上方，不是固定側欄。

使用 `role="status"` 或 `aria-live="polite"` 宣告有意義的更新，避免每個微小變化都重複朗讀。進度代表已確認完成的步驟，不把暫存選取誤算為完成。

### 對話框

使用原生 `dialog` 與 `showModal()`，提供標題關聯、可見關閉操作及可辨識的焦點。最大高度為 `calc(100dvh - 40px)`，內容超高時在對話框內捲動。

移植時驗證開啟焦點、Tab 範圍、Escape、關閉後返回觸發元件，以及背景不可操作。重要或破壞性操作需明確確認；取消與關閉不能默默觸發提交或重設。

### 結果、空資料與錯誤

結果頁使用狀態標題、必要資料與下一個操作。錯誤頁說明發生什麼、資料是否仍保留、使用者可採取的動作，不直接露出堆疊或憑證。

空資料、找不到搜尋結果、載入失敗與尚未開始是不同狀態，不共用模糊的「沒有資料」。新專案應逐一設計，不假定原站已提供所有情境。

## 7. 選用模式

### 步驟引導

有必要的資料收集或任務前提時才使用。中央視覺、標題、短說明與操作依序排列；步驟數由任務決定，不固定五步。

現況視覺區桌面高 205px、手機 180px；中央圖示卡桌面 182 × 182px、手機 160 × 160px。裝飾性圖形設為 `aria-hidden`，實際步驟資訊另用文字表達。

### 可滑動單卡

一次呈現一張卡，後方可有單層輕微旋轉的裝飾底牌，且不接收指標事件。手勢必須有等價按鈕操作；垂直捲動保留 `touch-action: pan-y`。

「選取草稿 → 明確確認 → 累計進度 → 最後確認」可移植為一般流程。題數、通過門檻、滑動距離、儲存鍵與重試規則屬業務設定，不是視覺 token。

### 票券／完成憑證

使用 8px 圓角、頂部 5px 操作色邊線、虛線分隔及兩側缺口。固定票頭高度僅適用於已知且有限的內容；長標題或翻譯版本應調整高度與缺口位置，不能裁切資訊。

QR 使用白色底與方形比例，保留產生器的留白區，不在碼上加透明效果、圓角裁切或裝飾圖案。現況顯示寬度 280px、最大 100%；實際可掃性需以目標手機驗證。票券外觀不代表伺服器驗證或防偽能力。

### 圖片與名錄

桌面圖片／名錄使用 `1.15fr 1fr` 兩欄、間距 28px；手機改單欄，搜尋與名錄移到圖片前。名錄桌面最大高 480px、手機 250px，內容自行捲動。

圖片採真實品牌或任務資產，保持比例並提供有意義的替代文字。替換專案時須換掉品牌橫幅、場地圖片與外部連結，不能假定原活動素材可跨專案使用。

## 8. 響應式與動態

### 斷點

| 寬度 | 規則 |
| --- | --- |
| > 800px | 使用桌面內距；主要流程仍維持窄版單欄 |
| 621–800px | 水平內距 24px，縮減次要間距 |
| ≤ 620px | 水平內距 20px、縮小標題與卡片內距、頁尾垂直排列、地圖改單欄 |

原站最小 body 寬度為 320px。新專案至少以 320、390、768、1280px 驗證；不得把最小寬度設成掩蓋溢位的手段。長按鈕文字可改為垂直排列，不為了維持兩欄把字縮到不可讀。

原站手機頁首地圖按鈕為 42 × 42px；**移植規範要求主要觸控目標至少 44 × 44px**，不可將 42px 視為符合此要求。縮成純圖示時仍需保留可存取名稱。

### 動畫基準

| 場景 | 現況動畫 |
| --- | --- |
| 一般入場 | 500ms ease；透明度 0 → 1、向上回復 10px |
| 題卡入場 | 300ms ease；水平 14px → 0、旋轉 1deg → 0 |
| 引導圖示卡 | 400ms ease；沿用題卡入場 |
| 對話框 | 220ms ease；一般入場 |
| 選項 hover | 150ms；背景與邊框 |
| 背景光帶 | 20s ease-in-out，往返循環，可不啟用 |

拖曳期間關閉卡片 transition。所有裝飾動畫、轉場及平滑捲動都必須回應 `prefers-reduced-motion: reduce`；確認列表不需要再次逐張入場。

## 9. 新專案 CSS 起點

以下是**移植用基底**，不是原樣式檔的完整複本：保留核心外觀，採語意命名、較易讀的預設字級、44px 圖示按鈕、靜態背景，以及不支援模糊效果時的實心表面。元件仍需依前述契約實作。

```css
:root {
  color-scheme: light;
  --color-brand: #b081b7;
  --color-canvas: #d6ebe7;
  --color-text: #303b39;
  --color-text-muted: #5c6c67;
  --color-action: #75507c;
  --color-action-hover: #603c67;
  --color-accent: #875d8e;
  --color-on-action: #ffffff;
  --color-line: rgba(91, 104, 98, .19);
  --surface-glass: rgba(255, 255, 255, .32);
  --surface-option: #ffffff40;
  --surface-selected: #eee5f1b0;
  --surface-dialog: #f5f8f3d9;
  --font-body: "Microsoft JhengHei", "PingFang TC", "Heiti TC", sans-serif;
  --font-display: "Bahnschrift", "Aptos", "Microsoft JhengHei", sans-serif;
  --radius-card: 28px;
  --radius-option: 16px;
  --radius-input: 8px;
  --radius-pill: 999px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-7: 28px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.7;
  letter-spacing: 0;
  color: var(--color-text);
  background: var(--color-canvas);
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }
body {
  margin: 0;
  min-height: 100vh;
  background:
    linear-gradient(118deg, transparent 20%, #ffffff9c 33%, #ffffff20 34%, transparent 52%),
    linear-gradient(35deg, #cce6df 5%, #d6ebe7 28%, #f1f6ef 49%, #d9c5dd80 72%, #c8e3dc 100%);
}
button, input, select, textarea { font: inherit; }
button, a { touch-action: manipulation; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; }
:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 5px; }
h1, h2, p { margin-top: 0; overflow-wrap: anywhere; }
button, label { overflow-wrap: anywhere; }

.page-shell { max-width: 1080px; margin-inline: auto; padding-inline: 40px; }
.task-flow { width: 100%; max-width: 620px; margin-inline: auto; min-width: 0; }
.glass {
  background: #f5f8f3;
  border: 1px solid #ffffffd9;
  border-radius: var(--radius-card);
  box-shadow: 0 18px 50px #5445600d, inset 0 2px 2px #fff,
    inset 1px 0 1px #ffffffcc, inset 0 -1px 2px #b081b73b;
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass {
    background: linear-gradient(135deg, #ffffff70, #ffffff08 48%, #b081b711), var(--surface-glass);
    backdrop-filter: blur(32px) saturate(165%);
    -webkit-backdrop-filter: blur(32px) saturate(165%);
  }
}
.primary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  max-width: 100%;
  padding: 12px 24px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--color-action);
  color: var(--color-on-action);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
}
.primary-button:hover:not(:disabled) { background: var(--color-action-hover); }
.primary-button:disabled { background: #dde5df; color: #75827b; }
.icon-button {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  flex-shrink: 0;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  background: #ffffff99;
  color: var(--color-text);
}
.primary-button svg, .icon-button svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  stroke-width: 1.7;
  pointer-events: none;
}
@media (max-width: 800px) { .page-shell { padding-inline: 24px; } }
@media (max-width: 620px) { .page-shell { padding-inline: 20px; } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
```

背景漸層與玻璃高光含固定色碼，換品牌時也要同步檢查；只覆寫 token 不會自動完成所有表面的換色。此基底尚不包含完整對話框、表單驗證、loading、狀態色及深色模式。

## 10. 圖示、文案與實作

- 本專案使用 Lucide。移植至已有圖示庫的專案時優先沿用該庫，整站統一筆畫與尺寸，不混用 emoji 作介面控制項。
- 一般圖示 20px、描邊 1.7；輔助圖示約 13–17px。裝飾圖示設 `aria-hidden="true"`，有功能的按鈕由按鈕本身提供名稱。
- 工具操作用熟悉的圖示；提交、確認等重要命令使用簡短動詞或圖示加文字。狀態指示、模式切換與命令不要混成相同外觀。
- 文案直接描述任務與結果，不把設計風格、功能介紹或快捷鍵說明放進主要畫面。必要的欄位提示、錯誤、隱私告知及任務前提仍須清楚呈現。
- 保留語意化 HTML、skip link、標題階層、label、fieldset／legend、原生 disabled 與可見鍵盤焦點。
- 更換頁面或流程階段時管理焦點；動態訊息宣告與視覺顯示保持一致。
- 框架、API、資料模型、儲存方式與驗證規則由新專案決定；本文件不要求沿用全域腳本、特定 ID 或原活動後端。

## 11. 移植步驟與重用提示詞

1. 定義產品名稱、受眾、主要任務、內容密度與必要狀態。
2. 保留或替換色彩／字體 token，確認品牌資產與授權。
3. 先完成單一主要流程及其表單、按鈕、進度、結果與錯誤狀態。
4. 依需求加入引導、滑動、票券或圖片名錄，不自動複製活動規則。
5. 完成鍵盤、觸控、窄螢幕、對比與減少動態效果驗收。

可在後續專案交付以下需求，並將本文件提供給實作者：

```text
請依隨附 design.md 的 Soft Glass Design System 實作介面。

產品名稱：[填入]
目標使用者：[填入]
主要任務：[填入]
必要畫面與狀態：[填入]
技術棧與既有元件庫：[填入]
品牌與素材：[沿用色票／指定替換內容]
選用模式：[無／步驟引導／滑動單卡／票券／圖片名錄]

以移植規範作為驗收標準，現況數值作為視覺參考。
保留薄荷綠與白色底、紫色操作重點及克制的玻璃層次。
主要任務使用聚焦版面，資料密集頁面則依內容調整。
提供完整的鍵盤焦點、選取、停用、處理中、空資料、成功與錯誤狀態。
不要複製原專案的活動名稱、學號規則、題數、門檻、連結或核銷邏輯。
請實際驗證桌面、手機、長文字與 reduced-motion，不只完成靜態外觀。
```

## 12. 驗收清單

- [ ] 320、390、768、1280px 均無非預期水平捲軸、重疊、裁字或離開螢幕的操作。
- [ ] 200% 縮放、長中文標題、長英文單字及較大數字不破壞版面。
- [ ] 主要操作清楚；hover、focus、selected、disabled、loading 可辨識且不跳動。
- [ ] 主要觸控目標至少 44 × 44px，拖曳或滑動有按鈕替代，手機仍能垂直捲動。
- [ ] 鍵盤可完成流程；對話框焦點、Escape、關閉後焦點返回均正常。
- [ ] 文字、控制項與焦點對比以實際合成背景量測，不只檢查色票。
- [ ] 螢幕閱讀器能辨識欄位、選項、錯誤、進度、結果及純圖示按鈕。
- [ ] 開啟 reduced-motion 後沒有持續背景動畫、入場位移或平滑捲動。
- [ ] 不支援 backdrop filter 或低效能裝置上，仍可閱讀及完成任務。
- [ ] 真實圖片可載入、比例與替代文字正確；字體載入失敗仍可使用。
- [ ] 空結果、失敗、重試與重複提交等相關狀態都有明確處理。
- [ ] 有票券、QR 或列印需求時，另驗證實機掃碼、留白與列印結果。
- [ ] 未將個資、密碼、活動專屬資料或未授權品牌素材帶入新專案。

## 附錄：原專案對照

此附錄僅供本儲存庫追溯；移植後不需要保留這些檔案，也不以它們作為外部依賴。

- [styles.css](styles.css)：顏色、字體、表面、元件、響應式與減少動態效果。應以後段覆寫後的結果為準；前段雙欄版面、40px 主流程標題與 6px 按鈕圓角不是目前主流程規格。
- [index.html](index.html)：頁面結構、表單、進度、對話框與可存取名稱。
- [app.js](app.js)：單卡互動、草稿與確認狀態、焦點與流程切換。
- [README.md](README.md)：原活動的業務規則與部署限制；不屬於通用設計契約。

本文件主要整理參與者前台，不將獨立工作人員後台視為相同視覺規格。這是設計文件抽取，並非原網站的完整無障礙或瀏覽器相容性認證。