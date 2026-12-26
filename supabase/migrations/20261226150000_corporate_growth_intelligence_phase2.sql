-- CrowRules Growth Intelligence Center - phase 2
-- Applied to corporate Supabase project cevylpnoexugwgygvtgu.
begin;
create table if not exists public.cr_growth_campaigns (
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 2 and 180),
 division text not null default 'company' check(division in ('company','tacoma-nights','back-deck-live','podcasting')),
 platform text not null default 'other' check(length(platform)<=80), channel text not null default 'social' check(length(channel)<=80),
 utm_source text not null check(length(utm_source) between 1 and 120), utm_medium text not null default 'social' check(length(utm_medium)<=120),
 utm_campaign text not null unique check(length(utm_campaign) between 1 and 160), destination_url text not null check(destination_url ~ '^https://'),
 starts_at date not null default current_date, ends_at date, objective text not null default '' check(length(objective)<=2000),
 attributed_conversions integer not null default 0 check(attributed_conversions>=0), attributed_signups integer not null default 0 check(attributed_signups>=0),
 attributed_plays integer not null default 0 check(attributed_plays>=0), spend numeric(12,2) not null default 0 check(spend>=0),
 status text not null default 'planned' check(status in ('planned','active','paused','completed')), notes text not null default '' check(length(notes)<=4000),
 created_by uuid not null default auth.uid() references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists cr_growth_campaigns_status_idx on public.cr_growth_campaigns(status,starts_at desc);
create table if not exists public.cr_growth_monthly_reports (
 id uuid primary key default gen_random_uuid(), year integer not null, month smallint not null check(month between 1 and 12),
 title text not null default 'Monthly Growth Review', metrics_snapshot jsonb not null default '{}'::jsonb,
 executive_summary text not null default '', wins text not null default '', risks text not null default '', next_actions text not null default '',
 status text not null default 'auto_draft' check(status in ('auto_draft','reviewed','approved')),
 generated_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(year,month)
);
create table if not exists public.cr_growth_retention_snapshots (
 id uuid primary key default gen_random_uuid(), division text not null check(division in ('tacoma-nights')),
 cohort_month date not null, snapshot_month date not null, cohort_size integer not null default 0, active_count integer not null default 0,
 retention_rate numeric(6,2) not null default 0, captured_at timestamptz not null default now(), unique(division,cohort_month,snapshot_month)
);
create table if not exists public.cr_growth_strategy_plans (
 id uuid primary key default gen_random_uuid(), year integer not null unique check(year between 2020 and 2100), based_on_year integer not null,
 title text not null default 'CrowRules Annual Growth Plan', evidence jsonb not null default '{}'::jsonb,
 strategic_priorities jsonb not null default '[]'::jsonb, risks text not null default '', assumptions text not null default '',
 status text not null default 'draft' check(status in ('draft','review','approved')), created_by uuid references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.cr_growth_campaigns enable row level security;
alter table public.cr_growth_monthly_reports enable row level security;
alter table public.cr_growth_retention_snapshots enable row level security;
alter table public.cr_growth_strategy_plans enable row level security;
revoke all on public.cr_growth_campaigns,public.cr_growth_monthly_reports,public.cr_growth_retention_snapshots,public.cr_growth_strategy_plans from anon,authenticated;
grant select,insert,update,delete on public.cr_growth_campaigns,public.cr_growth_monthly_reports,public.cr_growth_retention_snapshots,public.cr_growth_strategy_plans to authenticated;
drop policy if exists cr_growth_campaigns_admin_all on public.cr_growth_campaigns;
create policy cr_growth_campaigns_admin_all on public.cr_growth_campaigns for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_monthly_admin_all on public.cr_growth_monthly_reports;
create policy cr_growth_monthly_admin_all on public.cr_growth_monthly_reports for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_retention_admin_all on public.cr_growth_retention_snapshots;
create policy cr_growth_retention_admin_all on public.cr_growth_retention_snapshots for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_growth_strategy_admin_all on public.cr_growth_strategy_plans;
create policy cr_growth_strategy_admin_all on public.cr_growth_strategy_plans for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));

create or replace function public.cr_growth_campaign_performance()
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public,private as $$
declare v jsonb;
begin
 if auth.uid() is null or not private.cr_platform_is_admin_lookup() then raise exception 'Platform administrator access required' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'division',c.division,'platform',c.platform,'channel',c.channel,'utm_campaign',c.utm_campaign,'status',c.status,'starts_at',c.starts_at,'ends_at',c.ends_at,'destination_url',c.destination_url,'attributed_conversions',c.attributed_conversions,'attributed_signups',c.attributed_signups,'attributed_plays',c.attributed_plays,'spend',c.spend,'tracked_page_views',(select count(*) from public.analytics_events e where e.event_name='page_view' and split_part(split_part(coalesce(e.page_url,''),'utm_campaign=',2),'&',1)=c.utm_campaign),'tracked_sessions',(select count(distinct e.session_id) from public.analytics_events e where e.event_name='page_view' and split_part(split_part(coalesce(e.page_url,''),'utm_campaign=',2),'&',1)=c.utm_campaign)) order by c.starts_at desc),'[]'::jsonb) into v from public.cr_growth_campaigns c;
 return v;
end $$;
revoke all on function public.cr_growth_campaign_performance() from public,anon;
grant execute on function public.cr_growth_campaign_performance() to authenticated;

