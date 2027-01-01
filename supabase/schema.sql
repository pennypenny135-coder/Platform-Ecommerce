-- =====================================================================
-- 電商運營工作台 — 活動中心 Dashboard
-- Supabase / PostgreSQL 正式建表語句 + 基礎 RLS 權限
--
-- 執行方式：Supabase Dashboard → SQL Editor 貼上整份執行（可重複執行）
-- 資料口徑：daily_channel_stats 為唯一事實表（Single Source of Truth），
--           所有 KPI / 渠道 ROI / 漏斗 / 預算執行 / 人群分層皆由此聚合。
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. campaigns：活動主檔
-- ---------------------------------------------------------------------
create table if not exists public.campaigns (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  type          text not null check (type in ('promo', 'theme', 'daily')),
  start_date    date not null,
  end_date      date not null,
  expected_gmv  numeric(14, 2) not null default 0 check (expected_gmv >= 0),
  channels      text[] not null default '{}',
  owner         text not null default '',
  description   text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint campaigns_date_range check (end_date >= start_date)
);

create index if not exists idx_campaigns_dates on public.campaigns (start_date, end_date);

-- ---------------------------------------------------------------------
-- 2. daily_channel_stats：每日 × 渠道 × 活動 的聚合事實表
--    campaign_id 為 null 代表自然流量
-- ---------------------------------------------------------------------
create table if not exists public.daily_channel_stats (
  id                      bigint generated always as identity primary key,
  stat_date               date not null,
  channel                 text not null,
  campaign_id             uuid references public.campaigns (id) on delete set null,
  impressions             integer not null default 0 check (impressions >= 0),
  participants            integer not null default 0 check (participants >= 0),
  coupons_issued          integer not null default 0 check (coupons_issued >= 0),
  coupons_reached         integer not null default 0 check (coupons_reached >= 0),
  coupons_claimed         integer not null default 0 check (coupons_claimed >= 0),
  coupons_used            integer not null default 0 check (coupons_used >= 0),
  orders                  integer not null default 0 check (orders >= 0),
  gmv                     numeric(14, 2) not null default 0 check (gmv >= 0),
  ad_spend                numeric(14, 2) not null default 0 check (ad_spend >= 0),
  subsidy_cost            numeric(14, 2) not null default 0 check (subsidy_cost >= 0),
  content_cost            numeric(14, 2) not null default 0 check (content_cost >= 0),
  other_cost              numeric(14, 2) not null default 0 check (other_cost >= 0),
  seg_new_customers       integer not null default 0 check (seg_new_customers >= 0),
  seg_members             integer not null default 0 check (seg_members >= 0),
  seg_high_potential      integer not null default 0 check (seg_high_potential >= 0),
  seg_price_sensitive     integer not null default 0 check (seg_price_sensitive >= 0),
  seg_dormant             integer not null default 0 check (seg_dormant >= 0),
  created_at              timestamptz not null default now(),
  constraint daily_stats_funnel_chain check (
    coupons_issued >= coupons_reached
    and coupons_reached >= coupons_claimed
    and coupons_claimed >= coupons_used
    and coupons_used >= orders
  )
);

