-- CrowRules recruitment operations and sitewide content studio
-- Existing recruitment admin authorization is reused; no service-role credentials are exposed.
alter table public.recruitment_team_members
  add column if not exists member_type text not null default 'staff'
  check (member_type in ('staff','volunteer','contractor','advisor','producer','intern','board'));

create table if not exists public.crowrules_sitewide_content (
  id uuid primary key default gen_random_uuid(),
  page_key text not null unique check (page_key ~ '^[a-z0-9-]{2,80}$'),
  page_title text not null check (char_length(page_title) between 2 and 140),
  content jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  meta_title text,
  meta_description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.crowrules_sitewide_content enable row level security;
drop policy if exists crowrules_sitewide_content_admin_all on public.crowrules_sitewide_content;
create policy crowrules_sitewide_content_admin_all
  on public.crowrules_sitewide_content for all to authenticated
  using (public.recruitment_admin_access_check())
  with check (public.recruitment_admin_access_check());
drop policy if exists crowrules_sitewide_content_public_read on public.crowrules_sitewide_content;
create policy crowrules_sitewide_content_public_read
  on public.crowrules_sitewide_content for select to anon, authenticated
  using (is_published = true);

grant select on public.crowrules_sitewide_content to anon, authenticated;
grant insert, update, delete on public.crowrules_sitewide_content to authenticated;
