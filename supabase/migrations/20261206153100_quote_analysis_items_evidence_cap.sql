-- Raise the stored quote-analysis checklist cap so each item can keep a short redacted excerpt.
-- 21 rows x (id, status, a 120-character excerpt, and JSON punctuation) is about 4,000 characters.
-- 24,000 leaves room for JSON escaping without failing a paid analysis.
-- File only. Do not apply to production from this change.
-- Aaron must approve before this is applied to production (lvrasvtilgzwtfsfjbzd).
-- Rollback: supabase/rollbacks/20261206153100_quote_analysis_items_evidence_cap.down.sql
-- The function body matches 20261028120000 except the items length check.

alter table public.quote_analyses drop constraint if exists quote_analyses_items_size;

alter table public.quote_analyses
  add constraint quote_analyses_items_size
  check (char_length(items::text) <= 24000);

create or replace function public.finish_quote_analysis(
  p_claim_id uuid,
  p_outcome text,
  p_actual_micro bigint,
  p_page_count smallint,
  p_items jsonb,
  p_input_tokens integer,
  p_output_tokens integer,
  p_model_id text
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid;
  v_day date;
  v_reserved bigint;
  v_status text;
  v_analysis uuid;
  v_book bigint;
begin
  if p_outcome is null or p_outcome not in ('succeeded', 'failed', 'released') then
    raise exception 'bad_outcome';
  end if;

  select day_hkt into v_day
    from public.quote_analysis_claims
   where id = p_claim_id;

  if not found then
    return null;
  end if;

  perform 1
    from public.quote_spend_daily
   where day_hkt = v_day
   for update;

  select user_id, day_hkt, reserved_micro_usd, status
    into v_user, v_day, v_reserved, v_status
    from public.quote_analysis_claims
   where id = p_claim_id
   for update;

  if v_status <> 'claimed' then
    return null;
  end if;

  if p_outcome = 'released' then
    update public.quote_spend_daily
       set reserved_micro_usd = greatest(0, reserved_micro_usd - v_reserved)
     where day_hkt = v_day;
    update public.quote_analysis_claims
       set status = 'failed'
     where id = p_claim_id;
    return null;
  end if;

  v_book := case
    when p_actual_micro is null or p_actual_micro < 0 then v_reserved
    else p_actual_micro
  end;

  update public.quote_spend_daily
     set reserved_micro_usd = greatest(0, reserved_micro_usd - v_reserved),
         spent_micro_usd = spent_micro_usd + v_book
   where day_hkt = v_day;

  if p_outcome = 'failed' then
    update public.quote_analysis_claims
       set status = 'failed'
     where id = p_claim_id;
    return null;
  end if;

  if p_items is null
     or pg_catalog.jsonb_typeof(p_items) <> 'array'
     or pg_catalog.char_length(p_items::text) > 24000
     or p_page_count is null or p_page_count < 1 or p_page_count > 6
     or p_model_id is null or pg_catalog.char_length(p_model_id) = 0
     or pg_catalog.char_length(p_model_id) > 64 then
    raise exception 'bad_analysis';
  end if;

  insert into public.quote_analyses (
    user_id, day_hkt, page_count, items,
    input_tokens, output_tokens, est_cost_micro_usd, model_id
  ) values (
    v_user, v_day, p_page_count, p_items,
    p_input_tokens, p_output_tokens, v_book, p_model_id
  )
  returning id into v_analysis;

  update public.quote_analysis_claims
     set status = 'succeeded',
         analysis_id = v_analysis
   where id = p_claim_id;

  return v_analysis;
end;
$$;
