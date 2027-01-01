"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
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
  RowActions,
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CHANNELS, SEGMENTS } from "@/lib/config";
import { matchQuery, type CustomerRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

const TIERS = ["鑽石會員", "金卡會員", "銀卡會員", "普通會員"];
const STATES = ["活躍", "沉睡"];

const FIELDS: FormField[] = [
  { key: "id", label: "會員 ID", required: true, placeholder: "C-900001" },
  { key: "name", label: "姓名", required: true },
  { key: "tier", label: "會員層級", type: "select", options: TIERS, required: true },
  { key: "segment", label: "人群分層", type: "select", options: SEGMENTS.map((s) => s.label), required: true },
  { key: "orders", label: "累計訂單數", type: "number", min: 0, required: true },
  { key: "spend", label: "累計消費 (HK$)", type: "number", min: 0, required: true },
  { key: "lastOrder", label: "最近下單日", type: "date", required: true },
  { key: "channel", label: "常用渠道", type: "select", options: CHANNELS.map((c) => c.label), required: true },
  { key: "tags", label: "標籤", type: "tags", placeholder: "高價值、禮盒偏好", hint: "以逗號或「、」分隔" },
  { key: "state", label: "狀態", type: "select", options: STATES, required: true },
];

export function CustomersPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [segment, setSegment] = useState("全部");
  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const customers = data.customers;
  const rows = customers.filter(
    (c) =>
      (segment === "全部" || c.segment === segment) &&
      matchQuery(query, [c.id, c.name, c.tier, c.segment, c.channel, ...c.tags]),
  );

  const total = customers.length;
  const newCount = customers.filter((c) => c.segment === "新客拉新").length;
  const activeCount = customers.filter((c) => c.state === "活躍").length;
  const repeatRate = total ? customers.filter((c) => c.orders >= 2).length / total : 0;
  const totalSpend = customers.reduce((s, c) => s + c.spend, 0);

  const audience = useMemo(() => {
    return SEGMENTS.map((s) => {
      const list = customers.filter((c) => c.segment === s.label);
      const spend = list.reduce((sum, c) => sum + c.spend, 0);
      return {
        label: s.label,
        color: s.color,
        count: list.length,
        share: total ? list.length / total : 0,
        arpu: list.length ? spend / list.length : 0,
        repeat: list.length ? (list.filter((c) => c.orders >= 2).length / list.length) * 100 : 0,
      };
    }).filter((a) => a.count > 0);
  }, [customers, total]);

  const tierStats = TIERS.map((t) => ({
    label: t,
    count: customers.filter((c) => c.tier === t).length,
    spend: customers.filter((c) => c.tier === t).reduce((s, c) => s + c.spend, 0),
  }));
  const maxTier = Math.max(...tierStats.map((t) => t.count), 1);

  const submit = (values: Record<string, unknown>) => {
    const row = values as unknown as CustomerRow;
    upsert("customers", row);
    onToast(editing ? `已更新會員「${row.name}」` : `已新增會員「${row.name}」，人群結構已同步`);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="客戶運營" />
      <ModuleKpiGrid
        items={[
          { label: "已錄入會員", value: formatNumber(total), hint: "工作台會員名單" },
          { label: "新客拉新", value: formatNumber(newCount), hint: "名單中新客分層" },
          { label: "活躍會員", value: formatNumber(activeCount), hint: "近 90 天有互動" },
          { label: "90 天復購率", value: formatPercent(repeatRate), hint: "下單 ≥ 2 次會員佔比" },
          { label: "名單累計消費", value: formatCompactCurrency(totalSpend), hint: "依已錄入消費金額合計" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="五大人群參與結構" description="依已錄入會員名單即時聚合">
          {audience.length ? (
            <>
              <DonutChart
                parts={audience.map((a) => ({ label: a.label, value: a.count, color: a.color }))}
                centerTop={formatNumber(total)}
                centerSub="總會員數"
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
                    <span key="s" className="text-right tabular-nums">{formatPercent(a.share)}</span>,
                    <span key="a" className="text-right tabular-nums">{formatCurrency(a.arpu)}</span>,
                    <span key="r" className="text-right tabular-nums">{a.repeat.toFixed(1)}%</span>,
                  ])}
                />
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無會員資料，請按「新增會員」錄入</p>
          )}
        </SectionCard>
        <SectionCard title="會員等級分佈" description="依近 12 個月累計消費分級">
          {tierStats.map((t, i) => (
            <BarRow
              key={t.label}
              label={t.label}
              value={t.count}
              max={maxTier}
              color={["#4f46e5", "#6366f1", "#0284c7", "#94a3b8"][i]}
              right={`${t.count} 人 · ${formatCompactCurrency(t.spend)}`}
            />
          ))}
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            新增或編輯會員後，等級分佈、ARPU 與復購率會即時重新計算。
          </p>
        </SectionCard>
      </div>

      <SectionCard
        title="會員名單"
        description={`顯示 ${rows.length} / ${customers.length} 位｜可新增、編輯或刪除`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onToast("已產生「會員分層」CSV 名單（原型演示）")}>匯出名單</Button>
            <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              新增會員
            </Button>
          </div>
        }
      >
        <div className="mb-4">
          <ChipFilter options={["全部", ...SEGMENTS.map((a) => a.label)]} value={segment} onChange={setSegment} />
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
            <div key="act" className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => setSelected(c)}>查看</Button>
              <RowActions
                label="會員"
                onEdit={() => { setEditing(c); setFormOpen(true); }}
                onDelete={() => setConfirmKey(rowKeyOf("customers", c))}
              />
            </div>,
          ])}
          empty="尚無會員，請新增或從「數據管理」匯入"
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
          actions={
            <>
              <Button size="sm" onClick={() => { setSelected(null); setEditing(selected); setFormOpen(true); }}>編輯會員</Button>
              <Button size="sm" variant="outline" onClick={() => onToast(`已將 ${selected.name} 加入 618 觸達名單`)}>加入 618 觸達名單</Button>
            </>
          }
        />
      ) : null}

      <RecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `編輯會員 ${editing.id}` : "新增會員"}
        description="錄入後同步更新人群結構、等級分佈與復購率"
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown>}
        onSubmit={submit}
      />
      <ConfirmDialog
        open={confirmKey !== null}
        onOpenChange={(open) => !open && setConfirmKey(null)}
        title="刪除會員"
        description={`確定刪除會員「${confirmKey}」？此操作會同時更新人群與等級統計。`}
        onConfirm={() => {
          if (confirmKey) {
            remove("customers", confirmKey);
            onToast(`已刪除會員「${confirmKey}」`);
          }
          setConfirmKey(null);
        }}
      />
    </div>
  );
}
