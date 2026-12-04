begin;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('dearsince-product-experience-fit-hourly','15 * * * *','select dearsince_private.refresh_product_experience_fit()');
alter policy product_experience_fit_recent_read on public.product_experience_fit using (refreshed_at >= now()-interval '2 hours' and refreshed_at <= now());
commit;
