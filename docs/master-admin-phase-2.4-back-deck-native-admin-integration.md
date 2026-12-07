# Phase 2.4 — Back Deck Live native admin integration

## Implemented on `master-admin-control-room`

- Preserves the existing `back_deck_admins` allow-list as the legacy full-access path.
- Adds a central authorization fallback through `public.cr_user_has_division_permission` for division slug `back-deck-live`.
- Requires `view_dashboard` before a centrally assigned user can enter the dashboard.
- Displays the resolved access path and centrally granted capability names in the dashboard.
- Hides the main homepage video manager and episode form unless `manage_content` is granted.
- Hides the crew form unless `manage_people` is granted.
- Adds client-side guards to episode, crew, submission, and main-video write handlers. Existing RLS remains the authoritative security boundary.
- Read-only users still see the data sections allowed by the Phase 2.3 SELECT policies. The row-action affordances remain visible in the current markup, but attempted writes are blocked by the handler and must also be rejected by RLS.

## Capability mapping

| Area | Required capability |
| --- | --- |
| Enter dashboard and read sections | `view_dashboard` |
| Episodes | `manage_content` |
| Homepage main video | `manage_content` |
| Community submissions and status updates | `manage_content` |
| Crew directory | `view_dashboard` |
| Create/edit/delete crew profiles | `manage_people` |

## Important limits

- The division slug must match the `corporate_divisions.slug` value exactly: `back-deck-live`.
- The central registry migration and Phase 2.3 adapter migration must be reviewed and applied before central assignments can work in the live database. Neither migration is applied by this change.
- The legacy `back_deck_admins` path remains full access for compatibility.
- `publish_content` is retrieved and displayed as a capability, but publishing is not independently enforced from `manage_content` in this dashboard. The current RLS adapter is row-based and permits content managers to update the episode publication field. A dedicated RPC or column-level policy design is needed before claiming publish-only separation.
- Client-side gating is usability, not security. Database RLS must deny unauthorized writes.

## Verification matrix

| Account type | Expected result |
| --- | --- |
| Existing `back_deck_admins` row | Full legacy dashboard access |
| Central `view_dashboard` only | Dashboard access; no episode, crew, or video editing |
| `view_dashboard` + `manage_content` | Episode, submission, and homepage video controls |
| `view_dashboard` + `manage_people` | Crew editing controls |
| Inactive assignment | Denied by central permission helper |
| Assignment to another division only | Denied for Back Deck Live |
| No assignment | Denied before dashboard reveal |

## Rollout boundary

No database migration is applied and no production site is activated by this phase. PR #20 (the master-admin foundation and Phase 2.2/2.3 preparation) was already merged before this Phase 2.4 follow-up. This native integration remains a separate review change. Validate against a staging project after the Phase 2.2 and 2.3 migrations have been separately reviewed and applied there.

## Phase 2.5 hardening follow-up

- Episode Edit/Delete row actions are now omitted unless `manage_content` is granted.
- Crew Edit/Delete row actions are now omitted unless `manage_people` is granted.
- Submission status selectors are disabled and submission Delete actions are omitted unless `manage_content` is granted.
- Episode and crew reset/cancel handlers are guarded by their corresponding capability.
- Existing event-handler guards remain in place as defense in depth.

### Verification status

Source-level review confirms that the dashboard checks the central `view_dashboard` permission before `startDashboard`, and that episode, crew, submission, and main-video writes have client-side capability guards. This is not a substitute for browser and database integration tests. No authenticated staging identities or staging database were used in this pass; therefore no live RLS allow/deny outcomes are claimed. The role matrix above remains the required staging acceptance test.
