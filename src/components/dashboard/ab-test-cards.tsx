import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DeltaBadge } from "@/components/dashboard/delta-badge";
import type { AbResult } from "@/lib/metrics";
import { formatNumber, formatPercent } from "@/lib/utils";
import type { ABTest } from "@/types/dashboard";

/** A/B 測試效果對比卡片：A/B 轉化率與提升幅度（翠綠↑ / 玫紅↓） */
export function AbTestCards({ items }: { items: { test: ABTest; result: AbResult }[] }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map(({ test, result }) => (
        <div key={test.id} className="rounded-xl border border-slate-200 p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{test.title}</p>
              <p className="text-xs text-slate-500">指標：{test.metricLabel}</p>
            </div>
            <DeltaBadge ratio={result.lift} suffix="提升" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Variant
              tag="A 組"
              label={test.variantA.label}
              rate={result.rateA}
              detail={`${formatNumber(test.variantA.exposure)} 曝光 / ${formatNumber(test.variantA.conversions)} 轉化`}
              winner={result.winner === "A"}
            />
            <Variant
              tag="B 組"
              label={test.variantB.label}
              rate={result.rateB}
              detail={`${formatNumber(test.variantB.exposure)} 曝光 / ${formatNumber(test.variantB.conversions)} 轉化`}
              winner={result.winner === "B"}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Variant({
  tag,
  label,
  rate,
  detail,
  winner,
}: {
  tag: string;
  label: string;
  rate: number;
  detail: string;
  winner: boolean;
}) {
  return (
    <div className={winner ? "rounded-lg border border-emerald-200 bg-emerald-50/50 p-3" : "rounded-lg border border-slate-200 bg-slate-50/60 p-3"}>
      <div className="flex items-center justify-between">
        <Badge tone={tag === "A 組" ? "slate" : "indigo"}>{tag}</Badge>
        {winner ? <Trophy className="h-3.5 w-3.5 text-emerald-600" aria-label="勝出" /> : null}
      </div>
      <p className="mt-2 line-clamp-2 min-h-8 text-xs text-slate-600">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{formatPercent(rate)}</p>
      <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{detail}</p>
    </div>
  );
}
