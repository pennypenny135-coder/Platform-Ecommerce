import { ArrowDown } from "lucide-react";
import type { CouponFunnel as CouponFunnelData } from "@/types/dashboard";
import { formatNumber, formatPercent } from "@/lib/utils";

const STAGE_COLORS = ["#4f46e5", "#6366f1", "#818cf8", "#0d9488", "#059669"];

/** 5 層優惠券漏斗：數量 + 相對發放量的轉化率 + 環節轉化率 */
export function CouponFunnelChart({ funnel }: { funnel: CouponFunnelData }) {
  const issued = funnel.stages[0]?.value ?? 0;

  return (
    <div className="flex flex-col gap-2.5">
      {funnel.stages.map((stage, i) => {
        const width = Math.max(stage.ratioOfIssued * 100, 4);
        return (
          <div key={stage.key}>
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-slate-700">{stage.label}</span>
              <span className="tabular-nums text-slate-500">
                <span className="font-semibold text-slate-900">{formatNumber(stage.value)}</span>
                {i > 0 ? <span className="ml-2">環節轉化 {formatPercent(stage.stepRate)}</span> : null}
              </span>
            </div>
            <div className="relative h-9 w-full overflow-hidden rounded-lg bg-slate-100">
              <div
                className="flex h-full items-center rounded-lg px-3 transition-all duration-500"
                style={{ width: `${width}%`, backgroundColor: STAGE_COLORS[i] }}
              >
                <span className="whitespace-nowrap text-xs font-semibold text-white tabular-nums">
                  {formatPercent(stage.ratioOfIssued)}
                </span>
              </div>
            </div>
            {i < funnel.stages.length - 1 ? (
              <div className="flex justify-center py-0.5 text-slate-300">
                <ArrowDown className="h-3.5 w-3.5" />
              </div>
            ) : null}
          </div>
        );
      })}
      <p className="mt-1 text-xs text-slate-500">
        百分比為相對發放量（{formatNumber(issued)}）的轉化率；核銷率 = 使用人數 ÷ 發放量。
      </p>
    </div>
  );
}
