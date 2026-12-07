-- Phase 2.3: Back Deck Live division permission adapter.
-- Depends on 20261207120000_master_admin_division_access_registry.sql.
-- Review/stage only: do not apply to production as part of this commit.
begin;

do $preflight$
begin
  if to_regprocedure('public.cr_user_has_division_permission(text,text)') is null then
    raise exception 'Missing prerequisite: public.cr_user_has_division_permission(text,text)';
  end if;
  if to_regclass('public.back_deck_episodes') is null
     or to_regclass('public.back_deck_crew') is null
     or to_regclass('public.back_deck_submissions') is null
     or to_regclass('public.back_deck_main_video') is null then
    raise exception 'Back Deck Live admin tables are missing; refusing to install permission adapter';
  end if;
end;
$preflight$;

-- Episodes: dashboard/content managers can read; content managers can manage.
drop policy if exists cr_back_deck_episodes_assigned_read
  on public.back_deck_episodes;
create policy cr_back_deck_episodes_assigned_read
  on public.back_deck_episodes
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_content'))
  );

drop policy if exists cr_back_deck_episodes_assigned_manage
  on public.back_deck_episodes;
create policy cr_back_deck_episodes_assigned_manage
  on public.back_deck_episodes
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')));

-- Crew profiles: dashboard/people managers can read; people managers can manage.
drop policy if exists cr_back_deck_crew_assigned_read
  on public.back_deck_crew;
create policy cr_back_deck_crew_assigned_read
  on public.back_deck_crew
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_people'))
  );

drop policy if exists cr_back_deck_crew_assigned_manage
  on public.back_deck_crew;
create policy cr_back_deck_crew_assigned_manage
  on public.back_deck_crew
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_people')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_people')));

-- Submissions: dashboard/content managers can review and moderate submissions.
-- Existing public INSERT policy for new submissions is deliberately untouched.
drop policy if exists cr_back_deck_submissions_assigned_read
  on public.back_deck_submissions;
create policy cr_back_deck_submissions_assigned_read
  on public.back_deck_submissions
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_content'))
  );

drop policy if exists cr_back_deck_submissions_assigned_manage
  on public.back_deck_submissions;
create policy cr_back_deck_submissions_assigned_manage
  on public.back_deck_submissions
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')));

-- Main player/video settings: dashboard/content managers can read;
-- content managers can update the configured player content.
drop policy if exists cr_back_deck_main_video_assigned_read
  on public.back_deck_main_video;
create policy cr_back_deck_main_video_assigned_read
  on public.back_deck_main_video
  for select to authenticated
  using (
    (select public.cr_user_has_division_permission('back-deck-live', 'view_dashboard'))
    or (select public.cr_user_has_division_permission('back-deck-live', 'manage_content'))
  );

drop policy if exists cr_back_deck_main_video_assigned_manage
  on public.back_deck_main_video;
create policy cr_back_deck_main_video_assigned_manage
  on public.back_deck_main_video
  for all to authenticated
  using ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')))
  with check ((select public.cr_user_has_division_permission('back-deck-live', 'manage_content')));

commit;
