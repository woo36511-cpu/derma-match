begin;
-- Extend only the existing ID check. No record rewrite, grants, policy or cohort changes.
alter table public.recheck_product_experiences
  drop constraint recheck_product_experiences_product_id_check,
  add constraint recheck_product_experiences_product_id_check
    check (product_id ~ '^([1-9][0-9]{0,9}|lookup:[a-z0-9]+:[a-z0-9-]{1,120}|listed:[a-f0-9]{24})$');
commit;
