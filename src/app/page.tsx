"use client";

import { useEffect, useMemo, useState } from "react";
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
import type { ModulePanelProps } from "@/components/dashboard/modules/types";
import { CAMPAIGN_TYPE_STYLE, CURRENCY_SYMBOL, MOCK_TODAY, PERIOD_OPTIONS } from "@/lib/config";
import { mockDashboardData, MOCK_CAMPAIGNS, MOCK_TASKS } from "@/lib/mock-data";
import { buildDashboardMetrics, getCampaignStatus, getTaskUrgency } from "@/lib/metrics";
import type { Campaign, PeriodKey, TaskItem } from "@/types/dashboard";

type CampaignFormValues = Omit<Campaign, "id">;

export default function DashboardPage() {
  /* ---------------- 介面狀態 ---------------- */
  const [activeNav, setActiveNav] = useState<string>(DEFAULT_NAV_KEY);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodKey>("this_month");
  const [toast, setToast] = useState<string | null>(null);

  /* ---------------- 業務狀態（可寫入層；接 Supabase 時改為 API 呼叫） ---------------- */
  const [campaigns, setCampaigns] = useState<Campaign[]>(MOCK_CAMPAIGNS);
  const [tasks, setTasks] = useState<TaskItem[]>(MOCK_TASKS);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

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
    () => buildDashboardMetrics(mockDashboardData, campaigns, period, MOCK_TODAY),
    [campaigns, period],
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
      setCampaigns((prev) => prev.map((c) => (c.id === editingId ? { ...c, ...values } : c)));
      setToast(`已更新活動「${values.name}」`);
    } else {
      const created: Campaign = { id: `cmp-${Date.now().toString(36)}`, ...values };
      setCampaigns((prev) => [created, ...prev]);
      setToast(`已建立活動「${values.name}」，已同步至列表與日曆`);
    }
    setFormOpen(false);
  };

  const handleToggleComplete = (task: TaskItem) => {
    const nextStatus = task.status === "已完成" ? "待處理" : "已完成";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    setToast(nextStatus === "已完成" ? `已標記完成：${task.title}` : `已撤回待辦：${task.title}`);
  };

  const handleProcessTask = (task: TaskItem) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id && t.status === "待處理" ? { ...t, status: "進行中" } : t)));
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
            >
              <TaskTable
                tasks={filteredTasks}
                campaignNameById={campaignNameById}
                onProcess={handleProcessTask}
                onToggleComplete={handleToggleComplete}
              />
            </SectionCard>
            <SectionCard title="近期活動效果" description={`${metrics.period.label}｜依成交額排序（Top 6）`}>
              <CampaignEffectTable rows={metrics.campaignPerformance.slice(0, 6)} />
            </SectionCard>
          </div>

            </>
          )}

          <footer className="pb-4 pt-2 text-center text-xs text-slate-400">
            數據來源：daily_channel_stats（Mock）｜今日基準：{MOCK_TODAY}｜時間篩選：
            {PERIOD_OPTIONS.map((p) => p.label).join(" / ")}
          </footer>
        </main>
      </div>

      {/* 彈窗：新建 / 編輯 */}
      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        campaign={editingCampaign}
        onSubmit={handleSubmitCampaign}
      />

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
