# Phase 2.2 — Central Administrator & Division Access Manager

Status: implementation staged for review. The migration is not applied to the connected production Supabase project.

## Delivered in this branch

- A new corporate administration tab: **Administrator access**.
- Account lookup by email through a guarded RPC. The UI does not query `auth.users` directly.
- Division selection from the existing `corporate_divisions` registry.
- Explicit roles: `division_admin`, `division_manager`, `editor_producer`, and `read_only_auditor`.
- Explicit, per-assignment capability flags.
- Assignment activation/deactivation and edit flow.
- Protected RPCs for listing and updating assignments.
- Audit insertion into the existing `admin_audit_log` from the trusted database function.
- A shared `cr_user_has_division_permission(slug, capability)` helper for future division RLS adapters.

## Important rollout boundary

The assignment registry does **not yet grant access inside existing division applications**. Each division has its own tables and RLS policies. Those policies must be reviewed and updated separately to call `cr_user_has_division_permission` for the appropriate division slug and capability.

Until those adapters are implemented and tested, the new UI is a central assignment registry and audit trail only. Existing division access remains governed by its current admin tables and policies. Do not describe a saved assignment as effective operational access until the corresponding division adapter is deployed.

The migration file is:

`supabase/migrations/20261207120000_master_admin_division_access_registry.sql`

It is committed to this feature branch for review only. No schema, data, function, grant, or RLS policy was changed in the live Supabase project by this work.

## Security design

- Existing `cr_admins` self-read policy is unchanged.
- Assignment table has RLS enabled and no direct browser table privileges.
- All registry access goes through SECURITY DEFINER functions with pinned search paths.
- RPCs require an authenticated caller who passes the existing trusted global administrator lookup.
- Account search requires at least three characters and returns at most 25 matching email/user-ID records.
- The assignment write RPC validates the role, division, permission names, boolean values, and role capability ceiling.
- Sensitive capabilities (`manage_access`, `manage_settings`, `manage_finance`) are limited to the division-admin role. Finance remains an explicitly assigned flag and does not imply that a finance workflow currently exists.
- The audit log remains inaccessible to direct browser writes. The database function records the actor and before/after assignment snapshots.

## Manual verification after migration review

1. Sign in with a trusted company administrator account.
2. Open Corporate Administration → Administrator access.
3. Search for an existing authenticated test account using at least three email characters.
4. Confirm the result contains only the email and user ID needed for selection.
5. Assign the test account to a test division with read-only permissions and save.
6. Confirm the assignment appears in the directory and a matching audit record is written.
7. Edit the assignment, grant only role-allowed capabilities, and save again.
8. Confirm role changes clear or reject disallowed capabilities.
9. Deactivate the assignment and confirm the inactive state persists.
10. Attempt each RPC as an ordinary authenticated user and as anon; both must be denied.
11. Attempt direct SELECT/INSERT/UPDATE/DELETE against the assignment table as authenticated; all must be denied.
12. Confirm no existing division's access changes before its dedicated RLS adapter is deployed.

## Next milestone — Phase 2.3

Build and test the first division-specific RLS adapter. Start with a single low-risk, well-understood division, map each permission to concrete tables/actions, and preserve existing owner/admin access. Do not roll out a company-wide blanket policy.
