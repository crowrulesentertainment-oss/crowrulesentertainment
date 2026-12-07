-- Phase 2.9: enforce publish_content independently for Back Deck Live.
-- Stage only after reviewing the exact schema and the Phase 2.8 security findings.
begin;

do $preflight$
begin
  if to_regprocedure('public.cr_user_has_division_permission(text,text)') is null then
    raise exception 'Missing prerequisite: public.cr_user_has_division_permission(text,text)';
  end if;
  if to_regclass('public.back_deck_episodes') is null
     or to_regclass('public.back_deck_main_video') is null
     or to_regclass('public.back_deck_admins') is null then
    raise exception 'Required Back Deck Live tables are missing';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='back_deck_episodes'
      and column_name='is_published'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='back_deck_episodes'
      and column_name='show_in_main_player'
  ) then
    raise exception 'Expected Back Deck episode publication columns are missing';
  end if;
end;
$preflight$;

-- The trigger is an additional database gate layered on top of existing RLS.
-- It deliberately leaves ordinary draft/content edits to the manage_content
-- RLS policy, while requiring publish_content for publication-state changes.
create or replace function public.cr_back_deck_require_publish_permission()
returns trigger
language plpgsql
set search_path = pg_catalog, public, auth
as $function$
declare
  v_requires_publish boolean := false;
  v_legacy_admin boolean := false;
begin
  -- Trusted server-side maintenance can operate outside end-user JWT sessions.
  -- Never expose service-role credentials to browser clients.
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Authenticated user required for publishing'
      using errcode = '42501';
  end if;

  if tg_table_name = 'back_deck_main_video' then
    -- Saving the homepage player changes the publicly displayed media.
    v_requires_publish := true;
  elsif tg_table_name = 'back_deck_episodes' then
    if tg_op = 'INSERT' then
      v_requires_publish :=
        coalesce((to_jsonb(new)->>'is_published')::boolean, false)
        or coalesce((to_jsonb(new)->>'show_in_main_player')::boolean, false);
    elsif tg_op = 'UPDATE' then
      v_requires_publish :=
        (to_jsonb(new)->'is_published' is distinct from to_jsonb(old)->'is_published')
        or (to_jsonb(new)->'show_in_main_player' is distinct from to_jsonb(old)->'show_in_main_player');
    end if;
  end if;

  if not v_requires_publish then
    return new;
  end if;

  select exists (
    select 1 from public.back_deck_admins a
    where a.user_id = auth.uid()
  ) into v_legacy_admin;

  if v_legacy_admin then
    return new;
  end if;

  if not public.cr_user_has_division_permission('back-deck-live', 'manage_content')
     or not public.cr_user_has_division_permission('back-deck-live', 'publish_content') then
    raise exception 'Back Deck Live publish_content permission required'
      using errcode = '42501';
  end if;

  return new;
end;
$function$;

drop trigger if exists cr_back_deck_episodes_publish_guard
  on public.back_deck_episodes;
create trigger cr_back_deck_episodes_publish_guard
before insert or update on public.back_deck_episodes
for each row execute function public.cr_back_deck_require_publish_permission();

drop trigger if exists cr_back_deck_main_video_publish_guard
  on public.back_deck_main_video;
create trigger cr_back_deck_main_video_publish_guard
before insert or update on public.back_deck_main_video
for each row execute function public.cr_back_deck_require_publish_permission();

revoke all on function public.cr_back_deck_require_publish_permission() from public, anon, authenticated;

commit;