create or replace function public.cr_growth_capture_retention()
returns integer language plpgsql security definer set search_path=pg_catalog,public,private as $$
declare n integer;
begin
 insert into public.cr_growth_retention_snapshots(division,cohort_month,snapshot_month,cohort_size,active_count,retention_rate)
 select 'tacoma-nights',date_trunc('month',m.created_at)::date,date_trunc('month',current_date)::date,count(distinct m.user_id),
 count(distinct m.user_id) filter(where lower(coalesce(m.status,''))='active'),
 case when count(distinct m.user_id)=0 then 0 else round(100.0*count(distinct m.user_id) filter(where lower(coalesce(m.status,''))='active')/count(distinct m.user_id),2) end
 from public.tn_memberships m where m.created_at<date_trunc('month',current_date)+interval '1 month'
 group by date_trunc('month',m.created_at)::date
 on conflict(division,cohort_month,snapshot_month) do update set cohort_size=excluded.cohort_size,active_count=excluded.active_count,retention_rate=excluded.retention_rate,captured_at=now();
 get diagnostics n=row_count; return n;
end $$;
revoke all on function public.cr_growth_capture_retention() from public,anon,authenticated;

create or replace function public.cr_growth_generate_scheduled_reports()
returns void language plpgsql security definer set search_path=pg_catalog,public,private as $$
declare v_start date; v_end date; v_month_metrics jsonb; v_quarter_metrics jsonb; v_year integer; v_month integer; v_quarter integer; v_qstart date;
begin
 if extract(day from current_date)<>1 then return; end if;
 v_start:=date_trunc('month',current_date-interval '1 month')::date; v_end:=current_date-1;
 v_year:=extract(year from v_start)::integer; v_month:=extract(month from v_start)::integer;
 select jsonb_build_object('as_of',now(),'range_start',v_start,
 'company',jsonb_build_object('page_views',(select count(*) from public.analytics_events where property='company' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'sessions',(select count(distinct session_id) from public.analytics_events where property='company' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'active_projects',(select count(*) from public.cr_exec_projects where status='active'),'open_tasks',(select count(*) from public.cr_exec_tasks where status not in ('done','cancelled')),'completed_tasks',(select count(*) from public.cr_exec_tasks where status='done')),
 'tacoma_nights',jsonb_build_object('page_views',(select count(*) from public.analytics_events where property='tacoma-nights' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'sessions',(select count(distinct session_id) from public.analytics_events where property='tacoma-nights' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'active_members',(select count(*) from public.tn_memberships where lower(coalesce(status,''))='active'),'new_members',(select count(*) from public.tn_memberships where created_at>=v_start and created_at<v_end+1),'episode_plans',(select count(*) from public.tacoma_nights_episode_plans)),
 'back_deck_live',jsonb_build_object('page_views',(select count(*) from public.analytics_events where property='back-deck-live' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'sessions',(select count(distinct session_id) from public.analytics_events where property='back-deck-live' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'published_episodes',(select count(*) from public.back_deck_episodes where is_published=true)),
 'podcasting',jsonb_build_object('page_views',(select count(*) from public.analytics_events where property='podcasting' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'sessions',(select count(distinct session_id) from public.analytics_events where property='podcasting' and event_name='page_view' and created_at>=v_start and created_at<v_end+1),'active_creators',(select count(*) from public.podcasting_creator_directory where is_active=true),'published_shows',(select count(*) from public.podcasts where status='published'),'published_episodes',(select count(*) from public.podcast_public_episodes where status='published'),'plays',(select coalesce(sum(play_count),0) from public.podcast_public_episodes where status='published'))) into v_month_metrics;
 insert into public.cr_growth_monthly_reports(year,month,title,metrics_snapshot,executive_summary,next_actions)
 values(v_year,v_month,'CrowRules Monthly Growth Review · '||v_year||'-'||lpad(v_month::text,2,'0'),v_month_metrics,'Automatically generated draft. Review trends, retention, campaign attribution and division outcomes before approval.','Review campaign attribution, validate cohort retention, update goal progress and record next-month priorities.')
 on conflict(year,month) do nothing;
 if v_month in (1,4,7,10) then
  v_quarter:=extract(quarter from v_start)::integer; v_qstart:=make_date(v_year,((v_quarter-1)*3)+1,1);
  select jsonb_build_object('period_start',v_qstart,'period_end',v_end,'monthly_rollup',jsonb_agg(jsonb_build_object('month',month,'metrics',metrics_snapshot) order by month)) into v_quarter_metrics
  from public.cr_growth_monthly_reports where year=v_year and month between ((v_quarter-1)*3)+1 and v_month;
  insert into public.cr_growth_quarterly_reports(year,quarter,title,summary,metrics_snapshot,status)
  values(v_year,v_quarter,'CrowRules Quarterly Growth Review · '||v_year||' Q'||v_quarter,'Automatically generated draft. Add executive interpretation and confirm the evidence before approval.',coalesce(v_quarter_metrics,'{}'::jsonb),'draft')
  on conflict(year,quarter) do nothing;
 end if;
 perform public.cr_growth_capture_retention();
end $$;
revoke all on function public.cr_growth_generate_scheduled_reports() from public,anon,authenticated;
do $$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
  perform cron.unschedule(jobid) from cron.job where jobname='cr-growth-monthly-quarterly';
  perform cron.schedule('cr-growth-monthly-quarterly','15 3 1 * *','select public.cr_growth_generate_scheduled_reports();');
 end if;
end $$;
comment on table public.cr_growth_campaigns is 'Admin-only promotion campaign register with UTM-attributed traffic and verified outcomes.';
comment on table public.cr_growth_monthly_reports is 'Automatically generated monthly executive growth report drafts.';
comment on table public.cr_growth_retention_snapshots is 'Monthly Tacoma Nights cohort retention snapshots; historical measurement begins with first capture.';
comment on table public.cr_growth_strategy_plans is 'Annual planning workspace grounded in prior-year performance evidence.';
commit;