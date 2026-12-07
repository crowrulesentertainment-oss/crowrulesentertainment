# Phase 2.7 — Staging verification harness

## Purpose

This phase adds a safe, repeatable preflight for reviewing the Back Deck Live RLS surface before authenticated role tests begin. It is deliberately non-destructive. It does not create fixtures or attempt writes.

## Files

- `supabase/tests/master_admin_back_deck_staging_preflight.sql` — read-only catalog inspection for target-table existence, RLS flags, all policies, potentially broad legacy/public policies, table grants, central helper execute grants, and the Back Deck Live division slug.
- `docs/master-admin-phase-2.7-staging-verification.md` — execution sequence and evidence checklist.

## Required sequence

1. Use a dedicated Supabase staging project. Confirm the project reference is the staging project before opening its SQL Editor.
2. Review the Phase 2.2 registry migration and Phase 2.3 Back Deck Live adapter migration. Apply them to staging only, in order, through the team's normal migration workflow.
3. Run the preflight SQL file in the staging SQL Editor. It contains SELECT-only catalog queries and does not alter schema or data.
4. Save the complete result sets with the staging project identifier and date. Redact emails and user identifiers before attaching evidence to a public pull request.
5. Review all applicable policies table-by-table. Do not treat the highlighted policy query as exhaustive; inspect the complete policy list.
6. Resolve missing tables, missing grants, disabled RLS, unexpected PUBLIC/anon policies, broad legacy policies, missing helper grants, or duplicate/missing division slug before proceeding.
7. Only after preflight review, create disposable Auth fixtures and run the direct authenticated-client tests defined in Phase 2.6. Use each fixture's own session and the publishable/anon key. Never use service-role credentials for RLS tests.
8. Record the exact response and verify before/after row state for every denied write. A zero-row UPDATE/DELETE may be an RLS-filtered result rather than an exception; verify the row did not change.
9. Keep the dashboard/browser UI checks separate from the direct database checks. Both must pass.

## Results record

For each preflight query, record:
- Staging project reference (non-secret), migration versions, and run date.
- Query section number.
- Result: PASS / FAIL / BLOCKED.
- Relevant table, policy, role, and expression.
- Reviewer and notes.

For each authenticated test, additionally record:
- Fixture label and permission assignment.
- Table and operation.
- Authenticated client response/error.
- Before/after row state or count.
- Dashboard control state.
- PASS / FAIL / BLOCKED.

## Important limits

- The SQL script is catalog-only. It does not impersonate a JWT identity, set `auth.uid()`, seed data, or validate RLS allow/deny outcomes.
- A successful preflight is not proof that the role matrix passes.
- PostgreSQL policy combination semantics matter: permissive policies OR together and restrictive policies AND together. A broad existing permissive policy can undermine the intended denial.
- The existing `publish_content` capability is not independently enforced from `manage_content`. Do not assign publish-only users or claim that separation works.
- Never run tests with a service-role key; service-role access bypasses RLS.
- No production migration, production account, production policy edit, deployment, merge, or activation is included in this phase.

## Exit gate

Phase 2.7 preflight is complete only when all six query sections have been reviewed and the results are attached to a staging-only test record. Authenticated role verification remains a separate acceptance gate and must not be marked complete based on catalog output alone.
