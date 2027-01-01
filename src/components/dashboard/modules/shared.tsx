"use client";

import type { ReactNode } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DeltaBadge } from "@/components/dashboard/delta-badge";
import { cn } from "@/lib/utils";

/* =========================================================
 *  seven modules 共用 UI 原件（沿用全站 slate / indigo 視覺）
 * ========================================================= */

export interface ModuleKpi {
  label: string;
  value: string;
  hint: string;
  /** 0~1 比例，例 0.123 = +12.3% */
  change?: number;
  changeSuffix?: string;
}

export function ModuleKpiGrid({ items }: { items: ModuleKpi[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {items.map((item) => (
        <Card key={item.label} className="flex flex-col gap-2 p-5">
          <p className="truncate text-xs font-medium text-slate-500">{item.label}</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{item.value}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {item.change !== undefined ? <DeltaBadge ratio={item.change} suffix={item.changeSuffix} /> : null}
            <span className="truncate">{item.hint}</span>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function BarRow({
  label,
  value,
  max,
  color = "#4f46e5",
  right,
}: {
  label: string;
  value: number;
  max: number;
  color?: string;
  right?: string;
}) {
  const pct = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="mb-2.5 last:mb-0">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="min-w-0 truncate text-slate-700">{label}</span>
        <span className="shrink-0 font-medium tabular-nums text-slate-900">{right}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export interface DonutPart {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  parts,
  centerTop,
  centerSub,
}: {
  parts: DonutPart[];
  centerTop: string;
  centerSub: string;
}) {
  const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;
  const r = 54;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const segs = parts.map((p) => {
    const len = (p.value / total) * circumference;
    const node = (
      <circle
        key={p.label}
        cx="70"
        cy="70"
        r={r}
        fill="none"
        stroke={p.color}
        strokeWidth="20"
        strokeDasharray={`${len} ${circumference - len}`}
        strokeDashoffset={-offset}
        transform="rotate(-90 70 70)"
      >
        <title>{`${p.label}: ${Math.round(p.value).toLocaleString("zh-HK")} (${((p.value / total) * 100).toFixed(1)}%)`}</title>
      </circle>
    );
    offset += len;
    return node;
  });

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg width="140" height="140" viewBox="0 0 140 140" className="shrink-0">
        {segs}
        <text x="70" y="66" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">
          {centerTop}
        </text>
        <text x="70" y="84" textAnchor="middle" fontSize="10" fill="#64748b">
          {centerSub}
        </text>
      </svg>
      <div className="min-w-[160px] flex-1">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center gap-2 border-b border-slate-100 py-2 text-xs last:border-0">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{p.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">
              {Math.round(p.value).toLocaleString("zh-HK")}
              <span className="ml-1 font-normal text-slate-400">{((p.value / total) * 100).toFixed(1)}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface TrendSeries {
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
}

export function LineTrend({
  labels,
  series,
  height = 200,
  formatY = (v: number) => Math.round(v).toLocaleString("zh-HK"),
  area = false,
}: {
  labels: string[];
  series: TrendSeries[];
  height?: number;
  formatY?: (v: number) => string;
  area?: boolean;
}) {
  const W = 640;
  const H = height;
  const pl = 48;
  const pr = 16;
  const pt = 14;
  const pb = 28;
  const iw = W - pl - pr;
  const ih = H - pt - pb;
  const max = Math.max(...series.flatMap((s) => s.values), 1) * 1.15;
  const x = (i: number) => pl + (labels.length < 2 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v: number) => pt + ih - (v / max) * ih;

  const grid = [0, 1, 2, 3, 4].map((i) => {
    const yy = pt + (ih * i) / 4;
    return (
      <g key={i}>
        <line x1={pl} y1={yy} x2={W - pr} y2={yy} stroke="#f1f5f9" />
        <text x={pl - 8} y={yy + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
          {formatY(max * (1 - i / 4))}
        </text>
      </g>
    );
  });

  const paths = series.map((s) => {
    const d = s.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    return (
      <g key={s.label}>
        {area && s === series[0] ? (
          <path d={`${d} L${x(s.values.length - 1)},${pt + ih} L${x(0)},${pt + ih} Z`} fill={s.color} opacity="0.08" />
        ) : null}
        <path
          d={d}
          fill="none"
          stroke={s.color}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeDasharray={s.dashed ? "5 4" : undefined}
        />
        {s.values.map((v, i) => (
          <circle key={`${s.label}-${i}`} cx={x(i)} cy={y(v)} r="2.6" fill="#fff" stroke={s.color} strokeWidth="1.8">
            <title>{`${labels[i]} · ${s.label}: ${formatY(v)}`}</title>
          </circle>
        ))}
      </g>
    );
  });

  const xl = labels.map((l, i) =>
    labels.length <= 8 || i % Math.ceil(labels.length / 8) === 0 ? (
      <text key={`${l}-${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">
        {l}
      </text>
    ) : null,
  );

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
        {grid}
        {paths}
        {xl}
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2 w-2 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BarTrend({
  labels,
  values,
  color = "#818cf8",
  lineValues,
  formatY = (v: number) => Math.round(v).toLocaleString("zh-HK"),
}: {
  labels: string[];
  values: number[];
  color?: string;
  lineValues?: number[];
  formatY?: (v: number) => string;
}) {
  const W = 640;
  const H = 200;
  const pl = 48;
  const pr = 16;
  const pt = 14;
  const pb = 28;
  const iw = W - pl - pr;
  const ih = H - pt - pb;
  const max = Math.max(...values, ...(lineValues ?? []), 1) * 1.15;
  const step = iw / labels.length;
  const bw = Math.min(30, step * 0.52);
  const cx = (i: number) => pl + i * step + step / 2;
  const y = (v: number) => pt + ih - (v / max) * ih;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
        {[0, 1, 2, 3, 4].map((i) => {
          const yy = pt + (ih * i) / 4;
          return (
            <g key={i}>
              <line x1={pl} y1={yy} x2={W - pr} y2={yy} stroke="#f1f5f9" />
              <text x={pl - 8} y={yy + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
                {formatY(max * (1 - i / 4))}
              </text>
            </g>
          );
        })}
        {values.map((v, i) => (
          <rect key={`b-${i}`} x={cx(i) - bw / 2} y={y(v)} width={bw} height={pt + ih - y(v)} rx="4" fill={color}>
            <title>{`${labels[i]}: ${formatY(v)}`}</title>
          </rect>
        ))}
        {lineValues ? (
          <>
            <path
              d={lineValues.map((v, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
              fill="none"
              stroke="#059669"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {lineValues.map((v, i) => (
              <circle key={`l-${i}`} cx={cx(i)} cy={y(v)} r="2.6" fill="#fff" stroke="#059669" strokeWidth="1.8">
                <title>{`${labels[i]} 結案: ${formatY(v)}`}</title>
              </circle>
            ))}
          </>
        ) : null}
        {labels.map((l, i) => (
          <text key={`x-${i}`} x={cx(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">
            {l}
          </text>
        ))}
      </svg>
      {lineValues ? (
        <div className="mt-2 flex gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-sm" style={{ background: color }} />新進工單</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-sm" style={{ background: "#059669" }} />結案工單</span>
        </div>
      ) : null}
    </div>
  );
}

export function ChipFilter({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
            value === opt
              ? "border-indigo-600 bg-indigo-600 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function DataTable({
  headers,
  rows,
  empty = "無相符紀錄",
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-50">
            {headers.map((h, i) => (
              <th key={`${h}-${i}`} className={cn("whitespace-nowrap border-b border-slate-200 px-2.5 py-2 text-left font-semibold text-slate-500", i > 0 && h.startsWith("數") && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="py-8 text-center text-slate-400">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, ri) => (
              <tr key={ri} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                {row.map((cell, ci) => (
                  <td key={ci} className="px-2.5 py-2.5 align-middle text-slate-700">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

const TONE_MAP: Record<string, BadgeTone> = {
  待處理: "rose",
  進行中: "amber",
  已完成: "emerald",
  在售: "emerald",
  低庫存: "rose",
  積壓: "amber",
  已付款: "sky",
  待付款: "amber",
  已退款: "slate",
  待出貨: "amber",
  配送中: "sky",
  已出貨: "indigo",
  未出貨: "slate",
  售後中: "rose",
  正常: "emerald",
  活躍: "emerald",
  沉睡: "slate",
  高: "rose",
  中: "amber",
  低: "slate",
  已結案: "emerald",
  "延遲 12 分": "amber",
};

export function ToneBadge({ label }: { label: string }) {
  return <Badge tone={TONE_MAP[label] ?? "slate"}>{label}</Badge>;
}

export function DetailDrawer({
  title,
  subtitle,
  pairs,
  onClose,
  actions,
}: {
  title: string;
  subtitle?: string;
  pairs: { label: string; value: ReactNode }[];
  onClose: () => void;
  actions?: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={title} description={subtitle} side="right">
      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-3 text-xs">
        {pairs.map((p) => (
          <div key={p.label} className="contents">
            <dt className="text-slate-500">{p.label}</dt>
            <dd className="font-medium text-slate-900">{p.value}</dd>
          </div>
        ))}
      </dl>
      {actions ? <div className="mt-6 flex flex-wrap gap-2">{actions}</div> : null}
    </Dialog>
  );
}

/** 明細表格列操作：編輯 / 刪除 */
export function RowActions({
  onEdit,
  onDelete,
  label,
}: {
  onEdit: () => void;
  onDelete: () => void;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`編輯${label ?? "紀錄"}`}
        title="編輯"
        className="cursor-pointer rounded-md p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`刪除${label ?? "紀錄"}`}
        title="刪除"
        className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function SearchHint({ query, scope }: { query: string; scope: string }) {
  if (!query.trim()) return null;
  return (
    <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-700">
      全局搜尋「{query.trim()}」：已於「{scope}」內篩選相符紀錄；可切換其他模組繼續搜尋。
    </div>
  );
}
