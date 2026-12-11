-- CrowRules Executive Mission Control
-- Branch-only migration artifact. Review and apply through the approved migration workflow.
begin;

create table if not exists public.cr_exec_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  division text not null default 'company' check (length(trim(division)) between 2 and 80),
  summary text not null default '' check (length(summary) <= 4000),
  status text not null default 'planning' check (status in ('idea','planning','active','on_hold','completed','archived')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  target_date date,
  owner_label text,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cr_exec_projects_status_idx on public.cr_exec_projects(status, priority);
create index if not exists cr_exec_projects_division_idx on public.cr_exec_projects(division);

create table if not exists public.cr_exec_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.cr_exec_projects(id) on delete set null,
  title text not null check (length(trim(title)) between 2 and 200),
  details text not null default '' check (length(details) <= 5000),
  division text not null default 'company',
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  due_date date,
  assignee_label text,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cr_exec_tasks_status_due_idx on public.cr_exec_tasks(status, due_date);
create index if not exists cr_exec_tasks_project_idx on public.cr_exec_tasks(project_id);

create table if not exists public.cr_business_contacts (
  id uuid primary key default gen_random_uuid(),
  organization text not null check (length(trim(organization)) between 2 and 180),
  contact_name text,
  email text,
  phone text,
  website text,
  relationship_type text not null default 'prospect' check (relationship_type in ('prospect','community','creative','vendor','partner','media','other')),
  status text not null default 'new' check (status in ('new','contacted','conversation','active','paused','closed')),
  notes text not null default '' check (length(notes) <= 5000),
  next_follow_up date,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cr_business_contacts_status_idx on public.cr_business_contacts(status, relationship_type);

alter table public.cr_exec_projects enable row level security;
alter table public.cr_exec_tasks enable row level security;
alter table public.cr_business_contacts enable row level security;

revoke all on public.cr_exec_projects, public.cr_exec_tasks, public.cr_business_contacts from anon, authenticated;
grant select, insert, update, delete on public.cr_exec_projects, public.cr_exec_tasks, public.cr_business_contacts to authenticated;

drop policy if exists cr_exec_projects_admin_all on public.cr_exec_projects;
create policy cr_exec_projects_admin_all on public.cr_exec_projects
  for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));

drop policy if exists cr_exec_tasks_admin_all on public.cr_exec_tasks;
create policy cr_exec_tasks_admin_all on public.cr_exec_tasks
  for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));

drop policy if exists cr_business_contacts_admin_all on public.cr_business_contacts;
create policy cr_business_contacts_admin_all on public.cr_business_contacts
  for all to authenticated
  using ((select private.cr_platform_is_admin_lookup()))
  with check ((select private.cr_platform_is_admin_lookup()));

comment on table public.cr_exec_projects is 'Private company-level project portfolio; platform-admin access only.';
comment on table public.cr_exec_tasks is 'Private company-level task tracking; platform-admin access only.';
comment on table public.cr_business_contacts is 'Private business relationship records; platform-admin access only.';

commit;
