# GoogleDriveToNotion 使用教學

## 專案簡介

GoogleDriveToNotion 是一個 Google Apps Script 專案，能夠自動監控 Google Drive 資料夾中的檔案，擷取內容並傳送到 Notion Database。

## 功能特色

- ✅ **支援多種檔案格式**：Word (`.docx`)、PowerPoint (`.pptx`)、Excel (`.xlsx`)、CSV (`.csv`)、PDF
- ✅ **自動內容擷取**：自動轉換檔案並擷取文字與表格內容
- ✅ **表格保留支援**：Word/Excel/CSV 檔案中的表格會保留格式傳送到 Notion
- ✅ **自動檔案管理**：處理完成的檔案會自動移至「\_已處理」子資料夾
- ✅ **完整錯誤處理**：提供測試函式驗證設定是否正確

## 前置需求

1. **Google 帳號**（具備 Google Drive 存取權限）
2. **Notion 帳號**與 Integration Token
3. **Notion Database**（需包含以下欄位）：
   - `Name` (Title 類型)
   - `FileType` (Select 類型)
   - `DriveFileId` (Text 類型)
   - `ProcessedAt` (Date 類型)

---

## 安裝步驟

### 步驟 1：建立 Notion Integration

1. 前往 [Notion Integrations](https://www.notion.so/my-integrations)
2. 點擊「+ New integration」
3. 設定：
   - **Name**：任意名稱（例如：GoogleDriveSync）
   - **Associated workspace**：選擇你的工作區
   - **Capabilities**：勾選「Read content」和「Insert content」
4. 點擊「Submit」並複製 **Internal Integration Token**（稍後會用到）

### 步驟 2：建立 Notion Database

1. 在 Notion 中建立新的 Database（Table 或 Full page 皆可）
2. 新增以下欄位：

   | 欄位名稱      | 類型   | 說明                               |
   | ------------- | ------ | ---------------------------------- |
   | `Name`        | Title  | 檔案名稱                           |
   | `FileType`    | Select | 檔案類型（Word/PPT/Excel/CSV/PDF） |
   | `DriveFileId` | Text   | Drive 檔案 ID                      |
   | `ProcessedAt` | Date   | 處理時間                           |

3. 點擊 Database 右上角的「⋯」→「Add connections」→ 選擇剛才建立的 Integration
4. 複製 Database ID：
   - 開啟 Database 的完整頁面
   - 從網址列取得 ID，例如：`https://www.notion.so/12345678abcd?v=...` 中的 `12345678abcd`

### 步驟 3：取得 Google Drive 資料夾 ID

1. 在 Google Drive 中建立一個資料夾（或使用現有資料夾）
2. 開啟該資料夾，從網址列取得資料夾 ID：
   - 例如：`https://drive.google.com/drive/folders/1a2b3c4d5e6f` 中的 `1a2b3c4d5e6f`

### 步驟 4：部署 Apps Script 專案

#### 方式 A：使用 CLASP（開發者）

```bash
# 1. 安裝 CLASP
npm install -g @google/clasp

# 2. 登入 Google 帳號
clasp login

# 3. Clone 或建立專案
clasp clone <SCRIPT_ID>
# 或
clasp create --type standalone --title "GoogleDriveToNotion"

# 4. 推送程式碼
clasp push
```

#### 方式 B：手動複製貼上（一般使用者）

1. 前往 [Google Apps Script](https://script.google.com/)
2. 點擊「新專案」
3. 複製以下檔案內容並貼上：
   - `Code.js`
   - `WordExtractor.js`
4. 點擊「專案設定」→「顯示 appsscript.json」
5. 複製 `appsscript.json` 的內容並貼上

---

## 設定方式

### 1. 設定必要參數

在 Apps Script 編輯器中：

1. 點擊左側的「專案設定」（⚙️ 圖示）
2. 向下捲動至「指令碼屬性」區塊
3. 點擊「新增指令碼屬性」，依序新增以下三個屬性：

   | 屬性名稱             | 值                | 說明                     |
   | -------------------- | ----------------- | ------------------------ |
   | `NOTION_TOKEN`       | `secret_xxxxx...` | Notion Integration Token |
   | `NOTION_DATABASE_ID` | `12345678abcd`    | Notion Database ID       |
   | `DRIVE_FOLDER_ID`    | `1a2b3c4d5e6f`    | Google Drive 資料夾 ID   |

### 2. 啟用 Google Drive API

1. 在 Apps Script 編輯器左側點擊「服務」（+ 圖示）
2. 找到「Drive API」並點擊「新增」
3. 設定識別碼為 `Drive`，版本選擇 `v3`

### 3. 測試設定

在編輯器中執行 `testConnection()` 函式：

1. 選擇函式：`testConnection`
2. 點擊「執行」
3. 查看執行紀錄（Ctrl/Cmd + Enter）

正確的輸出應該顯示：

```
=== 開始測試連線 ===
✅ NOTION_TOKEN 已設定
✅ NOTION_DATABASE_ID 已設定
✅ DRIVE_FOLDER_ID 已設定
✅ Drive 資料夾可存取：<資料夾名稱>
=== 測試完成，所有設定正確 ===
```

---

## 使用方法

### 手動執行

1. 將檔案上傳到設定的 Google Drive 資料夾
2. 在 Apps Script 編輯器中選擇 `main` 函式並執行
3. 查看執行紀錄確認處理狀態
4. 前往 Notion Database 確認資料已同步

### 自動執行（定時觸發條件）

1. 點擊左側「觸發條件」（⏰ 圖示）
2. 點擊「新增觸發條件」
3. 設定：
   - **選擇您要執行的函式**：`main`
   - **選擇活動來源**：`時間驅動`
   - **選擇時間型觸發條件類型**：例如「小時計時器」
   - **選擇小時間隔**：例如「每小時」
4. 點擊「儲存」

---

## 支援的檔案類型與處理方式

| 檔案類型       | 副檔名  | 擷取內容         | Notion 呈現             |
| -------------- | ------- | ---------------- | ----------------------- |
| **Word**       | `.docx` | 文字、表格、清單 | 段落 + 表格（保留結構） |
| **PowerPoint** | `.pptx` | 投影片文字內容   | 分頁段落                |
| **Excel**      | `.xlsx` | 第一個工作表     | 表格（保留結構）        |
| **CSV**        | `.csv`  | 完整內容         | 表格                    |
| **PDF**        | `.pdf`  | OCR 文字識別     | 段落                    |

---

## 常見問題

### Q1：為什麼執行後沒有在 Notion 看到資料？

**可能原因：**

- Integration 沒有連接到 Database → 檢查 Database 的 Connections
- Database ID 錯誤 → 重新複製 Database ID
- 欄位名稱不符 → 確認 Database 包含 `Name`、`FileType`、`DriveFileId`、`ProcessedAt`

### Q2：PDF 檔案擷取的內容不完整？

PDF 使用 Google Drive 的 OCR 功能，辨識品質取決於 PDF 品質。建議使用文字型 PDF 而非掃描圖片。

### Q3：檔案會保留在原資料夾嗎？

不會。處理完成的檔案會自動移至「\_已處理」子資料夾。

### Q4：可以一次處理多少檔案？

建議單次不超過 20 個檔案，避免超過 Apps Script 執行時間限制（6 分鐘）。

### Q5：如何查看執行錯誤？

點擊「執行作業」（左側圖示）查看歷史紀錄與錯誤訊息。

---

## 注意事項

- ⚠️ **Notion API 限制**：表格最多 100 列，超過部分會被截斷
- ⚠️ **內容長度限制**：單個儲存格/段落最多 1800 字元
- ⚠️ **Drive API 配額**：大量檔案轉換可能觸及每日配額限制
- ⚠️ **權限要求**：首次執行需授權 Drive、Docs、Sheets、Slides 存取權限

---

## 授權

MIT License

## 支援

如有問題或建議，請開 Issue 或 Pull Request。
