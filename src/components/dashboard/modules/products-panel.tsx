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
  ModuleKpiGrid,
  RowActions,
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CHANNELS } from "@/lib/config";
import { matchQuery, type ProductRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";

const STATUS_OPTIONS = ["全部", "在售", "低庫存", "積壓"];
const PRODUCT_STATUS = ["在售", "低庫存", "積壓"];
const CATEGORY_COLORS = ["#4f46e5", "#6366f1", "#0284c7", "#059669", "#d97706", "#94a3b8"];
const STATUS_COLORS: Record<string, string> = { 在售: "#059669", 低庫存: "#e11d48", 積壓: "#d97706" };

const FIELDS: FormField[] = [
  { key: "sku", label: "SKU 編碼", required: true, placeholder: "HK-XX-0001" },
  { key: "name", label: "商品名稱", required: true },
  { key: "category", label: "分類", required: true, placeholder: "美妝護膚" },
  { key: "price", label: "售價 (HK$)", type: "number", min: 0, required: true },
  { key: "cost", label: "單位成本 (HK$)", type: "number", min: 0, required: true },
  { key: "stock", label: "現存庫存", type: "number", min: 0, required: true },
  { key: "sold", label: "本月銷量", type: "number", min: 0, required: true },
  { key: "channel", label: "主渠道", type: "select", options: CHANNELS.map((c) => c.label), required: true },
  { key: "status", label: "商品狀態", type: "select", options: PRODUCT_STATUS, required: true },
];

export function ProductsPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [status, setStatus] = useState("全部");
  const [category, setCategory] = useState("全部");
  const [selected, setSelected] = useState<ProductRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  const products = data.products;
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => map.set(p.category, (map.get(p.category) ?? 0) + p.sold * p.price));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const rows = products.filter(
    (p) =>
      (status === "全部" || p.status === status) &&
      (category === "全部" || p.category === category) &&
      matchQuery(query, [p.sku, p.name, p.category, p.channel, p.status]),
  );

  const total = products.length;
  const active = products.filter((p) => p.status === "在售").length;
  const low = products.filter((p) => p.status === "低庫存" || p.stock < 50);
  const overstock = products.filter((p) => p.status === "積壓");
  const activeSold = products.filter((p) => p.sold > 0).length;
  const gmv = products.reduce((s, p) => s + p.sold * p.price, 0);
  const grossProfit = products.reduce((s, p) => s + p.sold * (p.price - p.cost), 0);

  const priceBands = [
    { label: "HK$200 以下", min: 0, max: 200, color: "#94a3b8" },
    { label: "HK$200–500", min: 200, max: 500, color: "#6366f1" },
    { label: "HK$500–1,000", min: 500, max: 1000, color: "#4f46e5" },
    { label: "HK$1,000 以上", min: 1000, max: Infinity, color: "#059669" },
  ].map((b) => ({
    ...b,
    value: products.filter((p) => p.price >= b.min && p.price < b.max).reduce((s, p) => s + p.sold * p.price, 0),
  }));
  const maxBand = Math.max(...priceBands.map((b) => b.value), 1);

  const statusParts = PRODUCT_STATUS.map((s) => ({
    label: s,
    value: products.filter((p) => p.status === s).length,
    color: STATUS_COLORS[s],
  })).filter((p) => p.value > 0);

  const submit = (values: Record<string, unknown>) => {
    const row = values as unknown as ProductRow;
    upsert("products", row);
    onToast(editing ? `已更新商品「${row.name}」` : `已新增商品「${row.name}」，KPI 與品類排行已同步`);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="商品庫" />
      <ModuleKpiGrid
        items={[
          { label: "已錄入 SKU", value: formatNumber(total), hint: `其中 ${active} 項正常在售` },
          { label: "本月動銷率", value: total ? formatPercent(activeSold / total) : "—", hint: `${activeSold} / ${total} SKU 有銷量` },
          { label: "低庫存預警", value: `${low.length} SKU`, hint: "低於 50 件或標記低庫存" },
          { label: "積壓 SKU", value: `${overstock.length} SKU`, hint: "週轉 > 90 天" },
          { label: "加權毛利率", value: gmv > 0 ? formatPercent(grossProfit / gmv) : "—", hint: "依已錄入銷量與成本計算" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="品類成交額排行" description="依已錄入商品銷量 × 售價即時計算">
          {categories.length ? (
            <div className="space-y-3">
              {categories.slice(0, 6).map(([cat, value], i) => (
                <BarRow
                  key={cat}
                  label={cat}
                  value={value}
                  max={categories[0][1]}
                  color={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                  right={formatCompactCurrency(value)}
                />
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無商品資料</p>
          )}
        </SectionCard>
        <SectionCard title="商品狀態結構" description="在售／預警／積壓 SKU 分佈">
          {statusParts.length ? (
            <DonutChart parts={statusParts} centerTop={formatNumber(total)} centerSub="總 SKU 數" />
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無商品資料，請按「新增商品」錄入</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="商品明細"
        description={`顯示 ${rows.length} / ${products.length} 項｜支援新增、編輯與刪除`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onToast("已產生「商品庫」CSV 報表（原型演示）")}>匯出商品</Button>
            <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" />
              新增商品
            </Button>
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ChipFilter options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="分類篩選"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="全部">全部分類</option>
            {categories.map(([cat]) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <DataTable
          headers={["SKU / 商品名稱", "分類", "售價", "毛利率", "庫存", "本月銷量", "成交額", "主渠道", "狀態", "操作"]}
          rows={rows.map((p) => [
            <div key="name">
              <div className="font-semibold text-slate-900">{p.name}</div>
              <div className="font-mono text-[11px] text-slate-400">{p.sku}</div>
            </div>,
            p.category,
            <span key="price" className="text-right tabular-nums">{formatCurrency(p.price)}</span>,
            <span key="margin" className="text-right tabular-nums">{p.price > 0 ? formatPercent((p.price - p.cost) / p.price) : "—"}</span>,
            <span key="stock" className={`text-right font-semibold tabular-nums ${p.stock < 50 ? "text-rose-600" : ""}`}>{formatNumber(p.stock)}</span>,
            <span key="sold" className="text-right tabular-nums">{formatNumber(p.sold)}</span>,
            <span key="gmv" className="text-right font-semibold tabular-nums">{formatCompactCurrency(p.sold * p.price)}</span>,
            p.channel,
            <ToneBadge key="status" label={p.status} />,
            <div key="act" className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => setSelected(p)}>查看</Button>
              <RowActions
                label="商品"
                onEdit={() => { setEditing(p); setFormOpen(true); }}
                onDelete={() => setConfirmKey(rowKeyOf("products", p))}
              />
            </div>,
          ])}
          empty="尚無商品，請新增或從「數據管理」匯入"
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="價格帶成交貢獻" description="依已錄入商品即時分佈">
          {priceBands.map((b) => (
            <BarRow key={b.label} label={b.label} value={b.value} max={maxBand} color={b.color} right={formatPercent(b.value / Math.max(gmv, 1))} />
          ))}
        </SectionCard>
        <SectionCard title="618 選品與定價建議" description="依低庫存與積壓商品自動生成">
          <div className="divide-y divide-slate-100 text-xs">
            {low.length === 0 && overstock.length === 0 ? (
              <p className="py-6 text-center text-slate-400">目前沒有低庫存或積壓商品</p>
            ) : (
              [
                ...low.slice(0, 3).map((p) => ({
                  tone: "待處理",
                  text: `${p.name}：僅剩 ${p.stock} 件，建議補貨 ${Math.max(300, Math.round((p.sold / 15) * 14))} 件`,
                })),
                ...overstock.slice(0, 2).map((p) => ({
                  tone: "在售",
                  text: `${p.name}（積壓 ${p.stock} 件）：納入夏日清貨季商品池`,
                })),
              ].map((s, i) => (
                <div key={i} className="flex items-center gap-2 py-2.5">
                  <ToneBadge label={s.tone} />
                  <span className="min-w-0 flex-1 text-slate-700">{s.text}</span>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>

      {selected ? (
        <DetailDrawer
          title={selected.name}
          subtitle={selected.sku}
          onClose={() => setSelected(null)}
          pairs={[
            { label: "分類", value: selected.category },
            { label: "售價", value: formatCurrency(selected.price) },
            { label: "單位成本", value: formatCurrency(selected.cost) },
            { label: "毛利率", value: selected.price > 0 ? formatPercent((selected.price - selected.cost) / selected.price) : "—" },
            { label: "現存庫存", value: `${selected.stock} 件` },
            { label: "本月銷量", value: `${formatNumber(selected.sold)} 件` },
            { label: "本月成交額", value: formatCompactCurrency(selected.sold * selected.price) },
            { label: "主渠道", value: selected.channel },
            { label: "狀態", value: <ToneBadge label={selected.status} /> },
          ]}
          actions={
            <>
              <Button size="sm" onClick={() => { setSelected(null); setEditing(selected); setFormOpen(true); }}>編輯商品</Button>
              <Button size="sm" variant="outline" onClick={() => onToast(`已建立補貨申請：${selected.name}`)}>建立補貨申請</Button>
              <Button size="sm" variant="outline" onClick={() => { setSelected(null); onNavigate("inventory"); }}>前往庫存倉</Button>
            </>
          }
        />
      ) : null}

      <RecordFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `編輯商品 ${editing.sku}` : "新增商品"}
        description="錄入後同步更新毛利率、品類排行與狀態結構"
        fields={FIELDS}
        initial={editing as unknown as Record<string, unknown>}
        onSubmit={submit}
      />
      <ConfirmDialog
        open={confirmKey !== null}
        onOpenChange={(open) => !open && setConfirmKey(null)}
        title="刪除商品"
        description={`確定刪除 SKU「${confirmKey}」？此操作會同時更新商品 KPI 與庫存相關建議。`}
        onConfirm={() => {
          if (confirmKey) {
            remove("products", confirmKey);
            onToast(`已刪除商品「${confirmKey}」`);
          }
          setConfirmKey(null);
        }}
      />
    </div>
  );
}
