"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import {
  BarRow,
  BarTrend,
  ChipFilter,
  DataTable,
  DetailDrawer,
  DonutChart,
  ModuleKpiGrid,
  RowActions,
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { dayLabels, matchQuery, seededTrend, type TicketRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import { formatNumber } from "@/lib/utils";

const STATUS_OPTIONS = ["全部", "待處理", "進行中", "已完成"];
const TICKET_TYPES = ["退貨申請", "物流異常", "商品損毀", "退款查詢", "換貨申請", "訂單查詢"];
const TYPE_COLORS: Record<string, string> = {
  退貨申請: "#4f46e5", 物流異常: "#e11d48", 商品損毀: "#d97706",
  退款查詢: "#0284c7", 換貨申請: "#8b5cf6", 訂單查詢: "#94a3b8",
};

const FIELDS: FormField[] = [
  { key: "id", label: "工單號", required: true, placeholder: "TK-270615-099" },
  { key: "type", label: "類型", type: "select", options: TICKET_TYPES, required: true },
  { key: "order", label: "關聯訂單", required: true, placeholder: "SO-270615-8842" },
  { key: "customer", label: "客戶", required: true },
  { key: "priority", label: "優先級", type: "select", options: ["高", "中", "低"], required: true },
  { key: "status", label: "狀態", type: "select", options: ["待處理", "進行中", "已完成"], required: true },
  { key: "owner", label: "負責人", required: true },
  { key: "sla", label: "SLA", placeholder: "剩 2h 45m / 已結案", required: true },
  { key: "time", label: "建立時間 (MM-DD HH:mm)", placeholder: "06-15 15:00", required: true },
];

export function TicketsPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [status, setStatus] = useState("全部");
  const [priority, setPriority] = useState("全部");
  const [selected, setSelected] = useState<TicketRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TicketRow | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const rows = data.tickets.filter(
    (t) =>
      (status === "全部" || t.status === status) &&
      (priority === "全部" || t.priority === priority) &&
      matchQuery(query, [t.id, t.type, t.order, t.customer, t.owner, t.status]),
  );

  const total = data.tickets.length;
  const pending = data.tickets.filter((t) => t.status === "待處理");
  const highPending = pending.filter((t) => t.priority === "高").length;
  const done = data.tickets.filter((t) => t.status === "已完成").length;
  const resolution = total ? (done / total) * 100 : 0;

  const days = dayLabels(14);
  const incoming = seededTrend(Math.max(total, 1), 303, 14, 0.002, 0.42).map((v) => Math.round(v));
  const resolved = incoming.map((v) => Math.round(v * (total ? Math.max(0.2, Math.min(1, resolution / 100)) : 0.5)));

  const typeParts = TICKET_TYPES.map((t) => ({
    label: t,
    value: data.tickets.filter((x) => x.type === t).length,
    color: TYPE_COLORS[t],
  })).filter((p) => p.value > 0);

  const submit = (values: Record<string, unknown>) => {
    const row = values as unknown as TicketRow;
    upsert("tickets", row);
    onToast(editing ? `已更新工單「${row.id}」` : `已新增工單「${row.id}」，KPI 與類型分佈已同步`);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="售後工單" />
      <ModuleKpiGrid
        items={[
          { label: "待處理工單", value: formatNumber(pending.length), hint: `含 ${highPending} 筆高優先級` },
          { label: "已錄入工單", value: formatNumber(total), hint: "工作台即時統計" },
          { label: "已結案工單", value: formatNumber(done), hint: `結案率 ${resolution.toFixed(1)}%` },
          { label: "平均首次響應", value: "12 分鐘", hint: "目標 ≤ 15 分鐘" },
          { label: "退換貨率", value: "2.1%", hint: "退換貨訂單 ÷ 總訂單" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="工單量與結案量日趨勢" description="近 14 日｜以已錄入工單量為基準，柱狀＝新進、折線＝結案">
          <BarTrend labels={days} values={incoming} lineValues={resolved} />
        </SectionCard>
        <SectionCard title="工單類型分佈" description="依已錄入工單即時聚合">
          {typeParts.length ? (
            <DonutChart parts={typeParts} centerTop={formatNumber(total)} centerSub="本月工單" />
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無工單資料，請按「新增工單」錄入</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="工單明細"
        description={`顯示 ${rows.length} / ${data.tickets.length} 筆｜可新增、編輯或刪除`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onToast("已產生「售後工單」CSV 報表（原型演示）")}>匯出工單</Button>
            <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              新增工單
            </Button>
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ChipFilter options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            aria-label="優先級篩選"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="全部">全部優先級</option>
            <option value="高">高</option>
            <option value="中">中</option>
            <option value="低">低</option>
          </select>
        </div>
        <DataTable
          headers={["工單號", "類型", "關聯訂單", "客戶", "優先級", "狀態", "負責人", "SLA", "建立時間", "操作"]}
          rows={rows.map((t) => [
            <span key="id" className="font-mono text-[11px]">{t.id}</span>,
            t.type,
            <span key="o" className="font-mono text-[11px]">{t.order}</span>,
            t.customer,
            <ToneBadge key="p" label={t.priority} />,
            <ToneBadge key="s" label={t.status} />,
            t.owner,
            <span key="sla" className={`font-semibold ${t.sla.startsWith("剩 1") ? "text-rose-600" : ""}`}>{t.sla}</span>,
            t.time,
            <div key="act" className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => setSelected(t)}>查看</Button>
              <RowActions
                label="工單"
                onEdit={() => { setEditing(t); setFormOpen(true); }}
                onDelete={() => setConfirmKey(rowKeyOf("tickets", t))}
              />
            </div>,
          ])}
          empty="尚無工單，請新增或從「數據管理」匯入"
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="SLA 達成率" description="依優先級｜目標 ≥ 95%">
          <BarRow label="高優先級（4h 內首批）" value={96.2} max={100} color="#e11d48" right="96.2%" />
          <BarRow label="中優先級（8h 內首批）" value={98.4} max={100} color="#d97706" right="98.4%" />
          <BarRow label="低優先級（24h 內首批）" value={99.1} max={100} color="#059669" right="99.1%" />
        </SectionCard>
        <SectionCard title="退貨原因 Top 5 與改善建議" description="近 30 日退貨申請統計">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["尺寸／規格不符", "28%"],
              ["商品損毀", "22%"],
              ["物流延誤", "19%"],
              ["與描述不符", "17%"],
              ["其他", "14%"],
            ].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2">
                <span className="text-slate-600">{l}</span>
                <span className="font-semibold tabular-nums text-slate-900">{v}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            建議：商品頁補充尺寸對照表、強化易碎品包裝，並與物流供應商覆核 618 高峰期時效。
          </p>
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => onNavigate("orders")}>查看關聯訂單</Button>
          </div>
        </SectionCard>
      </div>

      {selected ? (
        <DetailDrawer
          title={selected.id}
          subtitle="售後工單詳情"
          onClose={() => setSelected(null)}
          pairs={[
            { label: "類型", value: selected.type },
            { label: "關聯訂單", value: selected.order },
            { label: "客戶", value: selected.customer },
            { label: "優先級", value: <ToneBadge label={selected.priority} /> },
            { label: "狀態", value: <ToneBadge label={selected.status} /> },
            { label: "負責人", value: selected.owner },
            { label: "SLA", value: selected.sla },
            { label: "建立時間", value: `2027-${selected.time}` },
          ]}
          actions={
            <>
              <Button size="sm" onClick={() => { setSelected(null); setEditing(selected); setFormOpen(true); }}>編輯工單</Button>
              <Button size="sm" variant="outline" onClick={() => onToast(`已接手處理工單 ${selected.id}`)}>接手處理</Button>
            </>
          }
        />
      ) : null}

      <RecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `編輯工單 ${editing.id}` : "新增工單"}
        description="錄入後同步更新待處理量、結案率與類型分佈"
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown>}
        onSubmit={submit}
      />
      <ConfirmDialog
        open={confirmKey !== null}
        onOpenChange={(open) => !open && setConfirmKey(null)}
        title="刪除工單"
        description={`確定刪除工單「${confirmKey}」？此操作會同時更新 KPI 與類型分佈。`}
        onConfirm={() => {
          if (confirmKey) {
            remove("tickets", confirmKey);
            onToast(`已刪除工單「${confirmKey}」`);
          }
          setConfirmKey(null);
        }}
      />
    </div>
  );
}
