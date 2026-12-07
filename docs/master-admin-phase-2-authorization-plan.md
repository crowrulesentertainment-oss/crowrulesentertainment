# Master Administration — Phase 2.1 Authorization Architecture

Status: design baseline for review. No production schema, policies, data, or credentials changed.

## Objective

Make `/admin.html` the company-wide control plane while allowing authorized administrators to perform real actions inside each division. Preserve each division's existing Supabase tables, application workflows, and row-level security (RLS).

## Verified current foundation

Read-only inspection of the connected Supabase project confirmed:

- `public.cr_admins` contains `user_id`, `role`, `is_active`, `created_at`, and `updated_at`.
- `public.corporate_divisions` is the division registry. It contains identifiers, names, status, public URL, launch target, progress, readiness, milestones, blockers, and team needs.
- The `corporate_divisions` management policy currently delegates to `recruitment_admin_access_check()`.
- That helper delegates to the private `cr_platform_is_admin_lookup()` function. The current global check accepts trusted JWT `app_metadata.role` values `admin`, `owner`, or `super_admin`, or qualifying active records in `members`, `hub_admins`, and active `cr_admins`. This is a company-level gate, not a per-division capability matrix.
- `public.admin_audit_log` has actor, action, entity, summary, before/after data, and timestamp fields, but its current browser-facing policy denies direct access to anon and authenticated clients.
- Existing applications retain their own role tables and policies. Examples include `back_deck_admins`; other divisions have their own authorization logic.
- Existing corporate administration already edits division readiness and roadmap records.

These findings mean the master console must not assume that one global role automatically grants access to every division's private tables.

## Authorization implication

The existing global helper already uses trusted `app_metadata` and database-backed records rather than user-editable `user_metadata`. Preserve that behavior. Do not add division-manager/editor roles to the global super-admin helper: implement those as separately scoped assignments checked by each division's policies or trusted action endpoints. Company-level access and division-level capabilities must remain separate checks.

## Proposed role model

| Role | Intended scope |
|---|---|
| Company Owner / Super Admin | All divisions and company-wide settings; highest-risk actions require confirmation |
| Executive Administrator | Company-wide oversight and explicitly granted operational actions |
| Division Administrator | Full administration within assigned division(s) |
| Division Manager | Operational management within assigned division(s), excluding security/ownership changes |
| Editor / Producer | Assigned content and production workflows only |
| Read Only / Auditor | View authorized records and reports; no mutations |

The Company Owner role is not to be inferred from a display name, email address, or user-editable metadata. Authorization must use trusted database records and server-enforced checks.

## Permission dimensions

Permissions should be granular and scoped by division:

- `view_dashboard`
- `view_reports`
- `manage_content`
- `publish_content`
- `manage_production`
- `manage_people`
- `manage_schedule`
- `manage_settings`
- `manage_access`
- `manage_finance`

Sensitive capabilities such as `manage_access`, `manage_finance`, and company-wide settings must be explicitly granted, not inherited from a generic manager role.

## Administrative action flow

1. Authenticate the user through Supabase Auth.
2. Resolve the active central administrator record.
3. Resolve the user's assigned division scope and capability.
4. Let the division's server/database policy independently authorize the requested action.
5. Execute the action through the division's existing approved workflow.
6. Write an audit event through a trusted, narrowly scoped database function or server-side path.
7. Return a clear success/failure result; never report success before the underlying operation confirms it.

The master UI is an orchestration layer, not a security boundary. Hiding a button or checking a JavaScript role is not authorization.

## Audit requirements

Every privileged mutation should record:

- Actor user ID
- Division slug / division ID
- Action and entity type
- Entity ID where applicable
- Timestamp
- Safe summary
- Before/after snapshots where appropriate
- Result and correlation/request ID

Do not expose direct write access to the existing `admin_audit_log` from a public browser. Its current deny policy is a deliberate security boundary to preserve until a reviewed trusted audit-write path is implemented.

## Integration strategy

1. Keep `corporate_divisions` as the source of truth for the company division directory and readiness.
2. Keep each division's existing admin application as the initial action executor.
3. Add a master permission registry only after reviewing the current role helpers, table policies, and division-specific role schemas.
4. Build adapters per division; each adapter must declare supported actions and required capability.
5. Add a central audit reader only after confirming its read policy and permitted data fields.
6. Test positive and negative access for every role before enabling any new mutation.

## Division integration inventory

The first adapters should be implemented against existing verified consoles:

- Corporate Administration — recruitment, team, division registry, company roadmap.
- CrowRules Podcasting — creator, episode, listener, and platform administration.
- Tacoma Nights — production, episodes, scripts, segments, crew, and uploads.
- Back Deck Live — show, guest, crew, and production planning.
- Other linked workspaces — integrate only after verifying their current console, data project, and access model.

A workspace without a verified admin console must be labeled as planned or unavailable. Do not invent routes or represent a public site as an admin console.

## Acceptance tests

- A company owner can access only the capabilities explicitly granted to that account.
- A division administrator cannot read or mutate another division's private records.
- A manager cannot grant roles, alter security settings, or perform finance actions unless explicitly authorized.
- A read-only user cannot mutate data through either the UI or direct API calls.
- An inactive central administrator is denied access.
- Cross-origin workspaces do not assume shared browser storage or Supabase sessions.
- Failed writes create no false success message.
- Audit writes are server/database mediated and cannot be forged by changing client-side values.
- Existing division workflows and RLS policies continue to pass regression tests.

## Rollout boundary

This document is a design baseline only. Do not alter production roles, grants, RLS policies, or database schema as part of this phase. Implement and test the permission registry and audit pathway on a separately reviewed migration/branch before any production activation.
