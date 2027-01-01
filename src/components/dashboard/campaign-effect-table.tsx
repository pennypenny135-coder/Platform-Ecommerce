import { Sparkline } from "@/components/dashboard/sparkline";
import { SEMANTIC } from "@/lib/config";
import type { CampaignPerformance } from "@/lib/metrics";
import { cn, formatCompact, formatCompactCurrency, formatRoi, getDirection } from "@/lib/utils";

/** 近期活動效果：成交額、參與人數、ROI 與行內趨勢折線 */
export function CampaignEffectTable({ rows }: { rows: CampaignPerformance[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 text-left text-xs text-slate-500">
            <th className="px-4 py-2.5 font-medium">活動名稱</th>
            <th className="px-4 py-2.5 text-right font-medium">成交額</th>
            <th className="px-4 py-2.5 text-right font-medium">參與人數</th>
            <th className="px-4 py-2.5 text-right font-medium">ROI</th>
            <th className="px-4 py-2.5 font-medium">趨勢</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                此期間尚無活動成效數據
              </td>
            </tr>
          ) : (
            rows.map((r) => {
              const trend = trendOf(r.series);
              const color = trend === "flat" ? SEMANTIC.primary : trend === "up" ? SEMANTIC.up : SEMANTIC.down;
              return (
                <tr key={r.campaign.id} className="hover:bg-slate-50/70">
                  <td className="max-w-[180px] px-4 py-3">
                    <p className="truncate font-medium text-slate-900">{r.campaign.name}</p>
                    <p className="text-xs text-slate-500">{r.status}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                    {formatCompactCurrency(r.gmv)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">{formatCompact(r.participants)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <span className={cn("font-semibold tabular-nums", r.roi >= 3 ? "text-emerald-700" : "text-slate-700")}>
                      {formatRoi(r.roi)}
                    </span>
                  </td>
                  <td className="w-40 px-4 py-2">
                    <Sparkline data={r.series} color={color} height={36} />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/** 前後半段均值比較，決定趨勢線顏色 */
function trendOf(series: number[]): "up" | "down" | "flat" {
  const mid = Math.floor(series.length / 2);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const first = avg(series.slice(0, mid));
  const second = avg(series.slice(mid));
  if (first === 0) return "flat";
  return getDirection((second - first) / first);
}
