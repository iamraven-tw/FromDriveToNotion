/**
 * GoogleDriveToNotion
 * 偵測 Google Drive 資料夾中的檔案（Word、PPT、Excel、CSV、PDF），
 * 擷取內容並傳送到 Notion Database。
 */

// ============================================
// 設定讀取
// ============================================

/**
 * 從 Script Properties 讀取設定
 * 使用者需在 Apps Script 編輯器手動設定這些值
 */
function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    notionToken: props.getProperty("NOTION_TOKEN"),
    notionDatabaseId: props.getProperty("NOTION_DATABASE_ID"),
    driveFolderId: props.getProperty("DRIVE_FOLDER_ID"),
  };
}

/**
 * 測試連線設定
 */
function testConnection() {
  Logger.log("=== 開始測試連線 ===");
  const config = getConfig();

  if (!config.notionToken) {
    Logger.log("❌ 錯誤：請先設定 NOTION_TOKEN");
    return false;
  }
  Logger.log("✅ NOTION_TOKEN 已設定");

  if (!config.notionDatabaseId) {
    Logger.log("❌ 錯誤：請先設定 NOTION_DATABASE_ID");
    return false;
  }
  Logger.log("✅ NOTION_DATABASE_ID 已設定");

  if (!config.driveFolderId) {
    Logger.log("❌ 錯誤：請先設定 DRIVE_FOLDER_ID");
    return false;
  }
  Logger.log("✅ DRIVE_FOLDER_ID 已設定");

  // 測試 Drive 資料夾存取
  try {
    const folder = DriveApp.getFolderById(config.driveFolderId);
    Logger.log("✅ Drive 資料夾可存取：" + folder.getName());
  } catch (e) {
    Logger.log("❌ 無法存取 Drive 資料夾：" + e.message);
    return false;
  }

  Logger.log("=== 測試完成，所有設定正確 ===");
  return true;
}

// ============================================
// 常數定義
// ============================================

const SUPPORTED_MIME_TYPES = {
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "Word",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "PPT",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
  "text/csv": "CSV",
  "application/pdf": "PDF",
};

const MAX_CONTENT_LENGTH = 1800;
const NOTION_API_VERSION = "2022-06-28";

// ============================================
// 檔案掃描
// ============================================

/**
 * 掃描資料夾並取得支援的檔案清單
 */
function getFilesToProcess(folderId) {
  const folder = DriveApp.getFolderById(folderId);
  const files = folder.getFiles();
  const result = [];

  while (files.hasNext()) {
    const file = files.next();
    const mimeType = file.getMimeType();

    if (SUPPORTED_MIME_TYPES[mimeType]) {
      result.push({
        id: file.getId(),
        name: file.getName(),
        mimeType: mimeType,
        fileType: SUPPORTED_MIME_TYPES[mimeType],
      });
    }
  }

  Logger.log("找到 " + result.length + " 個支援的檔案");
  return result;
}

/**
 * 取得或建立「已處理」子資料夾
 */
function getOrCreateProcessedFolder(parentFolderId) {
  const parentFolder = DriveApp.getFolderById(parentFolderId);
  const folderName = "_已處理";

  // 檢查是否已存在
  const folders = parentFolder.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }

  // 建立新資料夾
  const newFolder = parentFolder.createFolder(folderName);
  Logger.log("已建立「_已處理」資料夾：" + newFolder.getId());
  return newFolder;
}

/**
 * 將檔案移動到已處理資料夾
 */
function moveFileToProcessed(fileId, processedFolder) {
  const file = DriveApp.getFileById(fileId);
  file.moveTo(processedFolder);
  Logger.log("已移動檔案：" + file.getName());
}

// ============================================
// 檔案內容擷取
// ============================================

/**
 * 根據檔案類型擷取內容
 * @returns {Object} { content: string, isTable: boolean, tableData: array }
 */
