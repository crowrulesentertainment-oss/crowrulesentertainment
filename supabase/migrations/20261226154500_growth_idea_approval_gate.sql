-- Add a separate executive decision gate to the company-wide idea workflow.
alter table public.cr_growth_ideas
 add column if not exists approval_status text not null default 'pending'
 check(approval_status in ('pending','approved','declined','deferred')),
 add column if not exists decision_notes text not null default '' check(length(decision_notes)<=2000),
 add column if not exists reviewed_at timestamptz,
 add column if not exists reviewed_by uuid references auth.users(id);
comment on column public.cr_growth_ideas.approval_status is 'Executive decision gate separate from delivery status.';