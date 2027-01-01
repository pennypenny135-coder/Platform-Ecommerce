"use client";

import { useState } from "react";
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
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CHANNELS } from "@/lib/config";
import { ORDERS, dayLabels, matchQuery, seededTrend, type OrderRow } from "@/lib/module-data";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

const STATUS_OPTIONS = ["全部", "待出貨", "配送中", "已出貨", "已完成", "售後中"];

export function OrdersPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const [status, setStatus] = useState("全部");
  const [channel, setChannel] = useState("全部");
  const [selected, setSelected] = useState<OrderRow | null>(null);

  const rows = ORDERS.filter(
    (o) =>
      (status === "全部" || o.ship === status) &&
      (channel === "全部" || o.channel === channel) &&
      matchQuery(query, [o.no, o.customer, o.channel, o.pay, o.ship, o.warehouse]),
  );

  const days = dayLabels(14);
  const daily = seededTrend(3842, 202, 14, 0.005, 0.34).map((v) => Math.round(v));

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="訂單中台" />
      <ModuleKpiGrid
        items={[
          { label: "今日訂單數", value: "3,842 單", hint: "跨平台已下單", change: 0.942 },
          { label: "待出貨", value: "1,264 單", hint: "需在 24h 內出庫", change: -0.063 },
          { label: "配送中", value: "892 單", hint: "在途包裹", change: 0.128 },
          { label: "售後中", value: "46 單", hint: "退換貨／異常", change: 0.07 },
          { label: "按時出貨率", value: "98.2%", hint: "24 小時內出庫", change: 0.006 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="訂單量與成交額日趨勢" description="近 14 日｜柱狀＝訂單數，浮動顯示成品金額">
          <BarTrend labels={days} values={daily} formatY={(v) => formatNumber(v)} />
        </SectionCard>
        <SectionCard title="訂單狀態分佈" description="全渠道進行中與已完成訂單">
          <DonutChart
            parts={[
              { label: "已完成", value: 48210, color: "#059669" },
              { label: "待出貨", value: 12640, color: "#d97706" },
              { label: "配送中", value: 8920, color: "#0284c7" },
              { label: "待付款", value: 1188, color: "#94a3b8" },
              { label: "售後中", value: 462, color: "#e11d48" },
            ]}
            centerTop="58,420"
            centerSub="總訂單數"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="訂單明細"
        description={`顯示 ${rows.length} / ${ORDERS.length} 筆｜點擊任一筆查看履約詳情`}
        actions={<Button size="sm" variant="outline" onClick={() => onToast("已產生「訂單中台」CSV 報表（原型演示）")}>匯出訂單</Button>}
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
            <Button key="act" size="sm" variant="outline" onClick={() => setSelected(o)}>查看</Button>,
          ])}
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="履約時效與異常" description="倉庫出庫與配送準時率">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["付款 → 出庫平均耗時", "3.8 小時"],
              ["出庫 → 簽收平均耗時", "1.6 天"],
              ["24h 未按時出庫訂單", "12 單"],
              ["物流異常攔截", "7 單"],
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
              <Button size="sm" onClick={() => onToast(`已觸發「${selected.no}」催出貨／物流查詢`)}>催出貨 / 查物流</Button>
              <Button size="sm" variant="outline" onClick={() => { setSelected(null); onNavigate("tickets"); }}>查看售後工單</Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}
