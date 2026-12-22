-- Public company pages: durable snapshot of official-record matches for indexable /company/[slug] pages.
-- File only. Do not apply to prod (lvrasvtilgzwtfsfjbzd) from this change.
-- Aaron applies this himself after review. Pair with supabase/rollbacks/20261222160000_company_public_pages.down.sql
-- Does not store ratings, loan prompts, signatory names/phones, online discussion, or quote-extracted names.

create table public.company_public_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  company_key text not null,
  display_name text not null check (char_length(display_name) >= 1 and char_length(display_name) <= 200),
  br_no text check (br_no is null or char_length(br_no) <= 32),
  mwc_registration_no text check (mwc_registration_no is null or char_length(mwc_registration_no) <= 80),
  mwc_matched boolean not null default false,
  mwc_company_name text check (mwc_company_name is null or char_length(mwc_company_name) <= 200),
  mwc_expiry_date date,
  cr_matched boolean not null default false,
  cr_match_tier text check (cr_match_tier is null or cr_match_tier in ('A', 'B', 'C')),
  cr_name_zh text check (cr_name_zh is null or char_length(cr_name_zh) <= 200),
  cr_name_en text check (cr_name_en is null or char_length(cr_name_en) <= 200),
  cr_company_type text check (cr_company_type is null or char_length(cr_company_type) <= 120),
  cr_incorporation_date date,
  cr_icris_home_url text check (cr_icris_home_url is null or char_length(cr_icris_home_url) <= 300),
  legal_events jsonb not null default '[]'::jsonb,
  last_verified_at timestamptz not null,
  published boolean not null default true,
  source_fingerprint text check (source_fingerprint is null or source_fingerprint ~ '^[0-9a-f]{32}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_public_pages_slug_unique unique (slug),
  constraint company_public_pages_company_key_unique unique (company_key),
  constraint company_public_pages_slug_len check (
    char_length(slug) >= 1 and char_length(slug) <= 120
  ),
  constraint company_public_pages_slug_safe check (
    slug !~ '[/?#\s]' and slug !~ '^[-.]' and slug !~ '[-.]
  constraint company_public_pages_legal_events_is_array check (jsonb_typeof(legal_events) = 'array'),
  constraint company_public_pages_legal_events_size check (char_length(legal_events::text) <= 20000),
  constraint company_public_pages_has_official check (
    mwc_matched or cr_matched or jsonb_array_length(legal_events) > 0
  )
);

create index company_public_pages_published_verified_idx
  on public.company_public_pages (published, last_verified_at desc)
  where published = true;

create table public.company_public_page_aliases (
  alias_slug text not null,
  canonical_slug text not null references public.company_public_pages (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alias_slug),
  constraint company_public_page_aliases_slug_len check (
    char_length(alias_slug) >= 1 and char_length(alias_slug) <= 120
  ),
  constraint company_public_page_aliases_slug_safe check (
    alias_slug !~ '[/?#\s]' and alias_slug !~ '^[-.]' and alias_slug !~ '[-.]
  constraint company_public_page_aliases_not_self check (alias_slug <> canonical_slug)
);

create index company_public_page_aliases_canonical_idx
  on public.company_public_page_aliases (canonical_slug);

alter table public.company_public_pages enable row level security;
alter table public.company_public_page_aliases enable row level security;

-- Public reads happen server-side with the service role only. No anon/authenticated policies.
revoke all on table public.company_public_pages from public, anon, authenticated;
revoke all on table public.company_public_page_aliases from public, anon, authenticated;
grant select, insert, update, delete on table public.company_public_pages to service_role;
grant select, insert, update, delete on table public.company_public_page_aliases to service_role;

  ),
  constraint company_public_pages_legal_events_is_array check (jsonb_typeof(legal_events) = 'array'),
  constraint company_public_pages_legal_events_size check (char_length(legal_events::text) <= 20000),
  constraint company_public_pages_has_official check (
    mwc_matched or cr_matched or jsonb_array_length(legal_events) > 0
  )
);

create index company_public_pages_published_verified_idx
  on public.company_public_pages (published, last_verified_at desc)
  where published = true;

create table public.company_public_page_aliases (
  alias_slug text not null,
  canonical_slug text not null references public.company_public_pages (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alias_slug),
  constraint company_public_page_aliases_slug_format check (
    alias_slug ~ '^[A-Za-z0-9\u4e00-\u9fff][A-Za-z0-9\u4e00-\u9fff._-]{0,119}$'
  ),
  constraint company_public_page_aliases_not_self check (alias_slug <> canonical_slug)
);

create index company_public_page_aliases_canonical_idx
  on public.company_public_page_aliases (canonical_slug);

alter table public.company_public_pages enable row level security;
alter table public.company_public_page_aliases enable row level security;

-- Public reads happen server-side with the service role only. No anon/authenticated policies.
revoke all on table public.company_public_pages from public, anon, authenticated;
revoke all on table public.company_public_page_aliases from public, anon, authenticated;
grant select, insert, update, delete on table public.company_public_pages to service_role;
grant select, insert, update, delete on table public.company_public_page_aliases to service_role;

  ),
  constraint company_public_page_aliases_not_self check (alias_slug <> canonical_slug)
);

create index company_public_page_aliases_canonical_idx
  on public.company_public_page_aliases (canonical_slug);

alter table public.company_public_pages enable row level security;
alter table public.company_public_page_aliases enable row level security;

-- Public reads happen server-side with the service role only. No anon/authenticated policies.
revoke all on table public.company_public_pages from public, anon, authenticated;
revoke all on table public.company_public_page_aliases from public, anon, authenticated;
grant select, insert, update, delete on table public.company_public_pages to service_role;
grant select, insert, update, delete on table public.company_public_page_aliases to service_role;

  ),
  constraint company_public_pages_legal_events_is_array check (jsonb_typeof(legal_events) = 'array'),
  constraint company_public_pages_legal_events_size check (char_length(legal_events::text) <= 20000),
  constraint company_public_pages_has_official check (
    mwc_matched or cr_matched or jsonb_array_length(legal_events) > 0
  )
);

create index company_public_pages_published_verified_idx
  on public.company_public_pages (published, last_verified_at desc)
  where published = true;

create table public.company_public_page_aliases (
  alias_slug text not null,
  canonical_slug text not null references public.company_public_pages (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alias_slug),
  constraint company_public_page_aliases_slug_format check (
    alias_slug ~ '^[A-Za-z0-9\u4e00-\u9fff][A-Za-z0-9\u4e00-\u9fff._-]{0,119}$'
  ),
  constraint company_public_page_aliases_not_self check (alias_slug <> canonical_slug)
);

create index company_public_page_aliases_canonical_idx
  on public.company_public_page_aliases (canonical_slug);

alter table public.company_public_pages enable row level security;
alter table public.company_public_page_aliases enable row level security;

-- Public reads happen server-side with the service role only. No anon/authenticated policies.
revoke all on table public.company_public_pages from public, anon, authenticated;
revoke all on table public.company_public_page_aliases from public, anon, authenticated;
grant select, insert, update, delete on table public.company_public_pages to service_role;
grant select, insert, update, delete on table public.company_public_page_aliases to service_role;
