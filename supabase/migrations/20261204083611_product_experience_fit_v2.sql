begin;
alter table public.recheck_product_experiences
  drop constraint recheck_product_experiences_consent_version_check,
  add constraint recheck_product_experiences_consent_version_check
    check (consent_version in ('product-experience-v1','product-experience-v2')),
  add column catalog_formula_hash text check (catalog_formula_hash is null or catalog_formula_hash ~ '^[0-9a-f]{64}$');
grant update (catalog_formula_hash) on public.recheck_product_experiences to authenticated;

-- V1 clients remain functional but their responses are not used for recommendation.
create function public.save_product_experiences_v2(
 p_user_id uuid,p_responses jsonb,p_dryness smallint,p_oiliness smallint,p_skin_measurement_version text
) returns void language plpgsql security invoker set search_path='' as $$
begin
  if p_user_id is null or p_user_id is distinct from auth.uid() or auth.jwt()->>'is_anonymous' = 'true' then
    raise exception 'account_required' using errcode='42501';
  end if;
  if jsonb_typeof(p_responses) is distinct from 'array' then raise exception 'invalid_batch' using errcode='22023'; end if;
  if jsonb_array_length(p_responses) not between 1 and 50 then raise exception 'invalid_batch' using errcode='22023'; end if;
  if exists(select 1 from jsonb_to_recordset(p_responses) as x(catalog_formula_hash text) where x.catalog_formula_hash is not null and x.catalog_formula_hash !~ '^[0-9a-f]{64}$') then
    raise exception 'invalid_formula_reference' using errcode='22023';
  end if;
  perform public.save_product_experiences(p_user_id,p_responses,p_dryness,p_oiliness,p_skin_measurement_version,'product-experience-v2');
  update public.recheck_product_experiences as t
     set catalog_formula_hash=x.catalog_formula_hash
    from jsonb_to_recordset(p_responses) as x(product_id text,volume text,catalog_formula_hash text)
   where t.user_id=p_user_id and t.product_id=x.product_id and t.volume=coalesce(x.volume,'');
end;
$$;
revoke all on function public.save_product_experiences_v2(uuid,jsonb,smallint,smallint,text) from public,anon,authenticated;
grant execute on function public.save_product_experiences_v2(uuid,jsonb,smallint,smallint,text) to authenticated;

create table public.product_experience_fit (
  product_id text not null,
  volume text not null,
  category text not null,
  catalog_formula_hash text not null check (catalog_formula_hash ~ '^[0-9a-f]{64}$'),
  catalog_formula_checked_at timestamptz not null,
  measurement_version text not null,
  skin_band text not null check (skin_band in ('dry','balanced','oily')),
  moisture_signal smallint not null check (moisture_signal between -1 and 1),
  light_signal smallint not null check (light_signal between -1 and 1),
  rinse_signal smallint not null check (rinse_signal between -1 and 1),
  refreshed_at timestamptz not null,
  primary key(product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,measurement_version,skin_band)
);
alter table public.product_experience_fit enable row level security;
revoke all on public.product_experience_fit from public,anon,authenticated;
grant select on public.product_experience_fit to anon,authenticated,service_role;
create policy product_experience_fit_recent_read on public.product_experience_fit for select to anon,authenticated
  using (refreshed_at >= now()-interval '26 hours' and refreshed_at <= now());

-- No raw data, user IDs, exact skin scores, purchase source, counts, or small-cohort rows are published.
-- Coarse signs only, at least 20 distinct accounts per metric; one row/account/SKU/size in the source.
create function dearsince_private.refresh_product_experience_fit() returns void
language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(67201945);
  delete from public.product_experience_fit;
  insert into public.product_experience_fit
  with eligible as (
    select product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,skin_measurement_version,
      case when dryness-oiliness>=3 then 'dry' when oiliness-dryness>=3 then 'oily' else 'balanced' end as band,
      moisturizing_feel,lightweight,tightness
    from public.recheck_product_experiences
    where consent_version='product-experience-v2' and catalog_formula_hash is not null
      and catalog_formula_checked_at is not null and volume <> ''
      and dryness is not null and oiliness is not null and skin_measurement_version is not null
      and purchase_source in ('official_link','coupang')
      and submitted_at>=now()-interval '120 days'
  ), grouped as (
    select product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,skin_measurement_version,band,
      count(moisturizing_feel) as m,avg(moisturizing_feel) as ma,
      count(lightweight) as l,avg(lightweight) as la,
      count(tightness) as t,avg(-tightness) as ta
    from eligible group by 1,2,3,4,5,6,7
  )
  select product_id,volume,category,catalog_formula_hash,catalog_formula_checked_at,skin_measurement_version,band,
    (case when m>=20 and ma>=0.3 then 1 when m>=20 and ma<=-0.3 then -1 else 0 end)::smallint,
    (case when l>=20 and la>=0.3 then 1 when l>=20 and la<=-0.3 then -1 else 0 end)::smallint,
    (case when t>=20 and ta>=0.3 then 1 when t>=20 and ta<=-0.3 then -1 else 0 end)::smallint,
    now()
  from grouped where m>=20 or l>=20 or t>=20;
end;
$$;
revoke all on function dearsince_private.refresh_product_experience_fit() from public,anon,authenticated,service_role;
select dearsince_private.refresh_product_experience_fit();
commit;
