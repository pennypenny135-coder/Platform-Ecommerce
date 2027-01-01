/**
 * Mock 數據源（MVP 階段使用）
 * ------------------------------------------------------------
 * 所有頁面數據都來自 `mockDashboardData`，並由 `src/lib/metrics.ts` 統一計算。
 * 這份數據使用固定種子（seeded PRNG）產生，刷新頁面結果完全一致。
 *
 * 切換至 Supabase：見 supabase/schema.sql 與 README 說明，
 * 只需以查詢結果替換 `mockDashboardData` 的來源，其餘計算邏輯不變。
 * ------------------------------------------------------------
 */
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { BUDGET_CATEGORIES, CHANNELS, MOCK_TODAY, SEGMENTS } from "@/lib/config";
import type {
  ABTest,
  BudgetCategory,
  BudgetItem,
  Campaign,
  CampaignType,
  DailyChannelStat,
  DashboardData,
  SegmentKey,
  TaskItem,
} from "@/types/dashboard";

/* ---------------- 固定種子亂數 ---------------- */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20270615);
const between = (min: number, max: number) => min + (max - min) * rand();
const jitter = (base: number, pct: number) => base * (1 + (rand() * 2 - 1) * pct);

const ALL_CHANNELS = CHANNELS.map((c) => c.key);

/* ---------------- 活動主檔 ---------------- */
export const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: "cmp-lunar-2027",
    name: "農曆新春大促",
    type: "promo",
    startDate: "2027-01-25",
    endDate: "2027-02-10",
    expectedGmv: 2800000,
    channels: ALL_CHANNELS,
    owner: "陳美玲",
    description: "全渠道新春年貨節，主打滿減與限量禮盒。",
  },
  {
    id: "cmp-valentine",
    name: "情人節限定禮遇",
    type: "theme",
    startDate: "2027-02-12",
    endDate: "2027-02-14",
    expectedGmv: 600000,
    channels: ["shopify", "hktvmall", "meta", "shopee"],
    owner: "林子晴",
    description: "雙人套裝與禮盒包裝升級。",
  },
  {
    id: "cmp-spring-launch",
    name: "春季新品上市",
    type: "theme",
    startDate: "2027-03-15",
    endDate: "2027-04-15",
    expectedGmv: 1200000,
    channels: ["shopify", "meta", "google", "shopee"],
    owner: "張嘉豪",
    description: "春季新品首發與試用裝派送。",
  },
  {
    id: "cmp-mothers-day",
    name: "母親節送禮季",
    type: "theme",
    startDate: "2027-05-01",
    endDate: "2027-05-10",
    expectedGmv: 1000000,
    channels: ALL_CHANNELS,
    owner: "王曉彤",
    description: "母親節禮盒預售與專屬刻字服務。",
  },
  {
    id: "cmp-618",
    name: "618 年中大促",
    type: "promo",
    startDate: "2027-06-01",
    endDate: "2027-06-20",
    expectedGmv: 4500000,
    channels: ALL_CHANNELS,
    owner: "陳美玲",
    description: "年中最大檔期，跨平台同步價與階梯券。",
  },
  {
    id: "cmp-member-day",
    name: "6 月會員日",
    type: "daily",
    startDate: "2027-06-08",
    endDate: "2027-06-09",
    expectedGmv: 350000,
    channels: ["shopify", "hktvmall", "other"],
    owner: "王曉彤",
    description: "會員專享積分加倍與生日禮包。",
  },
  {
    id: "cmp-weekend-flash",
    name: "週末限時折扣",
    type: "daily",
    startDate: "2027-06-12",
    endDate: "2027-06-18",
    expectedGmv: 520000,
    channels: ["shopee", "meta", "google", "other"],
    owner: "張嘉豪",
    description: "每週末限時 4 小時閃購。",
  },
  {
    id: "cmp-new-customer",
    name: "新客首單立減",
    type: "daily",
    startDate: "2027-01-01",
    endDate: "2027-12-31",
    expectedGmv: 2400000,
    channels: ALL_CHANNELS,
    owner: "林子晴",
    description: "常駐拉新活動，首單即享折扣券。",
  },
  {
    id: "cmp-summer-clearance",
    name: "夏日清貨季",
    type: "promo",
    startDate: "2027-06-21",
    endDate: "2027-07-31",
    expectedGmv: 3000000,
    channels: ALL_CHANNELS,
    owner: "陳美玲",
    description: "過季商品清貨，最高 7 折。",
  },
  {
    id: "cmp-back-to-school",
    name: "開學季",
    type: "theme",
    startDate: "2027-08-15",
    endDate: "2027-09-10",
    expectedGmv: 1800000,
    channels: ["shopify", "hktvmall", "meta", "google", "shopee"],
    owner: "李志豪",
    description: "文具與學生用品專題。",
  },
];

