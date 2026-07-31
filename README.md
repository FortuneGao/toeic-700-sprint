# TOEIC 700 Sprint

一個為繁體中文學習者設計的 180 天 TOEIC Listening & Reading 自學網站，目標是建立前進 700 分所需的字彙、文法、聽力、閱讀與考場節奏。

## 功能

- 180 天每日學習路線與四階段里程碑
- 3,000 個核心與職場高頻字、繁體中文解釋、音標、學習例句與瀏覽器英語發音
- Part 1–7 原創分類練習、即時答案與中文解析
- 10 個高報酬文法判斷框架
- 20 題／25 分鐘隨機縮時模考
- 每日完成紀錄、收藏單字與本機進度保存
- RWD 手機版與鍵盤友善介面

## 啟動

需要 Node.js 22.13 或以上版本。

```bash
npm ci
npm run dev
```

正式建置：

```bash
npm run build
```

## 獨立 Cloudflare Worker 網站

本專案部署為獨立 Worker `toeic-700-sprint`，與 BPM Portal 的 `bpm-portal` Worker 及 `bpm-portal-db` D1 資料庫完全分離。TOEIC 網站目前只使用瀏覽器本機儲存學習進度，不連接 BPM 的資料或路由。

已登入 Wrangler 後可單獨發布：

```bash
npm run deploy:cloudflare
```

```mermaid
flowchart LR
  Browser["Learner browser"] --> TOEIC["toeic-700-sprint Worker"]
  TOEIC --> Assets["TOEIC static assets"]
  Browser --> LocalStorage["Local learning progress"]
  BPM["bpm-portal Worker"] --> D1["bpm-portal-db"]
```

## 資料與版權

題型、題數與時間依據 [ETS 2025 TOEIC Listening & Reading Examinee Handbook](https://www.ets.org/content/dam/ets-org/pdfs/toeic/toeic-listening-reading-test-examinee-handbook.pdf) 整理。網站內練習題、例句與解析為原創學習內容，不含未授權之正式試題。

TOEIC 為 Educational Testing Service（ETS）的註冊商標；本專案與 ETS 無隸屬或背書關係。
