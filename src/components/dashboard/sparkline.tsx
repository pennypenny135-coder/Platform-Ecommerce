"use client";

import { Area, AreaChart, Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import { SEMANTIC } from "@/lib/config";

/** 迷你趨勢圖：bar = 柱狀、line = 折線（預設） */
export function Sparkline({
  data,
  color = SEMANTIC.primary,
  variant = "line",
  height = 40,
}: {
  data: number[];
  color?: string;
  variant?: "line" | "bar" | "area";
  height?: number;
}) {
  const points = data.map((value, i) => ({ i, value }));
  const tooltip = (
    <Tooltip
      cursor={false}
      contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #e2e8f0", padding: "4px 8px" }}
      formatter={(v) => [Math.round(Number(v)).toLocaleString("zh-HK"), "數值"]}
      labelFormatter={(_, payload) => `第 ${Number(payload?.[0]?.payload?.i ?? 0) + 1} 天`}
    />
  );

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {variant === "bar" ? (
          <BarChart data={points} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <Bar dataKey="value" fill={color} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            {tooltip}
          </BarChart>
        ) : variant === "area" ? (
          <AreaChart data={points} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`spark-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={1.75}
              fill={`url(#spark-${color.replace("#", "")})`}
              isAnimationActive={false}
            />
            {tooltip}
          </AreaChart>
        ) : (
          <LineChart data={points} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
            <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
            {tooltip}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
