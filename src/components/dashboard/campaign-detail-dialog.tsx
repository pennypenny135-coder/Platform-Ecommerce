"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { DeltaBadge } from "@/components/dashboard/delta-badge";
import { CampaignStatusBadge, TaskStatusBadge } from "@/components/dashboard/status-badge";
import { Sparkline } from "@/components/dashboard/sparkline";
import { CAMPAIGN_TYPE_STYLE, CHANNELS, MOCK_TODAY, SEMANTIC } from "@/lib/config";
import { getCampaignStatus, getTaskUrgency, type CampaignPerformance } from "@/lib/metrics";
import { cn, formatCompact, formatCompactCurrency, formatPercent, formatRoi } from "@/lib/utils";
import type { Campaign, TaskItem } from "@/types/dashboard";
import { Badge } from "@/components/ui/badge";

export function CampaignDetailDialog({
  campaign,
  performance,
  tasks,
  onClose,
  onEdit,
  onProcessTask,
}: {
  campaign: Campaign | null;
  performance: CampaignPerformance | undefined;
  tasks: TaskItem[];
  onClose: () => void;
  onEdit: (campaign: Campaign) => void;
  onProcessTask: (task: TaskItem) => void;
}) {
  if (!campaign) return null;

  const status = getCampaignStatus(campaign, MOCK_TODAY);
  const achievement = campaign.expectedGmv > 0 ? (performance?.gmv ?? 0) / campaign.expectedGmv : 0;
  const channelLabels = CHANNELS.filter((c) => campaign.channels.includes(c.key)).map((c) => c.label);
  const style = CAMPAIGN_TYPE_STYLE[status === "已結束" ? "ended" : campaign.type];
  const relatedTasks = tasks.filter((t) => t.campaignId === campaign.id);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={campaign.name} description="活動詳情（數據與當前篩選期間一致）" side="right">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white", style.bar)}>
            {CAMPAIGN_TYPE_STYLE[campaign.type].label}
          </span>
          <CampaignStatusBadge status={status} />
          <Badge tone="slate">負責人：{campaign.owner}</Badge>
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">活動期間</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {campaign.startDate} ~ {campaign.endDate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">投放渠道</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{channelLabels.join("、") || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">預計成交額</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">{formatCompactCurrency(campaign.expectedGmv)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">實際成交額（區間）</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">{formatCompactCurrency(performance?.gmv ?? 0)}</dd>
          </div>
        </dl>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">目標達成率</span>
            <span className="font-semibold tabular-nums text-slate-800">{formatPercent(achievement)}</span>
          </div>
          <Progress value={achievement * 100} barClassName={achievement >= 1 ? "bg-emerald-600" : "bg-indigo-600"} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Metric label="參與人數" value={formatCompact(performance?.participants ?? 0)} />
          <Metric label="總花費" value={formatCompactCurrency(performance?.spend ?? 0)} />
          <Metric label="ROI" value={formatRoi(performance?.roi ?? 0)} />
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">每日成交趨勢</span>
            {performance && performance.series.length > 1 ? (
              <DeltaBadge ratio={trendRatio(performance.series)} suffix="前後半段" />
            ) : null}
          </div>
          <Sparkline data={performance?.series ?? []} color={SEMANTIC.primary} variant="area" height={90} />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">活動說明</p>
          <p className="text-sm leading-relaxed text-slate-600">{campaign.description || "—"}</p>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">關聯待辦（{relatedTasks.length}）</p>
          {relatedTasks.length === 0 ? (
            <p className="text-xs text-slate-500">暫無待辦事項</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {relatedTasks.map((t) => {
                const urgency = getTaskUrgency(t, MOCK_TODAY);
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-800">{t.title}</p>
                      <p className={cn("text-xs", urgency === "overdue" || urgency === "today" ? "font-medium text-rose-600" : "text-slate-500")}>
                        截止 {t.dueDate.slice(5)}
                        {urgency === "overdue" ? "・逾期" : urgency === "today" ? "・今日" : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <TaskStatusBadge status={t.status} />
                      {t.status !== "已完成" ? (
                        <Button size="sm" variant="outline" onClick={() => onProcessTask(t)}>
                          去處理
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <Button onClick={() => onEdit(campaign)}>
            <Pencil className="h-4 w-4" />
            編輯活動
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-base font-semibold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

/** 趨勢比率：後半段均值 vs 前半段均值 */
function trendRatio(series: number[]): number {
  const mid = Math.floor(series.length / 2);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const first = avg(series.slice(0, mid));
  const second = avg(series.slice(mid));
  return first === 0 ? 0 : (second - first) / first;
}
