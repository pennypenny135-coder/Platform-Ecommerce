import { CURRENCY_LOCALE, CURRENCY_SYMBOL, SEMANTIC } from "@/lib/config";

/** 合併 className（輕量版 cn，去除 falsy 值） */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** 金額：HK$12,345 */
export function formatCurrency(value: number): string {
  return `${CURRENCY_SYMBOL}${Math.round(value).toLocaleString(CURRENCY_LOCALE)}`;
}

/** 緊湊金額：HK$1,234.5萬 / HK$1.23億 */
export function formatCompactCurrency(value: number): string {
  return `${CURRENCY_SYMBOL}${formatCompact(value)}`;
}

/** 緊湊數字（繁體中文單位）：1,234.5萬、1.23億 */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100_000_000) return `${(value / 100_000_000).toFixed(2)}億`;
  if (abs >= 10_000) return `${(value / 10_000).toFixed(1)}萬`;
  return Math.round(value).toLocaleString(CURRENCY_LOCALE);
}

/** 一般數字：12,345 */
export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString(CURRENCY_LOCALE);
}

/** 百分比（輸入為 0~1 的比例）：12.3% */
export function formatPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return "—";
  return `${(ratio * 100).toFixed(digits)}%`;
}

/** ROI 格式：3.42x */
export function formatRoi(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(2)}x`;
}

/** 變動方向 */
export type Direction = "up" | "down" | "flat";

/** 依數值正負決定方向（0 視為持平） */
export function getDirection(value: number): Direction {
  if (value > 0) return "up";
  if (value < 0) return "down";
  return "flat";
}

/**
 * 帶正負號的百分比變化（ratio 為 0~1 的比例，例如 0.123 → "+12.3%"）
 * 規則：正數加 "+"，負數使用 "-"（半形），0 顯示 "0.0%"
 */
export function formatSignedPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return "—";
  const v = ratio * 100;
  if (v > 0) return `+${v.toFixed(digits)}%`;
  if (v < 0) return `${v.toFixed(digits)}%`;
  return `${(0).toFixed(digits)}%`;
}

/** 語義顏色：正=翠綠、負=玫紅、0=中性灰 */
export function getDirectionColor(direction: Direction): string {
  if (direction === "up") return SEMANTIC.up;
  if (direction === "down") return SEMANTIC.down;
  return SEMANTIC.neutral;
}

/** 安全除法 */
export function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

/** 環比變化率：(current - previous) / previous；previous 為 0 時回傳 0 */
export function changeRate(current: number, previous: number): number {
  if (previous === 0) return 0;
  return (current - previous) / Math.abs(previous);
}
