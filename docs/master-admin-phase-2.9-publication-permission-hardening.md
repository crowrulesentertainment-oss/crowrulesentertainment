# Phase 2.9 — Back Deck Live publication-permission hardening

## Outcome

**Design complete; implementation is gated on schema/grant inventory.** This phase converts the Phase 2.8 publishing finding into an implementable database-enforced design. It deliberately does not ship a speculative migration: the repository does not contain the source definition of `private.cr_platform_is_admin_lookup()`, and the current tracked migrations do not establish the complete grants and column definitions for the Back Deck Live tables. Those facts must be verified against an isolated staging database before choosing exact GRANT/REVOKE statements.

## Confirmed application behavior

The current `back-deck-live/admin.html` directly writes `is_published` for both:
- `back_deck_episodes` — episode form includes `is_published` and `show_in_main_player`.
- `back_deck_crew` — crew form includes `is_published`.

The current Phase 2.3 RLS adapter authorizes table writes using `manage_content` for episodes and `manage_people` for crew. It does not independently gate either publication flag with `publish_content`. The UI permission check is not a security boundary.

## Target authorization contract

| Operation | Required division permissions |
|---|---|
| Read Back Deck Live admin dashboard data | `view_dashboard` (plus the existing narrowly-scoped public submission intake) |
| Edit episode metadata without changing publication | `manage_content` |
| Publish/unpublish an episode | `manage_content` AND `publish_content` |
| Edit crew profile metadata without changing publication | `manage_people` |
| Publish/unpublish a crew profile | `manage_people` AND `publish_content` |
| Edit main-player configuration | `manage_content` (separate from public episode publication) |
| Review/moderate submissions | `manage_content` |

Legacy Back Deck Live administrators retain their existing behavior only if that legacy allow-list is intentionally retained and verified in staging. Platform administrators retain their documented global override only after the platform-admin lookup is reviewed.

## Database enforcement design

1. **Inventory first.** In staging, capture `information_schema.columns`, table/column grants, table owners, RLS state, every policy, triggers, and all existing write paths for `back_deck_episodes` and `back_deck_crew`. Include policies inherited from PUBLIC and legacy admin checks.
2. **Protect publication columns.** Remove broad direct UPDATE/INSERT privileges that would allow authenticated clients to set `is_published`. Re-grant only the non-publication columns required by the existing editor workflow. Check effective privileges from inherited roles and existing grants; a table-level UPDATE grant cannot be neutralized by merely adding narrower column grants.
3. **Use trusted publication RPCs.** Add narrowly scoped database functions for episode and crew publish/unpublish transitions. Each function must:
   - Require a non-null `auth.uid()`.
   - Verify the target record exists.
   - Require the corresponding content-management permission (`manage_content` for episodes, `manage_people` for crew) AND `publish_content`.
   - Preserve the current record and change only `is_published` (and any explicitly approved publication timestamp).
   - Write an audit event with actor, entity, old/new publication state, and timestamp.
   - Use a fixed safe `search_path`, schema-qualified object references, and minimal execution grants.
4. **Keep privileged code private where practical.** Put implementation helpers in a non-exposed schema. If a PostgREST-callable RPC must live in `public`, expose only the minimum wrapper, revoke EXECUTE from PUBLIC/anon, grant authenticated, and perform authorization checks inside the function. Verify function owner and ACL in staging.
5. **Update the browser workflow.** Remove `is_published` from ordinary episode/crew insert and update payloads. After saving metadata, call the corresponding publication RPC only when the requested publication state differs from the saved state. Display a clear permission error and refresh the record after the RPC. Do not treat a hidden checkbox as enforcement.
6. **Retain safe defaults.** Newly inserted episodes and crew profiles must start unpublished unless the dedicated publication RPC succeeds. Do not silently elevate a content or people manager to publisher.
7. **Test both positive and negative cases.** Use separate authenticated sessions and a publishable key; never use service-role credentials for authorization tests.

## Required test matrix

| Fixture | Metadata edit | Publish/unpublish |
|---|---:|---:|
| Legacy administrator (if retained) | Existing intended behavior | Existing intended behavior |
| Division admin with both relevant permissions | Allow | Allow |
| Content manager with `manage_content`, no `publish_content` | Episode allow | Episode deny |
| People manager with `manage_people`, no `publish_content` | Crew allow | Crew deny |
| Publisher with required management permission and `publish_content` | Allow | Allow |
| Read-only auditor | Deny | Deny |
| Inactive assignment | Deny | Deny |
| Wrong-division assignment | Deny | Deny |
| Unassigned authenticated user | Deny | Deny |

For every denial, verify both the API response and unchanged database state. Test direct REST updates to `is_published` as well as calls to the publication RPC; a successful RPC test alone does not prove that the direct-write bypass is closed.

## Additional blockers carried from Phase 2.8

- Locate and review the actual definition and grants for `private.cr_platform_is_admin_lookup()`. Confirm its source of truth is not user-editable `raw_user_meta_data`, and verify owner, search path, execute privileges, and authenticated non-admin denial.
- Inspect the complete policy set for all four Back Deck Live tables. PostgreSQL permissive policies combine with OR; adding a restrictive-looking policy does not cancel a broad permissive policy.
- Inspect `public.admin_audit_log` RLS, grants, mutation paths, and atomicity with assignment/publication changes.
- Confirm role labels and permission ceilings are clearly described in the admin UI.

## Exit criteria

- Schema/grant/policy inventory reviewed and attached to staging evidence.
- Direct writes to publication fields denied for users without the publication capability.
- RPC allows only the intended permission combinations and records audit events.
- All fixture tests pass, including direct API bypass attempts.
- Database security advisors reviewed; no unresolved critical/high findings.
- UI and database tests recorded separately.

## Safety boundary

This document is a design and test specification only. No migration was applied, no staging or production database was accessed, no data or policies were changed, and no deployment or merge is authorized. Generate the actual migration from the verified staging schema using the normal Supabase migration workflow; do not infer column grants or function ownership from browser code.
