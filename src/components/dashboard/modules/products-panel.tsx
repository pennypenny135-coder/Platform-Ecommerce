"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import {
  BarRow,
  ChipFilter,
  DataTable,
  DetailDrawer,
  DonutChart,
  ModuleKpiGrid,
  SearchHint,
  ToneBadge,
} from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { PRODUCTS, matchQuery, type ProductRow } from "@/lib/module-data";
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/lib/utils";

const STATUS_OPTIONS = ["全部", "在售", "低庫存", "積壓"];
const CATEGORY_COLORS = ["#4f46e5", "#6366f1", "#0284c7", "#059669", "#d97706", "#94a3b8"];

export function ProductsPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const [status, setStatus] = useState("全部");
  const [category, setCategory] = useState("全部");
  const [selected, setSelected] = useState<ProductRow | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    PRODUCTS.forEach((p) => map.set(p.category, (map.get(p.category) ?? 0) + p.sold * p.price));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, []);

  const rows = PRODUCTS.filter(
    (p) =>
      (status === "全部" || p.status === status) &&
      (category === "全部" || p.category === category) &&
      matchQuery(query, [p.sku, p.name, p.category, p.channel, p.status]),
  );

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="商品庫" />
      <ModuleKpiGrid
        items={[
          { label: "在售 SKU", value: "1,248", hint: "全渠道上架規格", change: 46 / 1202 },
          { label: "本月動銷率", value: "88.6%", hint: "1,106 / 1,248 SKU", change: 0.024 },
          { label: "低庫存預警", value: "18 SKU", hint: "低於 618 安全庫存", change: 5 / 13 },
          { label: "積壓 SKU", value: "9 SKU", hint: "週轉 > 90 天", change: -2 / 11 },
          { label: "平均毛利率", value: "56.2%", hint: "加權毛利率", change: 0.011 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="品類成交額排行" description="本月依 GMV 排序（Top 6）">
          <div className="space-y-3">
            {categories.slice(0, 6).map(([cat, value], i) => (
              <BarRow
                key={cat}
                label={cat}
                value={value}
                max={categories[0][1]}
                color={CATEGORY_COLORS[i]}
                right={formatCompactCurrency(value)}
              />
            ))}
          </div>
        </SectionCard>
        <SectionCard title="商品狀態結構" description="在售／預警／積壓 SKU 分佈">
          <DonutChart
            parts={[
              { label: "在售", value: 1221, color: "#059669" },
              { label: "低庫存", value: 18, color: "#e11d48" },
              { label: "積壓", value: 9, color: "#d97706" },
            ]}
            centerTop="1,248"
            centerSub="總 SKU 數"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="商品明細"
        description={`顯示 ${rows.length} / ${PRODUCTS.length} 項｜點擊商品查看成本、毛利與庫存`}
        actions={<Button size="sm" variant="outline" onClick={() => onToast("已產生「商品庫」CSV 報表（原型演示）")}>匯出商品</Button>}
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
            <span key="margin" className="text-right tabular-nums">{(((p.price - p.cost) / p.price) * 100).toFixed(1)}%</span>,
            <span key="stock" className={`text-right font-semibold tabular-nums ${p.stock < 50 ? "text-rose-600" : ""}`}>{formatNumber(p.stock)}</span>,
            <span key="sold" className="text-right tabular-nums">{formatNumber(p.sold)}</span>,
            <span key="gmv" className="text-right font-semibold tabular-nums">{formatCompactCurrency(p.sold * p.price)}</span>,
            p.channel,
            <ToneBadge key="status" label={p.status} />,
            <Button key="act" size="sm" variant="outline" onClick={() => setSelected(p)}>查看</Button>,
          ])}
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="價格帶成交貢獻" description="定價與促銷組合參考">
          <BarRow label="HK$200 以下" value={18} max={100} color="#94a3b8" right="18%" />
          <BarRow label="HK$200–500" value={34} max={100} color="#6366f1" right="34%" />
          <BarRow label="HK$500–1,000" value={31} max={100} right="31%" />
          <BarRow label="HK$1,000 以上" value={17} max={100} color="#059669" right="17%" />
        </SectionCard>
        <SectionCard title="618 選品與定價建議" description="系統依庫存與動銷自動生成">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              ["手工堅果曲奇禮盒：僅剩 24 件，建議補貨 1,200 件", "待處理"],
              ["輕量防水後背包：僅剩 18 件，建議補貨 800 件", "待處理"],
              ["藍牙降噪耳機 Pro：建議維持原價，避免毛利低於 45%", "進行中"],
              ["香薰蠟燭禮盒（過季）：納入夏日清貨季 7 折商品池", "在售"],
            ].map(([text, tone]) => (
              <div key={text} className="flex items-center gap-2 py-2.5">
                <ToneBadge label={tone} />
                <span className="min-w-0 flex-1 text-slate-700">{text}</span>
              </div>
            ))}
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
            { label: "毛利率", value: `${(((selected.price - selected.cost) / selected.price) * 100).toFixed(1)}%` },
            { label: "現存庫存", value: `${selected.stock} 件` },
            { label: "本月銷量", value: `${formatNumber(selected.sold)} 件` },
            { label: "本月成交額", value: formatCompactCurrency(selected.sold * selected.price) },
            { label: "主渠道", value: selected.channel },
            { label: "狀態", value: <ToneBadge label={selected.status} /> },
          ]}
          actions={
            <>
              <Button size="sm" onClick={() => onToast(`已建立補貨申請：${selected.name}`)}>建立補貨申請</Button>
              <Button size="sm" variant="outline" onClick={() => { setSelected(null); onNavigate("inventory"); }}>前往庫存倉</Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}
