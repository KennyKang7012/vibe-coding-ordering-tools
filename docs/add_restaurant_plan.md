# 新增餐廳與菜單管理功能

本計畫旨在管理員畫面的「管理專區」新增一個功能區塊，讓管理員可以透過網頁介面直接新增餐廳及其對應的餐點，並同步更新至 Google 試算表的 `Menu` 工作表。

## 擬定變更

### 1. 介面 (UI) 調整

#### [MODIFY] [index.html](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/vibe-coding-ordering-tools/index.html)
- 在 `#admin-view` 中新增一個 `admin-card`，標題為「新增餐廳與菜單」。
- 包含一個輸入框供填寫「餐廳名稱」。
- 包含一個容器用於顯示多個餐點輸入列（品名、單價、分類）。
- 提供「+ 新增品項」與「儲存新餐廳」按鈕。

### 2. 樣式 (CSS) 調整

#### [MODIFY] [all.css](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/all.css)
- 為「新增品項」的輸入列設計緊湊的排版。
- 增加刪除按鈕 (X) 與新增按鈕的樣式。

### 3. 邏輯 (JavaScript) 實作

#### [MODIFY] [all.js](file:///Users/kennykang/Desktop/VibeProj/2026-VibeCoding-Spring/all.js)
- **支援多列寫入**：擴充現有的 Sheet 寫入邏輯。
- **動態表單管理**：實作在畫面上新增/刪除品項列的功能。
- **儲存與同步**：
    - 點擊儲存後，將所有品項格式化為二維陣列。
    - 使用 `fetch` API 將資料一次性寫入 `Menu` 表。
    - 成功後，自動重新加載全域菜單數據並更新介面。

## 驗證計畫
1. 手動新增一間餐廳與兩個餐點。
2. 確認對應資料出現在 Google 試算表中。
3. 確認「今日配置」清單中出現該新餐廳，且勾選後「點餐介面」能正確顯示新菜單。
