"use client";

import { BarChart3, Megaphone, Percent, ShoppingBag, Target, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DeltaBadge } from "@/components/dashboard/delta-badge";
import { Sparkline } from "@/components/dashboard/sparkline";
import { SEMANTIC } from "@/lib/config";
import type { KpiKey, KpiMetric } from "@/lib/metrics";
import { formatCompact, formatCompactCurrency, formatPercent, formatRoi, getDirectionColor } from "@/lib/utils";

const KPI_META: Record<KpiKey, { icon: typeof Megaphone; format: (v: number) => string; variant: "bar" | "line" | "area"; hint: string }> = {
  impressions: { icon: Megaphone, format: (v) => formatCompact(v), variant: "bar", hint: "全渠道曝光次數" },
  participants: { icon: Users, format: (v) => formatCompact(v), variant: "area", hint: "參與活動的獨立用戶" },
  couponRate: { icon: Percent, format: (v) => formatPercent(v), variant: "line", hint: "核銷張數 ÷ 發放張數" },
  gmv: { icon: ShoppingBag, format: (v) => formatCompactCurrency(v), variant: "area", hint: "活動歸因成交總額" },
  roi: { icon: Target, format: (v) => formatRoi(v), variant: "line", hint: "活動成交額 ÷ 總花費" },
};

export function KpiCards({ kpis }: { kpis: KpiMetric[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {kpis.map((kpi) => (
        <KpiCard key={kpi.key} kpi={kpi} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: KpiMetric }) {
  const meta = KPI_META[kpi.key];
  const Icon = meta.icon;
  const trendColor = kpi.direction === "flat" ? SEMANTIC.primary : getDirectionColor(kpi.direction);

  return (
    <Card className="flex flex-col gap-3 p-5" data-testid={`kpi-${kpi.key}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">{kpi.label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums" title={String(kpi.value)}>
            {meta.format(kpi.value)}
          </p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <DeltaBadge ratio={kpi.change} suffix="環比" />
        <span className="truncate">{meta.hint}</span>
      </div>

      <div className="mt-auto pt-1">
        <Sparkline data={kpi.series} color={trendColor} variant={meta.variant} height={44} />
      </div>
    </Card>
  );
}
