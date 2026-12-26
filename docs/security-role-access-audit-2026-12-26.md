# CrowRules Role & Division Access Audit

**Audit date:** 2026-12-26  
**Status:** Read-only production review completed; remediation and authenticated testing not yet authorized or performed.  
**Scope:** Tacoma Nights, CrowRules TV, CrowRules Podcasting and the shared CrowRules Supabase authorization layer.  
**Safety boundary:** No production roles, memberships, credentials, RLS policies, grants, tables, or member records were changed. Queries used for this review were read-only and results were summarized without exposing account identifiers.

## Executive findings

1. **Company-wide and division-specific authorization are separate systems.** The shared CrowRules helper `private.cr_platform_is_admin_lookup()` grants broad company-level access based on trusted `app_metadata.role` values (`admin`, `owner`, `super_admin`) or qualifying active records in `members`, `hub_admins`, and `cr_admins`. It does not use `crp_admins` or division assignment records.
2. **CrowRules TV's current `crtv_*` database is consistently RLS-protected.** The live project had 84 `crtv_*` tables and all 84 had RLS enabled. The policy inventory contained 187 policies; 85 explicitly checked trusted `network_admin` / `network_owner` claims. No unrestricted authenticated write policy was found in the inspected `crtv_*` policies.
3. **A legacy TV authorization mismatch remains.** Older shared tables such as `tv_channels`, `tv_events`, and `tv_network_settings` use the generic company-admin helper. That helper does not recognize `network_admin` or `network_owner`. The current CrowRules TV admin UI accepts those two network roles, so older data paths may reject a valid TV network administrator.
4. **Tacoma Nights has a moderator identity mismatch.** Mission Control page access is calculated from `tn_mc_user_roles` / `tn_mc_role_pages`, while `public.is_moderator()` checks `member_profiles.role` for `moderator` or `admin`. A Mission Control Community Moderator assignment alone does not satisfy the database helper. There are currently zero Community Moderator assignments and zero moderator member-profile roles.
5. **Division-level registries exist but are not interchangeable.** The live shared project showed one active `cr_admins` row, one `hub_admins` row, one `back_deck_admins` row, one `memorial_admins` row, zero `crp_admins` rows, and zero `podcast_sponsorship_admins` rows. These are registry counts only, not a review of individual identities.
6. **The central division-access manager remains a design/staging feature.** Existing corporate planning documents explicitly say that central assignments do not grant access inside division applications until a matching division RLS adapter and native UI integration are deployed and tested. Do not treat a central assignment as effective access today.

## Current authorization map

### Company-wide CrowRules administration

The generic helper recognizes trusted JWT `app_metadata.role` values `admin`, `owner`, and `super_admin`, plus qualifying active database records in `members`, `hub_admins`, and `cr_admins`.

- This is a **company-wide** gate, not a division capability check.
- The helper is used by numerous shared tables, including Podcasting administration, company administration, Memorials-related shared records, and legacy TV tables.
- `crp_admins` has no assignments in the reviewed snapshot and no RLS policy was found referencing it.
- Do not add `network_owner`, `network_admin`, or future division roles to this global helper merely to fix a division-specific mismatch. Use a scoped adapter instead.

### Tacoma Nights

