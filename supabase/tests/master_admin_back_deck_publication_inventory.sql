-- Phase 2.10: READ-ONLY staging inventory for Back Deck Live publication hardening.
-- Run only in the dedicated staging Supabase SQL Editor. Every statement is SELECT-only.
-- Do not run against production as a substitute for staging verification.

-- 1) Target tables, ownership, RLS flags, and relation grants.
select
  n.nspname as schema_name,
  c.relname as table_name,
  pg_get_userbyid(c.relowner) as owner_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced,
  c.relacl as raw_relation_acl
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'back_deck_episodes',
    'back_deck_crew',
    'back_deck_submissions',
    'back_deck_main_video',
    'admin_audit_log'
  )
order by c.relname;

-- 2) Exact column definitions and defaults for publication and audit-related fields.
select
  table_name, ordinal_position, column_name, data_type, udt_name,
  is_nullable, column_default, is_identity, identity_generation
from information_schema.columns
where table_schema = 'public'
  and table_name in ('back_deck_episodes','back_deck_crew','back_deck_submissions','back_deck_main_video','admin_audit_log')
order by table_name, ordinal_position;

-- 3) Table-level grants (includes inherited PUBLIC grants where visible in ACL).
select
  table_schema, table_name, grantee, privilege_type, is_grantable
from information_schema.table_privileges
where table_schema = 'public'
  and table_name in ('back_deck_episodes','back_deck_crew','back_deck_submissions','back_deck_main_video','admin_audit_log')
order by table_name, grantee, privilege_type;

-- 4) Column-level grants. Compare with table-level grants: table-level UPDATE/INSERT
-- still permits access to those columns and cannot be neutralized by a column revoke.
select
  table_schema, table_name, column_name, grantee, privilege_type, is_grantable
from information_schema.column_privileges
where table_schema = 'public'
  and table_name in ('back_deck_episodes','back_deck_crew')
order by table_name, column_name, grantee, privilege_type;

-- 5) Complete RLS policy inventory on the target tables.
-- PostgreSQL permissive policies combine with OR; restrictive policies combine with AND.
select
  schemaname, tablename, policyname, permissive, roles, cmd,
  qual as using_expression, with_check as with_check_expression
from pg_policies
where schemaname = 'public'
  and tablename in ('back_deck_episodes','back_deck_crew','back_deck_submissions','back_deck_main_video','admin_audit_log')
order by tablename, policyname;

-- 6) Constraints and indexes that may affect update paths and uniqueness.
select
  con.conrelid::regclass as table_name,
  con.conname as constraint_name,
  con.contype as constraint_type,
  pg_get_constraintdef(con.oid, true) as definition
from pg_constraint con
where con.conrelid = any(array_remove(array[
  to_regclass('public.back_deck_episodes'),
  to_regclass('public.back_deck_crew'),
  to_regclass('public.back_deck_submissions'),
  to_regclass('public.back_deck_main_video'),
  to_regclass('public.admin_audit_log')
], null))
order by con.conrelid::regclass::text, con.conname;

-- 7) Triggers and trigger functions on relevant tables.
select
  t.tgrelid::regclass as table_name,
  t.tgname as trigger_name,
  pg_get_triggerdef(t.oid, true) as trigger_definition,
  p.oid::regprocedure as trigger_function,
  pg_get_userbyid(p.proowner) as function_owner,
  p.prosecdef as security_definer,
  p.proconfig as function_settings
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
where not t.tgisinternal
  and t.tgrelid = any(array_remove(array[
    to_regclass('public.back_deck_episodes'),
    to_regclass('public.back_deck_crew'),
    to_regclass('public.back_deck_submissions'),
    to_regclass('public.back_deck_main_video'),
    to_regclass('public.admin_audit_log')
  ], null))
order by t.tgrelid::regclass::text, t.tgname;

-- 8) Relevant authorization function definitions, owners, search_path settings, and ACLs.
-- Includes the required platform-admin lookup dependency and existing RPCs.
select
  n.nspname as function_schema,
  p.oid::regprocedure as function_signature,
  pg_get_userbyid(p.proowner) as owner_name,
  p.prosecdef as security_definer,
  p.provolatile as volatility,
  p.proconfig as function_settings,
  p.proacl as raw_function_acl,
  pg_get_functiondef(p.oid) as function_definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where (n.nspname = 'private' and p.proname = 'cr_platform_is_admin_lookup')
   or (n.nspname = 'public' and p.proname in (
     'cr_user_has_division_permission',
     'cr_admin_search_users',
     'cr_admin_list_access_assignments',
     'cr_admin_set_division_access'
   ))
order by n.nspname, p.proname, p.oid::regprocedure::text;

-- 9) Effective EXECUTE grants for relevant functions, including PUBLIC.
select
  n.nspname as function_schema,
  p.oid::regprocedure as function_signature,
  coalesce(grantee.rolname, 'PUBLIC') as grantee,
  x.privilege_type,
  x.is_grantable
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
left join pg_roles grantee on grantee.oid = x.grantee
where (n.nspname = 'private' and p.proname = 'cr_platform_is_admin_lookup')
   or (n.nspname = 'public' and p.proname in (
     'cr_user_has_division_permission',
     'cr_admin_search_users',
     'cr_admin_list_access_assignments',
     'cr_admin_set_division_access'
   ))
order by n.nspname, p.proname, function_signature::text, grantee;

-- 10) Schema exposure and usage/create grants for public/private.
select
  n.nspname as schema_name,
  pg_get_userbyid(n.nspowner) as owner_name,
  n.nspacl as raw_schema_acl,
  has_schema_privilege('anon', n.oid, 'USAGE') as anon_usage,
  has_schema_privilege('authenticated', n.oid, 'USAGE') as authenticated_usage,
  has_schema_privilege('service_role', n.oid, 'USAGE') as service_role_usage
from pg_namespace n
where n.nspname in ('public','private')
order by n.nspname;

-- 11) Admin audit log policies/grants and assignment registry presence.
select
  to_regclass('public.cr_division_admin_assignments') as assignment_registry,
  to_regclass('public.admin_audit_log') as admin_audit_log,
  to_regprocedure('private.cr_platform_is_admin_lookup()') as platform_admin_lookup_signature,
  to_regprocedure('public.cr_user_has_division_permission(text,text)') as division_permission_signature;

-- 12) Division mapping for Back Deck Live.
select id, name, slug
from public.corporate_divisions
where slug = 'back-deck-live';
