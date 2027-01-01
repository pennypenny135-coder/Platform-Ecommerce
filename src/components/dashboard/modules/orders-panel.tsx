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
import { CHANNELS } from "@/lib/config";
import { dayLabels, matchQuery, seededTrend, type OrderRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

const STATUS_OPTIONS = ["全部", "待出貨", "配送中", "已出貨", "已完成", "售後中", "未出貨"];
const PAY_OPTIONS = ["已付款", "待付款", "已退款"];
const SHIP_OPTIONS = ["待出貨", "配送中", "已出貨", "已完成", "售後中", "未出貨"];
const STATUS_COLORS: Record<string, string> = {
  已完成: "#059669", 待出貨: "#d97706", 配送中: "#0284c7",
  已出貨: "#6366f1", 未出貨: "#94a3b8", 售後中: "#e11d48",
};

export function OrdersPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [status, setStatus] = useState("全部");
  const [channel, setChannel] = useState("全部");
  const [selected, setSelected] = useState<OrderRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OrderRow | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const fields: FormField[] = useMemo(() => [
    { key: "no", label: "訂單號", required: true, placeholder: "SO-270615-9001" },
    { key: "channel", label: "渠道", type: "select", options: CHANNELS.map((c) => c.label), required: true },
    { key: "customer", label: "客戶姓名", required: true },
    { key: "items", label: "商品件數", type: "number", min: 1, required: true },
    { key: "amount", label: "訂單金額 (HK$)", type: "number", min: 0, required: true },
    { key: "pay", label: "付款狀態", type: "select", options: PAY_OPTIONS, required: true },
    { key: "ship", label: "物流狀態", type: "select", options: SHIP_OPTIONS, required: true },
    { key: "time", label: "下單時間", placeholder: "06-15 15:00", required: true },
    { key: "warehouse", label: "出貨倉別", type: "select", options: data.warehouses.map((w) => w.name), required: true },
  ], [data.warehouses]);

  const rows = data.orders.filter(
    (o) =>
      (status === "全部" || o.ship === status) &&
      (channel === "全部" || o.channel === channel) &&
      matchQuery(query, [o.no, o.customer, o.channel, o.pay, o.ship, o.warehouse]),
  );

  const total = data.orders.length;
  const pending = data.orders.filter((o) => o.ship === "待出貨").length;
  const shipping = data.orders.filter((o) => o.ship === "配送中").length;
  const afterSales = data.orders.filter((o) => o.ship === "售後中" || o.pay === "已退款").length;
  const onTime = total ? ((total - pending - afterSales) / total) * 100 : 0;

  const days = dayLabels(14);
  const daily = seededTrend(Math.max(total, 1), 202, 14, 0.005, 0.34).map((v) => Math.round(v));

  const statusParts = SHIP_OPTIONS.map((s) => ({
    label: s,
    value: data.orders.filter((o) => o.ship === s).length,
    color: STATUS_COLORS[s],
  })).filter((p) => p.value > 0);

  const submit = (values: Record<string, unknown>) => {
    const row = values as unknown as OrderRow;
    upsert("orders", row);
    onToast(editing ? `已更新訂單「${row.no}」` : `已新增訂單「${row.no}」，圖表與 KPI 已同步`);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="訂單中台" />
      <ModuleKpiGrid
        items={[
          { label: "已錄入訂單", value: `${formatNumber(total)} 單`, hint: "工作台明細即時統計" },
          { label: "待出貨", value: `${formatNumber(pending)} 單`, hint: "需在 24h 內出庫" },
          { label: "配送中", value: `${formatNumber(shipping)} 單`, hint: "在途包裹" },
          { label: "售後中", value: `${formatNumber(afterSales)} 單`, hint: "退換貨／已退款" },
          { label: "按時履約率", value: `${onTime.toFixed(1)}%`, hint: "已出貨＋已完成佔比" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="訂單量日趨勢" description="近 14 日｜以工作台已錄入訂單量為基準">
          <BarTrend labels={days} values={daily} formatY={(v) => formatNumber(v)} />
        </SectionCard>
        <SectionCard title="訂單狀態分佈" description="依已錄入明細即時聚合">
          {statusParts.length ? (
            <DonutChart
              parts={statusParts}
              centerTop={formatNumber(total)}
              centerSub="總訂單數"
            />
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無訂單資料，請按「新增訂單」錄入</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="訂單明細"
        description={`顯示 ${rows.length} / ${data.orders.length} 筆｜可新增、編輯或刪除，所有統計即時聯動`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onToast("已產生「訂單中台」CSV 報表（原型演示）")}>匯出訂單</Button>
            <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              新增訂單
            </Button>
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ChipFilter options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            aria-label="渠道篩選"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="全部">全部渠道</option>
            {CHANNELS.map((c) => (
              <option key={c.key} value={c.label}>{c.label}</option>
            ))}
          </select>
        </div>
        <DataTable
          headers={["訂單號", "渠道", "客戶", "件數", "訂單金額", "付款", "物流狀態", "下單時間", "操作"]}
          rows={rows.map((o) => [
            <span key="no" className="font-mono text-[11px]">{o.no}</span>,
            o.channel,
            o.customer,
            <span key="items" className="text-right tabular-nums">{o.items}</span>,
            <span key="amt" className="text-right font-semibold tabular-nums">{formatCurrency(o.amount)}</span>,
            <ToneBadge key="pay" label={o.pay} />,
            <ToneBadge key="ship" label={o.ship} />,
            o.time,
            <div key="act" className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => setSelected(o)}>查看</Button>
              <RowActions
                label="訂單"
                onEdit={() => { setEditing(o); setFormOpen(true); }}
                onDelete={() => setConfirmKey(rowKeyOf("orders", o))}
              />
            </div>,
          ])}
          empty="尚無訂單，請新增或從「數據管理」匯入"
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="履約時效與異常" description="倉庫出庫與配送準時率">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["付款 → 出庫平均耗時", "3.8 小時"],
              ["出庫 → 簽收平均耗時", "1.6 天"],
              ["24h 未按時出庫訂單", `${pending} 單`],
              ["物流異常攔截", `${afterSales} 單`],
            ].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2.5">
                <span className="text-slate-600">{l}</span>
                <span className={`font-semibold ${l.includes("未按時") ? "text-rose-600" : "text-slate-900"}`}>{v}</span>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="支付方式與配送地區" description="本月已支付訂單結構">
          <p className="mb-2 text-[11px] font-semibold text-slate-500">支付方式</p>
          <BarRow label="信用卡" value={48} max={100} right="48%" />
          <BarRow label="支付寶HK" value={22} max={100} color="#0284c7" right="22%" />
          <BarRow label="Apple / Google Pay" value={17} max={100} color="#059669" right="17%" />
          <p className="mb-2 mt-4 text-[11px] font-semibold text-slate-500">配送地區</p>
          <BarRow label="中國香港" value={78} max={100} right="78%" />
          <BarRow label="中國澳門" value={9} max={100} color="#0284c7" right="9%" />
          <BarRow label="中國台灣" value={7} max={100} color="#059669" right="7%" />
          <BarRow label="其他海外地區" value={6} max={100} color="#94a3b8" right={formatPercent(0.06)} />
        </SectionCard>
      </div>

      {selected ? (
        <DetailDrawer
          title={selected.no}
          subtitle="訂單履約詳情"
          onClose={() => setSelected(null)}
          pairs={[
            { label: "渠道", value: selected.channel },
            { label: "客戶", value: selected.customer },
            { label: "商品件數", value: `${selected.items} 件` },
            { label: "訂單金額", value: formatCurrency(selected.amount) },
            { label: "付款狀態", value: <ToneBadge label={selected.pay} /> },
            { label: "物流狀態", value: <ToneBadge label={selected.ship} /> },
            { label: "出貨倉別", value: selected.warehouse },
            { label: "下單時間", value: `2027-${selected.time}` },
          ]}
          actions={
            <>
              <Button size="sm" onClick={() => { setSelected(null); setEditing(selected); setFormOpen(true); }}>編輯訂單</Button>
              <Button size="sm" variant="outline" onClick={() => onToast(`已觸發「${selected.no}」催出貨／物流查詢`)}>催出貨 / 查物流</Button>
              <Button size="sm" variant="outline" onClick={() => { setSelected(null); onNavigate("tickets"); }}>查看售後工單</Button>
            </>
          }
        />
      ) : null}

      <RecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `編輯訂單 ${editing.no}` : "新增訂單"}
        description="錄入後即時同步 KPI、狀態分佈與日趨勢"
        fields={fields}
        initial={editing as unknown as Record<string, unknown>}
        onSubmit={submit}
      />
      <ConfirmDialog
        open={confirmKey !== null}
        onOpenChange={(open) => !open && setConfirmKey(null)}
        title="刪除訂單"
        description={`確定刪除訂單「${confirmKey}」？此操作會同時更新本模組的 KPI 與圖表。`}
        onConfirm={() => {
          if (confirmKey) {
            remove("orders", confirmKey);
            onToast(`已刪除訂單「${confirmKey}」`);
          }
          setConfirmKey(null);
        }}
      />
    </div>
  );
}
