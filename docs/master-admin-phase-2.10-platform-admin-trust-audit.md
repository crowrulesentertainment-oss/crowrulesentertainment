# Phase 2.10 — Platform administrator trust-boundary audit

## Source review result

**Status: BLOCKED — critical predicate implementation not found in the repository migration history reviewed.**

The Phase 2.2 migration calls `private.cr_platform_is_admin_lookup()` from all three central administrator RPCs and from `public.cr_user_has_division_permission()`. However, the migration does not create or replace that private function, and no definition was found among the repository's committed Supabase migrations or SQL files reviewed for this phase.

This is a trust-boundary dependency, not a minor missing helper. The system cannot safely assert who is a platform administrator until the function's authoritative implementation and its backing membership source are inspected.

## What the repository migration does establish

- Browser roles have no direct privileges on `cr_division_admin_assignments`.
- The central administrator RPCs are SECURITY DEFINER.
- Each central administrator RPC checks for a non-null `auth.uid()` and then calls the private platform-admin predicate.
- The permission helper rejects null identities and calls the same predicate before checking a division assignment.
- The functions use a fixed search_path declaration.

These are useful controls, but they do not prove the predicate itself is trustworthy. The fixed search path is also not a substitute for reviewing the ownership and grants of every referenced object.

## Required checks in staging

Run `supabase/tests/master_admin_platform_admin_trust_audit.sql` against the isolated staging database. It is read-only and reports:
1. Whether the private predicate exists, its owner, language, SECURITY DEFINER flag, volatility, configured settings, ACL, and source definition.
2. Schema USAGE/CREATE privileges for anon, authenticated, and PUBLIC.
3. Catalog dependency candidates.
4. Candidate admin/role/membership relations and RLS state.
5. Candidate table grants.

Then manually inspect the exact backing relation and all its RLS policies, grants, triggers, and write paths. Catalog dependency output is not complete proof when dynamic SQL or indirect helper functions are involved.

## Required trust properties

The predicate must:
- Derive identity from `auth.uid()` in the active JWT context.
- Use a server-managed membership source that ordinary users cannot self-edit.
- Never trust user-editable `raw_user_meta_data` or client-provided role claims as the authority.
- Fail closed for null identity, missing membership, inactive/revoked membership, malformed state, or unexpected errors.
- Have an explicit, narrow owner and safe search_path.
- Have no direct EXECUTE grant to anon or ordinary authenticated users unless a specific call path requires it.
- Depend only on objects whose ownership, grants, and write paths are also trusted.
- Have tests for ordinary-user denial, inactive-admin denial, revoked-admin denial, and active-platform-admin allow.

## Important distinction

The central division permission helper currently treats a platform administrator as having every division permission. This is a global superuser capability. It must be an intentional, documented break-glass/platform role, not an accidental side effect of a broad or client-editable membership flag.

## Deliverables and limits

This phase adds only a read-only staging inspection query and documentation. It does not create a replacement predicate because the authoritative membership table and current platform-admin policy are unknown. Inventing a new source of truth could lock out legitimate administrators or create an escalation path.

No staging database was connected or queried. No SQL was executed. No migration was applied. No production change or activation was made.

## Phase 2.11 recommendation

After the staging output identifies the real predicate and backing membership table, implement the smallest reviewed correction, including deny-by-default behavior and tests. Do not expand central administrator access or roll out division adapters until this trust boundary is verified.
