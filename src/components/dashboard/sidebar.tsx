"use client";

import {
  BarChart3,
  Headset,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Package,
  ReceiptText,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
}

/** 左側導航 8 個項目（活動中心為預設選中） */
export const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "運營總覽", icon: LayoutDashboard },
  { key: "orders", label: "訂單中台", icon: ReceiptText },
  { key: "products", label: "商品庫", icon: Package },
  { key: "inventory", label: "庫存倉", icon: Warehouse },
  { key: "campaigns", label: "活動中心", icon: Megaphone },
  { key: "customers", label: "客戶運營", icon: Users },
  { key: "tickets", label: "售後工單", icon: LifeBuoy },
  { key: "data", label: "數據中心", icon: BarChart3 },
];

export const DEFAULT_NAV_KEY = "campaigns";

export function Sidebar({
  open,
  onClose,
  activeKey,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  activeKey: string;
  onNavigate: (key: string, label: string) => void;
}) {
  return (
    <>
      {/* 手機版遮罩 */}
      <div
        className={cn(
          "fixed inset-0 z-30 bg-slate-900/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200",
          "lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="主導航"
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-slate-100 px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">運</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-slate-900">運營工作台</p>
              <p className="text-[11px] text-slate-500">Commerce Ops</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="收合選單"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wide text-slate-400">工作區</p>
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = item.key === activeKey;
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.key, item.label)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    )}
                  >
                    <Icon className={cn("h-4.5 w-4.5 h-[18px] w-[18px]", active ? "text-indigo-600" : "text-slate-400")} />
                    {item.label}
                    {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-600" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
            <Headset className="h-4 w-4 text-slate-400" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-700">運營支援中心</p>
              <p className="text-[11px] text-slate-500">工作日 09:00–18:00</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
