"use client";

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SEMANTIC } from "@/lib/config";
import type { ChannelMetric } from "@/types/dashboard";
import { formatCompact, formatCompactCurrency, formatPercent, formatRoi } from "@/lib/utils";

/** 渠道活動 ROI 對比：左軸柱狀＝成交額，右軸折線＝ROI */
export function ChannelRoiChart({ channels }: { channels: ChannelMetric[] }) {
  const data = channels.map((c) => ({
    name: c.label,
    gmv: Math.round(c.gmv),
    roi: Number(c.roi.toFixed(2)),
    share: c.share,
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis
              yAxisId="gmv"
              orientation="left"
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => formatCompact(v)}
              width={56}
            />
            <YAxis
              yAxisId="roi"
              orientation="right"
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v.toFixed(1)}x`}
              width={44}
            />
            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              contentStyle={{ fontSize: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}
              formatter={(value, name) => {
                const v = Number(value);
                if (name === "成交額") return [formatCompactCurrency(v), name];
                return [formatRoi(v), name];
              }}
              labelFormatter={(label) => {
                const item = data.find((d) => d.name === label);
                return item ? `${label}｜佔比 ${formatPercent(item.share)}` : String(label);
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="gmv" dataKey="gmv" name="成交額" fill={SEMANTIC.primary} radius={[6, 6, 0, 0]} maxBarSize={44} />
            <Line
              yAxisId="roi"
              type="monotone"
              dataKey="roi"
              name="ROI"
              stroke={SEMANTIC.up}
              strokeWidth={2.5}
              dot={{ r: 4, fill: "#fff", stroke: SEMANTIC.up, strokeWidth: 2 }}
              activeDot={{ r: 6 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {channels.map((c) => (
          <div key={c.channel} className="rounded-lg bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="text-sm font-semibold tabular-nums text-slate-900">
              {formatCompactCurrency(c.gmv)}
              <span className="ml-2 text-xs font-medium text-slate-500">{formatPercent(c.share)}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
