import { Progress } from "@/components/ui/progress";
import { BUDGET_CATEGORIES } from "@/lib/config";
import type { BudgetSummary } from "@/lib/metrics";
import { formatCompactCurrency, formatPercent } from "@/lib/utils";

/** 活動預算執行：總預算、已花費、執行率與 4 項費用佔比 */
export function BudgetCard({ budget }: { budget: BudgetSummary }) {
  const executionPct = budget.execution * 100;
  const over = budget.execution > 1;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">總預算</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCompactCurrency(budget.totalBudget)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">已花費</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatCompactCurrency(budget.totalSpent)}</p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">總執行率</span>
          <span className={over ? "text-sm font-semibold text-rose-600 tabular-nums" : "text-sm font-semibold text-slate-900 tabular-nums"}>
            {formatPercent(budget.execution)}
          </span>
        </div>
        <Progress value={executionPct} barClassName={over ? "bg-rose-600" : "bg-indigo-600"} className="h-2.5" />
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-slate-600">費用佔比明細</p>
        {budget.categories.map((c) => {
          const meta = BUDGET_CATEGORIES.find((b) => b.key === c.category);
          return (
            <div key={c.category}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta?.color }} />
                  {c.label}
                </span>
                <span className="tabular-nums text-slate-500">
                  {formatCompactCurrency(c.spent)}
                  <span className="ml-2 font-semibold text-slate-900">{formatPercent(c.share)}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${Math.min(c.share * 100, 100)}%`, backgroundColor: meta?.color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
