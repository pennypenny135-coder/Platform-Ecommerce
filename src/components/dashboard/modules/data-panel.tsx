"use client";

import { useState } from "react";
import { Database, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import { ChipFilter, DataTable, LineTrend, ModuleKpiGrid, RowActions, SearchHint, ToneBadge } from "@/components/dashboard/modules/shared";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CHANNELS } from "@/lib/config";
import { dayLabels, matchQuery, seededTrend, type ReportRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import type { DailyChannelStat } from "@/types/dashboard";
import { formatCompactCurrency, formatNumber, formatPercent } from "@/lib/utils";

const METRICS = ["GMV", "訂單數", "ROI"] as const;
type MetricKey = (typeof METRICS)[number];
const REPORT_STATUS = ["正常", "延遲 12 分"];

export function DataPanel({ query, metrics, onToast, onOpenDataManager }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [metric, setMetric] = useState<MetricKey>("GMV");
  const [reportForm, setReportForm] = useState(false);
  const [editingReport, setEditingReport] = useState<ReportRow | null>(null);
  const [statForm, setStatForm] = useState(false);
  const [editingStat, setEditingStat] = useState<DailyChannelStat | null>(null);
  const [confirm, setConfirm] = useState<{ key: string; kind: "report" | "stat" } | null>(null);
  const passed = metrics.checks.filter((c) => c.ok).length;

  const reportFields: FormField[] = [
    { key: "name", label: "報表名稱", required: true },
    { key: "frequency", label: "更新頻率", placeholder: "每日 09:00", required: true },
    { key: "owner", label: "負責人", required: true },
    { key: "subscribers", label: "訂閱人數", type: "number", min: 0, required: true },
    { key: "status", label: "狀態", type: "select", options: REPORT_STATUS, required: true },
    { key: "description", label: "說明", type: "textarea", required: true },
  ];

  const statFields: FormField[] = [
    { key: "statDate", label: "統計日期", type: "date", required: true },
    { key: "channel", label: "渠道", type: "select", options: CHANNELS.map((c) => c.label), required: true },
    { key: "campaignId", label: "歸因活動", type: "select", options: ["自然流量（無活動歸因）", ...data.campaigns.map((c) => c.name)], required: true },
    { key: "impressions", label: "廣告曝光", type: "number", min: 0, required: true },
    { key: "participants", label: "參與人數", type: "number", min: 0, required: true },
    { key: "couponsIssued", label: "優惠券發放量", type: "number", min: 0, required: true },
    { key: "couponsUsed", label: "優惠券使用數", type: "number", min: 0, required: true },
    { key: "orders", label: "訂單數", type: "number", min: 0, required: true },
    { key: "gmv", label: "成交額 GMV (HK$)", type: "number", min: 0, required: true },
    { key: "adSpend", label: "廣告花費 (HK$)", type: "number", min: 0, required: true },
  ];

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

  const reportRows = data.reports.filter((r) => matchQuery(query, [r.name, r.owner, r.description]));
  const recentStats = [...data.dailyStats]
    .sort((a, b) => b.statDate.localeCompare(a.statDate) || b.gmv - a.gmv)
    .filter((s) => matchQuery(query, [s.statDate, s.channel, s.campaignId ?? "自然流量"]))
    .slice(0, 10);

  const submitReport = (values: Record<string, unknown>) => {
    const row = values as unknown as ReportRow;
    upsert("reports", row);
    onToast(editingReport ? `已更新報表「${row.name}」` : `已新增報表「${row.name}」`);
    setEditingReport(null);
  };

  const submitStat = (values: Record<string, unknown>) => {
    const v = values as Record<string, string | number>;
    const campaignName = String(v.campaignId);
    const matched = data.campaigns.find((c) => c.name === campaignName || c.id === campaignName);
    const participants = Number(v.participants) || 0;
    const prevStat = editingStat;
    const row: DailyChannelStat = {
      statDate: String(v.statDate),
      channel: String(v.channel),
      campaignId: matched?.id ?? null,
      impressions: Number(v.impressions) || 0,
      participants,
      couponsIssued: Number(v.couponsIssued) || 0,
      couponsReached: Math.round((Number(v.couponsIssued) || 0) * 0.8),
      couponsClaimed: Math.round((Number(v.couponsIssued) || 0) * 0.41),
      couponsUsed: Number(v.couponsUsed) || 0,
      orders: Number(v.orders) || 0,
      gmv: Number(v.gmv) || 0,
      adSpend: Number(v.adSpend) || 0,
      subsidyCost: prevStat?.subsidyCost ?? 0,
      contentCost: prevStat?.contentCost ?? 0,
      otherCost: prevStat?.otherCost ?? 0,
      segments: prevStat?.segments ?? {
        newCustomers: Math.round(participants * 0.28),
        members: Math.round(participants * 0.34),
        highPotential: Math.round(participants * 0.18),
        priceSensitive: Math.round(participants * 0.12),
        dormant: participants - Math.round(participants * 0.28) - Math.round(participants * 0.34) - Math.round(participants * 0.18) - Math.round(participants * 0.12),
      },
    };
    upsert("dailyStats", row);
    onToast(editingStat ? "已更新每日渠道統計，全站 KPI 已重算" : "已新增每日渠道統計，全站 KPI 已重算");
    setEditingStat(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="數據中心" />
      <ModuleKpiGrid
        items={[
          { label: "口徑校驗", value: `${passed}/${metrics.checks.length} 通過`, hint: "所有核心指標已校驗" },
          { label: "活躍報表", value: `${data.reports.length} 份`, hint: "工作台報表庫即時統計" },
          { label: "底層統計紀錄", value: `${formatNumber(data.dailyStats.length)} 筆`, hint: "每日渠道統計（全站唯一事實源）" },
          { label: "本月匯出次數", value: "216 次", hint: "CSV / Excel / API" },
          { label: "資料完整度", value: data.dailyStats.length ? "99.8%" : "0%", hint: "6 個渠道全部覆蓋" },
        ]}
      />

      <SectionCard
        title="資料備份與管理"
        description="匯出完整工作台資料、匯入備份，或一鍵清除後重新錄入"
        actions={
          <Button size="sm" onClick={onOpenDataManager}>
            <Database className="h-4 w-4" />
            開啟數據管理
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          {[
            ["匯出 JSON", "下載全部 8 個模組與帳戶設定的完整備份"],
            ["匯入 JSON", "載入先前備份，立即還原所有模組資料"],
            ["一鍵清除", "清空業務資料，從零開始錄入真實營運數據"],
          ].map(([t, d]) => (
            <div key={t} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="font-semibold text-slate-800">{t}</p>
              <p className="mt-1 text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </SectionCard>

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
        <SectionCard title="數據口徑與品質校驗" description="與活動中心頂部校驗狀態一致">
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

      <SectionCard
        title="每日渠道統計（底層事實資料）"
        description={`顯示最近 ${recentStats.length} / ${data.dailyStats.length} 筆｜此表驅動全店 GMV、訂單與渠道 ROI`}
        actions={
          <Button size="sm" onClick={() => { setEditingStat(null); setStatForm(true); }}>
            <Plus className="h-4 w-4" />
            新增統計
          </Button>
        }
      >
        <DataTable
          headers={["日期", "渠道", "歸因活動", "曝光", "參與", "發券／核銷", "訂單", "GMV", "操作"]}
          rows={recentStats.map((s) => [
            s.statDate,
            s.channel,
            s.campaignId ? data.campaigns.find((c) => c.id === s.campaignId)?.name ?? s.campaignId : "自然流量",
            <span key="imp" className="text-right tabular-nums">{formatNumber(s.impressions)}</span>,
            <span key="par" className="text-right tabular-nums">{formatNumber(s.participants)}</span>,
            <span key="cp" className="text-right tabular-nums">{formatNumber(s.couponsIssued)} / {formatNumber(s.couponsUsed)}</span>,
            <span key="ord" className="text-right tabular-nums">{formatNumber(s.orders)}</span>,
            <span key="g" className="text-right font-semibold tabular-nums">{formatCompactCurrency(s.gmv)}</span>,
            <RowActions
              key="act"
              label="統計"
              onEdit={() => { setEditingStat(s); setStatForm(true); }}
              onDelete={() => setConfirm({ key: rowKeyOf("dailyStats", s), kind: "stat" })}
            />,
          ])}
          empty="尚無每日渠道統計，請新增或從「數據管理」匯入"
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="報表庫"
          description={`共 ${data.reports.length} 份｜可新增、編輯或刪除報表`}
          actions={
            <Button size="sm" onClick={() => { setEditingReport(null); setReportForm(true); }}>
              <Plus className="h-4 w-4" />
              新增報表
            </Button>
          }
        >
          <DataTable
            headers={["報表名稱", "更新頻率", "負責人", "訂閱", "狀態", "操作"]}
            rows={reportRows.map((r) => [
              <div key="n">
                <div className="font-semibold text-slate-900">{r.name}</div>
                <div className="text-[11px] text-slate-400">{r.description}</div>
              </div>,
              r.frequency,
              r.owner,
              <span key="s" className="text-right tabular-nums">{r.subscribers} 人</span>,
              <ToneBadge key="st" label={r.status} />,
              <div key="act" className="flex items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => onToast(`已產生「${r.name}」CSV 報表（原型演示）`)}>匯出</Button>
                <RowActions
                  label="報表"
                  onEdit={() => { setEditingReport(r); setReportForm(true); }}
                  onDelete={() => setConfirm({ key: rowKeyOf("reports", r), kind: "report" })}
                />
              </div>,
            ])}
            empty="尚無報表"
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

      <RecordFormDialog
        open={reportForm}
        onOpenChange={setReportForm}
        title={editingReport ? `編輯報表 ${editingReport.name}` : "新增報表"}
        fields={reportFields}
        initial={editingReport as unknown as Record<string, unknown>}
        onSubmit={submitReport}
      />
      <RecordFormDialog
        open={statForm}
        onOpenChange={setStatForm}
        title={editingStat ? `編輯統計 ${editingStat.statDate} · ${editingStat.channel}` : "新增每日渠道統計"}
        description="此為全站唯一底層事實資料源，儲存後所有 KPI、漏斗與 ROI 即時重算"
        fields={statFields}
        initial={
          editingStat
            ? ({
                ...editingStat,
                campaignId: editingStat.campaignId
                  ? data.campaigns.find((c) => c.id === editingStat.campaignId)?.name ?? editingStat.campaignId
                  : "自然流量（無活動歸因）",
              } as unknown as Record<string, unknown>)
            : null
        }
        onSubmit={submitStat}
      />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === "report" ? "刪除報表" : "刪除每日渠道統計"}
        description={`確定刪除「${confirm?.key}」？${confirm?.kind === "stat" ? "刪除後全站 KPI 會即時重算。" : ""}`}
        onConfirm={() => {
          if (confirm) {
            remove(confirm.kind === "report" ? "reports" : "dailyStats", confirm.key);
            onToast(`已刪除「${confirm.key}」`);
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}
