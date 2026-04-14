# 🍱 公司內部點餐工具 (Vibe Ordering Tool)

這是一個專為企業內部設計的「純前端」點餐系統解決方案。無需後端伺服器 (Zero-Backend)，直接整合 Google Identity Services (GSI) 進行身份驗證，並使用 Google Sheets API v4 作為資料庫，實現輕量、高效且易於維護的點餐流程。

---

## 🌟 核心特色

-   **無後端架構**：僅需 HTML5, CSS3, 與 Vanilla JavaScript，部署極其簡單（支援 GitHub Pages）。
-   **Google 身份驗證**：整合 Google OAuth 2.0，確保僅限公司內部授權名單之 Email 登入。
-   **Google Sheets 資料庫**：直接讀寫 Google 試算表，管理員可隨時透過試算表介面或網頁管理介面調整菜單。
-   **玻璃擬態介面 (Glassmorphism)**：現代化視覺設計，提供流暢的動態效果與響應式排版（支援手機操作）。
-   **管理員專區**：支援手動新增餐廳與菜單、設定今日開放清單、清空訂單，以及一鍵複製 LINE 格式統計報表。
-   **一鍵複製統計 (One-click Summary)**：快速生成 LINE 格式的訂單統計，方便團購主。

---

## ✨ 進階功能亮點 (Feature Highlights)

### 1. 憑證持久化與自動登入
不需要頻繁登入，系統會自動記住登入狀態並提供安靜的背景初始化流程，確保每次開啟網頁都能直接進入點餐畫面。

### 2. 深度客製化的餐廳管理
管理員可以透過網頁介面直接新增餐廳及其對應的數十種餐點品項，並同步更新至試算表的 `Menu` 工作表，實現完全無需改動代碼的菜單更新。

### 3. 操作草稿暫存機制
針對複雜的餐廳與菜單表單實作了「即時暫存」機制。即便在輸入中途發生頁面重新整理或斷網，之前的輸入內容也會自動恢復，保障資料不丟失。

### 4. 智慧訂單統計與整理
內建強大的訂單彙整與分類功能，能快速統計各類餐點數量，並支援一鍵複製為 LINE 專用格式。

### 5. 極致流暢的視覺體驗
採用 Glassmorphism 玻璃擬態風格，並優化了所有頁面轉場與載入動畫。

---

## 🛠️ 技術棧

-   **語言**：JavaScript (ES6+), HTML5, CSS3
-   **驗證機制**：Google Identity Services (GSI)
-   **資料儲存**：Google Sheets API v4
-   **樣式**：Vanilla CSS (Custom Modern UI)

---

## 🚀 快速上手

### 1. 準備 Google 試算表
請建立一個 Google 試算表，並包含以下標題列的工作表：
-   **Users**：`[姓名, Email, 權限]` (權限可填：管理員/一般成員)
-   **Menu**：`[餐廳名稱, 品名, 單價, 分類]`
-   **TodayConfig**：`[今日開放餐廳]`
-   **Orders**：`[訂購時間, Email, 餐廳名稱, 品名, 單價, 備註]`

### 2. 設定 Google Cloud 憑證
1.  前往 [Google Cloud Console](https://console.cloud.google.com/)。
2.  建立新專案，並啟用 **Google Sheets API**。
3.  設定 **OAuth 同意畫面** (Internal 或測試模式)。
4.  建立 **OAuth 2.0 用戶端 ID** (類型選擇：網路應用程式)。
5.  在「已授權的 JavaScript 來源」中加入您的網址（開發環境為 `http://localhost:5500`）。

### 3. 修改程式碼配置
開啟 `all.js`，修改 `CONFIG` 物件中的資訊：
```javascript
const CONFIG = {
    CLIENT_ID: '您的_CLIENT_ID',
    API_KEY: '您的_API_KEY',
    SPREADSHEET_ID: '您的_試算表_ID',
    SCOPES: '...',
};
```

---

## 📂 檔案結構

```text
├── index.html           # 主程式介面
├── all.js               # 核心邏輯 (Auth, API, UI Rendering)
├── all.css              # 視覺樣式與動畫
├── docs/                # 開發相關文件
│   ├── deployment_guide.md    # GitHub Pages 部署指南
│   ├── troubleshooting_log.md  # 問題解決紀錄
│   ├── implementation_plan.md# 專案實作計畫
│   └── add_restaurant_plan.md # 新增餐廳功能實作細節
└── README.md            # 專案說明文件
```

---

## 📝 授權說明
本專案僅供開發參考與企業內部學習使用。
更多詳細的開發細節與問題排除，請參閱 `docs/` 資料夾下的文件。
