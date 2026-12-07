-- Phase 2.10: read-only platform administrator trust-boundary inspection.
-- Run in the Supabase SQL Editor on an isolated staging project first.
-- This script performs SELECTs only; it does not change database state.

-- 1) Locate the critical predicate, its owner, security mode, search path,
--    source body, and effective function ACL.
select
  n.nspname as schema_name,
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as identity_arguments,
  pg_get_userbyid(p.proowner) as owner_name,
  l.lanname as language_name,
  p.prosecdef as security_definer,
  p.provolatile as volatility,
  p.proconfig as function_settings,
  pg_get_function_acl(p.oid) as function_acl,
  pg_get_functiondef(p.oid) as function_definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
join pg_language l on l.oid = p.prolang
where n.nspname = 'private'
  and p.proname = 'cr_platform_is_admin_lookup';

-- 2) Confirm whether the private schema is exposed or writable by browser roles.
select
  n.nspname as schema_name,
  has_schema_privilege('anon', n.oid, 'USAGE') as anon_usage,
  has_schema_privilege('anon', n.oid, 'CREATE') as anon_create,
  has_schema_privilege('authenticated', n.oid, 'USAGE') as authenticated_usage,
  has_schema_privilege('authenticated', n.oid, 'CREATE') as authenticated_create,
  has_schema_privilege('public', n.oid, 'USAGE') as public_usage,
  has_schema_privilege('public', n.oid, 'CREATE') as public_create
from pg_namespace n
where n.nspname in ('public','private');

-- 3) Enumerate relations referenced by the function body (manual review required).
-- This catalog query lists candidate dependencies; it does not prove dynamic SQL
-- or indirect helper dependencies are absent.
select
  dep_ns.nspname as referenced_schema,
  dep.relname as referenced_relation,
  dep.relkind as relation_kind
from pg_depend d
join pg_proc p on p.oid = d.objid
join pg_namespace fn_ns on fn_ns.oid = p.pronamespace
join pg_class dep on dep.oid = d.refobjid
join pg_namespace dep_ns on dep_ns.oid = dep.relnamespace
where fn_ns.nspname = 'private'
  and p.proname = 'cr_platform_is_admin_lookup'
order by 1,2;

-- 4) Inspect possible platform-admin membership tables and their RLS posture.
-- The predicate source must be reviewed first to identify the authoritative table.
select
  n.nspname as schema_name,
  c.relname as relation_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced,
  pg_get_userbyid(c.relowner) as owner_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r','p','v','m')
  and (c.relname ilike '%admin%' or c.relname ilike '%role%' or c.relname ilike '%member%')
  and n.nspname not in ('pg_catalog','information_schema')
order by 1,2;

-- 5) List grants on candidate platform-admin relations.
-- After identifying the exact backing relation in query 1, review its ACL and
-- every policy; do not infer trust from table naming alone.
select
  table_schema, table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema not in ('pg_catalog','information_schema')
  and (table_name ilike '%admin%' or table_name ilike '%role%' or table_name ilike '%member%')
order by table_schema, table_name, grantee, privilege_type;
