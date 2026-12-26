-- Persist each automatically generated monthly report's aggregate metrics into
-- the historical snapshot series used by executive trend charts.
create or replace function public.cr_growth_record_monthly_snapshot()
returns trigger language plpgsql security definer set search_path=pg_catalog,public,private as $$
declare v_start date; v_end date;
begin
 v_start:=make_date(new.year,new.month,1);
 v_end:=(v_start+interval '1 month - 1 day')::date;
 insert into public.cr_growth_metric_snapshots(period_start,period_end,division,metric_key,metric_value,unit,source,metadata)
 select v_start,v_end,d.key,m.key,(m.value#>>'{}')::numeric,
 case when m.key='page_views' then 'views' when m.key='sessions' then 'sessions' else 'count' end,
 'scheduled_monthly_report',jsonb_build_object('year',new.year,'month',new.month)
 from jsonb_each(new.metrics_snapshot) d cross join lateral jsonb_each(d.value) m
 where d.key in ('company','tacoma_nights','back_deck_live','podcasting') and jsonb_typeof(m.value)='number'
 on conflict(period_start,period_end,division,metric_key) do update set metric_value=excluded.metric_value,source=excluded.source,metadata=excluded.metadata;
 return new;
end $$;
revoke all on function public.cr_growth_record_monthly_snapshot() from public,anon,authenticated;
drop trigger if exists cr_growth_monthly_snapshot_after_insert on public.cr_growth_monthly_reports;
create trigger cr_growth_monthly_snapshot_after_insert after insert on public.cr_growth_monthly_reports
for each row execute function public.cr_growth_record_monthly_snapshot();