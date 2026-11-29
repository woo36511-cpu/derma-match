begin;

create table public.usage_funnel_events (
  event text not null check (event in ('visit', 'survey_start', 'survey_result')),
  event_id uuid not null,
  recorded_at timestamptz not null default now(),
  primary key (event, event_id)
);

alter table public.usage_funnel_events enable row level security;
revoke all on public.usage_funnel_events from public, anon, authenticated;
grant insert (event, event_id) on public.usage_funnel_events to anon, authenticated;
grant select on public.usage_funnel_events to service_role;
create policy usage_funnel_submit on public.usage_funnel_events
  for insert to anon, authenticated with check (true);

create view public.usage_funnel_daily with (security_invoker = true) as
select (recorded_at at time zone 'Asia/Seoul')::date as day,
       count(*) filter (where event = 'visit') as visits,
       count(*) filter (where event = 'survey_start') as surveys_started,
       count(*) filter (where event = 'survey_result') as results_reached
from public.usage_funnel_events
group by 1;

revoke all on public.usage_funnel_daily from public, anon, authenticated;
grant select on public.usage_funnel_daily to service_role;

commit;
