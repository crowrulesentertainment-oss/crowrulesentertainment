-- Company headquarters dashboard announcement management permissions
alter table public.crowrules_universe_announcements enable row level security;
drop policy if exists crowrules_universe_announcements_admin_all on public.crowrules_universe_announcements;
create policy crowrules_universe_announcements_admin_all on public.crowrules_universe_announcements for all to authenticated using (public.recruitment_admin_access_check()) with check (public.recruitment_admin_access_check());
grant select,insert,update,delete on public.crowrules_universe_announcements to authenticated;