- Main Administrator: `tn_is_site_admin()` checks the `tn_site_admins` registry. The main administrator bypasses Mission Control page-level permissions.
- Staff: `tn_is_staff()` accepts the site administrator or a user with at least one view permission in `tn_mc_role_pages`.
- Page access: `tn_mc_has_page_access(page, action)` checks the user's Mission Control role assignments and the corresponding page/action flag. Site administrators pass all page checks.
- Role management: RLS on `tn_mc_roles`, `tn_mc_user_roles`, and `tn_mc_role_pages` restricts management to site administrators.
- Current assignments: Executive Producer 1, Producer 2, Member 1; Community Moderator 0; Contributor 0; Editor 0; Host 0.
- Current configured Community Moderator page scope: Community, Overview, Submissions.
- `is_moderator()` does not read Mission Control role assignments; it reads `member_profiles.role`. It is also used by a broad set of policies beyond community moderation, including Academy courses, lessons, certificates, leadership applications/positions, mentor records, community posts/comments/events/polls/reports, awards/judging data, member badges/points, profile visibility, and event-import review. Simply changing this helper to recognize the Mission Control Community Moderator role would grant that role substantially more access than its three configured Mission Control pages imply. Treat this as a high-priority scope mismatch: split the broad helper into purpose-specific capabilities or create narrowly scoped moderation helpers before assigning moderators. Current moderator assignments remain zero.
- Production profile roles are constrained to `pending`, `crew`, `producer`, `admin`, or `suspended`. The contributor-profile update policy permits users with the Mission Control Contributors update permission to update profiles but prevents non-site-admins from setting `role='admin'`. The Executive Producer role currently has Contributors update permission; Producer is view-only for that page. Preserve and explicitly test this delegated producer-management boundary.
- A historical migration added a main-admin-only policy across RLS-enabled `tn_*` / `tacoma_nights_*` tables. The live helper currently points `tn_is_admin()` to the site-admin check. Do not broaden this to division roles.

### CrowRules TV

- The admin application accepts only trusted `app_metadata.role` values `network_admin` and `network_owner`; it rejects other role claims.
- Current `crtv_*` RLS policies generally use those same two trusted claims for network-wide TV administration.
- Both roles are treated equivalently by the inspected `crtv_*` RLS policies. A distinction between owner-level security/role management and day-to-day network administration is not consistently enforced in the database and must not be assumed.
- Viewer data and member features generally use user-owned row checks; TV subscription reads are filtered by `site_key='tv'`.
- The legacy `tv_*` tables use the company-wide helper instead of the TV network-role check. Audit and migrate those legacy data paths only after confirming whether they remain in use.

### CrowRules Podcasting and shared services

- Podcasting's shared tables use the generic company-wide admin helper for many privileged actions. This means access is inherited from the company administrator registry, not a distinct Podcasting division-admin assignment.
- `crp_admins` is currently empty and is not referenced by the inspected RLS policies. It is not currently an effective division-admin control.
- The existing `cr_admins` and `hub_admins` records participate in company-wide checks. Keep their scope explicit and do not treat them as ordinary division administrators.
- Creator, host, listener, and other member-role rows are not themselves company administrator grants.

### Other scoped registries in the shared project

- Back Deck Live RLS policies use `back_deck_admins` for the listed native admin tables. This is a division-scoped allow-list and should remain separate from the company-wide helper.
- Memorials policies use `memorial_admins` with role checks for memorial administration.
- Podcast sponsorship workflows use `podcast_sponsorship_admins`; no assignments were present in the reviewed snapshot.
- These registries must not be collapsed into one universal administrator flag.

## Role permission baseline

The following is the recommended permission baseline for future testing and implementation. It describes intended boundaries; it does **not** create access or replace the current database policies.

| Role | Intended scope | Allowed capabilities | Must not be able to do |
|---|---|---|---|
| Company Owner / Super Admin | Company-wide | Company settings, global administrator governance, oversight across divisions, explicitly approved high-risk actions | Be impersonated through user-editable metadata; bypass audit requirements |
| Main Administrator (division) | One division's full admin surface | Division settings, access management, publishing, people, operations and reports within that division | Gain unrelated division access unless separately assigned |
| Division Administrator | Assigned division(s) only | Full approved operational control within each assigned division | Change company-wide security, other divisions, or ownership unless separately granted |
| Division Manager / Executive Producer | Assigned operational areas | Manage assigned content, schedules, contributors and production workflows as mapped by the division | Grant administrator/owner roles, alter RLS/security, or administer unrelated divisions |
| Producer / Editor | Assigned pages or projects | Create/update assigned content and production items | Manage user roles, global settings, private member data, or unrelated projects |
| Moderator | Community/moderation scope only | Review reports/submissions, moderate permitted community content, apply limited moderation actions | Publish sitewide content, change memberships/roles, access private operational records without explicit permission |
| Regular Member / Listener / Viewer | Own account plus public/eligible content | Manage own profile/preferences/favorites/history; submit permitted content; read public or entitled content | Read other members' private records, access admin consoles, change own role/status/tier, or administer content |
| Read-only Auditor | Explicitly assigned division and records | Read approved dashboards, reports and audit summaries | Insert, update, delete, publish, manage access, or view unrelated private data |

