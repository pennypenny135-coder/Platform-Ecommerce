/**
 * 指標計算層（Single Source of Truth）
 * ------------------------------------------------------------
 * 所有頂部 KPI、渠道成交總額、漏斗轉化率、預算執行率、人群分層，
 * 都只從 `DailyChannelStat[]`（daily_channel_stats）聚合而來。
 * UI 組件不得自行硬編碼數字；統一透過 `buildDashboardMetrics` 取得。
 * ------------------------------------------------------------
 */
import { addDays, addMonths, differenceInCalendarDays, endOfMonth, format, parseISO, startOfMonth, startOfQuarter, subMonths } from "date-fns";
import { BUDGET_CATEGORIES, CHANNELS, MOCK_TODAY, SEGMENTS } from "@/lib/config";
import { changeRate, getDirection, safeDivide, type Direction } from "@/lib/utils";
import type {
  ABTest,
  AudienceSegment,
  BudgetCategory,
  BudgetExecution,
  BudgetItem,
  Campaign,
  CampaignStatus,
  CouponFunnel,
  ChannelMetric,
  DailyChannelStat,
  DashboardData,
  FunnelStage,
  PeriodKey,
  SegmentKey,
  TaskItem,
} from "@/types/dashboard";

/* =========================================================
 * 1. 時間範圍
 * ========================================================= */

export interface DateRange {
  /** YYYY-MM-DD（含） */
  start: string;
  /** YYYY-MM-DD（含） */
  end: string;
}

export interface PeriodInfo {
  key: PeriodKey;
  label: string;
  current: DateRange;
  /** 等長的前一期，用於環比 */
  previous: DateRange;
  /** 涵蓋的預算月份 YYYY-MM */
  months: string[];
}

const iso = (d: Date) => format(d, "yyyy-MM-dd");

/** 依時間篩選取得當期、前期與預算月份 */
export function getPeriodInfo(period: PeriodKey, today: string = MOCK_TODAY): PeriodInfo {
  const t = parseISO(today);
  let start: Date;
  let end: Date;
  let label: string;
  let months: string[];

  if (period === "this_month") {
    start = startOfMonth(t);
    end = t;
    label = `本月（${format(start, "M/d")}–${format(end, "M/d")}）`;
    months = [format(t, "yyyy-MM")];
  } else if (period === "last_month") {
    const lm = subMonths(t, 1);
    start = startOfMonth(lm);
    end = endOfMonth(lm);
    label = `上月（${format(lm, "M")} 月全月）`;
    months = [format(lm, "yyyy-MM")];
  } else {
    start = startOfQuarter(t);
    end = t;
    const quarter = Math.floor(t.getMonth() / 3) + 1;
    label = `本季 Q${quarter}（${format(start, "M/d")}–${format(end, "M/d")}）`;
    months = [0, 1, 2].map((i) => format(addMonths(start, i), "yyyy-MM"));
  }

  const length = differenceInCalendarDays(end, start) + 1;
  const previousEnd = addDays(start, -1);
  const previousStart = addDays(start, -length);

  return {
    key: period,
    label,
    current: { start: iso(start), end: iso(end) },
    previous: { start: iso(previousStart), end: iso(previousEnd) },
    months,
  };
}

/** 列出區間內每一天（YYYY-MM-DD） */
export function enumerateDates(range: DateRange): string[] {
  const days = differenceInCalendarDays(parseISO(range.end), parseISO(range.start));
  return Array.from({ length: days + 1 }, (_, i) => iso(addDays(parseISO(range.start), i)));
}

/** 依區間篩選每日統計 */
export function filterRowsByRange(rows: DailyChannelStat[], range: DateRange): DailyChannelStat[] {
  return rows.filter((r) => r.statDate >= range.start && r.statDate <= range.end);
}

/* =========================================================
 * 2. 聚合（Totals）
 * ========================================================= */

export interface Totals {
  impressions: number;
  participants: number;
  issued: number;
  reached: number;
  claimed: number;
  used: number;
  orders: number;
  gmv: number;
  adSpend: number;
  subsidyCost: number;
  contentCost: number;
  otherCost: number;
  totalSpend: number;
  segments: Record<SegmentKey, number>;
}

