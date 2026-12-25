# 長照 3.0 照顧及專業服務額度試算系統

以 **React + Vite + TypeScript + Tailwind CSS + Radix UI (shadcn/ui 風格) + PWA** 全面重構的長照額度試算工具。

## 主要特色

- **俐落清爽、桌面與平板適配**：支援寬螢幕電腦雙欄工作區、平板橫向與直向（底部摘要條 + 滑出明細抽屜）。
- **點擊直接輸入本月次數**：移除原本「一週幾次」按鈕，點擊任何服務卡片即可直接輸入本月實際服務次數，並提供 `−` / `＋` 微調。
- **完整保留既有計算規則**：CMS 2–8 級額度、一般戶 / 中低收入 / 低收入部分負擔、聘僱外籍看護 30% 上限、BA15-2 / BA16-2 五五拆分、超額 100% 自費、C 碼單月拆堂與整包登錄雙模式，並相容舊版 `localStorage` 鍵名。
- **PWA 可下載／離線安裝**：支援電腦 Chrome / Edge 與 iPad / iPhone Safari 加入主畫面，離線也能開啟與試算。
- **GitHub 雲端同步（Secret Gist）+ 超簡單 3 步驟教學**：純前端免後端，每位使用者只需在自己的 GitHub 帳號產生一組 `gist` 權限通行碼，即可在電腦與平板間同步個案紀錄與自訂費率；另提供 JSON 備份檔匯出／匯入。

## 本機開發與建置

```bash
npm install
npm run dev
```

型別檢查與正式建置：

```bash
npm run typecheck
npm run build
```

## 瀏覽器自動驗收（Playwright）

```bash
npx playwright install chromium
npm run test:e2e
```
