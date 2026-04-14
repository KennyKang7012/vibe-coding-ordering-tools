# 公司內部點餐工具開發計畫

本計畫旨在建立一個純前端（HTML/CSS/JS）的點餐系統，透過 Google Sheets API 進行資料存取，並使用 Google Identity Services 進行身份驗證。

## 使用者審核需求

> [!IMPORTANT]
> 1. 請確認您已在 [Google Cloud Console](https://console.cloud.google.com/) 建立專案，並取得了 **Client ID** 與 **API Key**。
> 2. 需啟用 **Google Sheets API**。
> 3. Google 試算表需設定為「與特定人員共享」或「擁有連結的人可編輯」（取決於安全性需求，建議與公司成員共享）。
> 4. **本專案不使用後端密鑰**，因此 Client ID 與 API Key 會洩漏在前端代碼中。請確保透過 Google Console 的 "Domain Verification" 與 "API Restrictions" 來限制來源網址與 API 用途，以保障安全。

## 擬議變更

### 核心功能開發

#### [NEW] [index.html](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/vibe-coding-ordering-tools/index.html)
- 導入 Google Identity Services (GSI) 庫。
- 導入 Google API Client Library (gapi)。
- 建立基本的 SPA 結構：
  - 登入畫面。
  - Loading 狀態。
  - 主選單（根據權限顯示不同區塊）。
  - 點餐列表區塊。
  - 管理員設定區塊。
  - 訂單確認區塊。

#### [NEW] [all.css](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/vibe-coding-ordering-tools/all.css)
- 使用 CSS Variables 定義現代配色（深色/淺色適配或精選色調）。
- 採用 Glassmorphism（玻璃擬態）風格或乾淨的 Material Design。
- 響應式佈局：確保在 iPhone/Android 上有優秀的點餐體驗。
- 動態效果：Hover、微縮放、Loading 動畫。

#### [NEW] [all.js](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/vibe-coding-ordering-tools/all.js)
- **Init 邏輯**：初始化 GSI 與 gapi。
- **Auth 邏輯**：處理 Google 登入、取得 Token、儲存使用者資訊。
- **Data 邏輯**：
  - `fetchSheetData(range)`: 封裝讀取試算表的邏輯。
  - `appendOrder(data)`: 封裝寫入點餐邏輯。
  - `updateTodayConfig(restaurants)`: 更新今日開放餐廳。
  - `clearOrders()`: 管理員清空今日點餐。
- **UI 邏輯**：
  - `renderMenu()`: 根據 `TodayConfig` 與 `Menu` 生成點餐卡片。
  - `renderAdminZone()`: 渲染餐廳勾選清單與清空按鈕。
  - `renderConfirmation()`: 生成訂單彙整文字供複製。

## 試算表欄位對應
- **Users**: A:姓名, B:Email, C:權限
- **Menu**: A:餐廳名稱, B:品名, C:單價, D:分類
- **TodayConfig**: A:今日開放餐廳
- **Orders**: A:點餐時間, B:訂購人 Email, C:餐廳名稱, D:餐點內容, E:金額, F:備註

## 開放問題

> [!QUESTION]
> 您是否已經準備好了試算表的 **Spreadsheet ID**？這將會是網址列中 `/d/` 之後的那串字元。如果您還沒有，我可以先預留變數位置供您填入。

## 驗證計畫

### 自動化測試 (模擬測試)
- 我將使用 Browser 工具模擬登入後的流程（假設已有 Token）。
- 檢查各個區塊的顯示邏輯是否符合權限設定。

### 手動驗證項目
- 確認「清空點餐」按鈕是否會彈出確認視窗。
- 確認「一鍵複製」是否能正確格式化當日訂單。
- 在手機模式下檢查導覽與按鈕點擊感。
