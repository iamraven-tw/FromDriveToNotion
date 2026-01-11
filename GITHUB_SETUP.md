# GitHub 上傳指南

## 已準備好的檔案

✅ `.gitignore` - 已設定排除敏感檔案（如 `.clasp.json`）  
✅ `LICENSE` - MIT 授權  
✅ `.clasp.json.example` - 配置檔範例  
✅ `README.md` - 完整使用教學

## 手動上傳步驟

### 1. 初始化 Git Repository

```bash
cd c:\Users\taiwa\Documents\AIKD\GoogleAppsScript\GoogleDriveToNotion
git init
```

### 2. 加入所有檔案到暫存區

```bash
git add .
```

### 3. 確認要提交的檔案

```bash
git status
```

**應該看到的檔案：**

- ✅ Code.js
- ✅ WordExtractor.js
- ✅ appsscript.json
- ✅ README.md
- ✅ LICENSE
- ✅ .gitignore
- ✅ .claspignore
- ✅ .clasp.json.example

**不應該出現的檔案：**

- ❌ .clasp.json（已被 .gitignore 排除）

### 4. 建立第一次 Commit

```bash
git commit -m "Initial commit: GoogleDriveToNotion project"
```

### 5. 在 GitHub 建立新 Repository

1. 前往 https://github.com/new
2. 設定：
   - **Repository name**: `GoogleDriveToNotion`（或你喜歡的名稱）
   - **Public** ✅（公開）
   - **不要**勾選「Initialize with README」（已有 README.md）
3. 點擊「Create repository」

### 6. 連結本地與遠端 Repository

複製 GitHub 顯示的指令，或執行：

```bash
git remote add origin https://github.com/<你的使用者名稱>/GoogleDriveToNotion.git
git branch -M main
git push -u origin main
```

### 7. 驗證上傳成功

前往你的 GitHub Repository 頁面，應該能看到所有檔案與 README 內容。

---

## 注意事項

- ⚠️ `.clasp.json` 已被排除，使用者需自行建立（參考 `.clasp.json.example`）
- ⚠️ 確認沒有意外推送任何包含 Notion Token 或其他敏感資訊的檔案
- ✅ README.md 會自動顯示在 GitHub Repository 首頁

## 後續維護

當你有程式碼更新時：

```bash
git add .
git commit -m "描述你的修改"
git push
```
