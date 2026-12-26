-- CrowRules 2027 Growth Workspace
-- Private goals, shared idea board, quarterly reports and admin-only metric summaries.
begin;

create table if not exists public.cr_growth_goals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 180),
  division text not null default 'company' check (division in ('company','tacoma-nights','back-deck-live','podcasting','all')),
  metric_key text,
  baseline numeric(14,2),
  target_value numeric(14,2),
  current_value numeric(14,2),
  unit text not null default 'count' check (length(unit) <= 40),
  year integer not null default 2027 check (year between 2020 and 2100),
  quarter smallint not null default 1 check (quarter between 1 and 4),
  status text not null default 'not_started' check (status in ('not_started','on_track','needs_attention','off_track','completed')),
  due_date date,
  owner_label text,
  notes text not null default '' check (length(notes) <= 4000),
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cr_growth_goals_period_idx on public.cr_growth_goals(year, quarter, division);
create index if not exists cr_growth_goals_status_idx on public.cr_growth_goals(status, due_date);

create table if not exists public.cr_growth_ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 180),
  division text not null default 'all' check (division in ('company','tacoma-nights','back-deck-live','podcasting','all')),
  category text not null default 'audience_growth' check (length(category) <= 80),
  details text not null default '' check (length(details) <= 5000),
  rationale text not null default '' check (length(rationale) <= 3000),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'backlog' check (status in ('backlog','exploring','ready_to_test','in_progress','completed','on_hold','rejected')),
  owner_label text,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cr_growth_ideas_division_idx on public.cr_growth_ideas(division, status, priority);

create table if not exists public.cr_growth_quarterly_reports (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year between 2020 and 2100),
  quarter smallint not null check (quarter between 1 and 4),
  title text not null default 'Quarterly Growth Review' check (length(title) <= 180),
  summary text not null default '' check (length(summary) <= 8000),
  wins text not null default '' check (length(wins) <= 6000),
  challenges text not null default '' check (length(challenges) <= 6000),
  next_steps text not null default '' check (length(next_steps) <= 6000),
  metrics_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(metrics_snapshot) = 'object'),
  status text not null default 'draft' check (status in ('draft','reviewed','approved')),
  prepared_by uuid not null default auth.uid() references auth.users(id),
  prepared_by_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(year, quarter)
);
create index if not exists cr_growth_reports_period_idx on public.cr_growth_quarterly_reports(year desc, quarter desc);

create table if not exists public.cr_growth_metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  period_start date not null,
  period_end date not null,
  division text not null check (division in ('company','tacoma-nights','back-deck-live','podcasting')),
  metric_key text not null check (length(metric_key) <= 100),
  metric_value numeric(16,2) not null default 0,
  unit text not null default 'count' check (length(unit) <= 40),
  source text not null default 'supabase_live_summary',
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  captured_by uuid not null default auth.uid() references auth.users(id),
  captured_at timestamptz not null default now(),
  unique(period_start, period_end, division, metric_key),
  check (period_end >= period_start)
);
create index if not exists cr_growth_snapshots_division_idx on public.cr_growth_metric_snapshots(division, period_end desc);

alter table public.cr_growth_goals enable row level security;
alter table public.cr_growth_ideas enable row level security;
alter table public.cr_growth_quarterly_reports enable row level security;
alter table public.cr_growth_metric_snapshots enable row level security;

revoke all on public.cr_growth_goals, public.cr_growth_ideas, public.cr_growth_quarterly_reports, public.cr_growth_metric_snapshots from anon, authenticated;
grant select, insert, update, delete on public.cr_growth_goals, public.cr_growth_ideas, public.cr_growth_quarterly_reports, public.cr_growth_metric_snapshots to authenticated;

drop policy if exists cr_growth_goals_admin_all on public.cr_growth_goals;
create policy cr_growth_goals_admin_all on public.cr_growth_goals for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_ideas_admin_all on public.cr_growth_ideas;
create policy cr_growth_ideas_admin_all on public.cr_growth_ideas for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_reports_admin_all on public.cr_growth_quarterly_reports;
create policy cr_growth_reports_admin_all on public.cr_growth_quarterly_reports for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_snapshots_admin_all on public.cr_growth_metric_snapshots;
create policy cr_growth_snapshots_admin_all on public.cr_growth_metric_snapshots for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));

create or replace function public.cr_growth_performance_summary(p_since timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, private
as $function$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not private.cr_platform_is_admin_lookup() then
    raise exception 'Platform administrator access required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'as_of', now(),
    'range_start', p_since,
    'company', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_events e where e.property = 'company' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'sessions', (select count(distinct e.session_id) from public.analytics_events e where e.property = 'company' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'active_projects', (select count(*) from public.cr_exec_projects p where p.status = 'active'),
      'open_tasks', (select count(*) from public.cr_exec_tasks t where t.status not in ('done','cancelled')),
      'completed_tasks', (select count(*) from public.cr_exec_tasks t where t.status = 'done')
    ),
    'tacoma_nights', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_events e where e.property = 'tacoma-nights' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'sessions', (select count(distinct e.session_id) from public.analytics_events e where e.property = 'tacoma-nights' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'active_members', (select count(*) from public.tn_memberships m where lower(coalesce(m.status,'')) = 'active'),
      'new_members', (select count(*) from public.tn_memberships m where lower(coalesce(m.status,'')) = 'active' and (p_since is null or m.created_at >= p_since)),
      'production_episodes', (select count(*) from public.tn_production_episodes p),
      'published_episodes', (select count(*) from public.tn_production_episodes p where lower(coalesce(p.status,'')) = 'published')
    ),
    'back_deck_live', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_events e where e.property = 'back-deck-live' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'sessions', (select count(distinct e.session_id) from public.analytics_events e where e.property = 'back-deck-live' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'published_episodes', (select count(*) from public.back_deck_episodes e where e.is_published = true)
    ),
    'podcasting', jsonb_build_object(
      'page_views', (select count(*) from public.analytics_events e where e.property = 'podcasting' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'sessions', (select count(distinct e.session_id) from public.analytics_events e where e.property = 'podcasting' and e.event_name = 'page_view' and (p_since is null or e.created_at >= p_since)),
      'active_creators', (select count(*) from public.podcasting_creator_directory c where c.is_active = true),
      'new_creators', (select count(*) from public.podcasting_creator_directory c where c.is_active = true and (p_since is null or c.created_at >= p_since)),
      'published_shows', (select count(*) from public.podcasts p where p.status = 'published'),
      'published_episodes', (select count(*) from public.podcast_public_episodes e where e.status = 'published'),
      'plays', (select coalesce(sum(e.play_count),0) from public.podcast_public_episodes e where e.status = 'published')
    )
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function public.cr_growth_performance_summary(timestamptz) from public, anon;
grant execute on function public.cr_growth_performance_summary(timestamptz) to authenticated;

comment on table public.cr_growth_goals is 'Private CrowRules 2027 growth goals and measurable quarterly targets.';
comment on table public.cr_growth_ideas is 'Private shared company growth and programming idea board.';
comment on table public.cr_growth_quarterly_reports is 'Private quarterly company growth reports with metric snapshots.';
comment on table public.cr_growth_metric_snapshots is 'Private historical snapshots of approved growth performance metrics.';
comment on function public.cr_growth_performance_summary(timestamptz) is 'Admin-only aggregate company and division performance; returns counts only, no member-level data.';

commit;