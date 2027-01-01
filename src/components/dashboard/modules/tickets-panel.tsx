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
import { TICKETS, dayLabels, matchQuery, seededTrend, type TicketRow } from "@/lib/module-data";

const STATUS_OPTIONS = ["全部", "待處理", "進行中", "已完成"];

export function TicketsPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const [status, setStatus] = useState("全部");
  const [priority, setPriority] = useState("全部");
  const [selected, setSelected] = useState<TicketRow | null>(null);

  const rows = TICKETS.filter(
    (t) =>
      (status === "全部" || t.status === status) &&
      (priority === "全部" || t.priority === priority) &&
      matchQuery(query, [t.id, t.type, t.order, t.customer, t.owner, t.status]),
  );

  const days = dayLabels(14);
  const incoming = seededTrend(96, 303, 14, 0.002, 0.42).map((v) => Math.round(v));
  const resolved = incoming.map((v) => Math.round(v * 0.96));

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="售後工單" />
      <ModuleKpiGrid
        items={[
          { label: "待處理工單", value: "128", hint: "含 4 筆高優先級", change: -12 / 140 },
          { label: "平均首次響應", value: "12 分鐘", hint: "目標 ≤ 15 分鐘", change: -3 / 15 },
          { label: "平均結案時長", value: "6.4 小時", hint: "目標 ≤ 8 小時", change: -0.8 / 7.2 },
          { label: "客戶滿意度", value: "4.7 / 5", hint: "結案後滿意度調研", change: 0.022 },
          { label: "退換貨率", value: "2.1%", hint: "退換貨訂單 ÷ 總訂單", change: -0.003 / 0.024 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="工單量與結案量日趨勢" description="近 14 日｜柱狀＝新進工單，折線＝結案工單">
          <BarTrend labels={days} values={incoming} lineValues={resolved} />
        </SectionCard>
        <SectionCard title="工單類型分佈" description="本月共 1,202 單">
          <DonutChart
            parts={[
              { label: "退貨申請", value: 412, color: "#4f46e5" },
              { label: "物流異常", value: 286, color: "#e11d48" },
              { label: "商品損毀", value: 194, color: "#d97706" },
              { label: "退款查詢", value: 178, color: "#0284c7" },
              { label: "換貨／其他", value: 132, color: "#94a3b8" },
            ]}
            centerTop="1,202"
            centerSub="本月工單"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="工單明細"
        description={`顯示 ${rows.length} / ${TICKETS.length} 筆｜點擊查看處理詳情`}
        actions={<Button size="sm" variant="outline" onClick={() => onToast("已產生「售後工單」CSV 報表（原型演示）")}>匯出工單</Button>}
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
            <Button key="act" size="sm" variant="outline" onClick={() => setSelected(t)}>查看</Button>,
          ])}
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
          actions={<Button size="sm" onClick={() => onToast(`已接手處理工單 ${selected.id}`)}>接手處理</Button>}
        />
      ) : null}
    </div>
  );
}
