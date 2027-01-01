# 電商運營工作台 — 活動中心 Dashboard

Next.js (App Router) + TypeScript + Tailwind CSS + Recharts + zod + date-fns。
UI 採 shadcn/ui 風格元件（`src/components/ui`），全站繁體中文，幣種 `HK$`。

## 本地啟動

```bash
npm install
npm run dev      # 開發模式 http://localhost:3000
npm run build    # 生產建置
npm run start    # 啟動生產伺服器
```

## 目錄結構

| 路徑 | 說明 |
| --- | --- |
| `src/types/dashboard.ts` | 型別：Campaign、ChannelMetric、CouponFunnel、BudgetItem、TaskItem、ABTest、AudienceSegment 等 |
| `src/lib/config.ts` | 全站常數：幣種 `CURRENCY_SYMBOL`、今日基準 `MOCK_TODAY`、渠道 `CHANNELS`、活動類型、人群、預算分類 |
| `src/lib/mock-data.ts` | Mock 數據源（固定種子，刷新結果一致） |
| `src/lib/metrics.ts` | 指標計算層：所有 KPI / 渠道 / 漏斗 / 預算 / 人群皆由 `daily_channel_stats` 聚合；內建一致性校驗 |
| `src/lib/utils.ts` | 格式化與正負號規則（`+` 翠綠↑、`-` 玫紅↓） |
| `supabase/schema.sql` | Supabase/PostgreSQL 建表、索引、觸發器、RLS 政策 |
| `src/components/dashboard/` | 各業務模組元件 |
| `src/app/page.tsx` | 頁面組裝：搜尋、時間篩選、新建/編輯活動、待辦狀態切換 |

## 切換至真實 Supabase 資料庫

1. **建立專案並建表**：在 Supabase Dashboard → SQL Editor 執行 `supabase/schema.sql`。
2. **安裝客戶端**：`npm i @supabase/supabase-js @supabase/ssr`。
3. **設定環境變數**（`.env.local`）：
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key>   # 僅伺服器端使用，勿暴露至前端
   ```
4. **匯入數據**：將 `mock-data.ts` 中的 `MOCK_CAMPAIGNS`、`MOCK_DAILY_STATS`、`MOCK_BUDGET_ITEMS`、`MOCK_TASKS`、`MOCK_AB_TESTS` 寫入對應表（欄位 camelCase → snake_case，例如 `couponsIssued` → `coupons_issued`）。
5. **替換數據來源**：在 `src/app/page.tsx` 以 Server Component / Route Handler 查詢 Supabase（例如 `daily_channel_stats` 的日期區間），組成與 `DashboardData` 相同結構後傳入；`metrics.ts` 的計算邏輯無需改動。
6. **啟用登入**：RLS 政策僅允許 `authenticated` 角色讀寫業務表，請接入 Supabase Auth 並在 middleware 中保護路由。
7. **今日基準**：將 `src/lib/config.ts` 的 `MOCK_TODAY` 改為 `new Date()` 的 ISO 日期，狀態與逾期判定即跟隨真實時間。
8. **幣種切換**：修改 `src/lib/config.ts` 的 `CURRENCY_SYMBOL`（例如 `¥`）即可全站生效。