function extractFileContent(fileInfo) {
  const { id, mimeType, fileType, name } = fileInfo;

  try {
    switch (fileType) {
      case "Word":
        return extractWordContent(id, name);
      case "PPT":
        return extractPptContent(id, name);
      case "Excel":
        return extractExcelContent(id, name);
      case "CSV":
        return extractCsvContent(id);
      case "PDF":
        return extractPdfContent(id, name);
      default:
        return { content: "", isTable: false, tableData: null };
    }
  } catch (e) {
    Logger.log("擷取檔案內容失敗 (" + name + ")：" + e.message);
    return {
      content: "無法擷取內容：" + e.message,
      isTable: false,
      tableData: null,
    };
  }
}

/**
 * 擷取 Word 檔案內容（支援表格）
 * 使用 WordExtractor.js 中的進階函式
 */
function extractWordContent(fileId, fileName) {
  // 呼叫進階模組處理 Word 內容（支援表格與混合型內容）
  return extractWordContentAdvanced(fileId, fileName);
}

/**
 * 擷取 PPT 檔案內容
 */
function extractPptContent(fileId, fileName) {
  // 轉換為 Google Slides
  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();
  const resource = {
    name: fileName + "_converted",
    mimeType: MimeType.GOOGLE_SLIDES,
  };

  const convertedFile = Drive.Files.create(resource, blob);
  const presentation = SlidesApp.openById(convertedFile.id);
  const slides = presentation.getSlides();

  let text = "";
  slides.forEach((slide, index) => {
    text += "=== 第 " + (index + 1) + " 頁 ===\n";
    const shapes = slide.getShapes();
    shapes.forEach((shape) => {
      const textRange = shape.getText();
      if (textRange) {
        text += textRange.asString() + "\n";
      }
    });
    text += "\n";
  });

  // 刪除暫存檔
  DriveApp.getFileById(convertedFile.id).setTrashed(true);

  return { content: text, isTable: false, tableData: null };
}

/**
 * 擷取 Excel 檔案內容（保留表格格式）
 */
function extractExcelContent(fileId, fileName) {
  // 轉換為 Google Sheets
  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();
  const resource = {
    name: fileName + "_converted",
    mimeType: MimeType.GOOGLE_SHEETS,
  };

  const convertedFile = Drive.Files.create(resource, blob);
  const spreadsheet = SpreadsheetApp.openById(convertedFile.id);
  const sheet = spreadsheet.getSheets()[0]; // 只取第一個工作表
  const data = sheet.getDataRange().getValues();

  // 刪除暫存檔
  DriveApp.getFileById(convertedFile.id).setTrashed(true);

  // 轉換為字串陣列（Notion Table 需要字串）
  const tableData = data.map((row) => row.map((cell) => String(cell)));

  return { content: "", isTable: true, tableData: tableData };
}

/**
 * 擷取 CSV 檔案內容（保留表格格式）
 */
function extractCsvContent(fileId) {
  const file = DriveApp.getFileById(fileId);
  const csvString = file.getBlob().getDataAsString("UTF-8");

  // 解析 CSV
  const tableData = Utilities.parseCsv(csvString);

  return { content: "", isTable: true, tableData: tableData };
}

/**
 * 擷取 PDF 檔案內容（使用 OCR）
 */
function extractPdfContent(fileId, fileName) {
  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();

  // 使用 Drive API 的 OCR 功能轉換為 Google Doc
  const resource = {
    name: fileName + "_ocr",
    mimeType: MimeType.GOOGLE_DOCS,
  };

  const convertedFile = Drive.Files.create(resource, blob);

  const doc = DocumentApp.openById(convertedFile.id);
  const text = doc.getBody().getText();

  // 刪除暫存檔
  DriveApp.getFileById(convertedFile.id).setTrashed(true);

  return { content: text, isTable: false, tableData: null };
}

// ============================================
// Notion API
// ============================================

/**
 * 將內容分割成 1800 字元的區塊
 */
function splitContent(content, maxLength = MAX_CONTENT_LENGTH) {
  if (!content || content.length === 0) {
    return [];
  }

  const chunks = [];
  for (let i = 0; i < content.length; i += maxLength) {
    chunks.push({
      type: "text",
      text: { content: content.substring(i, i + maxLength) },
    });
  }
  return chunks;
}

/**
 * 建立 Paragraph blocks（用於純文字內容）
 */
