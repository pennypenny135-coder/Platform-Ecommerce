"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { AbTestCards } from "@/components/dashboard/ab-test-cards";
import { AudienceDonut } from "@/components/dashboard/audience-donut";
import { BudgetCard } from "@/components/dashboard/budget-card";
import { CampaignCalendar } from "@/components/dashboard/campaign-calendar";
import { CampaignDetailDialog } from "@/components/dashboard/campaign-detail-dialog";
import { CampaignEffectTable } from "@/components/dashboard/campaign-effect-table";
import { CampaignFormDialog } from "@/components/dashboard/campaign-form-dialog";
import { CampaignList } from "@/components/dashboard/campaign-list";
import { ChannelRoiChart } from "@/components/dashboard/channel-roi-chart";
import { CouponFunnelChart } from "@/components/dashboard/coupon-funnel";
import { DataManagerDialog } from "@/components/dashboard/data-manager-dialog";
import { DashboardHeader } from "@/components/dashboard/header";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { SectionCard } from "@/components/dashboard/section-card";
import { DEFAULT_NAV_KEY, NAV_ITEMS, Sidebar } from "@/components/dashboard/sidebar";
import { TaskTable } from "@/components/dashboard/task-table";
import { OverviewPanel } from "@/components/dashboard/modules/overview-panel";
import { OrdersPanel } from "@/components/dashboard/modules/orders-panel";
import { ProductsPanel } from "@/components/dashboard/modules/products-panel";
import { InventoryPanel } from "@/components/dashboard/modules/inventory-panel";
import { CustomersPanel } from "@/components/dashboard/modules/customers-panel";
import { TicketsPanel } from "@/components/dashboard/modules/tickets-panel";
import { DataPanel } from "@/components/dashboard/modules/data-panel";
import { ConfirmDialog, RecordFormDialog, type FormField } from "@/components/dashboard/modules/record-form-dialog";
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CAMPAIGN_TYPE_STYLE, CURRENCY_SYMBOL, MOCK_TODAY, OWNER_OPTIONS, PERIOD_OPTIONS } from "@/lib/config";
import { mockDashboardData } from "@/lib/mock-data";
import { buildDashboardMetrics, getCampaignStatus, getTaskUrgency } from "@/lib/metrics";
import { rowKeyOf, useWorkspace, WorkspaceProvider } from "@/lib/workspace-store";
import { Button } from "@/components/ui/button";
import type { Campaign, PeriodKey, TaskItem, TaskStatus } from "@/types/dashboard";

type CampaignFormValues = Omit<Campaign, "id">;

const TASK_FIELDS: FormField[] = [
  { key: "title", label: "事項名稱", required: true },
  { key: "campaignId", label: "關聯活動", type: "select", options: [] },
  { key: "dueDate", label: "截止日期", type: "date", required: true },
  { key: "status", label: "狀態", type: "select", options: ["待處理", "進行中", "已完成"], required: true },
  { key: "owner", label: "負責人", type: "select", options: OWNER_OPTIONS, required: true },
];

export default function DashboardPage() {
  return (
    <WorkspaceProvider>
      <DashboardShell />
    </WorkspaceProvider>
  );
}

