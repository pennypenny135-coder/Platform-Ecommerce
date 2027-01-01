import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn, formatSignedPercent, getDirection } from "@/lib/utils";

/**
 * 環比/提升幅度徽章（全站唯一的增減視覺規則）
 * - 正數 (+)：翠綠色向上箭頭
 * - 負數 (-)：玫紅色向下箭頭
 * - 零    ：中性灰色持平符號
 */
export function DeltaBadge({
  ratio,
  suffix,
  className,
}: {
  /** 0~1 比例，例如 0.123 = +12.3% */
  ratio: number;
  suffix?: string;
  className?: string;
}) {
  const direction = getDirection(ratio);
  const Icon = direction === "up" ? ArrowUp : direction === "down" ? ArrowDown : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
        direction === "up" && "bg-emerald-50 text-emerald-700",
        direction === "down" && "bg-rose-50 text-rose-600",
        direction === "flat" && "bg-slate-100 text-slate-500",
        className,
      )}
      data-direction={direction}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
      <span>{formatSignedPercent(ratio)}</span>
      {suffix ? <span className="font-normal opacity-80">{suffix}</span> : null}
    </span>
  );
}
