"use client";

import { CheckCircle2, ExternalLink, Pencil, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskStatusBadge } from "@/components/dashboard/status-badge";
import { MOCK_TODAY } from "@/lib/config";
import { getTaskUrgency } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { TaskItem } from "@/types/dashboard";

export function TaskTable({
  tasks,
  campaignNameById,
  onProcess,
  onToggleComplete,
  onEdit,
  onDelete,
}: {
  tasks: TaskItem[];
  campaignNameById: Record<string, string>;
  onProcess: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[680px] border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 text-left text-xs text-slate-500">
            <th className="px-4 py-2.5 font-medium">事項名稱</th>
            <th className="px-4 py-2.5 font-medium">關聯活動</th>
            <th className="px-4 py-2.5 font-medium">截止時間</th>
            <th className="px-4 py-2.5 font-medium">狀態</th>
            <th className="px-4 py-2.5 font-medium">負責人</th>
            <th className="px-4 py-2.5 text-right font-medium">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                沒有符合條件的待辦事項
              </td>
            </tr>
          ) : (
            tasks.map((t) => {
              const urgency = getTaskUrgency(t, MOCK_TODAY);
              const urgent = urgency === "overdue" || urgency === "today";
              const done = t.status === "已完成";
              return (
                <tr key={t.id} className={cn("hover:bg-slate-50/70", done && "text-slate-400")}>
                  <td className="max-w-[240px] px-4 py-3">
                    <p className={cn("truncate font-medium", done ? "line-through text-slate-400" : "text-slate-900")}>{t.title}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {t.campaignId ? campaignNameById[t.campaignId] ?? "—" : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={cn("tabular-nums text-xs", urgent && !done ? "font-semibold text-rose-600" : "text-slate-600")}>
                        {t.dueDate.slice(5)}
                      </span>
                      {!done && urgency === "overdue" ? (
                        <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">逾期</span>
                      ) : null}
                      {!done && urgency === "today" ? (
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-inset ring-rose-600/20">今日</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <TaskStatusBadge status={t.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{t.owner}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      {done ? (
                        <Button variant="ghost" size="sm" onClick={() => onToggleComplete(t)}>
                          <Undo2 className="h-3.5 w-3.5" />
                          撤回
                        </Button>
                      ) : (
                        <>
                          <Button variant="outline" size="sm" onClick={() => onProcess(t)}>
                            <ExternalLink className="h-3.5 w-3.5" />
                            去處理
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => onToggleComplete(t)}>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            標記完成
                          </Button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(t)}
                        aria-label={`編輯待辦 ${t.title}`}
                        title="編輯"
                        className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(t)}
                        aria-label={`刪除待辦 ${t.title}`}
                        title="刪除"
                        className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
