create table if not exists public.company_calendar_events (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 division text not null check (division in ('company','podcasting','tacoma-nights','back-deck-live','productions')),
 event_type text not null default 'milestone' check (event_type in ('recording','deadline','premiere','livestream','meeting','milestone')),
 starts_at timestamptz not null,
 ends_at timestamptz,
 location text,
 notes text,
 status text not null default 'scheduled' check (status in ('scheduled','tentative','completed','cancelled')),
 source text not null default 'manual' check (source in ('manual','podcasting','tacoma-nights','back-deck-live')),
 source_record_id uuid,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint company_calendar_event_end_after_start check (ends_at is null or ends_at >= starts_at)
);
create index if not exists company_calendar_events_starts_at_idx on public.company_calendar_events(starts_at);
create index if not exists company_calendar_events_division_starts_idx on public.company_calendar_events(division,starts_at);
alter table public.company_calendar_events enable row level security;
drop policy if exists company_calendar_events_admin_all on public.company_calendar_events;
create policy company_calendar_events_admin_all on public.company_calendar_events for all to authenticated using (public.recruitment_admin_access_check()) with check (public.recruitment_admin_access_check());
grant select,insert,update,delete on public.company_calendar_events to authenticated;
