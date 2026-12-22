# Phase 2.9 — Back Deck Live publish permission enforcement

## Scope

This phase introduces a database trigger guard so `publish_content` is checked independently from ordinary content editing for Back Deck Live. It does not change the central assignment registry, does not apply itself, and does not authorize production rollout.

## Proposed migration

`supabase/migrations/20261207200000_back_deck_live_publish_permission_guard.sql`

The migration:
- Fails closed if the central permission helper or required Back Deck tables/episode columns are absent.
- Adds a trigger to `back_deck_episodes`. Inserts marked published or placed in the main player require both `manage_content` and `publish_content`. Updates that change `is_published` or `show_in_main_player` require both permissions. Ordinary edits that do not change publication state remain governed by the existing `manage_content` RLS policy.
- Adds a trigger to `back_deck_main_video`. Any insert/update changes the publicly displayed homepage media and requires both permissions.
- Preserves legacy `back_deck_admins` full-access compatibility.
- Allows trusted server database roles to perform controlled maintenance without an end-user JWT. Service-role credentials must never be present in browser code.

## Important design boundaries

- The trigger is an additional gate, not a replacement for RLS. The existing RLS policy must continue to require `manage_content`.
- This migration does not address broad legacy permissive policies on other tables. Those remain a blocking Phase 2.8 finding and must be inventoried and tested in staging.
- The main-video table has no separate draft/published field in the reviewed dashboard code. Saving it changes the public homepage media, so every insert/update is treated as a publish action.
- The guard compares episode publication-state fields only. Confirm these fields have the intended business semantics in staging before applying.
- Trusted database roles can bypass the trigger. This is intentional for migrations and trusted backend maintenance, but any service-role usage must remain server-only and audited.
- The function is not directly executable by browser roles. Trigger execution invokes it as part of the protected table operation.

## Required staging verification

Use individual disposable Auth users and the authenticated publishable-key client. Never use service-role credentials for negative RLS tests.

| Fixture | Episode draft insert/edit | Publish/unpublish episode | Change main-player placement | Save homepage main video |
|---|---|---|---|---|
| Legacy Back Deck admin | Allow | Allow | Allow | Allow |
| Content manager with manage_content only | Allow | Deny | Deny | Deny |
| Publisher with manage_content + publish_content | Allow | Allow | Allow | Allow |
| Read-only auditor | Deny via RLS | Deny | Deny | Deny |
| People manager only | Deny via RLS | Deny | Deny | Deny |
| Inactive/wrong-division/unassigned | Deny | Deny | Deny | Deny |

For each denial, record the API response and verify the row is unchanged. Verify allowed content edits that do not alter publication-state fields still work for content managers. Test inserts, updates, and upserts, including conflict updates on `setting_key='main'`.

Also verify:
1. The trigger function owner, search path, and ACLs.
2. RLS remains enabled and all applicable policies have been reviewed.
3. No browser bundle or GitHub Pages file contains a service-role key.
4. The legacy admin path remains functional.
5. Direct execution of the trigger function is denied to authenticated and anon roles.

## Known blockers not solved here

- The source definition and trust model for `private.cr_platform_is_admin_lookup()` still need review.
- Existing permissive legacy policies may grant broader table access than intended.
- Audit-log append-only guarantees remain unverified.
- Other divisions still need their own authorization adapters and tests.

## Release gate

This is a proposed staging migration only. Do not apply to production, merge as a production release, or activate central division permissions until the Phase 2.8 critical/high findings are resolved and all staging tests pass.
