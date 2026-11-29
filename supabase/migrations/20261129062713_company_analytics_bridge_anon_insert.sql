-- Allow the public-facing company analytics bridge to submit privacy-minimal page-view events.
-- Row-level security remains enabled; the existing analytics_events_insert_anon policy
-- is the row-level gate and allows INSERT only for the anon role.
grant insert on public.analytics_events to anon;
