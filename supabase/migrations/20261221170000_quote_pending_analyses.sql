-- Quote flow upload-first: hold a logged-out full analysis until email verification.
-- File only. Do not apply to prod (lvrasvtilgzwtfsfjbzd) from this change.
-- Aaron applies this himself after review. Pair with supabase/rollbacks/20261221170000_quote_pending_analyses.down.sql
-- No original file bytes. No email addresses. No IP addresses. Stores only item statuses and the extracted company name.

create table public.quote_pending_analyses (
  id uuid primary key default gen_random_uuid(),
  -- sha256 hex of the random browser token. The token itself is only in an httpOnly cookie.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  day_hkt date not null,
  page_count smallint not null check (page_count >= 1 and page_count <= 6),
  items jsonb not null,
  extracted_company_name text check (
    extracted_company_name is null or char_length(extracted_company_name) <= 100
  ),
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  est_cost_micro_usd bigint check (est_cost_micro_usd is null or est_cost_micro_usd >= 0),
  model_id text not null check (char_length(model_id) <= 64),
  constraint quote_pending_analyses_items_is_array check (jsonb_typeof(items) = 'array'),
  constraint quote_pending_analyses_items_size check (char_length(items::text) <= 8000)
);

create index quote_pending_analyses_expires_at_idx
  on public.quote_pending_analyses (expires_at);

alter table public.quote_pending_analyses enable row level security;

revoke all on table public.quote_pending_analyses from public, anon, authenticated;
grant select, insert, update, delete on table public.quote_pending_analyses to service_role;

-- Stores one logged-out result. A new upload from the same browser replaces its earlier pending row.
create or replace function public.save_quote_pending_analysis(
  p_token_hash text,
  p_page_count smallint,
  p_items jsonb,
  p_company_name text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_micro bigint,
  p_model_id text
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_items is null
     or pg_catalog.jsonb_typeof(p_items) <> 'array'
     or pg_catalog.char_length(p_items::text) > 8000
     or p_page_count is null or p_page_count < 1 or p_page_count > 6
     or p_model_id is null or pg_catalog.char_length(p_model_id) = 0
     or pg_catalog.char_length(p_model_id) > 64 then
    raise exception 'bad_pending_analysis';
  end if;

  delete from public.quote_pending_analyses
   where expires_at <= pg_catalog.now();

  insert into public.quote_pending_analyses (
    token_hash, day_hkt, page_count, items, extracted_company_name,
    input_tokens, output_tokens, est_cost_micro_usd, model_id
  ) values (
    p_token_hash,
    (pg_catalog.timezone('Asia/Hong_Kong', pg_catalog.now()))::date,
    p_page_count,
    p_items,
    case when p_company_name is null then null else pg_catalog.left(p_company_name, 100) end,
    p_input_tokens,
    p_output_tokens,
    p_cost_micro,
    p_model_id
  )
  on conflict (token_hash) do update
    set created_at = pg_catalog.now(),
        expires_at = pg_catalog.now() + interval '24 hours',
        day_hkt = excluded.day_hkt,
        page_count = excluded.page_count,
        items = excluded.items,
        extracted_company_name = excluded.extracted_company_name,
        input_tokens = excluded.input_tokens,
        output_tokens = excluded.output_tokens,
        est_cost_micro_usd = excluded.est_cost_micro_usd,
        model_id = excluded.model_id
  returning id into v_id;

  return v_id;
end;
$$;

-- Moves the pending result into the verified account. Does not call any model and does not
-- touch spend or call counters: the cost was booked when the analysis ran.
-- The row is deleted from the pending table in the same transaction.
create or replace function public.claim_quote_pending_analysis(
  p_token_hash text,
  p_user_id uuid
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row public.quote_pending_analyses%rowtype;
  v_analysis uuid;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or p_user_id is null then
    return null;
  end if;

  delete from public.quote_pending_analyses
   where token_hash = p_token_hash
     and expires_at > pg_catalog.now()
  returning * into v_row;

  if not found then
    return null;
  end if;

  insert into public.quote_analyses (
    user_id, created_at, day_hkt, page_count, items,
    input_tokens, output_tokens, est_cost_micro_usd, model_id, extracted_company_name
  ) values (
    p_user_id, v_row.created_at, v_row.day_hkt, v_row.page_count, v_row.items,
    v_row.input_tokens, v_row.output_tokens, v_row.est_cost_micro_usd, v_row.model_id,
    v_row.extracted_company_name
  )
  returning id into v_analysis;

  return v_analysis;
end;
$$;

-- Unverified, unclaimed results: 24 hours.
create or replace function public.purge_quote_pending_analyses()
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_deleted bigint;
begin
  delete from public.quote_pending_analyses
   where expires_at <= pg_catalog.now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.save_quote_pending_analysis(text, smallint, jsonb, text, integer, integer, bigint, text)
  from public, anon, authenticated;
grant execute on function public.save_quote_pending_analysis(text, smallint, jsonb, text, integer, integer, bigint, text)
  to service_role;

revoke all on function public.claim_quote_pending_analysis(text, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_quote_pending_analysis(text, uuid)
  to service_role;

revoke all on function public.purge_quote_pending_analyses()
  from public, anon, authenticated;
grant execute on function public.purge_quote_pending_analyses()
  to service_role;
