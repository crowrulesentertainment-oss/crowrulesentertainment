# Phase 2.11 — Platform administrator identity hardening review

## Scope and evidence

This review used read-only catalog queries against the connected CrowRules Supabase project `cevylpnoexugwgygvtgu` on 2026-12-07. No table rows containing personal account data were queried. No DDL or DML was executed.

The platform predicate `private.cr_platform_is_admin_lookup()` exists in the connected database. Its observed definition is equivalent to:

- JWT `app_metadata.role` in `admin`, `owner`, `super_admin`; OR
- an active `public.members` row for `auth.uid()` with one of those roles; OR
- a `public.hub_admins` row for `auth.uid()` with one of those roles; OR
- an active `public.cr_admins` row for `auth.uid()` with one of those roles.

Observed function properties:
- owner: `postgres`
- language: SQL
- SECURITY DEFINER: true
- volatility: STABLE
- search_path: `pg_catalog, public`
- EXECUTE ACL: `postgres` and `authenticated`; no anon or PUBLIC grant observed

The wrapper `public.cr_platform_is_admin()` is SECURITY INVOKER with an empty search_path and delegates to the private predicate. The private `crowrules_is_admin_impl()` wrapper also delegates to the same predicate.

## Membership table findings

### `public.cr_admins`

- RLS enabled; not FORCE RLS.
- Observed policy permits authenticated users to SELECT only their own row.
- Authenticated has table-level INSERT/SELECT/UPDATE/DELETE grants, but no authenticated write policy was present in the inspected policy list.
- The platform predicate additionally requires `is_active = true`.

Interpretation: the inspected RLS policy set does not expose a direct authenticated self-promotion write path through this table. Verify there are no indirect SECURITY DEFINER write endpoints or owner-controlled alternate paths before treating it as a single authoritative source.

### `public.hub_admins`

- RLS enabled; not FORCE RLS.
- Observed policy permits authenticated users to SELECT only their own row.
- Authenticated and anon have SELECT grants; no authenticated INSERT/UPDATE/DELETE grants were observed.
- The platform predicate checks the caller's row and role.

Interpretation: no direct browser write path was observed in the inspected grants/policies. This remains a legacy authority source and should be reviewed for trusted provisioning paths.

### `public.members`

- RLS enabled; not FORCE RLS.
- Authenticated has INSERT, SELECT, UPDATE, and DELETE table grants.
- Policies include self-read and administrator insert/update/delete policies.
- Administrator update/delete policies recognize app_metadata admin/owner/super_admin claims. The update policy also permits a user with a `hub_admins` row whose role is exactly `admin` to update member records.
- The platform predicate recognizes active member records whose role is admin/owner/super_admin (case-insensitive).

Interpretation: this is the broadest and most consequential membership source. A trusted hub administrator or app-metadata administrator can manage member rows, including role/status fields. This may be intended administrative delegation, but it means the platform-admin boundary inherits the full trust and lifecycle of the general membership system. A hub admin's ability to update other members is not the same as an ordinary user's ability to self-promote; the inspected policy does not show an ordinary-user self-promotion route.

## Findings

### F-11.1 — Multiple independent sources confer global authority (High)

Four sources can independently confer platform-wide access. This increases the number of provisioning paths, revocation paths, and systems that must remain secure. The division helper grants every division permission to any identity accepted by this predicate.

**Recommendation:** define one canonical platform-admin registry (or explicitly designate one existing source as authoritative) and migrate legacy sources through a reviewed compatibility period. Do not remove legacy paths until their consumers and administrators are mapped.

### F-11.2 — General member role is a global trust input (High)

An active `members` row with an administrator-like role grants platform authority, not merely membership-area administration. That is a large privilege boundary for a general-purpose member table.

**Recommendation:** separate platform-level role assignment from ordinary member roles. If legacy member roles must remain temporarily, explicitly document who can assign them, audit every assignment, and ensure no user-controlled path can write role/status fields.

### F-11.3 — JWT app_metadata is trusted but can be stale (Medium)

The predicate reads `app_metadata.role`, which is server-managed (unlike user-editable `user_metadata`). This is an acceptable trust source only if every process that writes app_metadata is trusted and role revocation accounts for already-issued JWTs.

**Recommendation:** inventory Auth Admin API / Edge Function / dashboard paths that write app_metadata. For immediate revocation requirements, use a database-backed active registry as the live source of truth rather than relying solely on JWT role freshness.

### F-11.4 — Legacy authority and revocation behavior need integration tests (Medium)

The catalog review confirms policies and grants, not runtime denial for every user/session state. It also does not prove there are no indirect SECURITY DEFINER provisioning paths.

**Recommendation:** run staging tests for ordinary-user self-promotion attempts, member-role promotion by authorized and unauthorized actors, inactive member denial, disabled cr_admin denial, hub-admin revocation, app_metadata revocation/token refresh, and cross-division global access.

## Recommended target model

1. Use a dedicated platform-admin registry with one active record per user and explicit role/status, inaccessible to browser writes.
2. Provision and revoke only through trusted owner-controlled operations or narrowly scoped server-side RPCs.
3. Make the predicate derive the caller from `auth.uid()` and consult that registry. Avoid user-editable metadata.
4. Keep any JWT claim as a cache/hint only, not the authoritative grant.
5. Record actor, target, before/after, reason, and timestamp for every platform-admin change.
6. Maintain a documented break-glass account recovery process with independent verification.
7. Test both database RLS and every SECURITY DEFINER path that can modify the registry.

## Decision and deployment boundary

This phase intentionally makes no authorization changes. The current connected database shows no direct authenticated write policy for `cr_admins` or `hub_admins`, but the global predicate still accepts several legacy authority sources. Removing or narrowing them without a complete dependency and administrator inventory could lock out legitimate admins or break existing division operations.

No migration was applied. No data was changed. No production configuration was changed. This review is not a substitute for a staging impersonation test suite.
