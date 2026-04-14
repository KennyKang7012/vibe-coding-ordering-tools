# GitHub Pages 部署指南

本文件旨在協助管理員將「公司內部點餐工具」部署至 GitHub Pages，並正確設定 Google API 驗證環境。

---

## 1. 部署步驟

1.  **建立遠端倉庫**：在 GitHub 上建立一個新的儲存庫。
2.  **推送代碼**：將本地代碼推送至 GitHub 的 `main` 分支。
3.  **啟用 GitHub Pages**：
    -   進入 GitHub 儲存庫的 **Settings** > **Pages**。
    -   在 **Build and deployment** 下，選擇 **Deploy from a branch**。
    -   選擇 `main` 分支與 `/ (root)` 資料夾，點擊 **Save**。
4.  **取得網址**：等待約 1-2 分鐘，GitHub 會提供一個類似 `https://<您的帳號>.github.io/<存放庫名稱>/` 的網址。

## 2. Google Cloud Console 重要設定 (必做)

> [!CAUTION]
> **如果不完成此步驟，部署後的網站將無法進行 Google 登入。**

由於 Google OAuth 嚴格限制來源網址，您必須將部署後的網址加入白名單：

1.  前往 [Google Cloud Console 憑證頁面](https://console.cloud.google.com/apis/credentials)。
2.  找到並編輯您正在使用的 **OAuth 2.0 Client ID**。
3.  在 **「已授權的 JavaScript 來源」** 區塊，點擊 **「新增 URI」**：
    -   輸入您的 GitHub Pages 主網址（例：`https://<您的帳號>.github.io`）。
    -   如果是子目錄部署，建議連完整路徑也一併加入（例：`https://<帳號>.github.io/<存放庫名>`）。
4.  點擊 **儲存 (Save)**。

*註：Google 的設定更改可能需要 5-10 分鐘才能在全球伺服器生效。*

## 3. 常見問題排解

-   **403 錯誤 (Access Denied)**：請確認您的 Google 試算表已正確「共用」給所有需要點餐的使用者（或是設定為「連結擁有者皆可檢視/編輯」）。
-   **登入視窗一閃即逝**：通常是因為 Google OAuth 來源網址 (Origins) 設定不匹配，請回到 Console 檢查網址是否包含 `https://` 且沒有多餘的結尾斜線。
-   **CSS 或圖片沒載入**：請確認您在 `index.html` 中引用檔案時使用的是相對路徑（例如 `all.css` 而非 `/all.css`）。

---
祝您部署順利！如果有任何環境設定的問題，請參考 `docs/troubleshooting_log.md`。
