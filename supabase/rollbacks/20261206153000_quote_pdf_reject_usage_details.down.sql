-- Reverses 20261206153000_quote_pdf_reject_usage_details.sql.
-- Maps the split PDF reason codes back to invalid_pdf, then restores the previous check.
-- Does not delete usage_events rows. Run only after explicit approval.

update public.usage_events
   set detail = 'invalid_pdf'
 where detail in (
   'pdf_encrypted',
   'pdf_magic',
   'pdf_pages',
   'pdf_size',
   'pdf_type',
   'pdf_unreadable'
 );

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
    'llm_failed',
    'network',
    'not_quotation',
    'quota',
    'rate_limited',
    'unavailable',
    'unknown'
  ));
