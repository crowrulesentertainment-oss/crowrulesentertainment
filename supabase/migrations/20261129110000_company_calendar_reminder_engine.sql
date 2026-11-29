alter table public.company_calendar_events
  add column if not exists reminder_offsets_minutes integer[] not null default array[1440,60,15];

alter table public.recruitment_team_members
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
create index if not exists recruitment_team_members_auth_user_idx
  on public.recruitment_team_members(auth_user_id) where auth_user_id is not null;

create table if not exists public.company_calendar_reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_key text not null,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  offset_minutes integer not null,
  event_title text not null,
  division text not null,
  event_type text not null,
  event_starts_at timestamptz not null,
  notification_created_at timestamptz not null default now(),
  constraint company_calendar_reminder_delivery_unique unique(event_key,recipient_user_id,offset_minutes)
);
create index if not exists company_calendar_reminder_deliveries_created_idx
  on public.company_calendar_reminder_deliveries(notification_created_at desc);
alter table public.company_calendar_reminder_deliveries enable row level security;
revoke all on public.company_calendar_reminder_deliveries from anon,authenticated;

create or replace function public.company_calendar_user_directory()
returns table(user_id uuid,email text)
language plpgsql stable security definer
set search_path = pg_catalog, public, auth, private
as $$
begin
  if auth.uid() is null or not private.crowrules_is_admin_impl() then
    raise exception 'Administrator access required';
  end if;
  return query select u.id,u.email::text from auth.users u
    where u.email is not null order by lower(u.email) limit 500;
end;
$$;
revoke all on function public.company_calendar_user_directory() from public,anon;
grant execute on function public.company_calendar_user_directory() to authenticated;

create or replace function private.dispatch_company_calendar_reminders()
returns integer language plpgsql security definer
set search_path = pg_catalog, public, auth, private
as $$
declare v_created integer := 0;
begin
  with events as (
    select 'company:'||e.id::text event_key,e.title,e.division,e.event_type,e.starts_at,e.reminder_offsets_minutes offsets
    from public.company_calendar_events e where e.status in ('scheduled','tentative') and e.starts_at>now()
    union all
    select 'podcasting:'||p.id::text,p.title,'podcasting','premiere',
      coalesce(p.scheduled_at,p.release_date::timestamp at time zone 'America/Los_Angeles'),array[1440,60,15]
    from public.podcast_episodes p
    where coalesce(p.scheduled_at,p.release_date::timestamp at time zone 'America/Los_Angeles')>now()
      and lower(p.status) not in ('published','cancelled','archived','completed')
    union all
    select 'tacoma-nights:'||t.id::text,t.title,'tacoma-nights','premiere',t.premiere_at,array[1440,60,15]
    from public.tn_production_episodes t
    where t.premiere_at>now() and lower(t.status) not in ('published','cancelled','archived','completed')
    union all
    select 'back-deck-recording:'||b.id::text,b.title||' · Recording','back-deck-live','recording',b.target_recording_at,array[1440,60,15]
    from public.back_deck_production_episodes b
    where b.target_recording_at>now() and lower(b.status) not in ('published','cancelled','archived','completed')
    union all
    select 'back-deck-publish:'||b.id::text,b.title||' · Publish','back-deck-live','premiere',b.target_publish_at,array[1440,60,15]
    from public.back_deck_production_episodes b
    where b.target_publish_at>now() and lower(b.status) not in ('cancelled','archived','completed')
    union all
    select 'back-deck-live:'||s.id::text,s.title,'back-deck-live','livestream',s.starts_at,array[1440,60,15]
    from public.back_deck_broadcast_schedule s
    where s.starts_at>now() and lower(s.status) not in ('cancelled','archived','completed')
    union all
    select 'back-deck-task:'||t.id::text,t.title||' · Deadline','back-deck-live','deadline',t.due_at,array[1440,60,15]
    from public.back_deck_production_tasks t
    where t.due_at>now() and lower(t.status) not in ('cancelled','archived','completed')
  ),
  due as (
    select e.*,o.offset_minutes from events e cross join lateral unnest(e.offsets) o(offset_minutes)
    where e.starts_at-make_interval(mins=>o.offset_minutes)<=now()
      and e.starts_at-make_interval(mins=>o.offset_minutes)>now()-interval '5 minutes'
  ),
  recipients as (
    select distinct d.*,u.id recipient_user_id
    from due d join auth.users u on true
    where exists(select 1 from public.cr_admins a where a.user_id=u.id and a.is_active=true)
      or (d.division='back-deck-live' and exists(select 1 from public.back_deck_admins a where a.user_id=u.id))
      or (d.division='productions' and exists(select 1 from public.crp_admins a where a.user_id=u.id))
      or exists(select 1 from public.recruitment_team_members tm
        where tm.auth_user_id=u.id and tm.status='active'
          and (d.division='company' or regexp_replace(lower(coalesce(tm.division,'')),'[^a-z0-9]+','-','g')=d.division))
  ),
  claimed as (
    insert into public.company_calendar_reminder_deliveries
      (event_key,recipient_user_id,offset_minutes,event_title,division,event_type,event_starts_at)
    select event_key,recipient_user_id,offset_minutes,title,division,event_type,starts_at from recipients
    on conflict(event_key,recipient_user_id,offset_minutes) do nothing
    returning event_key,recipient_user_id,offset_minutes,event_title,division,event_type,event_starts_at
  )
  insert into public.crowrules_notifications
    (user_id,type,title,body,division,action_url,metadata,priority,group_key,dedupe_key,expires_at)
  select c.recipient_user_id,'calendar_reminder','Upcoming: '||c.event_title,
    case when c.offset_minutes>=1440 then 'Starts in '||(c.offset_minutes/1440)::text||' day(s)'
      when c.offset_minutes>=60 then 'Starts in '||(c.offset_minutes/60)::text||' hour(s)'
      else 'Starts in '||c.offset_minutes::text||' minutes' end
      ||' · '||replace(initcap(c.division),'-',' ')||' · '
      ||to_char(c.event_starts_at at time zone 'America/Los_Angeles','Dy, Mon FMDD at FMHH12:MI AM'),
    c.division,'https://crowrulesentertainment-oss.github.io/crowrulesentertainment/admin.html',
    jsonb_build_object('event_key',c.event_key,'event_type',c.event_type,'starts_at',c.event_starts_at,'offset_minutes',c.offset_minutes),
    case when c.offset_minutes<=60 then 80 else 60 end,'calendar:'||c.event_key,
    'calendar-reminder:'||c.event_key||':'||c.offset_minutes::text||':'||c.recipient_user_id::text,
    c.event_starts_at+interval '2 days'
  from claimed c;
  get diagnostics v_created=row_count;
  return v_created;
end;
$$;
revoke all on function private.dispatch_company_calendar_reminders() from public,anon,authenticated;

select cron.schedule('company-calendar-reminders','*/5 * * * *','select private.dispatch_company_calendar_reminders();');
