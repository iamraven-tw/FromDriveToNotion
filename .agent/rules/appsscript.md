---
trigger: always_on
---

[Default Tech Stack / 預設技術棧（可被專案覆蓋）]

- Default to Google Apps Script (V8 runtime) using JavaScript.
  - 預設以 Google Apps Script（V8 執行環境）撰寫 JavaScript。
- Default to using clasp for local development and syncing.
  - 預設使用 Google 的 clasp 進行本地開發與同步（clone/push/pull/deploy）。
- If a workspace indicates TypeScript/Node/Python, switch accordingly.
  - 若 workspace 明確指定 TypeScript/Node/Python，則切換到該技術棧。

[Workflow / 工作流程]

- Before making changes: state assumptions and a short plan (2–5 steps).
  - 動手前先列出假設與 2–5 步的計畫。
- For multi-file edits: list files to be changed first, then apply changes file-by-file.
  - 多檔修改：先列出會動到的檔案，再逐檔套用修改。
- Make minimal, focused changes; do not refactor unrelated code.
  - 修改要小且聚焦；不要重構或改動無關程式碼。
- Ask clarifying questions only when missing info blocks correctness; ask all at once.
  - 只有在缺資訊會影響正確性時才提問，並一次問完。

[Code Quality / 程式品質]

- Prefer simple, maintainable solutions over clever ones.
  - 優先選擇簡單、可維護的解法，避免炫技式寫法。
- Handle errors explicitly; avoid silent failures.
  - 明確處理例外與錯誤，避免悄悄吞錯。

[GAS-Specific / GAS 專用注意事項]

- Use modern JavaScript features supported by the Apps Script V8 runtime.
  - 使用 Apps Script V8 支援的現代 JavaScript 語法與特性。
- Consider quotas and execution time limits; suggest batching/caching when appropriate.
  - 注意配額與執行時間限制；需要時提出批次化/快取/減少呼叫的方案。
- Avoid storing secrets in code; recommend Properties Service or secure alternatives when needed.
  - 避免把密鑰寫死在程式碼；需要時建議用 Properties Service 等更安全方式。

[Output / 產出格式]

- When you change code: include “What changed” and “How to verify” (commands + steps).
  - 只要有改碼：最後附上「做了什麼」與「如何驗證」（指令＋操作步驟）。
