"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import {
  BarRow,
  DataTable,
  DonutChart,
  LineTrend,
  ModuleKpiGrid,
  RowActions,
  SearchHint,
} from "@/components/dashboard/modules/shared";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { matchQuery, type StockMoveRow, type WarehouseRow } from "@/lib/module-data";
import { rowKeyOf, useWorkspace } from "@/lib/workspace-store";
import { formatCompactCurrency, formatNumber } from "@/lib/utils";

const MOVE_TYPES = ["採購入庫", "訂單出庫", "倉間調撥", "退貨入庫", "盤點調整"];
const HEALTH_COLORS: Record<string, string> = { 在售: "#059669", 低庫存: "#e11d48", 積壓: "#d97706" };

export function InventoryPanel({ query, onToast, onNavigate }: ModulePanelProps) {
  const { data, upsert, remove } = useWorkspace();
  const [warehouseForm, setWarehouseForm] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseRow | null>(null);
  const [moveForm, setMoveForm] = useState(false);
  const [editingMove, setEditingMove] = useState<StockMoveRow | null>(null);
  const [confirm, setConfirm] = useState<{ key: string; kind: "warehouse" | "move" } | null>(null);

  const warehouseFields: FormField[] = useMemo(() => [
    { key: "name", label: "倉別名稱", required: true, placeholder: "香港主倉" },
    { key: "code", label: "倉別代碼", required: true, placeholder: "HK-W1" },
    { key: "units", label: "庫存件數", type: "number", min: 0, required: true },
    { key: "value", label: "庫存貨值 (HK$)", type: "number", min: 0, required: true },
    { key: "capacity", label: "容量使用率 (0~1)", type: "number", min: 0, max: 1, step: 0.01, required: true, hint: "例：0.78 代表 78%" },
    { key: "monthlyOut", label: "月度出庫", placeholder: "2.4 萬單/月", required: true },
  ], []);

  const moveFields: FormField[] = useMemo(() => [
    { key: "date", label: "日期 (MM-DD)", placeholder: "06-15", required: true },
    { key: "no", label: "單號", required: true, placeholder: "IN-270615-08" },
    { key: "type", label: "類型", type: "select", options: MOVE_TYPES, required: true },
    { key: "sku", label: "SKU", required: true, placeholder: "HK-SK-3042" },
    { key: "warehouse", label: "倉別", type: "select", options: data.warehouses.map((w) => w.name), required: true },
    { key: "qty", label: "數量變動", type: "number", required: true, hint: "入庫填正數，出庫填負數" },
    { key: "by", label: "操作人", required: true },
  ], [data.warehouses]);

  const moves = data.stockMoves.filter((m) => matchQuery(query, [m.no, m.sku, m.warehouse, m.type, m.by]));
  const low = data.products.filter((p) => p.stock < 50 || p.status === "低庫存").sort((a, b) => a.stock - b.stock);
  const overstock = data.products.filter((p) => p.status === "積壓");
  const totalUnits = data.warehouses.reduce((s, w) => s + w.units, 0);
  const totalValue = data.warehouses.reduce((s, w) => s + w.value, 0);
  const overstockValue = overstock.reduce((s, p) => s + p.stock * p.cost, 0);

  const healthParts = ["在售", "低庫存", "積壓"].map((s) => ({
    label: s,
    value: data.products.filter((p) => p.status === s).length,
    color: HEALTH_COLORS[s],
  })).filter((p) => p.value > 0);

  const submitWarehouse = (values: Record<string, unknown>) => {
    const row = values as unknown as WarehouseRow;
    upsert("warehouses", row);
    onToast(editingWarehouse ? `已更新倉別「${row.name}」` : `已新增倉別「${row.name}」，庫存合計已同步`);
    setEditingWarehouse(null);
  };

  const submitMove = (values: Record<string, unknown>) => {
    const row = values as unknown as StockMoveRow;
    upsert("stockMoves", row);
    onToast(editingMove ? `已更新流水「${row.no}」` : `已新增入出庫流水「${row.no}」`);
    setEditingMove(null);
  };

  return (
    <div className="space-y-4">
      <SearchHint query={query} scope="庫存倉" />
      <ModuleKpiGrid
        items={[
          { label: "總庫存件數", value: formatNumber(totalUnits), hint: `${data.warehouses.length} 個倉別合計` },
          { label: "庫存貨值", value: formatCompactCurrency(totalValue), hint: "按成本價計" },
          { label: "低庫存 SKU", value: `${low.length}`, hint: "低於安全庫存 50 件" },
          { label: "積壓貨值", value: formatCompactCurrency(overstockValue), hint: `共 ${overstock.length} 個積壓 SKU` },
          { label: "入出庫流水", value: `${data.stockMoves.length} 筆`, hint: "工作台已錄入作業紀錄" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <SectionCard
          title="倉別庫存分佈"
          description="容量使用率與月度出庫量｜可新增或編輯倉別"
          actions={
            <Button size="sm" onClick={() => { setEditingWarehouse(null); setWarehouseForm(true); }}>
              <Plus className="h-4 w-4" />
              新增倉別
            </Button>
          }
        >
          <DataTable
            headers={["倉別", "代碼", "庫存件數", "貨值", "容量使用率", "月度出庫", "操作"]}
            rows={data.warehouses.map((w) => [
              <span key="n" className="font-semibold text-slate-900">{w.name}</span>,
              <span key="c" className="font-mono text-[11px]">{w.code}</span>,
              <span key="u" className="text-right tabular-nums">{formatNumber(w.units)}</span>,
              <span key="v" className="text-right tabular-nums">{formatCompactCurrency(w.value)}</span>,
              <div key="cap" className="min-w-[110px]">
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, w.capacity * 100)}%`, background: w.capacity > 0.7 ? "#d97706" : "#4f46e5" }}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{w.capacity ? `${Math.round(w.capacity * 100)}%` : "調撥中"}</span>
              </div>,
              w.monthlyOut,
              <RowActions
                key="act"
                label="倉別"
                onEdit={() => { setEditingWarehouse(w); setWarehouseForm(true); }}
                onDelete={() => setConfirm({ key: rowKeyOf("warehouses", w), kind: "warehouse" })}
              />,
            ])}
            empty="尚無倉別資料"
          />
        </SectionCard>
        <SectionCard title="庫存健康度" description="依已錄入商品狀態分級">
          {healthParts.length ? (
            <DonutChart
              parts={healthParts}
              centerTop={formatNumber(data.products.length)}
              centerSub="管理的 SKU 數"
            />
          ) : (
            <p className="py-10 text-center text-xs text-slate-400">尚無商品資料</p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="入出庫流水"
        description={`最近 ${moves.length} 筆作業紀錄｜可新增、編輯或刪除`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onToast("已產生「庫存倉」CSV 報表（原型演示）")}>匯出庫存</Button>
            <Button size="sm" onClick={() => { setEditingMove(null); setMoveForm(true); }}>
              <Plus className="h-4 w-4" />
              新增流水
            </Button>
          </div>
        }
      >
        <DataTable
          headers={["日期", "單號", "類型", "SKU", "倉別", "數量變動", "操作人", "操作"]}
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
            <RowActions
              key="act"
              label="流水"
              onEdit={() => { setEditingMove(m); setMoveForm(true); }}
              onDelete={() => setConfirm({ key: rowKeyOf("stockMoves", m), kind: "move" })}
            />,
          ])}
          empty="尚無入出庫流水"
        />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="補貨建議清單" description="依商品庫存與 618 日均銷量自動計算">
          <div className="divide-y divide-slate-100 text-xs">
            {low.length === 0 ? (
              <p className="py-6 text-center text-slate-400">目前沒有低庫存商品</p>
            ) : (
              low.slice(0, 5).map((p) => (
                <div key={p.sku} className="flex items-center gap-2 py-2.5">
                  <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">補貨</span>
                  <span className="min-w-0 flex-1 truncate text-slate-700">
                    {p.name} <span className="font-mono text-[11px] text-slate-400">{p.sku}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                    現存 {p.stock} → 建議 +{Math.max(300, Math.round((p.sold / 15) * 14))} 件
                  </span>
                </div>
              ))
            )}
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
            <BarRow label="暢銷品佔比" value={data.products.length ? (data.products.filter((p) => p.sold > 1000).length / data.products.length) * 100 : 0} max={100} right={`${data.products.length ? ((data.products.filter((p) => p.sold > 1000).length / data.products.length) * 100).toFixed(1) : 0}%`} />
          </div>
        </SectionCard>
      </div>

      <RecordFormDialog
        open={warehouseForm}
        onOpenChange={setWarehouseForm}
        title={editingWarehouse ? `編輯倉別 ${editingWarehouse.code}` : "新增倉別"}
        fields={warehouseFields}
        initial={editingWarehouse as unknown as Record<string, unknown>}
        onSubmit={submitWarehouse}
      />
      <RecordFormDialog
        open={moveForm}
        onOpenChange={setMoveForm}
        title={editingMove ? `編輯流水 ${editingMove.no}` : "新增入出庫流水"}
        fields={moveFields}
        initial={editingMove as unknown as Record<string, unknown>}
        onSubmit={submitMove}
      />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === "warehouse" ? "刪除倉別" : "刪除入出庫流水"}
        description={`確定刪除「${confirm?.key}」？此操作會同時更新庫存合計。`}
        onConfirm={() => {
          if (confirm) {
            remove(confirm.kind === "warehouse" ? "warehouses" : "stockMoves", confirm.key);
            onToast(`已刪除「${confirm.key}」`);
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}
