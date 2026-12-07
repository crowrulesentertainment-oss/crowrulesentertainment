-- Phase 2.3: Back Deck Live division permission adapter.
-- Depends on 20261207120000_master_admin_division_access_registry.sql.
-- Review/stage only: do not apply to production as part of this commit.
begin;

do $preflight$
begin
  if to_regprocedure('public.cr_user_has_division_permission(text,text)') is null then
    raise exception 'Missing prerequisite: public.cr_user_has_division_permission(text,text)';
  end if;
  if to_regclass('public.back_deck_broadcast_schedule') is null
     or to_regclass('public.back_deck_production_episodes') is null
     or to_regclass('public.back_deck_production_tasks') is null then
    raise exception 'Back Deck Live tables are missing; refusing to install permission adapter';
  end if;
end;
$preflight$;

-- Schedule: view_dashboard permits read-only access; manage_schedule permits CRUD.
-- Existing Back Deck admin and company-admin policies remain in place.
drop policy if exists cr_back_deck_schedule_assigned_read
  on public.back_deck_broadcast_schedule;
create policy cr_back_deck_schedule_assigned_read
  on public.back_deck_broadcast_schedule
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_schedule'))
  );

drop policy if exists cr_back_deck_schedule_assigned_manage
  on public.back_deck_broadcast_schedule;
create policy cr_back_deck_schedule_assigned_manage
  on public.back_deck_broadcast_schedule
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_schedule')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_schedule')));

-- Production planning: view_dashboard permits read-only access;
-- manage_production permits CRUD on production episodes and tasks.
drop policy if exists cr_back_deck_production_episodes_assigned_read
  on public.back_deck_production_episodes;
create policy cr_back_deck_production_episodes_assigned_read
  on public.back_deck_production_episodes
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_production'))
  );

drop policy if exists cr_back_deck_production_episodes_assigned_manage
  on public.back_deck_production_episodes;
create policy cr_back_deck_production_episodes_assigned_manage
  on public.back_deck_production_episodes
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_production')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_production')));

drop policy if exists cr_back_deck_production_tasks_assigned_read
  on public.back_deck_production_tasks;
create policy cr_back_deck_production_tasks_assigned_read
  on public.back_deck_production_tasks
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_production'))
  );

drop policy if exists cr_back_deck_production_tasks_assigned_manage
  on public.back_deck_production_tasks;
create policy cr_back_deck_production_tasks_assigned_manage
  on public.back_deck_production_tasks
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_production')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_production')));

commit;
