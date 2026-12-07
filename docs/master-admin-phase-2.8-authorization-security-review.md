# Phase 2.8 — Master Admin authorization security review

## Review scope

Source-level review of the committed Phase 2.2 division-access registry migration, Phase 2.3 Back Deck Live policy adapter, Phase 2.4/2.5 dashboard integration, and Phase 2.7 staging preflight. This is not a live penetration test, database execution, or production approval.

Reviewed source:
- `supabase/migrations/20261207120000_master_admin_division_access_registry.sql`
- `supabase/migrations/20261207150000_back_deck_live_division_permission_adapter.sql`
- `back-deck-live/admin.html`
- Phase 2.7 preflight SQL and staging protocol from PR #24

## Executive result

**Status: NOT READY FOR PRODUCTION AUTHORIZATION.**

The central registry has useful safeguards: assignment-table access is revoked from browser roles, admin RPCs check the authenticated user and platform-admin predicate, permission keys and boolean values are allow-listed, and the shared permission helper checks the active user assignment against the exact division slug. However, important dependencies and policy interactions remain unverified, and one known permission boundary is not independently enforced.

## Findings

### F-01 — Existing permissive RLS policies may bypass the new division checks
**Severity: Critical until staging policy inventory proves otherwise**

The Phase 2.3 adapter adds permissive `FOR ALL` policies and SELECT policies, but it does not remove or convert pre-existing policies. PostgreSQL permissive policies combine with OR semantics. Therefore a legacy policy that grants authenticated users access can continue to authorize reads or writes even when the new division helper returns false.

The adapter's comments say legacy `back_deck_admins` policies are preserved. That is compatible with existing administrators, but it means the complete policy set—not only the new policies—determines effective access.

**Required action:** Run the Phase 2.7 catalog preflight on staging, inspect every policy and its role/command/USING/WITH CHECK expressions for all four tables, then test with actual authenticated fixture users. Replace or narrow broad legacy policies only in a separately reviewed staging migration after confirming the intended legacy-admin behavior.

### F-02 — `publish_content` is not an independent database permission
**Severity: High; known limitation**

The Back Deck Live adapter grants episode, submission, and main-video writes through `manage_content`. The UI retrieves `publish_content`, but the database policies do not require it for publication-state changes. A content manager can therefore potentially change publication fields even when `publish_content` is false.

**Required action:** Move publish/unpublish transitions behind a narrowly scoped database RPC or equivalent database-enforced operation that checks both the content-management permission and `publish_content`. Prevent direct updates to publication fields through ordinary table grants/policies, while preserving permitted edits to non-publication fields. Test both allowed and denied transitions directly through authenticated clients.

### F-03 — Platform-admin predicate is a critical, unreviewed trust dependency
**Severity: High; blocked pending source verification**

Both the administration RPCs and `cr_user_has_division_permission` depend on `private.cr_platform_is_admin_lookup()`. The reviewed migration does not define that function. Its implementation, ownership, search path, grants, and data source were not available in the reviewed migration set. A flaw in that predicate could grant global division access or permit assignment changes.

**Required action:** Locate and review the function definition and the underlying platform-admin membership source. Confirm it uses a trusted server-managed source (not user-editable `raw_user_meta_data`), checks `auth.uid()`, has a fixed safe search path, and cannot be executed or modified by untrusted roles. Add a staging test for non-admin denial and platform-admin allow behavior.

### F-04 — SECURITY DEFINER functions require a controlled execution boundary
**Severity: Medium; verify grants and ownership in staging**

The four public functions are SECURITY DEFINER and use a fixed search path. The migration revokes EXECUTE from PUBLIC and anon, then grants EXECUTE to authenticated. The three admin RPCs contain explicit `auth.uid()` and platform-admin checks, and the shared permission helper rejects a null `auth.uid()`. These are positive controls.

Because the functions live in the exposed `public` schema and execute with definer privileges, staging must verify their owner, ACLs, dependencies, and behavior as an ordinary authenticated user. The private platform-admin lookup must not be callable or writable by untrusted users. Consider moving internal privileged helpers to a non-exposed schema where practical; keep only the minimum browser-callable RPC surface public.

**Required action:** Inspect `pg_proc`, `pg_roles`, function ACLs, function owners, and schema privileges in staging. Run Supabase database security advisors after migrations are staged. Never add service-role credentials to browser code.

### F-05 — Role labels are ceilings, not complete permission profiles
**Severity: Medium; product/administration correctness**

The assignment RPC rejects permission combinations that exceed the selected role, but it does not require a standard baseline for each role. For example, a `division_admin` assignment can be saved with no permissions, and a `read_only_auditor` assignment may omit `view_dashboard`. The effective access is therefore determined by the explicit JSON permissions, not the role label alone.

**Required action:** Decide and document whether roles are merely permission ceilings or named presets. If they are presets, enforce required permission profiles in the RPC and test them. If they are ceilings, make the UI clearly communicate that selecting a role does not automatically grant its typical permissions.

### F-06 — Browser-side controls are not authorization
**Severity: Informational / expected architecture**

Phase 2.4/2.5 hides or disables dashboard controls and adds client-side guards. These improve usability but can be bypassed by direct API requests or modified browser state. The database policies and trusted RPCs must remain authoritative.

**Required action:** Keep direct authenticated API tests in the acceptance suite for every write operation. Do not treat hidden buttons, disabled controls, or a successful dashboard load as proof of authorization.

### F-07 — Audit-log guarantees need staging verification
**Severity: Medium**

The assignment RPC writes before/after JSON to `public.admin_audit_log`. The migration assumes the table and its constraints are present, but this review did not verify its RLS, grants, retention, immutability, or whether ordinary users can alter/delete audit rows.

**Required action:** Inspect table ownership, grants, RLS policies, triggers, and mutation paths. Verify that only trusted admin functions can append relevant records and that ordinary authenticated users cannot update or delete them. Confirm the audit insert and assignment upsert are atomic.

### F-08 — Division adapters are not yet a complete company-wide authorization layer
**Severity: High for any rollout beyond Back Deck Live**

The shared registry/helper can represent many divisions, but only the Back Deck Live adapter is in scope here. A registry assignment alone does not protect a division's native tables or admin routes. The other divisions must not be presented as centrally secured until each has a reviewed adapter and authenticated allow/deny tests.

**Required action:** Keep division onboarding deny-by-default. Require a per-division inventory of admin routes, tables, views, RPCs, storage buckets, legacy policies, and server-side actions, followed by a dedicated adapter and role test suite.

## Required staging gates

1. Confirm the staging project is isolated and record its non-secret project reference.
2. Review the exact source and ownership of `private.cr_platform_is_admin_lookup()`.
3. Apply the registry and Back Deck Live adapter migrations to staging only, in order.
4. Run the Phase 2.7 catalog preflight and resolve all unexpected policies/grants.
5. Test all seven Phase 2.6 fixtures using individual authenticated sessions and a publishable key.
6. Attempt direct API writes, including publish/unpublish field changes, and verify before/after database state.
7. Verify audit-log append-only behavior and admin RPC denial for non-admin users.
8. Run database security advisors and record results.
9. Re-run the UI tests separately from database authorization tests.

## Production gate

Do not apply these migrations to production, merge the staging work as a production release, or enable central division assignments until all critical/high findings are resolved and staging evidence is reviewed. No production database or deployment action is authorized by this review.

## Phase 2.9 recommendation

**Permission enforcement hardening:** design and stage the dedicated publish/unpublish authorization path, verify the platform-admin lookup implementation, and close the permissive-policy and audit-log review gaps before expanding the adapter to another division.
