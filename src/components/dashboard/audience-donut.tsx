"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { AudienceSegment } from "@/types/dashboard";
import { formatNumber, formatPercent } from "@/lib/utils";

/** 活動人群分層環形圖：中心顯示總參與人數 */
export function AudienceDonut({ segments, total }: { segments: AudienceSegment[]; total: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="relative mx-auto h-52 w-full max-w-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="count"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {segments.map((s) => (
                <Cell key={s.key} fill={s.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}
              formatter={(value, name) => [`${formatNumber(Number(value))} 人`, String(name)]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">總參與人數</span>
          <span className="text-xl font-semibold tabular-nums text-slate-900">{formatNumber(total)}</span>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {segments.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="truncate text-slate-700">{s.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-slate-900">
              {formatNumber(s.count)}
              <span className="ml-2 text-xs text-slate-500">{formatPercent(s.share)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