export function createTotals(): Totals {
  const segments = {} as Record<SegmentKey, number>;
  SEGMENTS.forEach((s) => (segments[s.key] = 0));
  return {
    impressions: 0,
    participants: 0,
    issued: 0,
    reached: 0,
    claimed: 0,
    used: 0,
    orders: 0,
    gmv: 0,
    adSpend: 0,
    subsidyCost: 0,
    contentCost: 0,
    otherCost: 0,
    totalSpend: 0,
    segments,
  };
}

/** 將多筆每日統計加總為 Totals（全站唯一的聚合函式） */
export function aggregate(rows: DailyChannelStat[]): Totals {
  const t = createTotals();
  for (const r of rows) {
    t.impressions += r.impressions;
    t.participants += r.participants;
    t.issued += r.couponsIssued;
    t.reached += r.couponsReached;
    t.claimed += r.couponsClaimed;
    t.used += r.couponsUsed;
    t.orders += r.orders;
    t.gmv += r.gmv;
    t.adSpend += r.adSpend;
    t.subsidyCost += r.subsidyCost;
    t.contentCost += r.contentCost;
    t.otherCost += r.otherCost;
    SEGMENTS.forEach((s) => (t.segments[s.key] += r.segments[s.key]));
  }
  t.totalSpend = t.adSpend + t.subsidyCost + t.contentCost + t.otherCost;
  return t;
}

/** 依 key 分組後加總 */
function groupTotals(rows: DailyChannelStat[], keyOf: (r: DailyChannelStat) => string): Map<string, Totals> {
  const buckets = new Map<string, DailyChannelStat[]>();
  for (const r of rows) {
    const k = keyOf(r);
    const list = buckets.get(k);
    if (list) list.push(r);
    else buckets.set(k, [r]);
  }
  const out = new Map<string, Totals>();
  buckets.forEach((list, k) => out.set(k, aggregate(list)));
  return out;
}

/* =========================================================
 * 3. KPI
 * ========================================================= */

export type KpiKey = "impressions" | "participants" | "couponRate" | "gmv" | "roi";

export interface KpiMetric {
  key: KpiKey;
  label: string;
  value: number;
  previous: number;
  /** 環比變化率（0~1 比例，例如 0.123 = +12.3%） */
  change: number;
  direction: Direction;
  /** 區間內每日數值，用於 Sparkline */
  series: number[];
}

const KPI_LABELS: Record<KpiKey, string> = {
  impressions: "活動總曝光",
  participants: "活動參與人數",
  couponRate: "優惠券核銷率",
  gmv: "活動成交額（GMV）",
  roi: "ROI",
};

/** KPI 公式集中於此：任何 KPI 都從 Totals 推導 */
function kpiValue(key: KpiKey, t: Totals): number {
  switch (key) {
    case "impressions":
      return t.impressions;
    case "participants":
      return t.participants;
    case "couponRate":
      return safeDivide(t.used, t.issued);
    case "gmv":
      return t.gmv;
    case "roi":
      return safeDivide(t.gmv, t.totalSpend);
  }
}

/* =========================================================
 * 4. 各模組計算
 * ========================================================= */

export function computeChannelMetrics(rows: DailyChannelStat[]): ChannelMetric[] {
  const grouped = groupTotals(rows, (r) => r.channel);
  const totalGmv = aggregate(rows).gmv;
  return CHANNELS.map((c) => {
    const t = grouped.get(c.key) ?? createTotals();
    return {
      channel: c.key,
      label: c.label,
      gmv: t.gmv,
      spend: t.totalSpend,
      orders: t.orders,
      roi: safeDivide(t.gmv, t.totalSpend),
      share: safeDivide(t.gmv, totalGmv),
    };
  });
}

