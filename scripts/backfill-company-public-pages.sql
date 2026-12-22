-- Backfill script for stage-one public company pages.
-- DO NOT run against production (lvrasvtilgzwtfsfjbzd) from this PR.
-- Requires migration 20261222160000_company_public_pages.sql applied first
-- (e.g. on renocheck-dev after Aaron approves).
--
-- Selection rule (read-only counts on production search_cache, 22 Dec 2026 HKT):
-- 1. Named companies deduped by BR > MWC reg > normalized name → 426
-- 2. Official match (MWC / CR matched / legal events) → 182
-- 3. Drop phone-only, ambiguous, CR ambiguous, CR tier C, CR-error-only,
--    short names, test/probe → 84
-- 4. First batch: MWC matched + CR matched tier B + BR + nameAlignment in
--    (match, mwc_authoritative) + CR status ok → 36
--
-- Example slugs from this batch:
--   /company/59478713-AT-CREATIONS-LIMITED
--   /company/71654113-KIWI-HOME-DESIGN-STUDIO-LIMITED
--   /company/33520980-一道空間有限公司
--   /company/31153775-仕達設計工程有限公司
--   /company/32638152-信興裝飾工程有限公司
--   /company/60287286-卓築設計工程有限公司
--   /company/31329530-合創發展香港有限公司
--   /company/52877849-合德工程有限公司
--
-- SAFEGUARD (point 2): old search_cache rows do not record whether the search
-- came from a user or from the quote confirm step. Every backfilled row is
-- therefore inserted with published = false. Unpublished rows are not shown on
-- /company/[slug] and are not listed in the sitemap.
--
-- Manual review before publishing any backfilled row:
--   1. Run this script (only after Aaron approves the migration and the backfill).
--   2. List candidates:
--        select slug, display_name, br_no, last_verified_at
--        from public.company_public_pages where published = false order by slug;
--   3. For each candidate, check that the company is a genuine user-searched
--      company and not a name that only entered through a quote upload.
--      If the source cannot be confirmed, leave it unpublished.
--   4. Publish only approved rows:
--        update public.company_public_pages
--        set published = true, updated_at = now()
--        where published = false and slug in ('<approved slug>', ...);
--   A later genuine homepage search of an eligible company also publishes its
--   unpublished row (explicit quote-marked searches and registry retries do not).
--
-- This script rebuilds the first batch from the latest qualifying search_cache
-- row per company_key. It never writes signatory names, phones, ratings, or
-- online discussion.

insert into public.company_public_pages (
  slug,
  company_key,
  display_name,
  br_no,
  mwc_registration_no,
  mwc_matched,
  mwc_company_name,
  mwc_expiry_date,
  cr_matched,
  cr_match_tier,
  cr_name_zh,
  cr_name_en,
  cr_company_type,
  cr_incorporation_date,
  cr_icris_home_url,
  legal_events,
  last_verified_at,
  published,
  source_fingerprint
)
select
  left(
    rtrim(
      (report->'official'->'companiesRegistry'->>'brNo')
        || '-'
        || btrim(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(normalize(report->'entity'->>'displayName', NFKC), '[（(）)]', '', 'g'),
              '\s+', '-', 'g'),
            '[^A-Za-z0-9.\-㐀-䶿一-鿿豈-﫿]', '', 'g'),
          '-+', '-', 'g'),
        '-.'),
      '-.'
    ),
    120
  ) as slug,
  'br:' || (report->'official'->'companiesRegistry'->>'brNo') as company_key,
  report->'entity'->>'displayName' as display_name,
  report->'official'->'companiesRegistry'->>'brNo' as br_no,
  report->'official'->'details'->>'registrationNo' as mwc_registration_no,
  true as mwc_matched,
  report->'official'->'details'->>'companyName' as mwc_company_name,
  nullif(report->'official'->'details'->>'expiryDate', '')::date as mwc_expiry_date,
  true as cr_matched,
  report->'official'->'companiesRegistry'->>'matchTier' as cr_match_tier,
  report->'official'->'companiesRegistry'->>'nameZh' as cr_name_zh,
  report->'official'->'companiesRegistry'->>'nameEn' as cr_name_en,
  report->'official'->'companiesRegistry'->>'companyType' as cr_company_type,
  nullif(report->'official'->'companiesRegistry'->>'incorporationDate', '')::date
    as cr_incorporation_date,
  report->'official'->'companiesRegistry'->>'icrisHomeUrl' as cr_icris_home_url,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'caseRef', ev->>'caseRef',
          'court', ev->>'court',
          'eventDate', ev->>'eventDate',
          'sourceUrl', ev->>'sourceUrl'
        )
      )
      from jsonb_array_elements(coalesce(report->'official'->'legalEvents', '[]'::jsonb)) ev
    ),
    '[]'::jsonb
  ) as legal_events,
  coalesce(created_at, now()) as last_verified_at,
  false as published, -- safeguard: unknown search source, pending manual review
  fingerprint as source_fingerprint
