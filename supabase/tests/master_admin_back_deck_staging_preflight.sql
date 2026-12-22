-- Phase 2.7: Back Deck Live staging verification preflight
-- READ-ONLY catalog inspection. Safe to run in the Supabase SQL Editor.
-- Run against the dedicated STAGING project only. This script does not create
-- users, modify rows, change policies, apply migrations, or simulate auth.uid().

-- 1. Confirm target tables exist and RLS is enabled/forced.
with target_tables(table_name) as (
  values
    ('back_deck_episodes'),
    ('back_deck_crew'),
    ('back_deck_submissions'),
    ('back_deck_main_video')
)
select
  t.table_name,
  (c.oid is not null) as table_exists,
  coalesce(c.relrowsecurity, false) as rls_enabled,
  coalesce(c.relforcerowsecurity, false) as rls_forced
from target_tables t
left join pg_namespace n on n.nspname = 'public'
left join pg_class c on c.relnamespace = n.oid
  and c.relname = t.table_name
  and c.relkind in ('r', 'p')
order by t.table_name;

-- 2. List every policy on the target tables, including permissive/restrictive
-- mode, command, roles, USING, and WITH CHECK expressions.
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check as with_check_expression
from pg_policies
where schemaname = 'public'
  and tablename in (
    'back_deck_episodes',
    'back_deck_crew',
    'back_deck_submissions',
    'back_deck_main_video'
  )
order by tablename, policyname;

-- 3. Highlight policies that explicitly target PUBLIC/anon or mention the
-- legacy admin table. This is a review aid, not a complete policy analyzer.
select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check as with_check_expression
from pg_policies
where schemaname = 'public'
  and tablename in (
    'back_deck_episodes',
    'back_deck_crew',
    'back_deck_submissions',
    'back_deck_main_video'
  )
  and (
    'public' = any(roles)
    or 'anon' = any(roles)
    or coalesce(qual, '') ilike '%back_deck_admins%'
    or coalesce(with_check, '') ilike '%back_deck_admins%'
  )
order by tablename, policyname;

-- 4. Inspect table-level grants for anon/authenticated. RLS and SQL grants
-- are separate gates; a policy cannot compensate for missing table privileges.
select
  table_schema,
  table_name,
  grantee,
  privilege_type,
  is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in (
    'back_deck_episodes',
    'back_deck_crew',
    'back_deck_submissions',
    'back_deck_main_video'
  )
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;

-- 5. Confirm central authorization helper exists and inspect its signature,
-- security mode, and execute grants. Do not expose function source here.
select
  n.nspname as function_schema,
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as identity_arguments,
  p.prosecdef as security_definer,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'cr_user_has_division_permission'
order by identity_arguments;

-- 6. Confirm the division slug exists exactly once.
select id, name, slug
from public.corporate_divisions
where slug = 'back-deck-live';

-- Interpretation reminders:
-- * PostgreSQL permissive policies combine with OR; restrictive policies
--   combine with AND. Read every applicable policy before declaring denial.
-- * An UPDATE generally also needs a matching SELECT policy.
-- * Catalog inspection is not an authenticated RLS test. It does not prove
--   that any fixture can or cannot read/write rows.
-- * Never run negative-write tests with a service-role client; it bypasses RLS.
