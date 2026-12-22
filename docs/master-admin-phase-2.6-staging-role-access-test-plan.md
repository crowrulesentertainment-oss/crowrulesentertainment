# Phase 2.6 — Back Deck Live staging role-based access test plan

## Objective

Prove that the central division assignments, the Back Deck Live dashboard, and PostgreSQL row-level security agree for each intended role. This phase defines and prepares the acceptance protocol; it does not claim that any live staging identity or database test has passed.

## Current validation boundary

- Repository review found workflow definitions but no established browser-test runner or Supabase database-test harness for this dashboard. This document therefore specifies a repeatable staging protocol rather than adding a speculative test framework.
- PR #22 (Phase 2.5 UI hardening) is still a separate open pull request at the time this plan was prepared.
- The two master-admin migrations are review artifacts. They must be applied to a dedicated staging Supabase project in order, never to production as part of this phase.
- Do not use production user accounts, production records, service-role credentials in a browser, or production data for these tests.
- A green UI result is not proof of RLS. Every negative write test must be attempted directly through the authenticated Supabase client/API as well as through the dashboard.

## Staging prerequisites

1. Create or identify a dedicated Supabase staging project with the same relevant schema and policy state as the intended production baseline.
2. Confirm the prerequisite platform-admin lookup function, `private.cr_platform_is_admin_lookup()`, and the `corporate_divisions` records exist in staging.
3. Review and apply, in order, only to staging:
   - `20261207120000_master_admin_division_access_registry.sql`
   - `20261207150000_back_deck_live_division_permission_adapter.sql`
4. Confirm the Back Deck Live division slug is exactly `back-deck-live`.
5. Confirm the four target tables exist: `back_deck_episodes`, `back_deck_crew`, `back_deck_submissions`, and `back_deck_main_video`.
6. Before interpreting results, inventory every policy on those tables using `pg_policies`. PostgreSQL permissive policies are combined with OR semantics: adding a restrictive-looking policy does not cancel an older permissive policy. In particular, identify legacy `back_deck_admins` policies and any public/anonymous read or insert policies. Record which policy is expected to authorize each tested operation.
7. Create disposable Auth users and assignments through the authorized admin RPC. Use unique staging-only email addresses. Keep the platform administrator and legacy admin accounts separate from role-test accounts.
8. Seed clearly labelled disposable rows in each table. Record their IDs so the test can verify that denied operations left data unchanged.
9. Use only the publishable/anon client key in the browser. Never put a service-role or secret key in dashboard code or test artifacts.

## Role fixtures

| Fixture | Legacy admin row | Central assignment | Expected dashboard result |
| --- | --- | --- | --- |
| Legacy administrator | Present | None required | Full compatibility access |
| Read-only auditor | Absent | Active; `view_dashboard=true` only | Dashboard and permitted read views; no edit controls |
| Content manager | Absent | Active; `view_dashboard=true`, `manage_content=true` | Episode, submission, and main-video management |
| People manager | Absent | Active; `view_dashboard=true`, `manage_people=true` | Crew management; no episode/content management |
| Inactive auditor | Absent | Inactive; `view_dashboard=true` | Access denied |
| Wrong-division user | Absent | Active assignment for a different division only | Back Deck Live access denied |
| Unassigned user | Absent | No assignment | Access denied |

Role permissions must be created with the supported role/permission combinations. Do not give a read-only role a write capability merely to simplify a test.

## Test cases and expected outcomes

### A. Authentication and dashboard entry

- Sign in as each fixture and verify that a valid authenticated session is required.
- Legacy administrator: dashboard opens through the legacy `back_deck_admins` path.
- Read-only, content, and people managers: dashboard opens only when the central helper returns `view_dashboard=true` for `back-deck-live`.
- Inactive, wrong-division, and unassigned users: dashboard remains hidden and no dashboard data loads.
- Sign out and verify the dashboard does not remain accessible through a stale rendered session.

### B. Read behavior

For each signed-in fixture, attempt SELECTs against all four target tables through the authenticated client and compare with the documented table policies. Confirm the dashboard displays only sections the account is allowed to read.

Do not assume that a failed dashboard load proves the database denied access. Capture the actual Supabase response, SQLSTATE/error where available, and returned row count.

### C. Write authorization

Use disposable records and verify both the response and the final stored state.

| Operation | Legacy admin | Read-only auditor | Content manager | People manager |
| --- | --- | --- | --- | --- |
| Insert/update/delete episode | Allow | Deny | Allow | Deny |
| Insert/update/delete crew profile | Allow | Deny | Deny | Allow |
| Update/delete submission | Allow | Deny | Allow | Deny |
| Insert/update/delete main-video row | Allow | Deny | Allow | Deny |

For each denied operation:
- Attempt it directly with that user's authenticated client, not only by hiding a button.
- Verify the database rejects the write or returns no affected rows where RLS semantics require it.
- Re-read the disposable row and prove its values did not change.
- Record the request, response, user fixture, table, operation, and timestamp.

Also verify the public submission INSERT path remains available only as intended by the pre-existing public policy. Do not broaden public SELECT, UPDATE, or DELETE access while testing.

### D. Inactive and cross-division assignments

- Toggle the staging auditor assignment inactive using the authorized admin workflow; refresh/re-authenticate and verify `cr_user_has_division_permission('back-deck-live','view_dashboard')` is false.
- Restore it only if needed for later test cases.
- Give a separate fixture an active assignment for another division only; verify the Back Deck Live permission helper returns false.
- Verify the same account's unrelated division assignment does not grant access to Back Deck Live data.

### E. Legacy compatibility and policy interaction

- Confirm an existing staging-only `back_deck_admins` fixture still receives legacy access.
- Confirm removing/omitting the legacy row does not accidentally grant access.
- Inspect all applicable policies after migration. Because permissive policies OR together, any legacy policy that grants broader table access may allow a write even when the new assignment policy returns false. If so, stop acceptance, document the policy name and predicate, and prepare a separately reviewed policy-remediation change. Do not silently drop or rewrite legacy policies during this test phase.

### F. Publishing capability boundary

The current design does **not** independently enforce `publish_content` separately from `manage_content`. The current row-based episode policy allows a content manager to update publication fields. Therefore:
- Do not mark publish-only separation as passed.
- Record this as a known limitation.
- A separate RPC/column-level authorization design and tests are required before assigning publish-only users or claiming the capability is enforced.

## Evidence and pass criteria

Record one row per test with:

- Staging project identifier (non-secret), migration versions, and test date.
- Fixture label and central role/permission JSON.
- Relevant table and policy names.
- Dashboard-visible controls and behavior.
- Direct authenticated API operation and response.
- Before/after row state or row count.
- Pass/fail/blocked result and reviewer notes.

A test passes only when the dashboard behavior and database outcome both match the expected result. A client-side hidden or disabled control alone is never a pass for authorization. All denied direct writes must be denied by the database. All allowed writes must be limited to the intended test row and capability.

## Exit criteria

- All seven fixtures have documented sign-in and dashboard outcomes.
- All four target tables have SELECT and write behavior documented.
- Unauthorized direct writes are rejected by RLS and leave data unchanged.
- Legacy policy interactions have been inventoried and do not create unexpected access.
- The public submission INSERT behavior is preserved as intended.
- The `publish_content` limitation remains explicitly tracked until separately implemented.
- Test evidence is reviewed before any production migration or activation is considered.

## Out of scope

No production migration, production access assignment, production deployment, PR merge, or change to legacy policies is authorized by this test plan.