from (
  select distinct on (
    'br:' || (report->'official'->'companiesRegistry'->>'brNo')
  )
    fingerprint,
    created_at,
    report
  from public.search_cache
  where report->'entity'->>'matchType' <> 'phone'
    and (report->'official'->>'mwcMatched')::boolean is true
    and (report->'official'->'companiesRegistry'->>'matched')::boolean is true
    and report->'official'->'companiesRegistry'->>'matchTier' = 'B'
    and report->'official'->'companiesRegistry'->>'lookupStatus' = 'ok'
    and nullif(report->'official'->'companiesRegistry'->>'brNo', '') is not null
    and report->'entity'->>'nameAlignment' in ('match', 'mwc_authoritative')
    and coalesce((report->'official'->'companiesRegistry'->>'matchAmbiguous')::boolean, false) is not true
    and char_length(trim(report->'entity'->>'displayName')) >= 4
    and lower(report->'entity'->>'displayName') not like '%test%'
    and lower(report->'entity'->>'displayName') not like '%probe%'
    and lower(report->'entity'->>'displayName') not like '%zzq%'
    and nullif(report->'official'->'details'->>'registrationNo', '') is not null
  order by
    'br:' || (report->'official'->'companiesRegistry'->>'brNo'),
    created_at desc
) src
on conflict (company_key) do update set
  display_name = excluded.display_name,
  br_no = excluded.br_no,
  mwc_registration_no = excluded.mwc_registration_no,
  mwc_matched = excluded.mwc_matched,
  mwc_company_name = excluded.mwc_company_name,
  mwc_expiry_date = excluded.mwc_expiry_date,
  cr_matched = excluded.cr_matched,
  cr_match_tier = excluded.cr_match_tier,
  cr_name_zh = excluded.cr_name_zh,
  cr_name_en = excluded.cr_name_en,
  cr_company_type = excluded.cr_company_type,
  cr_incorporation_date = excluded.cr_incorporation_date,
  cr_icris_home_url = excluded.cr_icris_home_url,
  legal_events = excluded.legal_events,
  last_verified_at = excluded.last_verified_at,
  -- published is intentionally not changed on conflict: a rerun never publishes,
  -- and never unpublishes a row a reviewer already approved.
  source_fingerprint = excluded.source_fingerprint,
  updated_at = now()
  -- slug intentionally not updated on conflict, so the first published URL stays fixed
;

-- Name-only aliases for alternate spellings / bookmarks
insert into public.company_public_page_aliases (alias_slug, canonical_slug)
select
  left(
    btrim(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(normalize(p.display_name, NFKC), '[（(）)]', '', 'g'),
              '\s+', '-', 'g'),
            '[^A-Za-z0-9.\-㐀-䶿一-鿿豈-﫿]', '', 'g'),
          '-+', '-', 'g'),
        '-.'),
    120
  ) as alias_slug,
  p.slug as canonical_slug
from public.company_public_pages p
where true -- unpublished backfill rows get aliases too; unpublished pages stay 404
  and p.br_no is not null
  -- Skip empty aliases, and aliases that are already any page's canonical slug
  -- (a canonical URL must not redirect elsewhere).
  and length(left(btrim(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(normalize(p.display_name, NFKC), '[（(）)]', '', 'g'),
              '\s+', '-', 'g'),
            '[^A-Za-z0-9.\-㐀-䶿一-鿿豈-﫿]', '', 'g'),
          '-+', '-', 'g'),
        '-.'), 120)) > 0
  and not exists (
    select 1 from public.company_public_pages c
    where c.slug = left(btrim(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(normalize(p.display_name, NFKC), '[（(）)]', '', 'g'),
              '\s+', '-', 'g'),
            '[^A-Za-z0-9.\-㐀-䶿一-鿿豈-﫿]', '', 'g'),
          '-+', '-', 'g'),
        '-.'), 120)
  )
on conflict (alias_slug) do update set canonical_slug = excluded.canonical_slug
where public.company_public_page_aliases.alias_slug <> excluded.canonical_slug;