export function computeFunnel(t: Totals): CouponFunnel {
  const raw: Pick<FunnelStage, "key" | "label" | "value">[] = [
    { key: "issued", label: "發放量", value: t.issued },
    { key: "reached", label: "觸達用戶", value: t.reached },
    { key: "claimed", label: "領取人數", value: t.claimed },
    { key: "used", label: "使用人數", value: t.used },
    { key: "orders", label: "帶動成交", value: t.orders },
  ];
  return {
    stages: raw.map((s, i) => ({
      ...s,
      ratioOfIssued: safeDivide(s.value, t.issued),
      stepRate: i === 0 ? 1 : safeDivide(s.value, raw[i - 1].value),
    })),
  };
}

export interface BudgetSummary {
  totalBudget: number;
  totalSpent: number;
  execution: number;
  categories: BudgetExecution[];
}

const CATEGORY_TOTAL_FIELD: Record<BudgetCategory, keyof Totals> = {
  ad: "adSpend",
  subsidy: "subsidyCost",
  content: "contentCost",
  other: "otherCost",
};

export function computeBudget(t: Totals, items: BudgetItem[], months: string[]): BudgetSummary {
  const categories: BudgetExecution[] = BUDGET_CATEGORIES.map((c) => {
    const budget = items
      .filter((i) => i.category === c.key && months.includes(i.period))
      .reduce((sum, i) => sum + i.budget, 0);
    const spent = t[CATEGORY_TOTAL_FIELD[c.key]] as number;
    return {
      category: c.key,
      label: c.label,
      budget,
      spent,
      share: safeDivide(spent, t.totalSpend),
      execution: safeDivide(spent, budget),
    };
  });
  const totalBudget = categories.reduce((s, c) => s + c.budget, 0);
  return {
    totalBudget,
    totalSpent: t.totalSpend,
    execution: safeDivide(t.totalSpend, totalBudget),
    categories,
  };
}

export function computeAudience(t: Totals): AudienceSegment[] {
  return SEGMENTS.map((s) => {
    const count = t.segments[s.key];
    return {
      key: s.key,
      label: s.label,
      color: s.color,
      count,
      share: safeDivide(count, t.participants),
    };
  });
}

export interface CampaignPerformance {
  campaign: Campaign;
  status: CampaignStatus;
  gmv: number;
  participants: number;
  spend: number;
  roi: number;
  /** 區間內每日成交額 */
  series: number[];
}

export function getCampaignStatus(c: Campaign, today: string = MOCK_TODAY): CampaignStatus {
  if (c.endDate < today) return "已結束";
  if (c.startDate > today) return "待開始";
  return "進行中";
}

export function computeCampaignPerformance(
  campaigns: Campaign[],
  currentRows: DailyChannelStat[],
  range: DateRange,
): CampaignPerformance[] {
  const dates = enumerateDates(range);
  return campaigns
    .map((c) => {
      const rows = currentRows.filter((r) => r.campaignId === c.id);
      const t = aggregate(rows);
      const byDate = groupTotals(rows, (r) => r.statDate);
      return {
        campaign: c,
        status: getCampaignStatus(c),
        gmv: t.gmv,
        participants: t.participants,
        spend: t.totalSpend,
        roi: safeDivide(t.gmv, t.totalSpend),
        series: dates.map((d) => byDate.get(d)?.gmv ?? 0),
      };
    })
    .filter((p) => p.gmv > 0)
    .sort((a, b) => b.gmv - a.gmv);
}

export type TaskUrgency = "overdue" | "today" | "upcoming" | "done";

export function getTaskUrgency(task: TaskItem, today: string = MOCK_TODAY): TaskUrgency {
  if (task.status === "已完成") return "done";
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "upcoming";
}

export interface AbResult {
  rateA: number;
  rateB: number;
  /** 提升幅度（B 相對 A）：(B-A)/A */
  lift: number;
  direction: Direction;
  winner: "A" | "B" | "tie";
}

export function computeAbResult(test: ABTest): AbResult {
  const rateA = safeDivide(test.variantA.conversions, test.variantA.exposure);
  const rateB = safeDivide(test.variantB.conversions, test.variantB.exposure);
  const lift = changeRate(rateB, rateA);
  const direction = getDirection(lift);
  return {
    rateA,
    rateB,
    lift,
    direction,
    winner: direction === "up" ? "B" : direction === "down" ? "A" : "tie",
  };
}

