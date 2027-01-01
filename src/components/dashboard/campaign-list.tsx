"use client";

import { CalendarRange, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampaignStatusBadge } from "@/components/dashboard/status-badge";
import { CAMPAIGN_TYPE_STYLE, MOCK_TODAY } from "@/lib/config";
import { getCampaignStatus } from "@/lib/metrics";
import { formatCompactCurrency } from "@/lib/utils";
import type { Campaign } from "@/types/dashboard";

export function CampaignList({
  campaigns,
  onView,
  onEdit,
  onDelete,
  onCreate,
  totalCount,
}: {
  campaigns: Campaign[];
  onView: (campaign: Campaign) => void;
  onEdit: (campaign: Campaign) => void;
  onDelete: (campaign: Campaign) => void;
  onCreate: () => void;
  totalCount: number;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          顯示 <span className="font-semibold text-slate-700">{campaigns.length}</span> / {totalCount} 個活動
        </p>
        <Button size="sm" onClick={onCreate}>
          <Plus className="h-4 w-4" />
          新建活動
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs text-slate-500">
              <th className="px-4 py-2.5 font-medium">活動名稱</th>
              <th className="px-4 py-2.5 font-medium">時間範圍</th>
              <th className="px-4 py-2.5 font-medium">狀態</th>
              <th className="px-4 py-2.5 text-right font-medium">預計成交額</th>
              <th className="px-4 py-2.5 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {campaigns.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                  找不到符合條件的活動
                </td>
              </tr>
            ) : (
              campaigns.map((c) => {
                const status = getCampaignStatus(c, MOCK_TODAY);
                const style = CAMPAIGN_TYPE_STYLE[status === "已結束" ? "ended" : c.type];
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className={`h-8 w-1 shrink-0 rounded-full ${style.bar}`} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{c.name}</p>
                          <p className="text-xs text-slate-500">
                            {CAMPAIGN_TYPE_STYLE[c.type].label} · {c.owner}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarRange className="h-3.5 w-3.5 text-slate-400" />
                        {c.startDate.slice(5)} ~ {c.endDate.slice(5)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <CampaignStatusBadge status={status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                      {formatCompactCurrency(c.expectedGmv)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => onView(c)}>
                          <Eye className="h-3.5 w-3.5" />
                          查看
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onEdit(c)}>
                          <Pencil className="h-3.5 w-3.5" />
                          編輯
                        </Button>
                        <button
                          type="button"
                          onClick={() => onDelete(c)}
                          aria-label={`刪除活動 ${c.name}`}
                          title="刪除活動"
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
    </div>
  );
}
