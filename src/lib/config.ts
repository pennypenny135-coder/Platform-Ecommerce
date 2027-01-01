import type { BudgetCategory, CampaignType, ChannelKey, PeriodKey, SegmentKey } from "@/types/dashboard";

/* =========================================================
 * 全站常數設定（單一來源）
 * ========================================================= */

/** 幣種符號：全站統一由此切換（例如改為 "¥"） */
export const CURRENCY_SYMBOL = "HK$";

/** 數字格式化 locale */
export const CURRENCY_LOCALE = "zh-HK";

/**
 * 系統「今天」錨點（Mock 數據基準日）。
 * 接入真實 Supabase 後，可改為 `new Date()` 轉為 YYYY-MM-DD。
 */
export const MOCK_TODAY = "2027-06-15";

/** 渠道清單（修改此處即可新增/移除渠道，圖表與篩選會自動同步） */
export const CHANNELS: { key: ChannelKey; label: string }[] = [
  { key: "shopify", label: "Shopify" },
  { key: "hktvmall", label: "HKTVmall" },
  { key: "meta", label: "Meta Ads" },
  { key: "google", label: "Google Ads" },
  { key: "shopee", label: "Shopee" },
  { key: "other", label: "其他" },
];

/** 活動類型樣式：大促=靛藍、主題=琥珀、日常=天藍、已結束=灰 */
export const CAMPAIGN_TYPE_STYLE: Record<
  CampaignType | "ended",
  { label: string; hex: string; bar: string; dot: string; text: string }
> = {
  promo: { label: "大促活動", hex: "#4f46e5", bar: "bg-indigo-600", dot: "bg-indigo-600", text: "text-white" },
  theme: { label: "主題活動", hex: "#d97706", bar: "bg-amber-500", dot: "bg-amber-500", text: "text-white" },
  daily: { label: "日常活動", hex: "#0284c7", bar: "bg-sky-600", dot: "bg-sky-600", text: "text-white" },
  ended: { label: "已結束", hex: "#94a3b8", bar: "bg-slate-400", dot: "bg-slate-400", text: "text-white" },
};

/** 人群分層 */
export const SEGMENTS: { key: SegmentKey; label: string; color: string }[] = [
  { key: "newCustomers", label: "新客拉新", color: "#4f46e5" },
  { key: "members", label: "會員老客", color: "#0d9488" },
  { key: "highPotential", label: "高潛用戶", color: "#f59e0b" },
  { key: "priceSensitive", label: "價格敏感", color: "#8b5cf6" },
  { key: "dormant", label: "沉睡喚醒", color: "#94a3b8" },
];

/** 預算分類 */
export const BUDGET_CATEGORIES: { key: BudgetCategory; label: string; color: string }[] = [
  { key: "ad", label: "廣告投放", color: "#4f46e5" },
  { key: "subsidy", label: "優惠補貼", color: "#0d9488" },
  { key: "content", label: "內容製作", color: "#f59e0b" },
  { key: "other", label: "其他費用", color: "#94a3b8" },
];

/** 時間篩選選項 */
export const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: "this_month", label: "本月" },
  { key: "last_month", label: "上月" },
  { key: "this_quarter", label: "本季" },
];

/** 語義色：翠綠=增長、玫紅=下跌/緊急、靛藍=主要操作 */
export const SEMANTIC = {
  up: "#059669",
  down: "#e11d48",
  primary: "#4f46e5",
  neutral: "#64748b",
} as const;

/** 活動類型選項（表單用） */
export const CAMPAIGN_TYPE_OPTIONS: { key: CampaignType; label: string }[] = [
  { key: "promo", label: "大促活動" },
  { key: "theme", label: "主題活動" },
  { key: "daily", label: "日常活動" },
];

/** 活動負責人選項 */
export const OWNER_OPTIONS = ["陳美玲", "李志豪", "王曉彤", "張嘉豪", "林子晴"];
