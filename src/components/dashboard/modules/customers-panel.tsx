"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import {
  BarRow,
  ChipFilter,
  DataTable,
  DetailDrawer,
  DonutChart,
  LineTrend,
  ModuleKpiGrid,
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CUSTOMERS, matchQuery, type CustomerRow } from "@/lib/module-data";
import { formatCurrency, formatNumber } from "@/lib/utils";

const ARPU: Record<string, number> = { 新客拉新: 282, 會員老客: 496, 高潛用戶: 412, 價格敏感: 238, 沉睡喚醒: 164 };
const REPURCHASE: Record<string, string> = { 新客拉新: "12.4%", 會員老客: "68.2%", 高潛用戶: "41.5%", 價格敏感: "26.8%", 沉睡喚醒: "8.1%" };

export function CustomersPanel({ query, metrics, onToast, onNavigate }: ModulePanelProps) {
  const [segment, setSegment] = useState("全部");
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  const audience = metrics.audience;
  const segTotal = audience.reduce((s, a) => s + a.count, 0);
  const rows = CUSTOMERS.filter(
    (c) =>
      (segment === "全部" || c.segment === segment) &&
      matchQuery(query, [c.id, c.name, c.tier, c.segment, c.channel, ...c.tags]),
  );

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="客戶運營" />
      <ModuleKpiGrid
        items={[
          { label: "總會員數", value: "386,420", hint: "全渠道去重會員", change: 0.084 },
          { label: "本月新增會員", value: formatNumber(metrics.totals.segments.newCustomers), hint: "首單轉會員", change: 0.998 },
          { label: "活躍參與人數", value: formatNumber(segTotal), hint: "本月參與活動獨立用戶", change: 0.998 },
          { label: "90 天復購率", value: "38.6%", hint: "下單 ≥ 2 次會員佔比", change: 0.021 },
          { label: "會員成交佔比", value: "72.4%", hint: "會員 GMV ÷ 全店 GMV", change: 0.036 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="五大人群參與結構" description={`與活動中心人群口徑一致｜總參與人數 ${formatNumber(segTotal)}`}>
          <DonutChart
            parts={audience.map((a) => ({ label: a.label, value: a.count, color: a.color }))}
            centerTop={formatNumber(segTotal)}
            centerSub="總參與人數"
          />
          <div className="mt-4 overflow-x-auto">
            <DataTable
              headers={["人群", "人數", "佔比", "ARPU", "復購率"]}
              rows={audience.map((a) => [
                <span key="l" className="flex items-center gap-1.5">
                  <i className="inline-block h-2 w-2 rounded-sm" style={{ background: a.color }} />
                  {a.label}
                </span>,
                <span key="n" className="text-right tabular-nums">{formatNumber(a.count)}</span>,
                <span key="s" className="text-right tabular-nums">{(a.share * 100).toFixed(1)}%</span>,
                <span key="a" className="text-right tabular-nums">HK${ARPU[a.label] ?? "—"}</span>,
                <span key="r" className="text-right tabular-nums">{REPURCHASE[a.label] ?? "—"}</span>,
              ])}
            />
          </div>
        </SectionCard>
        <SectionCard title="會員等級分佈" description="依近 12 個月累計消費分級">
          <BarRow label="鑽石會員" value={12} max={100} right="1.2% · 貢獻 31%" />
          <BarRow label="金卡會員" value={23} max={100} color="#6366f1" right="2.3% · 貢獻 27%" />
          <BarRow label="銀卡會員" value={31} max={100} color="#0284c7" right="3.1% · 貢獻 21%" />
          <BarRow label="普通會員" value={100} max={100} color="#94a3b8" right="93.4% · 貢獻 21%" />
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            Top 3.5% 高價值會員貢獻 58% 成交額，建議 618 優先發放專屬階梯券。
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="會員名單"
        description={`顯示 ${rows.length} / ${CUSTOMERS.length} 位｜點擊會員查看 RFM 與標籤`}
        actions={<Button size="sm" variant="outline" onClick={() => onToast("已產生「會員分層」CSV 名單（原型演示）")}>匯出名單</Button>}
      >
        <div className="mb-4">
          <ChipFilter options={["全部", ...audience.map((a) => a.label)]} value={segment} onChange={setSegment} />
        </div>
        <DataTable
          headers={["會員 ID / 姓名", "層級", "人群分層", "訂單數", "累計消費", "最近下單", "標籤", "狀態", "操作"]}
          rows={rows.map((c) => [
            <div key="id">
              <div className="font-semibold text-slate-900">{c.name}</div>
              <div className="font-mono text-[11px] text-slate-400">{c.id}</div>
            </div>,
            c.tier,
            c.segment,
            <span key="o" className="text-right tabular-nums">{c.orders}</span>,
            <span key="s" className="text-right tabular-nums">{formatCurrency(c.spend)}</span>,
            c.lastOrder,
            <span key="t" className="flex flex-wrap gap-1">{c.tags.map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{t}</span>)}</span>,
            <ToneBadge key="st" label={c.state} />,
            <Button key="act" size="sm" variant="outline" onClick={() => setSelected(c)}>查看</Button>,
          ])}
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="新客留存曲線" description="2027 年 5 月新客追蹤｜D1 / D7 / D14 / D30">
          <LineTrend
            labels={["D1", "D3", "D7", "D14", "D30"]}
            series={[{ label: "留存率", color: "#4f46e5", values: [62, 48, 38, 26, 18] }]}
            formatY={(v) => `${v.toFixed(0)}%`}
          />
        </SectionCard>
        <SectionCard title="觸達排程" description="與活動排期及待辦名單校驗聯動">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["待處理", "6 月會員日短訊觸達名單校驗（逾期）", "王曉彤"],
              ["配送中", "618 階梯券 EDM · 會員老客 27,800 人", "06-16 10:00"],
              ["配送中", "沉睡喚醒推送 · 11,621 人", "06-18 20:00"],
              ["已完成", "新客首單券歡迎訊息 · 31,176 人", "06-15 09:00"],
            ].map(([tone, text, right], i) => (
              <div key={i} className="flex items-center gap-2 py-2.5">
                <ToneBadge label={tone} />
                <span className="min-w-0 flex-1 truncate text-slate-700">{text}</span>
                <span className="shrink-0 text-slate-500">{right}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => onNavigate("campaigns")}>查看活動待辦</Button>
          </div>
        </SectionCard>
      </div>

      {selected ? (
        <DetailDrawer
          title={selected.name}
          subtitle={selected.id}
          onClose={() => setSelected(null)}
          pairs={[
            { label: "會員層級", value: selected.tier },
            { label: "人群分層", value: selected.segment },
            { label: "累計訂單", value: `${selected.orders} 單` },
            { label: "累計消費", value: formatCurrency(selected.spend) },
            { label: "最近下單", value: selected.lastOrder },
            { label: "常用渠道", value: selected.channel },
            { label: "標籤", value: <span className="flex flex-wrap gap-1">{selected.tags.map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">{t}</span>)}</span> },
            { label: "狀態", value: <ToneBadge label={selected.state} /> },
          ]}
          actions={<Button size="sm" onClick={() => onToast(`已將 ${selected.name} 加入 618 觸達名單`)}>加入 618 觸達名單</Button>}
        />
      ) : null}
    </div>
  );
}
