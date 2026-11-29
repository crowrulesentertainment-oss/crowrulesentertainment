-- Secure company dashboard management and reporting access.
alter table public.crowrules_universe_announcements enable row level security;
drop policy if exists crowrules_universe_announcements_admin_all on public.crowrules_universe_announcements;
create policy crowrules_universe_announcements_admin_all
  on public.crowrules_universe_announcements
  for all to authenticated
  using (public.recruitment_admin_access_check())
  with check (public.recruitment_admin_access_check());
grant select, insert, update, delete on public.crowrules_universe_announcements to authenticated;

drop policy if exists analytics_events_recruitment_admin_select on public.analytics_events;
create policy analytics_events_recruitment_admin_select
  on public.analytics_events for select to authenticated
  using (public.recruitment_admin_access_check());

drop policy if exists analytics_realtime_recruitment_admin_select on public.analytics_realtime;
create policy analytics_realtime_recruitment_admin_select
  on public.analytics_realtime for select to authenticated
  using (public.recruitment_admin_access_check());