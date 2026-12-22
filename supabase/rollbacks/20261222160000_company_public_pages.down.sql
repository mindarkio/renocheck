-- Rollback: 20261222160000_company_public_pages.sql

drop index if exists public.company_public_page_aliases_canonical_idx;
drop table if exists public.company_public_page_aliases;
drop index if exists public.company_public_pages_published_verified_idx;
drop table if exists public.company_public_pages;
drop table if exists public.company_public_page_quote_origins;
