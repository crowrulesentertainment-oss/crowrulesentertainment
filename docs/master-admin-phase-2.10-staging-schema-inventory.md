# Phase 2.10 — Back Deck Live staging schema and authorization inventory

## Deliverables

- `supabase/tests/master_admin_back_deck_publication_inventory.sql` — read-only catalog inventory for the dedicated staging database.
- This document explains how to run it and how to interpret the results before authoring the Phase 2.9 publication-permission migration.

## Scope and safety

This phase prepares a staging-only inventory. The SQL contains SELECT statements only and does not inspect application row contents; it reads PostgreSQL catalog metadata, table definitions, ACLs, RLS policies, triggers, function definitions, and the Back Deck Live division mapping.

**Do not run this against production as a substitute for staging.** No database was queried during this repository change. No migrations, grants, policies, functions, data, or deployments were changed.

## Staging execution

1. Identify the dedicated staging Supabase project/branch for CrowRules Podcasting/CrowRules Entertainment. Confirm its project reference before opening SQL Editor.
2. Confirm it is isolated from production and contains the current relevant migrations and Back Deck Live schema.
3. Open the staging project's SQL Editor.
4. Run `supabase/tests/master_admin_back_deck_publication_inventory.sql`.
5. Save each result set with the staging project reference, timestamp, and migration version. Redact user identifiers or other sensitive metadata before attaching evidence to a public issue.
6. Do not apply a remediation migration until the inventory has been reviewed.

If no dedicated staging database exists, stop at this point. Do not use production as a test environment; establish an isolated staging project/branch first and review any potential billing impact before creating it.

## Inventory sections

| Section | What it verifies |
|---|---|
| 1 | Target table presence, ownership, RLS enabled/forced, raw table ACL |
| 2 | Exact columns/defaults for episodes, crew, submissions, player settings, and audit log |
| 3–4 | Table-level and column-level grants |
| 5 | All RLS policies, including legacy and PUBLIC policies |
| 6 | Constraints on the target tables |
| 7 | Triggers and trigger functions |
| 8–9 | Definitions, owners, SECURITY DEFINER status, settings, and EXECUTE grants for authorization functions |
| 10 | Public/private schema owners, ACLs, and role USAGE |
| 11–12 | Presence of authorization objects and canonical Back Deck Live division slug |

Some result sets may be empty when an object is not installed; that is a finding to record, not a reason to guess at a replacement object.

## Interpretation rules

### Publication columns and grants

- Confirm the exact existence and type of `is_published` on both episode and crew tables.
- Inventory table-level and column-level grants separately.
- A table-level UPDATE or INSERT grant remains effective for every column covered by that table privilege. A column-level revoke cannot cancel it.
- Supabase's column-level privileges are an advanced capability; verify all effective role grants and client query behavior before adopting them. The restricted-column behavior may also make wildcard selects (`select *`) fail, requiring explicit select lists in the browser application.
- Do not write the Phase 2.9 migration until exact columns and existing table grants are known.

### RLS policy composition

- Review every policy returned, not only policies with a CrowRules prefix.
- PostgreSQL permissive policies combine with OR; a broad legacy policy can keep allowing writes even after a new policy is added.
- Restrictive policies combine with AND, but their interaction with the full policy set must be tested as the authenticated role.
- Check SELECT policy availability for UPDATE paths; RLS UPDATE generally requires the row to be selectable.

### Privileged functions

- Review the full definition of `private.cr_platform_is_admin_lookup()`; confirm authorization is not based on user-editable `raw_user_meta_data`.
- Verify SECURITY DEFINER functions have fixed safe search paths, qualified object references, appropriate owners, and minimum EXECUTE grants.
- Public-schema RPC wrappers must explicitly revoke EXECUTE from PUBLIC/anon and grant only the intended roles; the function body must still authorize the caller.
- Do not infer the lookup function's safety from its name or the fact that other functions call it.

### Audit log

- Verify the audit table's RLS, grants, policies, triggers, and write paths.
- Confirm ordinary authenticated users cannot rewrite or delete audit records.
- Verify audit events are written atomically with the permission-changing operation.

## Required staging tests after inventory review

The catalog report is not an RLS test. Follow it with authenticated client tests using separate test accounts and the publishable key. Do not use service-role credentials for authorization tests.

At minimum verify:
- A content manager can edit episode metadata but cannot set or clear `is_published` directly.
- A people manager can edit crew metadata but cannot set or clear `is_published` directly.
- A user with the relevant management permission plus `publish_content` can publish/unpublish through the approved RPC.
- A read-only auditor, inactive assignment, wrong-division assignment, and unassigned user cannot publish.
- Legacy Back Deck Live admin behavior matches the intended compatibility decision.
- The audit log records actor, entity, old/new state, and timestamp.
- Every denied attempt leaves the database state unchanged.

## Supabase documentation note

The current Supabase Column Level Security guide warns that table-level privileges remain effective even when column-level grants are revoked, and that restricted columns can affect wildcard selects. The staging inventory is designed to expose those details before a migration is authored:
- https://supabase.com/docs/guides/database/postgres/column-level-security

The Supabase changelog was reviewed for current breaking changes. Recent CLI v3 behavior is relevant only if the later migration workflow uses the CLI; this phase does not invoke the CLI or change a hosted project.

## Exit criteria

- Staging project identity and migration state recorded.
- All 12 catalog result sets captured and reviewed.
- Platform-admin lookup source and ACL verified.
- No broad legacy/public policy bypass remains unexplained.
- Effective table and column grants fully understood.
- Audit log protections reviewed.
- Only then author a dedicated migration and a separate application update, followed by direct authenticated positive and negative tests.

## Current status

**Repository preflight added; staging execution not yet performed.** This PR is documentation and read-only SQL only. It contains no migration and makes no claim that staging authorization checks passed.
