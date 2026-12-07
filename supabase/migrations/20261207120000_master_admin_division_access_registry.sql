-- CrowRules Master Administration: scoped division access registry.
-- Review and apply through the normal migration workflow. This file is NOT applied by this commit.
begin;

create table if not exists public.cr_division_admin_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  division_id uuid not null references public.corporate_divisions(id) on delete cascade,
  role text not null check (role in ('division_admin','division_manager','editor_producer','read_only_auditor')),
  permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions) = 'object'),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, division_id)
);

create index if not exists cr_division_admin_assignments_user_idx
  on public.cr_division_admin_assignments(user_id, is_active);
create index if not exists cr_division_admin_assignments_division_idx
  on public.cr_division_admin_assignments(division_id, is_active);

alter table public.cr_division_admin_assignments enable row level security;
revoke all on table public.cr_division_admin_assignments from anon, authenticated;

-- The registry is accessed only through the guarded SECURITY DEFINER RPCs below.
-- Do not add browser table policies for this table.

create or replace function public.cr_admin_search_users(p_query text)
returns table(user_id uuid, email text, created_at timestamptz)
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $function$
declare
  v_query text := lower(trim(coalesce(p_query, '')));
begin
  if auth.uid() is null or not private.cr_platform_is_admin_lookup() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if length(v_query) < 3 then
    raise exception 'Enter at least 3 characters to search accounts' using errcode = '22023';
  end if;

  return query
  select u.id, u.email::text, u.created_at
  from auth.users u
  where position(v_query in lower(coalesce(u.email, ''))) > 0
  order by u.created_at desc
  limit 25;
end;
$function$;

create or replace function public.cr_admin_list_access_assignments()
returns table(
  assignment_id uuid,
  user_id uuid,
  email text,
  division_id uuid,
  division_name text,
  division_slug text,
  role text,
  permissions jsonb,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $function$
begin
  if auth.uid() is null or not private.cr_platform_is_admin_lookup() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
  select a.id, a.user_id, u.email::text, a.division_id, d.name, d.slug,
         a.role, a.permissions, a.is_active, a.created_at, a.updated_at
  from public.cr_division_admin_assignments a
  join auth.users u on u.id = a.user_id
  join public.corporate_divisions d on d.id = a.division_id
  order by d.sort_order, d.division_number, lower(coalesce(u.email, ''));
end;
$function$;

create or replace function public.cr_admin_set_division_access(
  p_user_id uuid,
  p_division_id uuid,
  p_role text,
  p_permissions jsonb,
  p_is_active boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $function$
declare
  v_id uuid;
  v_before jsonb;
  v_after jsonb;
  v_allowed text[] := array[
    'view_dashboard','view_reports','manage_content','publish_content',
    'manage_production','manage_people','manage_schedule','manage_settings',
    'manage_access','manage_finance'
  ];
  v_key text;
begin
  if auth.uid() is null or not private.cr_platform_is_admin_lookup() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null or p_division_id is null then
    raise exception 'A user and division are required' using errcode = '22023';
  end if;
  if p_role is null or p_role not in ('division_admin','division_manager','editor_producer','read_only_auditor') then
    raise exception 'Unsupported division role' using errcode = '22023';
  end if;
  if p_permissions is null or jsonb_typeof(p_permissions) <> 'object' then
    raise exception 'Permissions must be a JSON object' using errcode = '22023';
  end if;
  if not exists(select 1 from auth.users where id = p_user_id) then
    raise exception 'User account not found' using errcode = '22023';
  end if;
  if not exists(select 1 from public.corporate_divisions where id = p_division_id) then
    raise exception 'Division not found' using errcode = '22023';
  end if;

  for v_key in select jsonb_object_keys(p_permissions)
  loop
    if not (v_key = any(v_allowed)) then
      raise exception 'Unknown permission: %', v_key using errcode = '22023';
    end if;
    if jsonb_typeof(p_permissions -> v_key) <> 'boolean' then
      raise exception 'Permission values must be boolean' using errcode = '22023';
    end if;
    if (v_key in ('manage_access','manage_settings','manage_finance') and p_role <> 'division_admin')
       or (v_key = 'manage_people' and p_role not in ('division_admin','division_manager'))
       or (v_key in ('manage_content','publish_content','manage_production','manage_schedule')
           and p_role not in ('division_admin','division_manager','editor_producer'))
       or (p_role = 'read_only_auditor' and (p_permissions ->> v_key) = 'true') then
      if (p_permissions ->> v_key) = 'true' then
        raise exception 'Permission % is not allowed for role %', v_key, p_role using errcode = '42501';
      end if;
    end if;
  end loop;

  select jsonb_build_object(
    'user_id', a.user_id, 'division_id', a.division_id, 'role', a.role,
    'permissions', a.permissions, 'is_active', a.is_active
  ) into v_before
  from public.cr_division_admin_assignments a
  where a.user_id = p_user_id and a.division_id = p_division_id
  for update;

  insert into public.cr_division_admin_assignments
    (user_id, division_id, role, permissions, is_active, created_by, updated_by, updated_at)
  values
    (p_user_id, p_division_id, p_role, p_permissions, coalesce(p_is_active, true), auth.uid(), auth.uid(), now())
  on conflict (user_id, division_id) do update
    set role = excluded.role,
        permissions = excluded.permissions,
        is_active = excluded.is_active,
        updated_by = auth.uid(),
        updated_at = now()
  returning id into v_id;

  select jsonb_build_object(
    'user_id', a.user_id, 'division_id', a.division_id, 'role', a.role,
    'permissions', a.permissions, 'is_active', a.is_active
  ) into v_after
  from public.cr_division_admin_assignments a where a.id = v_id;

  insert into public.admin_audit_log
    (actor_user_id, action, entity_type, entity_id, summary, before_data, after_data)
  values
    (auth.uid(), 'division_access_upsert', 'cr_division_admin_assignment', v_id,
     'Updated division administrator access assignment', v_before, v_after);

  return v_id;
end;
$function$;

-- Shared authorization primitive for division policies. Existing RLS policies are
-- intentionally NOT rewritten in this migration; each division must adopt this
-- helper in a separately reviewed adapter migration before assignments grant access.
create or replace function public.cr_user_has_division_permission(
  p_division_slug text,
  p_permission text
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth, private
as $function$
  select auth.uid() is not null
    and p_division_slug is not null
    and p_permission = any(array[
      'view_dashboard','view_reports','manage_content','publish_content',
      'manage_production','manage_people','manage_schedule','manage_settings',
      'manage_access','manage_finance'
    ])
    and (
      private.cr_platform_is_admin_lookup()
      or exists (
        select 1
        from public.cr_division_admin_assignments a
        join public.corporate_divisions d on d.id = a.division_id
        where a.user_id = auth.uid()
          and a.is_active = true
          and d.slug = p_division_slug
          and a.permissions @> jsonb_build_object(p_permission, true)
      )
    );
$function$;

revoke all on function public.cr_user_has_division_permission(text, text) from public, anon;\nrevoke all on function public.cr_admin_search_users(text) from public, anon;
revoke all on function public.cr_admin_list_access_assignments() from public, anon;
revoke all on function public.cr_admin_set_division_access(uuid, uuid, text, jsonb, boolean) from public, anon;
grant execute on function public.cr_user_has_division_permission(text, text) to authenticated;\ngrant execute on function public.cr_admin_search_users(text) to authenticated;
grant execute on function public.cr_admin_list_access_assignments() to authenticated;
grant execute on function public.cr_admin_set_division_access(uuid, uuid, text, jsonb, boolean) to authenticated;

commit;