/* ---------------- 每日渠道統計（底層事實數據） ---------------- */
const DATA_START = "2026-12-20";
const BASE_ORDERS_PER_DAY = 520;
const CHANNEL_WEIGHT: Record<string, number> = {
  shopify: 0.24,
  hktvmall: 0.2,
  meta: 0.17,
  google: 0.12,
  shopee: 0.19,
  other: 0.08,
};
const CHANNEL_ROI: Record<string, number> = {
  shopify: 4.3,
  hktvmall: 3.7,
  meta: 3.1,
  google: 3.4,
  shopee: 4.0,
  other: 2.6,
};
const CAMPAIGN_INTENSITY: Record<CampaignType, number> = { promo: 1.6, theme: 1.25, daily: 0.9 };
const SEGMENT_BASE_SHARE = [0.27, 0.24, 0.19, 0.2, 0.1];
const SPEND_SPLIT = [0.58, 0.24, 0.1, 0.08];

function makeRow(
  statDate: string,
  channel: string,
  campaignId: string | null,
  orderTarget: number,
): DailyChannelStat {
  const orders = Math.max(1, Math.round(orderTarget));
  // 漏斗鏈：發放 ≥ 觸達 ≥ 領取 ≥ 使用 ≥ 帶動成交（保證單調遞減）
  const used = Math.round(orders / between(0.86, 0.94));
  const claimed = Math.round(used / between(0.5, 0.6));
  const reached = Math.round(claimed / between(0.46, 0.56));
  const issued = Math.round(reached / between(0.74, 0.86));
  const participants = Math.max(claimed, Math.round(reached * between(0.6, 0.72)));
  const impressions = Math.round(participants / between(0.018, 0.03));
  const gmv = Math.round(orders * between(330, 420));

  // 花費 = 成交額 / ROI，並拆分為四類費用
  const totalSpend = Math.round(gmv / (CHANNEL_ROI[channel] ?? 3) / jitter(1, 0.08));
  const rawSplit = SPEND_SPLIT.map((v) => v * jitter(1, 0.06));
  const splitSum = rawSplit.reduce((a, b) => a + b, 0);
  const adSpend = Math.round((totalSpend * rawSplit[0]) / splitSum);
  const subsidyCost = Math.round((totalSpend * rawSplit[1]) / splitSum);
  const contentCost = Math.round((totalSpend * rawSplit[2]) / splitSum);
  const otherCost = totalSpend - adSpend - subsidyCost - contentCost;

  // 人群分層：四群四捨五入，沉睡群為餘數，確保加總 = 參與人數
  const rawSeg = SEGMENT_BASE_SHARE.map((v) => v * jitter(1, 0.1));
  const segSum = rawSeg.reduce((a, b) => a + b, 0);
  const segKeys: SegmentKey[] = SEGMENTS.map((s) => s.key);
  const segments = {} as Record<SegmentKey, number>;
  let assigned = 0;
  segKeys.forEach((key, idx) => {
    if (idx === segKeys.length - 1) {
      segments[key] = participants - assigned;
    } else {
      const count = Math.round((participants * rawSeg[idx]) / segSum);
      segments[key] = count;
      assigned += count;
    }
  });

  return {
    statDate,
    channel,
    campaignId,
    impressions,
    participants,
    couponsIssued: issued,
    couponsReached: reached,
    couponsClaimed: claimed,
    couponsUsed: used,
    orders,
    gmv,
    adSpend,
    subsidyCost,
    contentCost,
    otherCost,
    segments,
  };
}

function buildDailyStats(campaigns: Campaign[]): DailyChannelStat[] {
  const rows: DailyChannelStat[] = [];
  const start = parseISO(DATA_START);
  const days = differenceInCalendarDays(parseISO(MOCK_TODAY), start);

  for (let i = 0; i <= days; i++) {
    const date = format(addDays(start, i), "yyyy-MM-dd");
    const dow = parseISO(date).getDay();
    const dayFactor = (dow === 0 || dow === 6 ? 1.22 : 1) * (1 + 0.0025 * i);

    for (const ch of CHANNELS) {
      const weight = CHANNEL_WEIGHT[ch.key] ?? 0.1;
      // 自然流量（無活動歸因）
      rows.push(makeRow(date, ch.key, null, BASE_ORDERS_PER_DAY * weight * dayFactor * jitter(1, 0.08)));

      // 活動歸因流量
      for (const c of campaigns) {
        if (c.channels.includes(ch.key) && date >= c.startDate && date <= c.endDate) {
          rows.push(
            makeRow(
              date,
              ch.key,
              c.id,
              BASE_ORDERS_PER_DAY * weight * CAMPAIGN_INTENSITY[c.type] * dayFactor * jitter(1, 0.1),
            ),
          );
        }
      }
    }
  }
  return rows;
}

export const MOCK_DAILY_STATS: DailyChannelStat[] = buildDailyStats(MOCK_CAMPAIGNS);

/* ---------------- 預算（每月每分類額度，依實際花費反推） ---------------- */
function costOf(row: DailyChannelStat, category: BudgetCategory): number {
  switch (category) {
    case "ad":
      return row.adSpend;
    case "subsidy":
      return row.subsidyCost;
    case "content":
      return row.contentCost;
    case "other":
      return row.otherCost;
  }
}