function DashboardShell() {
  /* ---------------- 介面狀態 ---------------- */
  const [activeNav, setActiveNav] = useState<string>(DEFAULT_NAV_KEY);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodKey>("this_month");
  const [toast, setToast] = useState<string | null>(null);
  const [dataManagerOpen, setDataManagerOpen] = useState(false);

  /* ---------------- 業務資料（由 WorkspaceProvider 統一持久化） ---------------- */
  const { data, upsert, remove } = useWorkspace();
  const campaigns = data.campaigns;
  const tasks = data.tasks;

  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: "campaign" | "task"; key: string; label: string } | null>(null);

  // 支援 ?tab=orders 等深連結，便於分享與驗證各模組
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab && NAV_ITEMS.some((n) => n.key === tab)) setActiveNav(tab);
  }, []);

  // Toast 自動消失
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  /* ---------------- 派生數據 ---------------- */
  const query = search.trim().toLowerCase();

  const campaignNameById = useMemo<Record<string, string>>(
    () => Object.fromEntries(campaigns.map((c) => [c.id, c.name])),
    [campaigns],
  );

  const taskFields: FormField[] = useMemo(
    () => [TASK_FIELDS[0], { ...TASK_FIELDS[1], options: ["無關聯活動", ...campaigns.map((c) => c.name)] }, ...TASK_FIELDS.slice(2)],
    [campaigns],
  );

  // 全局搜尋：即時篩選活動與待辦
  const filteredCampaigns = useMemo(() => {
    if (!query) return campaigns;
    return campaigns.filter((c) =>
      [c.name, CAMPAIGN_TYPE_STYLE[c.type].label, c.owner, getCampaignStatus(c)].some((s) => s.toLowerCase().includes(query)),
    );
  }, [campaigns, query]);

  const filteredTasks = useMemo(() => {
    if (!query) return tasks;
    return tasks.filter((t) => {
      const campaignName = t.campaignId ? campaignNameById[t.campaignId] ?? "" : "";
      return [t.title, t.owner, t.status, campaignName].some((s) => s.toLowerCase().includes(query));
    });
  }, [tasks, query, campaignNameById]);

  // 所有 KPI / 圖表 / 漏斗 / 預算皆由同一數據源計算，隨時間篩選即時更新
  const metrics = useMemo(
    () => buildDashboardMetrics({ ...mockDashboardData, dailyStats: data.dailyStats }, campaigns, period, MOCK_TODAY),
    [campaigns, data.dailyStats, period],
  );

  const performanceById = useMemo(
    () => new Map(metrics.campaignPerformance.map((p) => [p.campaign.id, p])),
    [metrics.campaignPerformance],
  );

  const urgentTasks = useMemo(
    () =>
      tasks.filter((t) => {
        const u = getTaskUrgency(t, MOCK_TODAY);
        return u === "overdue" || u === "today";
      }),
    [tasks],
  );

  const detailCampaign = detailId ? campaigns.find((c) => c.id === detailId) ?? null : null;

  const passedChecks = metrics.checks.filter((c) => c.ok).length;

  const activeScope = NAV_ITEMS.find((n) => n.key === activeNav)?.label ?? "活動中心";
  const resultHint = query
    ? activeNav === DEFAULT_NAV_KEY
      ? `搜尋「${search.trim()}」：找到 ${filteredCampaigns.length} 個活動、${filteredTasks.length} 項待辦（活動日曆與列表同步篩選）`
      : `搜尋「${search.trim()}」：已於「${activeScope}」內篩選相符紀錄；可切換其他模組繼續搜尋。`
    : "";

  const moduleProps: ModulePanelProps = {
    query,
    metrics,
    onToast: setToast,
    onNavigate: (key) => {
      setActiveNav(key);
      setDetailId(null);
      setSidebarOpen(false);
    },
    onOpenDataManager: () => setDataManagerOpen(true),
  };

  /* ---------------- 事件處理 ---------------- */
  const openCreate = () => {
    setEditingCampaign(null);
    setFormOpen(true);
  };

  const openEdit = (campaign: Campaign) => {
    setDetailId(null);
    setEditingCampaign(campaign);
    setFormOpen(true);
  };

  const handleSubmitCampaign = (values: CampaignFormValues, editingId: string | null) => {
    if (editingId) {
      upsert("campaigns", { ...values, id: editingId });
      setToast(`已更新活動「${values.name}」`);
    } else {
      const created: Campaign = { id: `cmp-${Date.now().toString(36)}`, ...values };
      upsert("campaigns", created);
      setToast(`已建立活動「${values.name}」，已同步至列表與日曆`);
    }
    setFormOpen(false);
  };

  const handleSubmitTask = (values: Record<string, unknown>) => {
    const campaignName = String(values.campaignId ?? "");
    const campaignId = campaignName === "無關聯活動" ? null : campaigns.find((c) => c.name === campaignName)?.id ?? null;
    const row: TaskItem = {
      id: editingTask?.id ?? `task-${Date.now().toString(36)}`,
      title: String(values.title ?? ""),
      campaignId,
      dueDate: String(values.dueDate ?? MOCK_TODAY),
      status: String(values.status ?? "待處理") as TaskStatus,
      owner: String(values.owner ?? ""),
    };
    upsert("tasks", row);
    setToast(editingTask ? `已更新待辦「${row.title}」` : `已新增待辦「${row.title}」`);
    setEditingTask(null);
  };

  const handleToggleComplete = (task: TaskItem) => {
    const nextStatus = task.status === "已完成" ? "待處理" : "已完成";
    upsert("tasks", { ...task, status: nextStatus });
    setToast(nextStatus === "已完成" ? `已標記完成：${task.title}` : `已撤回待辦：${task.title}`);
  };

  const handleProcessTask = (task: TaskItem) => {
    upsert("tasks", { ...task, status: task.status === "待處理" ? "進行中" : task.status });
    if (task.campaignId && campaigns.some((c) => c.id === task.campaignId)) {
      setDetailId(task.campaignId);
    } else {
      setToast(`已開始處理：${task.title}`);
    }
  };

  const handleNavigate = (key: string) => {
    setActiveNav(key);
    setSidebarOpen(false);
    setDetailId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} activeKey={activeNav} onNavigate={handleNavigate} />

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        <DashboardHeader
          search={search}
          onSearchChange={setSearch}
          period={period}
          onPeriodChange={setPeriod}
          onMenuClick={() => setSidebarOpen(true)}
          urgentTasks={urgentTasks}
          onProcessTask={handleProcessTask}
          resultHint={resultHint}
          onOpenDataManager={() => setDataManagerOpen(true)}
          onToast={setToast}
        />

        <main className="flex-1 space-y-4 p-4 lg:p-6">
          {/* 數據口徑狀態列 */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              統計期間：<span className="font-medium text-slate-700">{metrics.period.label}</span>｜幣種 {CURRENCY_SYMBOL}｜環比對照：等長前期
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={passedChecks === metrics.checks.length ? "h-1.5 w-1.5 rounded-full bg-emerald-500" : "h-1.5 w-1.5 rounded-full bg-rose-500"} />
              數據口徑校驗 {passedChecks}/{metrics.checks.length} 通過
            </span>
          </div>

          {activeNav !== DEFAULT_NAV_KEY ? (
            <>
              {activeNav === "overview" ? <OverviewPanel {...moduleProps} /> : null}
              {activeNav === "orders" ? <OrdersPanel {...moduleProps} /> : null}
              {activeNav === "products" ? <ProductsPanel {...moduleProps} /> : null}
              {activeNav === "inventory" ? <InventoryPanel {...moduleProps} /> : null}
              {activeNav === "customers" ? <CustomersPanel {...moduleProps} /> : null}
              {activeNav === "tickets" ? <TicketsPanel {...moduleProps} /> : null}
              {activeNav === "data" ? <DataPanel {...moduleProps} /> : null}
            </>
          ) : (
            <>
          {/* 1. 頂部 KPI */}
          <KpiCards kpis={metrics.kpis} />

          {/* 2. 中層第一行：日曆 60% ｜ 列表 40% */}
          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <SectionCard id="calendar" title="活動日曆" description="甘特式排期｜點擊活動條可查看詳情">
              <CampaignCalendar campaigns={filteredCampaigns} onSelect={(c) => setDetailId(c.id)} />
            </SectionCard>
            <SectionCard id="campaign-list" title="活動列表" description="活動狀態依日期自動判定">
              <CampaignList
                campaigns={filteredCampaigns}
                totalCount={campaigns.length}
                onView={(c) => setDetailId(c.id)}
                onEdit={openEdit}
                onCreate={openCreate}
                onDelete={(c) => setConfirmDelete({ kind: "campaign", key: rowKeyOf("campaigns", c), label: c.name })}
              />
            </SectionCard>
          </div>

          {/* 3. 中層第二行：漏斗 50% ｜ ROI 對比 50% */}
          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="優惠券發放與核銷漏斗" description={`${metrics.period.label}｜發放量 → 帶動成交`}>
              <CouponFunnelChart funnel={metrics.funnel} />
            </SectionCard>
            <SectionCard title="渠道活動 ROI 對比" description="柱狀＝成交額（左軸）｜折線＝ROI（右軸）">
              <ChannelRoiChart channels={metrics.channels} />
            </SectionCard>
          </div>

          {/* 4. 下層第一行：三欄等寬 */}
          <div className="grid gap-4 lg:grid-cols-3">
            <SectionCard title="活動人群分層" description="五大人群參與結構">
              <AudienceDonut segments={metrics.audience} total={metrics.totals.participants} />
            </SectionCard>
            <SectionCard title="活動預算執行" description={`${metrics.period.months.join("、")} 預算額度`}>
              <BudgetCard budget={metrics.budget} />
            </SectionCard>
            <SectionCard title="A/B 測試效果" description="實驗組 vs 對照組">
              <AbTestCards items={metrics.abResults} />
            </SectionCard>
          </div>

          {/* 5. 下層第二行：待辦 50% ｜ 活動效果 50% */}
          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard
              title="關鍵節點與待辦事項"
              description={`逾期與今日截止以玫紅色高亮｜共 ${filteredTasks.length} 項`}
              contentClassName="pt-2"
              actions={
                <Button size="sm" onClick={() => { setEditingTask(null); setTaskFormOpen(true); }}>
                  <Plus className="h-4 w-4" />
                  新增待辦
                </Button>
              }
            >
              <TaskTable
                tasks={filteredTasks}
                campaignNameById={campaignNameById}
                onProcess={handleProcessTask}
                onToggleComplete={handleToggleComplete}
                onEdit={(t) => { setEditingTask(t); setTaskFormOpen(true); }}
                onDelete={(t) => setConfirmDelete({ kind: "task", key: rowKeyOf("tasks", t), label: t.title })}
              />
            </SectionCard>
            <SectionCard title="近期活動效果" description={`${metrics.period.label}｜依成交額排序（Top 6）`}>
              <CampaignEffectTable rows={metrics.campaignPerformance.slice(0, 6)} />
            </SectionCard>
          </div>

            </>
          )}

          <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
            數據來源：daily_channel_stats（本機工作台）｜今日基準：{MOCK_TODAY}｜時間篩選：
            {PERIOD_OPTIONS.map((p) => p.label).join(" / ")}
          </footer>
        </main>
      </div>

      {/* 彈窗：新建 / 編輯活動 */}
      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editingCampaign}
        onSubmit={handleSubmitCampaign}
      />

      {/* 彈窗：新建 / 編輯待辦 */}
      <RecordFormDialog
        open={taskFormOpen}
        onOpenChange={setTaskFormOpen}
        title={editingTask ? "編輯待辦事項" : "新增待辦事項"}
        description="待辦會同步至通知面板與活動詳情"
        fields={taskFields}
        initial={
          editingTask
            ? ({ ...editingTask, campaignId: editingTask.campaignId ? campaignNameById[editingTask.campaignId] ?? "無關聯活動" : "無關聯活動" } as unknown as Record<string, unknown>)
            : null
        }
        onSubmit={handleSubmitTask}
      />

      {/* 確認：刪除活動 / 待辦 */}
      <ConfirmDialog
        open={confirmDelete !== null}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={confirmDelete?.kind === "campaign" ? "刪除活動" : "刪除待辦"}
        description={`確定刪除「${confirmDelete?.label}」？${confirmDelete?.kind === "campaign" ? "關聯的活動日曆與列表會同步移除。" : ""}`}
        onConfirm={() => {
          if (confirmDelete) {
            remove(confirmDelete.kind === "campaign" ? "campaigns" : "tasks", confirmDelete.key);
            setToast(`已刪除「${confirmDelete.label}」`);
          }
          setConfirmDelete(null);
        }}
      />

      {/* 彈窗：數據管理（匯入／匯出／清除） */}
      <DataManagerDialog open={dataManagerOpen} onOpenChange={setDataManagerOpen} onToast={setToast} />

      {/* 抽屜：活動詳情 */}
      <CampaignDetailDialog
        campaign={detailCampaign}
        performance={detailCampaign ? performanceById.get(detailCampaign.id) : undefined}
        tasks={tasks}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
        onProcessTask={handleProcessTask}
      />

      {/* 操作回饋 */}
      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 max-w-sm rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
