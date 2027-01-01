/**
 * 電商運營工作台 — 全域型別定義
 * 欄位命名採 camelCase（前端）；對應 Supabase/PostgreSQL 的 snake_case 見 supabase/schema.sql
 */

/** 渠道代碼（實際清單見 src/lib/config.ts 的 CHANNELS） */
export type ChannelKey = string;

/** 活動類型：大促 / 主題 / 日常 */
export type CampaignType = "promo" | "theme" | "daily";

/** 活動狀態（由日期與「今天」計算得出，不手動維護） */
export type CampaignStatus = "進行中" | "待開始" | "已結束";

/** 活動主檔（對應 campaigns 表） */
export interface Campaign {
  id: string;
  name: string;
  type: CampaignType;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  /** 預計成交額（HK$） */
  expectedGmv: number;
  channels: ChannelKey[];
  owner: string;
  description: string;
}

/** 人群分層代碼 */
export type SegmentKey = "newCustomers" | "members" | "highPotential" | "priceSensitive" | "dormant";

/** 預算分類代碼 */
export type BudgetCategory = "ad" | "subsidy" | "content" | "other";

/**
 * 每日渠道統計（對應 daily_channel_stats 表）
 * ——整個系統唯一的「底層事實數據源」。
 * 所有 KPI、渠道成交、漏斗、預算執行、人群分層都由此表聚合計算。
 */
export interface DailyChannelStat {
  statDate: string;
  channel: ChannelKey;
  /** null 代表自然流量（非活動歸因） */
  campaignId: string | null;
  impressions: number;
  participants: number;
  couponsIssued: number;
  couponsReached: number;
  couponsClaimed: number;
  couponsUsed: number;
  orders: number;
  gmv: number;
  adSpend: number;
  subsidyCost: number;
  contentCost: number;
  otherCost: number;
  segments: Record<SegmentKey, number>;
}

/** 渠道 ROI 指標（由 daily_channel_stats 聚合） */
export interface ChannelMetric {
  channel: ChannelKey;
  label: string;
  gmv: number;
  spend: number;
  orders: number;
  /** ROI = 成交額 / 花費 */
  roi: number;
  /** 佔整體成交額比例 0~1 */
  share: number;
}

/** 漏斗單層 */
export interface FunnelStage {
  key: "issued" | "reached" | "claimed" | "used" | "orders";
  label: string;
  value: number;
  /** 相對於發放量的轉化率 0~1 */
  ratioOfIssued: number;
  /** 相對於上一層的轉化率 0~1 */
  stepRate: number;
}

/** 優惠券發放與核銷漏斗（5 層） */
export interface CouponFunnel {
  stages: FunnelStage[];
}

/** 預算項目（對應 budget_items 表：每月每分類的預算額度） */
export interface BudgetItem {
  /** YYYY-MM */
  period: string;
  category: BudgetCategory;
  budget: number;
}

/** 預算執行結果（由 budget_items + daily_channel_stats 計算） */
export interface BudgetExecution {
  category: BudgetCategory;
  label: string;
  budget: number;
  spent: number;
  /** 佔已花費總額比例 0~1 */
  share: number;
  /** 分類執行率 0~1 */
  execution: number;
}

export type TaskStatus = "待處理" | "進行中" | "已完成";

/** 關鍵節點與待辦（對應 tasks 表） */
export interface TaskItem {
  id: string;
  title: string;
  campaignId: string | null;
  /** YYYY-MM-DD */
  dueDate: string;
  status: TaskStatus;
  owner: string;
}

/** A/B 測試單組 */
export interface ABVariant {
  label: string;
  exposure: number;
  conversions: number;
}

/** A/B 測試（對應 ab_tests 表） */
export interface ABTest {
  id: string;
  title: string;
  metricLabel: string;
  campaignId: string | null;
  variantA: ABVariant;
  variantB: ABVariant;
}

/** 人群分層（由 daily_channel_stats 的 segments 聚合） */
export interface AudienceSegment {
  key: SegmentKey;
  label: string;
  color: string;
  count: number;
  /** 佔參與人數比例 0~1 */
  share: number;
}

/** 時間篩選 */
export type PeriodKey = "this_month" | "last_month" | "this_quarter";

/** 全站數據包（Mock 或由 Supabase 查詢得出後的同一結構） */
export interface DashboardData {
  campaigns: Campaign[];
  dailyStats: DailyChannelStat[];
  budgetItems: BudgetItem[];
  tasks: TaskItem[];
  abTests: ABTest[];
}
