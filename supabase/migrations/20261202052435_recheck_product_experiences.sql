begin;

create table public.recheck_product_experiences (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null check (product_id ~ '^[1-9][0-9]{0,9}$|^lookup:[a-z0-9]+:[a-z0-9-]{1,120}$'),
  volume text not null check (volume = '' or volume ~ '^[0-9]{1,5}(\.[0-9]{1,3})?(ml|g)$'),
  category text not null check (category in ('cleanser', 'toner', 'serum', 'moisturizer', 'sunscreen')),
  catalog_formula_checked_at timestamptz check (catalog_formula_checked_at is null or volume <> ''),
  purchase_source text not null check (purchase_source in ('official_link', 'coupang', 'other', 'unsure')),
  lightweight smallint check (lightweight in (-1, 1)),
  moisturizing_feel smallint check (moisturizing_feel in (-1, 1)),
  tightness smallint check (tightness is null or (category = 'cleanser' and tightness in (-1, 1))),
  dryness smallint check (dryness between 0 and 10),
  oiliness smallint check (oiliness between 0 and 10),
  skin_measurement_version text check (skin_measurement_version in ('survey-8-axis-v1', 'observed-skin-axes-v2', 'adaptive-skin-axes-v3')),
  consent_version text not null check (consent_version = 'product-experience-v1'),
  submitted_at timestamptz not null default now(),
  primary key (user_id, product_id, volume),
  check (lightweight is not null or moisturizing_feel is not null or tightness is not null),
  check ((skin_measurement_version is not null) = (dryness is not null or oiliness is not null))
);

alter table public.recheck_product_experiences enable row level security;
revoke all on public.recheck_product_experiences from public, anon, authenticated;
grant select, delete on public.recheck_product_experiences to authenticated;
grant insert (user_id, product_id, volume, category, catalog_formula_checked_at, purchase_source, lightweight, moisturizing_feel,
             tightness, dryness, oiliness, skin_measurement_version, consent_version),
      update (category, catalog_formula_checked_at, purchase_source, lightweight, moisturizing_feel, tightness, dryness, oiliness,
              skin_measurement_version, consent_version)
  on public.recheck_product_experiences to authenticated;
grant select on public.recheck_product_experiences to service_role;

create policy recheck_product_experiences_account on public.recheck_product_experiences
  for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true')
  with check (user_id = (select auth.uid()) and (select auth.jwt()->>'is_anonymous') is distinct from 'true');

create function public.save_product_experiences(
  p_user_id uuid,
  p_responses jsonb,
  p_dryness smallint,
  p_oiliness smallint,
  p_skin_measurement_version text,
  p_consent_version text
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_user_id is null or p_user_id is distinct from auth.uid() or auth.jwt()->>'is_anonymous' = 'true' then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_responses) is distinct from 'array' then
    raise exception 'invalid_product_experience_batch' using errcode = '22023';
  end if;
  if jsonb_array_length(p_responses) not between 1 and 50 then
    raise exception 'invalid_product_experience_batch' using errcode = '22023';
  end if;

  insert into public.recheck_product_experiences
    (user_id, product_id, volume, category, catalog_formula_checked_at, purchase_source, lightweight, moisturizing_feel,
     tightness, dryness, oiliness, skin_measurement_version, consent_version)
  select p_user_id, product_id, coalesce(volume, ''), category, catalog_formula_checked_at, purchase_source, lightweight, moisturizing_feel,
         tightness, p_dryness, p_oiliness, p_skin_measurement_version, p_consent_version
  from jsonb_to_recordset(p_responses) as response(
    product_id text, volume text, category text, catalog_formula_checked_at timestamptz, purchase_source text,
    lightweight smallint, moisturizing_feel smallint, tightness smallint
  )
  on conflict (user_id, product_id, volume) do update
  set category = excluded.category, catalog_formula_checked_at = excluded.catalog_formula_checked_at,
      purchase_source = excluded.purchase_source, lightweight = excluded.lightweight,
      moisturizing_feel = excluded.moisturizing_feel, tightness = excluded.tightness,
      dryness = excluded.dryness, oiliness = excluded.oiliness,
      skin_measurement_version = excluded.skin_measurement_version, consent_version = excluded.consent_version;
end;
$$;

create function public.withdraw_product_experiences(p_user_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_user_id is null or p_user_id is distinct from auth.uid() or auth.jwt()->>'is_anonymous' = 'true' then
    raise exception 'account_required' using errcode = '42501';
  end if;
  delete from public.recheck_product_experiences where user_id = p_user_id;
  if to_regclass('public.aestura_experience_pilot') is not null then
    delete from public.aestura_experience_pilot where user_id = p_user_id;
  end if;
end;
$$;

revoke execute on function public.save_product_experiences(uuid, jsonb, smallint, smallint, text, text),
  public.withdraw_product_experiences(uuid) from public, anon, authenticated;
grant execute on function public.save_product_experiences(uuid, jsonb, smallint, smallint, text, text),
  public.withdraw_product_experiences(uuid) to authenticated;

-- Catalog evidence dates identify the reference shown in the app. Purchases never verify the shipped formula.
create view public.recheck_product_experience_summary with (security_invoker = true) as
select product_id, nullif(volume, '') as volume, category, catalog_formula_checked_at,
  null::text as verified_formula_version, purchase_source,
  grouping(skin_measurement_version) = 0 as profile_breakdown, skin_measurement_version, dryness, oiliness,
  min((submitted_at at time zone 'Asia/Seoul')::date) as first_submitted_on,
  max((submitted_at at time zone 'Asia/Seoul')::date) as last_submitted_on,
  count(*) as respondent_accounts,
  count(*) filter (where lightweight = 1) as lightweight_positive,
  count(*) filter (where lightweight = -1) as lightweight_negative,
  count(*) filter (where moisturizing_feel = 1) as moisturizing_feel_positive,
  count(*) filter (where moisturizing_feel = -1) as moisturizing_feel_negative,
  count(*) filter (where tightness = 1) as felt_tightness,
  count(*) filter (where tightness = -1) as no_tightness
from public.recheck_product_experiences
group by product_id, volume, category, catalog_formula_checked_at, purchase_source,
  grouping sets ((), (skin_measurement_version, dryness, oiliness));

revoke all on public.recheck_product_experience_summary from public, anon, authenticated;
grant select on public.recheck_product_experience_summary to service_role;

commit;