### Important existing-role interpretation

- Tacoma Nights' **Executive Producer** is currently a delegated Mission Control role, not the company owner or site Main Administrator.
- Tacoma Nights' **Producer** is currently narrower than Executive Producer.
- CrowRules TV's **network_admin** and **network_owner** currently have the same effective access in the inspected TV RLS policies. Separate owner-only powers are a future design requirement, not a verified current property.
- A regular membership role such as Creator, Host, Listener, or Guest must never be interpreted as an administrative role.

## Required remediation before authenticated role testing

1. Tacoma Nights remediation is prepared as a separate additive migration at `tacomanights/supabase/migrations/20261226190000_tn_mission_control_community_moderator_scope.sql`. It grants only the existing Community and Submissions page permissions to matching RLS paths and the event-submission review RPC. It deliberately leaves the broad legacy `is_moderator()` helper unchanged. The migration is committed but NOT applied; isolated testing and review are required before deployment.
2. Inventory every legacy `tv_*` table and RPC still used by CrowRules TV. Decide whether it should use TV network roles or remain company-admin-only. Do not broaden the generic company helper.
3. Decide whether CrowRules TV needs separate owner-only capabilities. If yes, add explicit owner-only checks to the relevant sensitive actions rather than assuming the current shared role policy distinguishes them.
4. Decide whether Podcasting needs a true division-admin model. If yes, implement a Podcasting-specific RLS adapter that checks a scoped assignment; do not use the unused `crp_admins` table without first reviewing its schema, grants, and intended lifecycle.
5. Split Tacoma Nights' broad `is_moderator()` authorization into least-privilege helpers for community moderation, Academy administration, awards, and event review. Do not map one Mission Control Community Moderator role to the existing broad helper until the policy scope is narrowed.
6. Review the existing Back Deck Live and Memorials registries against the central division-access architecture. Existing native access must remain intact.
7. Verify every role's effective access across all permissive RLS policies. A second permissive policy can grant access even when one policy appears restrictive.
8. Only after remediation is staged, create isolated non-production accounts and run positive and negative authenticated tests.

## Authenticated test matrix

Use separate test identities only in a non-production environment. Never change the user's regular administrator or member account to simulate another role.

| Test identity | Positive checks | Negative checks |
|---|---|---|
| Company Owner / Super Admin | Company-wide controls and approved global oversight | No user-metadata spoofing; audit trail required |
| Division Main Administrator | Full access within assigned division | No unrelated division access |
| Division Administrator | Assigned division operations and reports | No global security, ownership or other-division access |
| Division Manager / Executive Producer | Only mapped pages and operations | Cannot grant admin/owner or alter RLS |
| Producer / Editor | Assigned content/project actions | Cannot manage people or roles outside explicit scope |
| Moderator | Community/submission moderation only | Cannot administer memberships, settings or unrelated private records |
| Regular Member | Own profile, preferences and eligible content | Cannot read/update another member or any admin-only record |
| Read-only Auditor | Assigned reports and permitted audit views | All writes rejected at the database layer |

## Completion boundary

A separate Tacoma Nights additive migration has been committed for review but has not been applied. This audit documents observed production behavior and a recommended permission baseline. It does not certify authenticated sign-in behavior, browser UI gating, or cross-account privacy; those require isolated test identities and end-to-end tests. No production migration, policy change, role assignment, or test-account creation is included in this audit.