/** 各月目標執行率（6 月為月中，故較低） */
const MONTH_TARGET_RATE: Record<string, number> = {
  "2027-01": 0.93,
  "2027-02": 0.97,
  "2027-03": 0.88,
  "2027-04": 0.91,
  "2027-05": 0.96,
  "2027-06": 0.6,
};
const CATEGORY_FACTOR: Record<BudgetCategory, number> = { ad: 1.02, subsidy: 0.97, content: 1.06, other: 0.99 };

function buildBudgetItems(rows: DailyChannelStat[]): BudgetItem[] {
  const items: BudgetItem[] = [];
  for (const period of Object.keys(MONTH_TARGET_RATE)) {
    const monthRows = rows.filter((r) => r.statDate.startsWith(period));
    for (const cat of BUDGET_CATEGORIES) {
      const spent = monthRows.reduce((sum, r) => sum + costOf(r, cat.key), 0);
      const budget = Math.round((spent / MONTH_TARGET_RATE[period]) * CATEGORY_FACTOR[cat.key] / 1000) * 1000;
      items.push({ period, category: cat.key, budget });
    }
  }
  return items;
}

export const MOCK_BUDGET_ITEMS: BudgetItem[] = buildBudgetItems(MOCK_DAILY_STATS);

/* ---------------- 關鍵節點與待辦 ---------------- */
export const MOCK_TASKS: TaskItem[] = [
  {
    id: "task-1",
    title: "確認 618 首日庫存與階梯券面額",
    campaignId: "cmp-618",
    dueDate: "2027-06-15",
    status: "待處理",
    owner: "陳美玲",
  },
  {
    id: "task-2",
    title: "審核 618 落地頁 B 組文案上線",
    campaignId: "cmp-618",
    dueDate: "2027-06-13",
    status: "進行中",
    owner: "李志豪",
  },
  {
    id: "task-3",
    title: "會員日短訊觸達名單校驗",
    campaignId: "cmp-member-day",
    dueDate: "2027-06-12",
    status: "待處理",
    owner: "王曉彤",
  },
  {
    id: "task-4",
    title: "週末限時折扣 Meta 素材更新",
    campaignId: "cmp-weekend-flash",
    dueDate: "2027-06-15",
    status: "待處理",
    owner: "張嘉豪",
  },
  {
    id: "task-5",
    title: "夏日清貨季商品池與定價審批",
    campaignId: "cmp-summer-clearance",
    dueDate: "2027-06-18",
    status: "待處理",
    owner: "陳美玲",
  },
  {
    id: "task-6",
    title: "Google Ads 618 預算加碼審批",
    campaignId: "cmp-618",
    dueDate: "2027-06-17",
    status: "進行中",
    owner: "林子晴",
  },
  {
    id: "task-7",
    title: "新客首單券 ROI 月報",
    campaignId: "cmp-new-customer",
    dueDate: "2027-06-30",
    status: "待處理",
    owner: "林子晴",
  },
  {
    id: "task-8",
    title: "母親節活動復盤報告",
    campaignId: "cmp-mothers-day",
    dueDate: "2027-05-20",
    status: "已完成",
    owner: "王曉彤",
  },
  {
    id: "task-9",
    title: "農曆新春大促結算對賬",
    campaignId: "cmp-lunar-2027",
    dueDate: "2027-02-15",
    status: "已完成",
    owner: "陳美玲",
  },
  {
    id: "task-10",
    title: "開學季主視覺設計稿確認",
    campaignId: "cmp-back-to-school",
    dueDate: "2027-08-01",
    status: "待處理",
    owner: "李志豪",
  },
];

/* ---------------- A/B 測試 ---------------- */
export const MOCK_AB_TESTS: ABTest[] = [
  {
    id: "ab-landing",
    title: "落地頁文案測試",
    metricLabel: "轉化率",
    campaignId: "cmp-618",
    variantA: { label: "限時省 HK$200 標題", exposure: 48200, conversions: 2410 },
    variantB: { label: "全場低至 5 折標題", exposure: 47950, conversions: 2926 },
  },
  {
    id: "ab-coupon-face",
    title: "優惠券面額測試",
    metricLabel: "核銷率",
    campaignId: "cmp-weekend-flash",
    variantA: { label: "HK$50 滿 500 減", exposure: 20000, conversions: 4120 },
    variantB: { label: "HK$80 滿 800 減", exposure: 20000, conversions: 3880 },
  },
];

/* ---------------- 統一數據包 ---------------- */
export const mockDashboardData: DashboardData = {
  campaigns: MOCK_CAMPAIGNS,
  dailyStats: MOCK_DAILY_STATS,
  budgetItems: MOCK_BUDGET_ITEMS,
  tasks: MOCK_TASKS,
  abTests: MOCK_AB_TESTS,
};
