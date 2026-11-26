create or replace function public.admin_lead_metrics()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select
      (now() at time zone 'America/Bogota')::date as today,
      now() - interval '7 days' as week_start,
      now() - interval '30 days' as month_start
  ),
  days as (
    select bounds.today - day_offset as day
    from bounds cross join generate_series(0, 29) as day_offset
  ),
  daily_counts as (
    select (leads.timestamp at time zone 'America/Bogota')::date as day,
           count(*) as lead_count
    from public.leads cross join bounds
    where not leads.es_prueba
      and leads.timestamp >= ((bounds.today - 29)::timestamp at time zone 'America/Bogota')
      and leads.timestamp <= now()
    group by 1
  )
  select jsonb_build_object(
    'total', (select count(*) from public.leads where not es_prueba),
    'thisWeek', (select count(*) from public.leads, bounds where not es_prueba and leads.timestamp >= bounds.week_start),
    'thisMonth', (select count(*) from public.leads, bounds where not es_prueba and leads.timestamp >= bounds.month_start),
    'daily', (
      select jsonb_agg(jsonb_build_object('date', days.day, 'count', coalesce(daily_counts.lead_count, 0)) order by days.day)
      from days left join daily_counts using (day)
    )
  );
$$;

revoke all on function public.admin_lead_metrics() from public, anon, authenticated;
grant execute on function public.admin_lead_metrics() to service_role;
