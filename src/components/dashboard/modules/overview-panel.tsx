"use client";

import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import { DataTable, LineTrend, ModuleKpiGrid, SearchHint, ToneBadge } from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { formatCompact, formatCompactCurrency, formatCurrency, formatNumber, formatPercent, formatRoi } from "@/lib/utils";
import { dayLabels, matchQuery, seededTrend } from "@/lib/module-data";
import { MOCK_TODAY, PERIOD_OPTIONS } from "@/lib/config";
import { getTaskUrgency } from "@/lib/metrics";
import { useWorkspace } from "@/lib/workspace-store";

export function OverviewPanel({ query, metrics, onToast, onNavigate }: ModulePanelProps) {
  const { data } = useWorkspace();
  const { totals, channels } = metrics;
  const gmv = totals.gmv * 1.327; // 全店成交額（含非活動歸因），與活動成交額口徑區分
  const orders = Math.max(totals.orders, Math.round(gmv / 374));
  const aov = gmv / Math.max(orders, 1);
  const change = metrics.kpis.find((k) => k.key === "gmv")?.change ?? 0;

  const labels = dayLabels(15);
  const cur = seededTrend(gmv / 15, 101, 15);
  const prev = cur.map((v) => v * 0.495);

  const goals = [
    { label: "月度 GMV 目標", cur: formatCompactCurrency(gmv), target: "HK$3,600.0萬", pct: (gmv / 36_000_000) * 100 },
    { label: "月度訂單目標", cur: `${formatNumber(orders)} 單`, target: "96,000 單", pct: (orders / 96_000) * 100 },
    { label: "月度新客目標", cur: `${formatNumber(totals.segments.newCustomers)} 人`, target: "42,000 人", pct: (totals.segments.newCustomers / 42_000) * 100 },
  ];

  const funnelSteps = [
    { label: "廣告曝光", value: totals.impressions, pct: 100 },
    { label: "店鋪訪客", value: Math.round(totals.impressions * 0.344), pct: 34.4 },
    { label: "加入購物車", value: Math.round(totals.impressions * 0.098), pct: 9.8 },
    { label: "進入結帳", value: Math.round(totals.impressions * 0.024), pct: 2.4 },
    { label: "支付成功", value: orders, pct: (orders / Math.max(totals.impressions, 1)) * 100 },
  ];

  const channelRows = channels
    .filter((c) => matchQuery(query, [c.label]))
    .map((c) => {
      const cg = c.gmv;
      const co = Math.round(c.orders);
      return [
        <span key="l" className="font-semibold text-slate-900">{c.label}</span>,
        <span key="g" className="text-right tabular-nums">{formatCompactCurrency(cg)}</span>,
        <span key="s" className="text-right tabular-nums">{formatPercent(c.share)}</span>,
        <span key="o" className="text-right tabular-nums">{formatNumber(co)}</span>,
        <span key="a" className="text-right tabular-nums">{formatCurrency(cg / Math.max(co, 1))}</span>,
        <span key="r" className="text-right font-semibold tabular-nums">{formatRoi(c.roi)}</span>,
      ];
    });

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="運營總覽" />
      <ModuleKpiGrid
        items={[
          { label: "全渠道成交額（GMV）", value: formatCompactCurrency(gmv), hint: "環比全店成交總額", change },
          { label: "訂單數", value: `${formatNumber(orders)} 單`, hint: "環比已支付訂單", change: 0.984 },
          { label: "客單價（AOV）", value: formatCurrency(aov), hint: "環比平均每單金額", change: 0.018 },
          { label: "活躍客戶數", value: formatNumber(totals.participants), hint: "環比下單獨立用戶", change: 0.998 },
          { label: "整體轉化率", value: "3.42%", hint: "支付訂單 ÷ 店鋪訪客", change: 0.0028 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="全渠道 GMV 走勢" description={`${metrics.period.label}｜本期（實線）vs 等長前期（虛線）`}>
          <LineTrend
            labels={labels}
            series={[
              { label: "本期", color: "#4f46e5", values: cur },
              { label: "等長前期", color: "#94a3b8", values: prev, dashed: true },
            ]}
            formatY={(v) => `${(v / 10000).toFixed(0)}萬`}
            area
          />
        </SectionCard>
        <SectionCard title="月度目標達成" description="時間進度 50%（截至 6/15）">
          <div className="space-y-4">
            {goals.map((g) => (
              <div key={g.label}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">{g.label}</span>
                  <span className="text-slate-500">{g.cur} / {g.target}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, g.pct)}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  達成率 {g.pct.toFixed(1)}% · {g.pct >= 50 ? "領先時間進度" : "落後時間進度"}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="渠道貢獻與 ROI"
          description="依成交額排序｜ROI＝成交額 ÷ 總花費"
          actions={<Button size="sm" variant="outline" onClick={() => onNavigate("data")}>歸因矩陣</Button>}
        >
          <DataTable headers={["渠道", "成交額", "佔比", "訂單數", "AOV", "ROI"]} rows={channelRows} />
        </SectionCard>
        <SectionCard title="全站轉化漏斗" description="曝光 → 支付成功｜百分比為相對曝光轉化率">
          <div className="space-y-3">
            {funnelSteps.map((s, i) => (
              <div key={s.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{s.label}</span>
                  <span className="tabular-nums text-slate-900">
                    <b>{formatNumber(s.value)}</b> <span className="text-slate-400">{s.pct.toFixed(2)}%</span>
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(3, s.pct)}%`, background: ["#c7d2fe", "#a5b4fc", "#818cf8", "#6366f1", "#4f46e5"][i] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="今日重點與異常預警"
          description="逾期與今日截止以玫紅色高亮"
          actions={
            <Button size="sm" variant="outline" onClick={() => onNavigate("campaigns")}>
              查看全部待辦
            </Button>
          }
        >
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ...data.tasks
                .filter((t) => {
                  const u = getTaskUrgency(t, MOCK_TODAY);
                  return (u === "overdue" || u === "today") && t.status !== "已完成";
                })
                .slice(0, 3)
                .map((t) => ({
                  tag: getTaskUrgency(t, MOCK_TODAY) === "overdue" ? "逾期" : "今日",
                  tone: "待處理",
                  text: t.title,
                  owner: t.owner,
                })),
              {
                tag: "庫存",
                tone: "低庫存",
                text: `${data.products.filter((p) => p.stock < 50 || p.status === "低庫存").length} 個 SKU 低於安全庫存，建議前往庫存倉補貨`,
                owner: "庫存倉",
              },
              {
                tag: "售後",
                tone: "待處理",
                text: `${data.tickets.filter((t) => t.status === "待處理" && t.priority === "高").length} 筆高優先級工單待處理`,
                owner: "售後工單",
              },
            ].map((r, i) => (
              <div key={i} className="flex items-center gap-2 py-2.5">
                <ToneBadge label={r.tone} />
                <span className="min-w-0 flex-1 truncate text-slate-700">{r.text}</span>
                <span className="shrink-0 text-slate-500">{r.owner}</span>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="近期活動效果" description={`${metrics.period.label}｜依成交額排序（Top 4）`}>
          <DataTable
            headers={["活動名稱", "成交額", "參與人數", "ROI"]}
            rows={metrics.campaignPerformance.slice(0, 4).map((p) => [
              <span key="n" className="font-semibold text-slate-900">{p.campaign.name}</span>,
              <span key="g" className="text-right tabular-nums">{formatCompactCurrency(p.gmv)}</span>,
              <span key="u" className="text-right tabular-nums">{formatCompact(p.participants)}</span>,
              <span key="r" className="text-right tabular-nums">{formatRoi(p.roi)}</span>,
            ])}
          />
        </SectionCard>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <span>數據來源：daily_channel_stats（Mock）｜今日基準：{MOCK_TODAY}｜時間篩選：{PERIOD_OPTIONS.map((p) => p.label).join(" / ")}</span>
        <Button size="sm" variant="outline" onClick={() => onToast("已產生「運營總覽」CSV 報表（原型演示）")}>匯出報表</Button>
      </div>
    </div>
  );
}
