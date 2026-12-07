# Phase 2.3 — First Division Permission Integration: Back Deck Live

Status: staged for review on `master-admin-control-room`. Neither the prerequisite registry migration nor this adapter has been applied to the connected production Supabase project.

## Why Back Deck Live was selected

The current schema has a distinct `back_deck_admins` membership table and clear RLS policies for:
- broadcast schedule management;
- production episode and task management;
- public reads of published episodes/crew and featured broadcast content;
- restricted tables that explicitly deny API access.

The first adapter is deliberately limited to three operational tables where the intended capabilities map cleanly to existing administrative workflows.

Division registry slug: `back-deck-live`.

## Permission mapping

| Table | Read capability | Write capability |
| --- | --- | --- |
| `back_deck_broadcast_schedule` | `view_dashboard` or `manage_schedule` | `manage_schedule` |
| `back_deck_production_episodes` | `view_dashboard` or `manage_production` | `manage_production` |
| `back_deck_production_tasks` | `view_dashboard` or `manage_production` | `manage_production` |

The adapter adds separate SELECT and ALL policies. PostgreSQL's default permissive policy behavior means these new policies add scoped access without removing the existing `back_deck_admins` policy paths. Existing company-admin read policies remain unchanged.

## Explicitly out of scope

- No changes to `back_deck_admins` or its membership data.
- No changes to public published-content read policies.
- No changes to submissions, polls, votes, guest profiles, stories, map locations, spotlights, or challenge tables.
- No new table grants; the adapter relies on existing authenticated grants and RLS.
- No changes to authentication, global administrator checks, or service-role usage.
- No production migration application or production activation.

## Dependency and rollout order

1. Review and apply `20261207120000_master_admin_division_access_registry.sql` in a controlled environment.
2. Verify the registry RPCs and `cr_user_has_division_permission` function.
3. Review and apply `20261207150000_back_deck_live_division_permission_adapter.sql`.
4. Test with dedicated authenticated test accounts and the RLS test matrix below.
5. Only after successful testing, connect Back Deck Live's own admin UI to the central access assignment flow.

The adapter has a preflight guard and aborts if the shared helper or any target table is missing.

## Required RLS verification matrix

Use dedicated test accounts. Assign each account only the stated capability for the Back Deck Live division.

| Test identity | Expected SELECT | Expected write |
| --- | --- | --- |
| No division assignment | Denied by these new policies | Denied by these new policies |
| `view_dashboard` | Allowed on all three target tables | Denied |
| `manage_schedule` | Allowed on schedule | Allowed on schedule only |
| `manage_production` | Allowed on production episodes/tasks | Allowed on production episodes/tasks only |
| Inactive assignment | Denied by these new policies | Denied by these new policies |
| Assignment for another division | Denied by these new policies | Denied by these new policies |
| Existing `back_deck_admins` member | Existing access remains | Existing access remains |
| Trusted company administrator | Existing company-admin access remains | No new write permission from the company-admin read policies |

Important: a user's other independent policies may still grant access. In particular, the legacy `back_deck_admins` policy remains intentionally active. Tests must account for all policies on each table, not just the newly added policies.

## Acceptance checks before production

- Confirm helper function and prerequisite registry migration are installed in the test database.
- Confirm all six policies exist with the intended command and expressions.
- Confirm no anon grants were introduced.
- Confirm read-only assignments cannot insert, update, or delete.
- Confirm schedule capability does not authorize production-table writes.
- Confirm production capability does not authorize schedule writes.
- Confirm inactive and wrong-division assignments do not grant access.
- Confirm existing Back Deck admins retain their prior behavior.
- Confirm public published-content reads remain unchanged.
- Review Supabase Security Advisors after the migration is applied in a test environment.

## Known limitation

This phase secures database access for the three mapped workflows. It does not yet expose administrative controls in the Back Deck Live master-admin panel, nor does it guarantee that every Back Deck Live page or API uses only these tables. The remaining division tables require separate inventory and capability mapping before they can be integrated.
