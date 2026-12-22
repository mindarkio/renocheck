-- Rollback for 20261221170000_quote_pending_analyses.sql
-- Drops unclaimed logged-out results. Claimed results already in quote_analyses are kept.

drop function if exists public.purge_quote_pending_analyses();
drop function if exists public.claim_quote_pending_analysis(text, uuid);
drop function if exists public.save_quote_pending_analysis(text, smallint, jsonb, text, integer, integer, bigint, text);
drop table if exists public.quote_pending_analyses;