/* =========================================================
 * 5. 每日序列（Sparkline 用）
 * ========================================================= */

function dailySeries(rows: DailyChannelStat[], range: DateRange, key: KpiKey): number[] {
  const byDate = groupTotals(rows, (r) => r.statDate);
  return enumerateDates(range).map((d) => kpiValue(key, byDate.get(d) ?? createTotals()));
}

/* =========================================================
 * 6. 一致性校驗（開發期保障口徑統一）
 * ========================================================= */

export interface ConsistencyCheck {
  label: string;
  ok: boolean;
}

export function verifyConsistency(
  t: Totals,
  channels: ChannelMetric[],
  funnel: CouponFunnel,
  budget: BudgetSummary,
  audience: AudienceSegment[],
): ConsistencyCheck[] {
  const channelGmv = channels.reduce((s, c) => s + c.gmv, 0);
  const channelSpend = channels.reduce((s, c) => s + c.spend, 0);
  const audienceTotal = audience.reduce((s, a) => s + a.count, 0);
  const funnelIssued = funnel.stages[0]?.value ?? 0;
  const budgetSpent = budget.categories.reduce((s, c) => s + c.spent, 0);
  const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

  return [
    { label: "渠道成交額加總 = KPI 成交額", ok: near(channelGmv, t.gmv) },
    { label: "渠道花費加總 = KPI 總花費", ok: near(channelSpend, t.totalSpend) },
    { label: "漏斗發放量 = 核銷率分母", ok: near(funnelIssued, t.issued) },
    { label: "預算分類加總 = 總花費", ok: near(budgetSpent, t.totalSpend) },
    { label: "人群分層加總 = 參與人數", ok: near(audienceTotal, t.participants) },
  ];
}

/* =========================================================
 * 7. 統一入口：一次計算 Dashboard 所需全部指標
 * ========================================================= */

export interface DashboardMetrics {
  period: PeriodInfo;
  totals: Totals;
  kpis: KpiMetric[];
  channels: ChannelMetric[];
  funnel: CouponFunnel;
  budget: BudgetSummary;
  audience: AudienceSegment[];
  campaignPerformance: CampaignPerformance[];
  abResults: { test: ABTest; result: AbResult }[];
  checks: ConsistencyCheck[];
}

export function buildDashboardMetrics(
  data: Pick<DashboardData, "dailyStats" | "budgetItems" | "abTests">,
  campaigns: Campaign[],
  period: PeriodKey,
  today: string = MOCK_TODAY,
): DashboardMetrics {
  const info = getPeriodInfo(period, today);
  const currentRows = filterRowsByRange(data.dailyStats, info.current);
  const previousRows = filterRowsByRange(data.dailyStats, info.previous);

  const totals = aggregate(currentRows);
  const prevTotals = aggregate(previousRows);

  const keys: KpiKey[] = ["impressions", "participants", "couponRate", "gmv", "roi"];
  const kpis: KpiMetric[] = keys.map((key) => {
    const value = kpiValue(key, totals);
    const previous = kpiValue(key, prevTotals);
    const change = changeRate(value, previous);
    return {
      key,
      label: KPI_LABELS[key],
      value,
      previous,
      change,
      direction: getDirection(change),
      series: dailySeries(currentRows, info.current, key),
    };
  });

  const channels = computeChannelMetrics(currentRows);
  const funnel = computeFunnel(totals);
  const budget = computeBudget(totals, data.budgetItems, info.months);
  const audience = computeAudience(totals);

  return {
    period: info,
    totals,
    kpis,
    channels,
    funnel,
    budget,
    audience,
    campaignPerformance: computeCampaignPerformance(campaigns, currentRows, info.current),
    abResults: data.abTests.map((test) => ({ test, result: computeAbResult(test) })),
    checks: verifyConsistency(totals, channels, funnel, budget, audience),
  };
}
