"use client";

import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import {
  BarRow,
  DataTable,
  DonutChart,
  LineTrend,
  ModuleKpiGrid,
  SearchHint,
} from "@/components/dashboard/modules/shared";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { PRODUCTS, STOCK_MOVES, WAREHOUSES, matchQuery } from "@/lib/module-data";
import { formatCompactCurrency, formatNumber } from "@/lib/utils";

export function InventoryPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const moves = STOCK_MOVES.filter((m) => matchQuery(query, [m.no, m.sku, m.warehouse, m.type, m.by]));
  const low = PRODUCTS.filter((p) => p.stock < 50).sort((a, b) => a.stock - b.stock);
  const totalUnits = WAREHOUSES.reduce((s, w) => s + w.units, 0);
  const totalValue = WAREHOUSES.reduce((s, w) => s + w.value, 0);

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="庫存倉" />
      <ModuleKpiGrid
        items={[
          { label: "總庫存件數", value: formatNumber(totalUnits), hint: "5 個倉別合計", change: 0.042 },
          { label: "庫存貨值", value: formatCompactCurrency(totalValue), hint: "按成本價計", change: 0.028 },
          { label: "低庫存 SKU", value: "18", hint: "低於安全庫存", change: 5 / 13 },
          { label: "積壓貨值", value: "HK$186.0萬", hint: "週轉 > 90 天", change: -0.084 },
          { label: "庫存週轉天數", value: "28.4 天", hint: "目標 ≤ 30 天", change: -0.012 / 0.296 },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard title="倉別庫存分佈" description="容量使用率與月度出庫量">
          <DataTable
            headers={["倉別", "代碼", "庫存件數", "貨值", "容量使用率", "月度出庫"]}
            rows={WAREHOUSES.map((w) => [
              <span key="n" className="font-semibold text-slate-900">{w.name}</span>,
              <span key="c" className="font-mono text-[11px]">{w.code}</span>,
              <span key="u" className="text-right tabular-nums">{formatNumber(w.units)}</span>,
              <span key="v" className="text-right tabular-nums">{formatCompactCurrency(w.value)}</span>,
              <div key="cap" className="min-w-[110px]">
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${w.capacity * 100}%`, background: w.capacity > 0.7 ? "#d97706" : "#4f46e5" }}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{w.capacity ? `${Math.round(w.capacity * 100)}%` : "調撥中"}</span>
              </div>,
              w.monthlyOut,
            ])}
          />
        </SectionCard>
        <SectionCard title="庫存健康度" description="依週轉速度與可售天數分級">
          <DonutChart
            parts={[
              { label: "暢銷（<14天）", value: 412, color: "#4f46e5" },
              { label: "正常", value: 658, color: "#059669" },
              { label: "預警", value: 18, color: "#e11d48" },
              { label: "積壓", value: 9, color: "#d97706" },
              { label: "呆滯", value: 4, color: "#94a3b8" },
            ]}
            centerTop="1,101"
            centerSub="管理的 SKU 數"
          />
        </SectionCard>
      </div>

      <SectionCard
        title="入出庫流水"
        description={`最近 ${moves.length} 筆作業紀錄`}
        actions={<Button size="sm" variant="outline" onClick={() => onToast("已產生「庫存倉」CSV 報表（原型演示）")}>匯出庫存</Button>}
      >
        <DataTable
          headers={["日期", "單號", "類型", "SKU", "倉別", "數量變動", "操作人"]}
          rows={moves.map((m) => [
            m.date,
            <span key="no" className="font-mono text-[11px]">{m.no}</span>,
            m.type,
            <span key="sku" className="font-mono text-[11px]">{m.sku}</span>,
            m.warehouse,
            <span key="qty" className={`text-right font-semibold tabular-nums ${m.qty > 0 ? "text-emerald-600" : "text-rose-600"}`}>
              {m.qty > 0 ? "+" : ""}{formatNumber(m.qty)}
            </span>,
            m.by,
          ])}
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="補貨建議清單" description="依 618 檔期日均銷量 × 14 天安全庫存計算">
          <div className="divide-y divide-slate-100 text-xs">
            {low.slice(0, 5).map((p) => (
              <div key={p.sku} className="flex items-center gap-2 py-2.5">
                <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">補貨</span>
                <span className="min-w-0 flex-1 truncate text-slate-700">
                  {p.name} <span className="font-mono text-[11px] text-slate-400">{p.sku}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                  現存 {p.stock} → 建議 +{Math.max(300, Math.round((p.sold / 15) * 14))} 件
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => onNavigate("products")}>查看商品池</Button>
          </div>
        </SectionCard>
        <SectionCard title="庫存週轉天數走勢" description="近 6 個月｜目標線 30 天">
          <LineTrend
            labels={["1月", "2月", "3月", "4月", "5月", "6月"]}
            series={[{ label: "週轉天數", color: "#059669", values: [36.2, 34.8, 33.1, 31.5, 29.6, 28.4] }]}
            formatY={(v) => `${v.toFixed(0)}天`}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <BarRow label="暢銷品佔比" value={37} max={100} right="37.4%" />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
