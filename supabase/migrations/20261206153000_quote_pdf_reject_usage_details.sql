-- Split PDF rejection reasons on usage_events.detail.
-- File only. Do not apply to production from this change.
-- Aaron must approve before this is applied to production (lvrasvtilgzwtfsfjbzd).
-- Until it is applied, inserts of the new pdf_* codes fail the old check and are skipped.
-- Historical rows that already store invalid_pdf stay valid.
-- Rollback: supabase/rollbacks/20261206153000_quote_pdf_reject_usage_details.down.sql

alter table public.usage_events drop constraint if exists usage_events_detail_check;

alter table public.usage_events
  add constraint usage_events_detail_check
  check (detail is null or detail in (
    'ack',
    'anon_limited',
    'auth_required',
    'budget',
    'forbidden',
    'invalid_input',
    'invalid_pdf',
    'pdf_encrypted',
    'pdf_magic',
    'pdf_pages',
    'pdf_size',
    'pdf_type',
    'pdf_unreadable',
    'llm_failed',
    'network',
    'not_quotation',
    'quota',
    'rate_limited',
    'unavailable',
    'unknown'
  ));
