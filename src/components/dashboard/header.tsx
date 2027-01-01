"use client";

import { Bell, CalendarDays, Database, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PERIOD_OPTIONS } from "@/lib/config";
import { getTaskUrgency } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { PeriodKey, TaskItem } from "@/types/dashboard";
import { MOCK_TODAY } from "@/lib/config";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";

export function DashboardHeader({
  search,
  onSearchChange,
  period,
  onPeriodChange,
  onMenuClick,
  urgentTasks,
  onProcessTask,
  resultHint,
  onOpenDataManager,
  onToast,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  period: PeriodKey;
  onPeriodChange: (period: PeriodKey) => void;
  onMenuClick: () => void;
  urgentTasks: TaskItem[];
  onProcessTask: (task: TaskItem) => void;
  resultHint: string;
  onOpenDataManager: () => void;
  onToast: (message: string) => void;
}) {
  const [notifyOpen, setNotifyOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // 點擊外部或按 ESC 關閉通知面板
  useEffect(() => {
    if (!notifyOpen) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setNotifyOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifyOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifyOpen]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="開啟選單">
          <Menu className="h-5 w-5" />
        </Button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold text-slate-900">電商運營工作台</h1>
          <p className="truncate text-xs text-slate-500">全渠道經營 · 精細化運營 · 數據驅動增長</p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          {/* 全局搜尋 */}
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜尋活動、訂單、商品、客戶、工單…"
              aria-label="全局搜尋"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20"
            />
            {search ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="清除搜尋"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* 時間篩選 */}
          <div className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="時間篩選">
            <CalendarDays className="ml-2 mr-1 hidden h-4 w-4 text-slate-400 md:block" />
            {PERIOD_OPTIONS.map((opt) => {
              const active = opt.key === period;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onPeriodChange(opt.key)}
                  aria-pressed={active}
                  className={cn(
                    "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    active ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* 通知 */}
          <div className="relative" ref={wrapRef}>
            <button
              type="button"
              onClick={() => setNotifyOpen((v) => !v)}
              className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label={`通知，${urgentTasks.length} 則緊急待辦`}
            >
              <Bell className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              {urgentTasks.length > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {urgentTasks.length}
                </span>
              ) : null}
            </button>
            {notifyOpen ? (
              <div className="absolute right-0 top-11 z-30 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">緊急待辦</p>
                  <Badge tone="rose">{urgentTasks.length} 項</Badge>
                </div>
                {urgentTasks.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">目前沒有逾期或今日截止的事項</p>
                ) : (
                  <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {urgentTasks.map((t) => {
                      const overdue = getTaskUrgency(t, MOCK_TODAY) === "overdue";
                      return (
                        <li key={t.id} className="flex items-start justify-between gap-2 px-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm text-slate-800">{t.title}</p>
                            <p className={cn("text-xs font-medium", overdue ? "text-rose-600" : "text-rose-500")}>
                              {overdue ? `逾期（${t.dueDate.slice(5)}）` : "今日截止"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifyOpen(false);
                              onProcessTask(t);
                            }}
                            className="shrink-0 cursor-pointer text-xs font-medium text-indigo-600 hover:text-indigo-800"
                          >
                            去處理
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          {/* 數據管理（匯入／匯出／清除） */}
          <button
            type="button"
            onClick={onOpenDataManager}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            aria-label="數據管理：匯入、匯出或清除數據"
          >
            <Database className="h-4 w-4 text-indigo-600" />
            <span className="hidden xl:inline">數據管理</span>
          </button>

          {/* 外觀切換 */}
          <ThemeToggle />

          {/* 帳戶選單 */}
          <div className="flex items-center gap-2 pl-1">
            <AccountMenu onOpenDataManager={onOpenDataManager} onToast={onToast} />
          </div>
        </div>
      </div>
      {resultHint ? (
        <div className="border-t border-slate-100 bg-indigo-50/60 px-4 py-1.5 text-xs text-indigo-700 lg:px-6">{resultHint}</div>
      ) : null}
    </header>
  );
}
