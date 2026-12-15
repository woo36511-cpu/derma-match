-- Isolated regression draft only: not an active production migration.
begin;
alter table public.recheck_product_experiences
  drop constraint recheck_product_experiences_lightweight_check,
  drop constraint recheck_product_experiences_moisturizing_feel_check,
  drop constraint recheck_product_experiences_check1,
  add constraint recheck_product_experiences_lightweight_check check (lightweight in (-1,0,1)),
  add constraint recheck_product_experiences_moisturizing_feel_check check (moisturizing_feel in (-1,0,1)),
  add constraint recheck_product_experiences_check1 check (tightness is null or (category='cleanser' and tightness in (-1,0,1)));
alter table public.product_experience_fit
  add column moisture_covered boolean check (moisture_covered is null or moisture_covered),
  add column light_covered boolean check (light_covered is null or light_covered),
  add column rinse_covered boolean check (rinse_covered is null or rinse_covered);
create view dearsince_private.product_experience_metric_counts with (security_invoker=true) as
select product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,skin_measurement_version,
  case when dryness-oiliness>=3 then 'dry' when oiliness-dryness>=3 then 'oily' else 'balanced' end as band,
  count(distinct user_id) filter(where moisturizing_feel is not null) as m,avg(moisturizing_feel) as ma,
  count(distinct user_id) filter(where lightweight is not null) as l,avg(lightweight) as la,
  count(distinct user_id) filter(where category='cleanser' and tightness is not null) as t,
  avg(-tightness) filter(where category='cleanser') as ta
from public.recheck_product_experiences
where consent_version='product-experience-v2' and catalog_formula_hash is not null
  and catalog_formula_checked_at is not null and volume<>'' and dryness is not null and oiliness is not null
  and skin_measurement_version is not null and purchase_source in ('official_link','coupang')
  and submitted_at>=now()-interval '120 days'
group by 1,2,3,4,5,6,7;
revoke all on dearsince_private.product_experience_metric_counts from public,anon,authenticated,service_role;
create function dearsince_private.experience_metric_state(n bigint, mean numeric) returns text
language sql immutable security invoker set search_path='' as $$
 select case when n is null or n<0 then 'unknown' when n=0 then 'unmeasured'
  when n<20 then 'insufficient' when mean is null or abs(mean)>1 then 'unknown'
  when mean>=0.3 then 'positive' when mean<=-0.3 then 'negative' else 'neutral' end;
$$;
revoke all on function dearsince_private.experience_metric_state(bigint,numeric) from public,anon,authenticated,service_role;
create or replace function dearsince_private.refresh_product_experience_fit() returns void
language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(67201945);
  delete from public.product_experience_fit;
  insert into public.product_experience_fit (product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,measurement_version,skin_band,moisture_signal,light_signal,rinse_signal,refreshed_at,moisture_covered,light_covered,rinse_covered)
  select product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,skin_measurement_version,band,
    (case when m>=20 and ma>=0.3 then 1 when m>=20 and ma<=-0.3 then -1 else 0 end)::smallint,
    (case when l>=20 and la>=0.3 then 1 when l>=20 and la<=-0.3 then -1 else 0 end)::smallint,
    (case when t>=20 and ta>=0.3 then 1 when t>=20 and ta<=-0.3 then -1 else 0 end)::smallint,
    now(),case when m>=20 then true end,case when l>=20 then true end,case when category='cleanser' and t>=20 then true end
  from dearsince_private.product_experience_metric_counts where m>=20 or l>=20 or t>=20;
end;
$$;
revoke all on function dearsince_private.refresh_product_experience_fit() from public,anon,authenticated,service_role;
select dearsince_private.refresh_product_experience_fit();
commit;
