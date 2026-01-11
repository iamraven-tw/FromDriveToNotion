/**
 * WordExtractor.js
 * 處理 Word 檔案內容擷取，支援混合型內容（文字 + 表格）
 */

const MAX_CELL_LENGTH = 1800;

/**
 * 進階 Word 內容擷取（支援表格）
 * @param {string} fileId - Drive 檔案 ID
 * @param {string} fileName - 檔案名稱
 * @returns {Object} { blocks: Array } - Notion Blocks 陣列
 */
function extractWordContentAdvanced(fileId, fileName) {
  // 轉換為 Google Doc
  const file = DriveApp.getFileById(fileId);
  const blob = file.getBlob();
  const resource = {
    name: fileName + "_converted",
    mimeType: MimeType.GOOGLE_DOCS,
  };

  const convertedFile = Drive.Files.create(resource, blob);
  const doc = DocumentApp.openById(convertedFile.id);
  const body = doc.getBody();

  // 解析 Document Body
  const blocks = parseDocumentBody_(body);

  // 刪除暫存檔
  DriveApp.getFileById(convertedFile.id).setTrashed(true);

  return { blocks: blocks };
}

/**
 * 解析 Document Body，回傳 Notion Blocks 陣列
 * @param {GoogleAppsScript.Document.Body} body
 * @returns {Array} Notion Blocks
 */
function parseDocumentBody_(body) {
  const blocks = [];
  const numChildren = body.getNumChildren();

  for (let i = 0; i < numChildren; i++) {
    const child = body.getChild(i);
    const childType = child.getType();

    if (childType === DocumentApp.ElementType.TABLE) {
      const tableBlock = parseTable_(child.asTable());
      if (tableBlock) {
        blocks.push(tableBlock);
      }
    } else if (childType === DocumentApp.ElementType.PARAGRAPH) {
      const paragraphBlock = parseParagraph_(child.asParagraph());
      if (paragraphBlock) {
        blocks.push(paragraphBlock);
      }
    } else if (childType === DocumentApp.ElementType.LIST_ITEM) {
      const listBlock = parseListItem_(child.asListItem());
      if (listBlock) {
        blocks.push(listBlock);
      }
    }
    // 其他類型暫時忽略
  }

  // 若沒有任何 block，回傳空段落避免 Notion API 錯誤
  if (blocks.length === 0) {
    blocks.push({
      object: "block",
      type: "paragraph",
      paragraph: {
        rich_text: [{ type: "text", text: { content: "(無內容)" } }],
      },
    });
  }

  return blocks;
}

/**
 * 解析表格元素
 * @param {GoogleAppsScript.Document.Table} table
 * @returns {Object|null} Notion Table Block
 */
function parseTable_(table) {
  const numRows = table.getNumRows();
  if (numRows === 0) return null;

  const numCols = table.getRow(0).getNumCells();
  const tableRows = [];

  // Notion API 限制：最多 100 個 children
  const maxRows = Math.min(numRows, 99);

  for (let r = 0; r < maxRows; r++) {
    const row = table.getRow(r);
    const cells = [];

    for (let c = 0; c < numCols; c++) {
      const cell = row.getCell(c);
      const cellText = cell.getText().substring(0, MAX_CELL_LENGTH);
      cells.push([
        {
          type: "text",
          text: { content: cellText },
        },
      ]);
    }

    tableRows.push({
      type: "table_row",
      table_row: { cells: cells },
    });
  }

  return {
    object: "block",
    type: "table",
    table: {
      table_width: numCols,
      has_column_header: true,
      children: tableRows,
    },
  };
}

/**
 * 解析段落元素
 * @param {GoogleAppsScript.Document.Paragraph} paragraph
 * @returns {Object|null} Notion Paragraph Block
 */
function parseParagraph_(paragraph) {
  const text = paragraph.getText().trim();
  if (!text) return null; // 跳過空段落

  // 分割長文字
  const chunks = splitTextToChunks_(text, MAX_CELL_LENGTH);

  return {
    object: "block",
    type: "paragraph",
    paragraph: {
      rich_text: chunks,
    },
  };
}

/**
 * 解析清單項目
 * @param {GoogleAppsScript.Document.ListItem} listItem
 * @returns {Object|null} Notion Bulleted List Item Block
 */
function parseListItem_(listItem) {
  const text = listItem.getText().trim();
  if (!text) return null;

  const chunks = splitTextToChunks_(text, MAX_CELL_LENGTH);

  return {
    object: "block",
    type: "bulleted_list_item",
    bulleted_list_item: {
      rich_text: chunks,
    },
  };
}

/**
 * 將文字分割成符合長度限制的區塊
 * @param {string} text
 * @param {number} maxLength
 * @returns {Array} rich_text 陣列
 */
function splitTextToChunks_(text, maxLength) {
  const chunks = [];
  for (let i = 0; i < text.length; i += maxLength) {
    chunks.push({
      type: "text",
      text: { content: text.substring(i, i + maxLength) },
    });
  }
  return chunks;
}
