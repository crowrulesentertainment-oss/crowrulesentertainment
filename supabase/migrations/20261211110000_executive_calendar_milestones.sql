-- Calendar, milestones and weekly reporting extension for Executive Mission Control.
begin;
create table if not exists public.cr_exec_milestones (
 id uuid primary key default gen_random_uuid(),
 project_id uuid references public.cr_exec_projects(id) on delete set null,
 title text not null check(length(trim(title)) between 2 and 180),
 details text not null default '' check(length(details)<=4000),
 status text not null default 'upcoming' check(status in ('upcoming','in_progress','at_risk','completed','cancelled')),
 due_date date not null,
 owner_label text,
 created_by uuid not null default auth.uid() references auth.users(id),
 updated_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists cr_exec_milestones_due_idx on public.cr_exec_milestones(due_date,status);
create table if not exists public.cr_exec_calendar_events (
 id uuid primary key default gen_random_uuid(),
 project_id uuid references public.cr_exec_projects(id) on delete set null,
 title text not null check(length(trim(title)) between 2 and 180),
 details text not null default '' check(length(details)<=4000),
 event_type text not null default 'company' check(event_type in ('company','production','meeting','deadline','community','reminder')),
 starts_at timestamptz not null,
 ends_at timestamptz,
 all_day boolean not null default false,
 location text,
 created_by uuid not null default auth.uid() references auth.users(id),
 updated_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(ends_at is null or ends_at >= starts_at)
);
create index if not exists cr_exec_calendar_start_idx on public.cr_exec_calendar_events(starts_at);
alter table public.cr_exec_milestones enable row level security;
alter table public.cr_exec_calendar_events enable row level security;
revoke all on public.cr_exec_milestones,public.cr_exec_calendar_events from anon,authenticated;
grant select,insert,update,delete on public.cr_exec_milestones,public.cr_exec_calendar_events to authenticated;
drop policy if exists cr_exec_milestones_admin_all on public.cr_exec_milestones;
create policy cr_exec_milestones_admin_all on public.cr_exec_milestones for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));
drop policy if exists cr_exec_calendar_events_admin_all on public.cr_exec_calendar_events;
create policy cr_exec_calendar_events_admin_all on public.cr_exec_calendar_events for all to authenticated using((select private.cr_platform_is_admin_lookup())) with check((select private.cr_platform_is_admin_lookup()));
comment on table public.cr_exec_milestones is 'Private executive milestone tracker; platform-admin access only.';
comment on table public.cr_exec_calendar_events is 'Private executive calendar; platform-admin access only.';
commit;