-- 允許 campaign_id 為 null 時仍保持唯一（日 × 渠道 × 活動）
create unique index if not exists uq_daily_channel_stats
  on public.daily_channel_stats (stat_date, channel, coalesce(campaign_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists idx_daily_stats_date on public.daily_channel_stats (stat_date);
create index if not exists idx_daily_stats_campaign on public.daily_channel_stats (campaign_id);

-- ---------------------------------------------------------------------
-- 3. budget_items：每月 × 費用分類 的預算額度
-- ---------------------------------------------------------------------
create table if not exists public.budget_items (
  id          uuid primary key default gen_random_uuid(),
  period      char(7) not null check (period ~ '^[0-9]{4}-[0-9]{2}$'),  -- YYYY-MM
  category    text not null check (category in ('ad', 'subsidy', 'content', 'other')),
  budget      numeric(14, 2) not null check (budget >= 0),
  created_at  timestamptz not null default now(),
  unique (period, category)
);

-- ---------------------------------------------------------------------
-- 4. tasks：關鍵節點與待辦
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  campaign_id  uuid references public.campaigns (id) on delete set null,
  due_date     date not null,
  status       text not null default '待處理' check (status in ('待處理', '進行中', '已完成')),
  owner        text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_tasks_due on public.tasks (due_date, status);

-- ---------------------------------------------------------------------
-- 5. ab_tests：A/B 實驗
-- ---------------------------------------------------------------------
create table if not exists public.ab_tests (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  metric_label     text not null default '轉化率',
  campaign_id      uuid references public.campaigns (id) on delete set null,
  variant_a_label  text not null,
  variant_a_exposure  integer not null default 0 check (variant_a_exposure >= 0),
  variant_a_conversions integer not null default 0 check (variant_a_conversions >= 0),
  variant_b_label  text not null,
  variant_b_exposure  integer not null default 0 check (variant_b_exposure >= 0),
  variant_b_conversions integer not null default 0 check (variant_b_conversions >= 0),
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. coupon_events：優惠券原始事件流（由後端/ETL 寫入，再彙總到 daily_channel_stats）
-- ---------------------------------------------------------------------
create table if not exists public.coupon_events (
  id           bigint generated always as identity primary key,
  occurred_at  timestamptz not null default now(),
  campaign_id  uuid references public.campaigns (id) on delete set null,
  channel      text not null,
  user_id      uuid,
  coupon_code  text not null,
  event_type   text not null check (event_type in ('issued', 'reached', 'claimed', 'used', 'order')),
  amount       numeric(14, 2) not null default 0 check (amount >= 0)
);

create index if not exists idx_coupon_events_time on public.coupon_events (occurred_at);
create index if not exists idx_coupon_events_campaign on public.coupon_events (campaign_id, event_type);

-- ---------------------------------------------------------------------
-- updated_at 自動維護
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at before update on public.campaigns
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 便捷視圖：每日全站彙總（供 Dashboard 快速查詢，與前端 metrics.ts 口徑一致）
-- ---------------------------------------------------------------------
create or replace view public.v_daily_totals
with (security_invoker = true) as
select
  stat_date,
  sum(impressions)                                   as impressions,
  sum(participants)                                  as participants,
  sum(coupons_issued)                                as issued,
  sum(coupons_reached)                               as reached,
  sum(coupons_claimed)                               as claimed,
  sum(coupons_used)                                  as used,
  sum(orders)                                        as orders,
  sum(gmv)                                           as gmv,
  sum(ad_spend + subsidy_cost + content_cost + other_cost) as total_spend
from public.daily_channel_stats
group by stat_date;

-- ---------------------------------------------------------------------
-- RLS（Row Level Security）
-- 原則：僅已登入的內部員工（authenticated）可讀寫運營數據；
--       coupon_events 等原始事件僅允許 service_role（後端）寫入。
-- ---------------------------------------------------------------------
alter table public.campaigns            enable row level security;
alter table public.daily_channel_stats  enable row level security;
alter table public.budget_items         enable row level security;
alter table public.tasks                enable row level security;
alter table public.ab_tests             enable row level security;
alter table public.coupon_events        enable row level security;

-- campaigns：員工可讀寫
drop policy if exists "campaigns_select_staff" on public.campaigns;
create policy "campaigns_select_staff" on public.campaigns
  for select to authenticated using (true);

drop policy if exists "campaigns_insert_staff" on public.campaigns;
create policy "campaigns_insert_staff" on public.campaigns
  for insert to authenticated with check (true);

drop policy if exists "campaigns_update_staff" on public.campaigns;
create policy "campaigns_update_staff" on public.campaigns
  for update to authenticated using (true) with check (true);

drop policy if exists "campaigns_delete_staff" on public.campaigns;
create policy "campaigns_delete_staff" on public.campaigns
  for delete to authenticated using (true);

-- daily_channel_stats：員工只讀（寫入由 ETL / service_role 完成）
drop policy if exists "daily_stats_select_staff" on public.daily_channel_stats;
create policy "daily_stats_select_staff" on public.daily_channel_stats
  for select to authenticated using (true);

-- budget_items：員工只讀；調整預算由管理員透過 service_role 進行
drop policy if exists "budget_items_select_staff" on public.budget_items;
create policy "budget_items_select_staff" on public.budget_items
  for select to authenticated using (true);

-- tasks：員工可讀寫（支援「標記完成」等狀態切換）
drop policy if exists "tasks_select_staff" on public.tasks;
create policy "tasks_select_staff" on public.tasks
  for select to authenticated using (true);

drop policy if exists "tasks_insert_staff" on public.tasks;
create policy "tasks_insert_staff" on public.tasks
  for insert to authenticated with check (true);

drop policy if exists "tasks_update_staff" on public.tasks;
create policy "tasks_update_staff" on public.tasks
  for update to authenticated using (true) with check (true);

-- ab_tests：員工只讀
drop policy if exists "ab_tests_select_staff" on public.ab_tests;
create policy "ab_tests_select_staff" on public.ab_tests
  for select to authenticated using (true);

-- coupon_events：不開放 authenticated 存取（僅 service_role 繞過 RLS 寫入）
-- 若需員工查詢，請建立彙總視圖或 RPC，而非直接開放原始事件。

-- 權限收斂：匿名角色不可讀寫任何業務表
revoke all on public.campaigns, public.daily_channel_stats, public.budget_items,
              public.tasks, public.ab_tests, public.coupon_events from anon;
grant select, insert, update, delete on public.campaigns to authenticated;
grant select on public.daily_channel_stats, public.budget_items, public.ab_tests to authenticated;
grant select, insert, update on public.tasks to authenticated;