function createParagraphBlocks(content) {
  const chunks = splitContent(content);
  if (chunks.length === 0) {
    return [];
  }

  return [
    {
      object: "block",
      type: "paragraph",
      paragraph: {
        rich_text: chunks,
      },
    },
  ];
}

/**
 * 建立 Table block（用於 Excel/CSV）
 */
function createTableBlock(tableData) {
  if (!tableData || tableData.length === 0) {
    return [];
  }

  const colCount = tableData[0].length;

  // Notion API 每次最多 100 個 children，表格 row 超過時需分批
  const maxRowsPerRequest = 99; // 保留一些空間
  const rows = tableData.slice(0, maxRowsPerRequest);

  const tableRows = rows.map((row) => ({
    type: "table_row",
    table_row: {
      cells: row.map((cell) => [
        {
          type: "text",
          text: { content: String(cell).substring(0, MAX_CONTENT_LENGTH) },
        },
      ]),
    },
  }));

  return [
    {
      object: "block",
      type: "table",
      table: {
        table_width: colCount,
        has_column_header: true,
        children: tableRows,
      },
    },
  ];
}

/**
 * 建立 Notion 頁面
 */
function createNotionPage(config, fileInfo, extractedContent) {
  const url = "https://api.notion.com/v1/pages";

  // 根據內容類型建立 children blocks
  let children;
  if (extractedContent.blocks) {
    // 混合型內容（來自 Word 進階處理）
    children = extractedContent.blocks;
  } else if (extractedContent.isTable) {
    children = createTableBlock(extractedContent.tableData);
  } else {
    children = createParagraphBlocks(extractedContent.content);
  }

  const payload = {
    parent: { database_id: config.notionDatabaseId },
    properties: {
      Name: {
        title: [
          {
            text: { content: fileInfo.name },
          },
        ],
      },
      FileType: {
        select: { name: fileInfo.fileType },
      },
      DriveFileId: {
        rich_text: [
          {
            text: { content: fileInfo.id },
          },
        ],
      },
      ProcessedAt: {
        date: { start: new Date().toISOString() },
      },
    },
    children: children,
  };

  const options = {
    method: "post",
    headers: {
      Authorization: "Bearer " + config.notionToken,
      "Content-Type": "application/json",
      "Notion-Version": NOTION_API_VERSION,
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  const response = UrlFetchApp.fetch(url, options);
  const responseCode = response.getResponseCode();
  const responseBody = JSON.parse(response.getContentText());

  if (responseCode !== 200) {
    throw new Error(
      "Notion API 錯誤 (" + responseCode + "): " + JSON.stringify(responseBody)
    );
  }

  return responseBody;
}

// ============================================
// 主程式
// ============================================

/**
 * 主要執行函式
 */
function main() {
  Logger.log("=== GoogleDriveToNotion 開始執行 ===");

  // 讀取設定
  const config = getConfig();

  if (
    !config.notionToken ||
    !config.notionDatabaseId ||
    !config.driveFolderId
  ) {
    Logger.log("❌ 設定不完整，請先執行 testConnection() 確認設定");
    return;
  }

  // 取得要處理的檔案
  const files = getFilesToProcess(config.driveFolderId);

  if (files.length === 0) {
    Logger.log("資料夾中沒有支援的檔案");
    return;
  }

  // 取得或建立已處理資料夾
  const processedFolder = getOrCreateProcessedFolder(config.driveFolderId);

  // 處理每個檔案
  let successCount = 0;
  let errorCount = 0;

  files.forEach((fileInfo) => {
    Logger.log("處理中：" + fileInfo.name + " (" + fileInfo.fileType + ")");

    try {
      // 擷取內容
      const extractedContent = extractFileContent(fileInfo);

      // 建立 Notion 頁面
      const result = createNotionPage(config, fileInfo, extractedContent);
      Logger.log("✅ 成功建立 Notion 頁面：" + result.id);

      // 移動檔案到已處理資料夾
      moveFileToProcessed(fileInfo.id, processedFolder);
      successCount++;
    } catch (e) {
      Logger.log("❌ 處理失敗：" + e.message);
      errorCount++;
    }
  });

  Logger.log("=== 執行完成 ===");
  Logger.log("成功：" + successCount + " 個，失敗：" + errorCount + " 個");
}
