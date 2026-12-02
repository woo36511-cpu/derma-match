begin;

create table public.aestura_experience_pilot (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  purchase_source text not null check (purchase_source in ('official_link', 'coupang', 'other', 'unsure')),
  lightweight smallint check (lightweight in (-1, 1)),
  moisturizing_feel smallint check (moisturizing_feel in (-1, 1)),
  tightness smallint check (tightness in (-1, 1)),
  dryness smallint check (dryness between 0 and 10),
  oiliness smallint check (oiliness between 0 and 10),
  skin_measurement_version text check (skin_measurement_version in ('survey-8-axis-v1', 'observed-skin-axes-v2', 'adaptive-skin-axes-v3')),
  consent_version text not null check (consent_version = 'aestura-experience-v2'),
  submitted_at timestamptz not null default now(),
  check (lightweight is not null or moisturizing_feel is not null or tightness is not null),
  check ((skin_measurement_version is not null) = (dryness is not null or oiliness is not null))
);

alter table public.aestura_experience_pilot enable row level security;
revoke all on public.aestura_experience_pilot from public, anon, authenticated;
grant select, delete on public.aestura_experience_pilot to authenticated;
grant insert (user_id, purchase_source, lightweight, moisturizing_feel, tightness, dryness, oiliness, skin_measurement_version, consent_version),
      update (purchase_source, lightweight, moisturizing_feel, tightness, dryness, oiliness, skin_measurement_version, consent_version)
  on public.aestura_experience_pilot to authenticated;
grant select on public.aestura_experience_pilot to service_role;

create policy aestura_experience_read on public.aestura_experience_pilot
  for select to authenticated using ((select auth.uid()) = user_id);
create policy aestura_experience_submit on public.aestura_experience_pilot
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy aestura_experience_correct on public.aestura_experience_pilot
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy aestura_experience_withdraw on public.aestura_experience_pilot
  for delete to authenticated using ((select auth.uid()) = user_id);

create function public.save_aestura_experience(
  p_user_id uuid,
  p_purchase_source text,
  p_lightweight smallint,
  p_moisturizing_feel smallint,
  p_tightness smallint,
  p_dryness smallint,
  p_oiliness smallint,
  p_skin_measurement_version text,
  p_consent_version text
) returns void language sql security invoker set search_path = '' as $$
  insert into public.aestura_experience_pilot
    (user_id, purchase_source, lightweight, moisturizing_feel, tightness, dryness, oiliness, skin_measurement_version, consent_version)
  values (p_user_id, p_purchase_source, p_lightweight, p_moisturizing_feel, p_tightness, p_dryness, p_oiliness, p_skin_measurement_version, p_consent_version)
  on conflict (user_id) do update
  set purchase_source = excluded.purchase_source, lightweight = excluded.lightweight,
      moisturizing_feel = excluded.moisturizing_feel,
      tightness = excluded.tightness, dryness = excluded.dryness, oiliness = excluded.oiliness,
      skin_measurement_version = excluded.skin_measurement_version,
      consent_version = excluded.consent_version;
$$;

revoke all on function public.save_aestura_experience(uuid, text, smallint, smallint, smallint, smallint, smallint, text, text)
  from public, anon, authenticated;
grant execute on function public.save_aestura_experience(uuid, text, smallint, smallint, smallint, smallint, smallint, text, text)
  to authenticated;

-- The purchase route is self-reported. No row asserts a verified formula version.
create view public.aestura_experience_pilot_summary
with (security_invoker = true) as
select
  '68370'::text as reference_domestic_sku,
  '150ml'::text as reported_volume,
  null::text as verified_formula_version,
  purchase_source,
  grouping(skin_measurement_version) = 0 as profile_breakdown,
  skin_measurement_version,
  dryness,
  oiliness,
  min((submitted_at at time zone 'Asia/Seoul')::date) as first_submitted_on,
  max((submitted_at at time zone 'Asia/Seoul')::date) as last_submitted_on,
  count(*) as respondent_accounts,
  count(*) filter (where lightweight = 1) as lightweight_positive,
  count(*) filter (where lightweight = -1) as lightweight_negative,
  count(*) filter (where moisturizing_feel = 1) as moisturizing_feel_positive,
  count(*) filter (where moisturizing_feel = -1) as moisturizing_feel_negative,
  count(*) filter (where tightness = 1) as felt_tightness,
  count(*) filter (where tightness = -1) as no_tightness
from public.aestura_experience_pilot
group by purchase_source, grouping sets ((), (skin_measurement_version, dryness, oiliness));

revoke all on public.aestura_experience_pilot_summary from public, anon, authenticated;
grant select on public.aestura_experience_pilot_summary to service_role;

commit;
