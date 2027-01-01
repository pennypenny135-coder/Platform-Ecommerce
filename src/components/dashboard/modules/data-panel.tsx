"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import { ChipFilter, DataTable, LineTrend, ModuleKpiGrid, SearchHint, ToneBadge } from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CHANNELS } from "@/lib/config";
import { REPORTS, dayLabels, matchQuery, seededTrend } from "@/lib/module-data";
import { formatCompactCurrency, formatNumber, formatPercent } from "@/lib/utils";

const METRICS = ["GMV", "訂單數", "ROI"] as const;
type MetricKey = (typeof METRICS)[number];

export function DataPanel({ query, metrics, onToast }: ModulePanelProps) {
  const [metric, setMetric] = useState<MetricKey>("GMV");
  const passed = metrics.checks.filter((c) => c.ok).length;

  const base = metric === "GMV" ? metrics.totals.gmv * 1.327 : metric === "訂單數" ? metrics.totals.orders : 3.58;
  const labels = dayLabels(15);
  const cur = seededTrend(base / 15, metric.length * 77, 15);
  const prev = cur.map((v) => v * 0.495);
  const fmtTip =
    metric === "GMV" ? (v: number) => `${(v / 10000).toFixed(1)}萬` : metric === "訂單數" ? (v: number) => formatNumber(v) : (v: number) => v.toFixed(2) + "x";

  const matrix = metrics.campaignPerformance.slice(0, 4).map((p) => {
    const parts = metrics.channels.map((c) => (p.gmv * c.share) / 10000);
    return { name: p.campaign.name, parts, total: parts.reduce((a, b) => a + b, 0) };
  });

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="數據中心" />
      <ModuleKpiGrid
        items={[
          { label: "口徑校驗", value: `${passed}/${metrics.checks.length} 通過`, hint: "所有核心指標已校驗", change: 0 },
          { label: "活躍報表", value: "42 份", hint: "含 18 個定時任務", change: 3 / 39 },
          { label: "數據延遲", value: "3 分鐘", hint: "近 7 日平均", change: -2 / 5 },
          { label: "本月匯出次數", value: "216 次", hint: "CSV / Excel / API", change: 0.184 },
          { label: "資料完整度", value: "99.8%", hint: "6 個渠道全部覆蓋", change: 0.002 },
        ]}
      />

      <SectionCard title="核心指標趨勢" description={`${metrics.period.label}｜本期 vs 等長前期｜可切換指標`}>
        <div className="mb-4">
          <ChipFilter options={[...METRICS]} value={metric} onChange={(v) => setMetric(v as MetricKey)} />
        </div>
        <LineTrend
          labels={labels}
          series={[
            { label: "本期", color: "#4f46e5", values: cur },
            { label: "等長前期", color: "#94a3b8", values: prev, dashed: true },
          ]}
          formatY={fmtTip}
          area
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="渠道 × 活動歸因矩陣" description="單位：HK$ 萬｜活動歸因成交額拆解">
          <DataTable
            headers={["活動", ...CHANNELS.map((c) => c.label), "合計"]}
            rows={matrix.map((r) => [
              <span key="n" className="font-semibold text-slate-900">{r.name}</span>,
              ...r.parts.map((v, i) => <span key={i} className="text-right tabular-nums">{v.toFixed(0)}</span>),
              <span key="t" className="text-right font-semibold tabular-nums">{r.total.toFixed(0)}</span>,
            ])}
          />
        </SectionCard>
        <SectionCard title="數據口徑與品質校驗" description="與活動中心頂部「5/5 通過」一致">
          <div className="divide-y divide-slate-100">
            {metrics.checks.map((c) => (
              <div key={c.label} className="flex items-center gap-2 py-2.5">
                <ToneBadge label={c.ok ? "已完成" : "待處理"} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-800">{c.label}</div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="報表庫" description="點擊匯出立即下載 CSV（原型演示）">
          <DataTable
            headers={["報表名稱", "更新頻率", "負責人", "訂閱", "狀態", ""]}
            rows={REPORTS.filter((r) => matchQuery(query, [r.name, r.owner, r.description])).map((r) => [
              <div key="n">
                <div className="font-semibold text-slate-900">{r.name}</div>
                <div className="text-[11px] text-slate-400">{r.description}</div>
              </div>,
              r.frequency,
              r.owner,
              <span key="s" className="text-right tabular-nums">{r.subscribers} 人</span>,
              <ToneBadge key="st" label={r.status} />,
              <Button key="act" size="sm" variant="outline" onClick={() => onToast(`已產生「${r.name}」CSV 報表（原型演示）`)}>匯出</Button>,
            ])}
          />
        </SectionCard>
        <SectionCard title="指標口徑說明" description="全站統一定義，避免跨模組數字打架">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["活動成交額（GMV）", "活動歸因成交總額，已扣退款"],
              ["ROI", "活動成交額 ÷ 總花費（廣告＋補貼＋內容＋其他）"],
              ["優惠券核銷率", "使用人數 ÷ 發放量"],
              ["客單價（AOV）", "已支付成交額 ÷ 已支付訂單數"],
              ["環比口徑", "與等長前期比較（本月 15 天 vs 上月前 15 天）"],
            ].map(([l, d]) => (
              <div key={l} className="py-2.5">
                <b className="text-slate-800">{l}</b>
                <span className="text-slate-500">｜{d}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
            <span>渠道總數 {CHANNELS.length}</span>
            <span>·</span>
            <span>本期渠道 GMV {formatCompactCurrency(metrics.totals.gmv)}</span>
            <span>·</span>
            <span>核銷率基準 {formatPercent(metrics.totals.used / Math.max(metrics.totals.issued, 1))}</span>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
