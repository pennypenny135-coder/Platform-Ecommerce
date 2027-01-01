"use client";

import { addMonths, differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, parseISO, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { CAMPAIGN_TYPE_STYLE, MOCK_TODAY } from "@/lib/config";
import { getCampaignStatus } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types/dashboard";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const todayDate = parseISO(MOCK_TODAY);

interface Placement {
  campaign: Campaign;
  startCol: number;
  endCol: number;
  lane: number;
  continuesFromPrev: boolean;
  continuesToNext: boolean;
}

/** 計算某一週內每個活動條的欄位與軌道（lane），避免重疊 */
function placeWeek(weekStart: Date, campaigns: Campaign[]): { placements: Placement[]; laneCount: number } {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 });
  const wsIso = format(weekStart, "yyyy-MM-dd");
  const weIso = format(weekEnd, "yyyy-MM-dd");

  const inWeek = campaigns
    .filter((c) => c.startDate <= weIso && c.endDate >= wsIso)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.endDate.localeCompare(a.endDate));

  const laneEnds: number[] = [];
  const placements: Placement[] = inWeek.map((c) => {
    const startOffset = differenceInCalendarDays(parseISO(c.startDate), weekStart);
    const endOffset = differenceInCalendarDays(parseISO(c.endDate), weekStart);
    const startCol = Math.max(0, startOffset);
    const endCol = Math.min(6, endOffset);

    let lane = laneEnds.findIndex((end) => end < startCol);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(endCol);
    } else {
      laneEnds[lane] = endCol;
    }

    return {
      campaign: c,
      startCol,
      endCol,
      lane,
      continuesFromPrev: startOffset < 0,
      continuesToNext: endOffset > 6,
    };
  });

  return { placements, laneCount: laneEnds.length };
}

export function CampaignCalendar({
  campaigns,
  onSelect,
}: {
  campaigns: Campaign[];
  onSelect: (campaign: Campaign) => void;
}) {
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(parseISO(MOCK_TODAY)));

  const weeks = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const monthEnd = endOfMonth(viewMonth);
    const days = eachDayOfInterval({
      start: startOfWeek(monthStart, { weekStartsOn: 0 }),
      end: endOfWeek(monthEnd, { weekStartsOn: 0 }),
    });
    const rows: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) rows.push(days.slice(i, i + 7));
    return rows.map((week) => ({ days: week, ...placeWeek(week[0], campaigns) }));
  }, [viewMonth, campaigns]);

  const monthCampaignCount = useMemo(() => {
    const start = format(startOfMonth(viewMonth), "yyyy-MM-dd");
    const end = format(endOfMonth(viewMonth), "yyyy-MM-dd");
    return campaigns.filter((c) => c.startDate <= end && c.endDate >= start).length;
  }, [viewMonth, campaigns]);

  return (
    <div className="flex flex-col gap-4">
      {/* 月份切換 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label="上一月" onClick={() => setViewMonth((m) => subMonths(m, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="下一月" onClick={() => setViewMonth((m) => addMonths(m, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h3 className="ml-2 text-sm font-semibold text-slate-900">{format(viewMonth, "yyyy 年 M 月")}</h3>
          <span className="ml-2 text-xs text-slate-500">本月 {monthCampaignCount} 個活動</span>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setViewMonth(startOfMonth(parseISO(MOCK_TODAY)))}>
          回到今天
        </Button>
      </div>

      {/* 圖例 */}
      <div className="flex flex-wrap gap-3 text-xs text-slate-600">
        {(["promo", "theme", "daily", "ended"] as const).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2.5 w-2.5 rounded-sm", CAMPAIGN_TYPE_STYLE[k].dot)} />
            {CAMPAIGN_TYPE_STYLE[k].label}
          </span>
        ))}
      </div>

      {/* 月曆主體 */}
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium text-slate-500">
              週{d}
            </div>
          ))}
        </div>

        {weeks.map((week, wi) => (
          <div key={wi} className="border-b border-slate-100 last:border-b-0">
            <div className="grid grid-cols-7">
              {week.days.map((day) => {
                const today = isSameDay(day, todayDate);
                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      "flex h-8 items-center justify-end border-r border-slate-100 px-1.5 last:border-r-0",
                      !isSameMonth(day, viewMonth) && "bg-slate-50/70",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-6 min-w-6 place-items-center rounded-full px-1 text-xs tabular-nums",
                        today ? "bg-indigo-600 font-semibold text-white" : isSameMonth(day, viewMonth) ? "text-slate-700" : "text-slate-400",
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </div>
                );
              })}
            </div>

            {week.laneCount > 0 ? (
              <div className="grid grid-cols-7 gap-y-1 px-0.5 pb-1.5 pt-1" style={{ gridTemplateRows: `repeat(${week.laneCount}, 22px)` }}>
                {week.placements.map((p) => {
                  const status = getCampaignStatus(p.campaign);
                  const style = CAMPAIGN_TYPE_STYLE[status === "已結束" ? "ended" : p.campaign.type];
                  return (
                    <button
                      key={`${p.campaign.id}-${wi}`}
                      type="button"
                      onClick={() => onSelect(p.campaign)}
                      title={`${p.campaign.name}｜${p.campaign.startDate} ~ ${p.campaign.endDate}｜${status}`}
                      style={{
                        gridColumn: `${p.startCol + 1} / ${p.endCol + 2}`,
                        gridRow: p.lane + 1,
                      }}
                      className={cn(
                        "mx-0.5 flex min-w-0 cursor-pointer items-center truncate px-2 text-left text-[11px] font-medium shadow-sm transition hover:brightness-110",
                        style.bar,
                        style.text,
                        p.continuesFromPrev ? "rounded-l-none" : "rounded-l-md",
                        p.continuesToNext ? "rounded-r-none" : "rounded-r-md",
                      )}
                    >
                      {p.continuesFromPrev && p.startCol === 0 ? "" : p.campaign.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-1.5" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
