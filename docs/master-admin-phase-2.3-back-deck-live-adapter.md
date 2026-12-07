# Phase 2.3 — Back Deck Live permission adapter

Status: staged for review on `master-admin-control-room`. Neither this adapter nor the prerequisite central assignment registry migration has been applied to production Supabase.

## Verified native admin surface

Inspection of `back-deck-live/admin.html` confirmed the existing native dashboard uses these tables:
- `back_deck_episodes` — episode creation, editing, deletion and publication fields;
- `back_deck_crew` — crew profile management;
- `back_deck_submissions` — submission review, status changes, notes and deletion;
- `back_deck_main_video` — main player configuration.

The native page currently authorizes access by checking membership in `back_deck_admins`. The live database RLS policies likewise use that table for existing admin write access. This phase does not remove or weaken those legacy checks.

## Permission mapping

| Native admin area / table | Read | Write |
| --- | --- | --- |
| Episodes — `back_deck_episodes` | `view_dashboard` or `manage_content` | `manage_content` |
| Crew profiles — `back_deck_crew` | `view_dashboard` or `manage_people` | `manage_people` |
| Submissions — `back_deck_submissions` | `view_dashboard` or `manage_content` | `manage_content` |
| Main player — `back_deck_main_video` | `view_dashboard` or `manage_content` | `manage_content` |

The migration creates separate SELECT and ALL policies on these four verified tables. Existing permissive policies remain in force, including:
- `back_deck_admins` based policies for current admins;
- public SELECT access to published episodes and crew;
- public SELECT access to main video settings;
- the anonymous INSERT policy for validated public submissions.

The adapter does not add table grants or modify existing policies. It does not yet enforce distinct column-level permissions for publishing versus ordinary episode editing; that requires a separate design because RLS controls rows, not individual columns.

## Explicitly out of scope

- No changes to `back_deck_admins` or its membership data.
- No changes to existing public read or public submission policies.
- No changes to other Back Deck tables or storage.
- No changes to global administrator checks, Auth, service-role use, or production data.
- No production migration application or activation.

## Important integration gap

The native `back-deck-live/admin.html` page currently requires a matching row in `back_deck_admins` before showing the dashboard. Therefore, central division assignments alone will NOT yet let a newly assigned user sign in to that page. The next UI integration phase must:
1. accept a verified active central `view_dashboard` assignment as an alternative to legacy admin membership;
2. preserve existing `back_deck_admins` access;
3. gate episode, crew, submissions and player controls according to their corresponding capabilities;
4. handle RLS-denied data gracefully rather than treating a denied section as an application-wide failure;
5. add tests for legacy admins, central read-only users, content managers, people managers, inactive assignments and unrelated division assignments.

## Required RLS verification matrix

Use dedicated authenticated test accounts after both migrations are installed in a test database.

| Test identity | Episodes | Crew | Submissions | Main player |
| --- | --- | --- | --- | --- |
| No assignment | Existing public published rows only | Existing public published rows only | No private read/write | Existing public read only |
| `view_dashboard` | Read | Read | Read | Read |
| `manage_content` | Read/write | No additional access | Read/write | Read/write |
| `manage_people` | No additional access | Read/write | No additional access | No additional access |
| Inactive/wrong-division assignment | No new access | No new access | No new access | No new access |
| Existing `back_deck_admins` member | Existing full access remains | Existing full access remains | Existing full access remains | Existing full access remains |

Remember that policies are permissive by default: any other applicable policy may independently allow access. Test effective access across all policies, not only the new adapter policies.

## Rollout order

1. Review and apply the central assignment registry migration in a test database.
2. Verify its RPCs and `cr_user_has_division_permission(text,text)` helper.
3. Review and apply this Back Deck Live adapter in that test database.
4. Verify all eight policies and run the matrix above.
5. Implement native dashboard sign-in and capability gating in the following phase.
6. Only after successful tests should this be considered for production rollout.
