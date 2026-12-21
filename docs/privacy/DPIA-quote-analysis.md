# DPIA: quote analysis and report feedback

**DRAFT, not signed. Aaron signs before F6.** Do not turn `QUOTE_ANALYSIS_ENABLED` or production feedback on against this draft.

- **Date:** 2026-10-20
- **Controller:** MindArk IO Ltd (UK), company no. 17141212, trading as RenoCheck
- **Registered office:** Office 18282, 182-184 High Street North, East Ham, London, E6 2JA, United Kingdom (Companies House, checked 2026-10-20)
- **Contact:** hello@renocheck.homes, 「個人資料事務負責人」
- **Decision:** [DEC-0013](../decision-log/DEC-0013-quote-analysis-and-feedback.md) (accepted 2026-10-20). This DPIA stays unsigned until Aaron signs it.
- **Plan:** [PRF-quote-analysis-plan.md](../plans/PRF-quote-analysis-plan.md) Rev 6.2, §6 item 9
- **Author of this draft:** engineering write-up for Aaron. This is not a legal opinion and not a signature.

UK GDPR applies because the controller is established in the UK, alongside the HK PDPO for users in Hong Kong. Geo-blocking UK users would not remove that.

## 1. Processing description

Two processes. Neither is live from this document.

**Quote analysis (later PRs, flag off until F6).** A user uploads up to 5 photos or 1 PDF of a renovation quote. The browser re-encodes photos (EXIF dropped). The server holds the bytes only in function memory, sends them inline to Azure OpenAI (`gpt-6-luna`, Global Standard, Korea Central resource (renocheck-quote-korea-resource, resource group renocheck-prod)) with Responses `store: false`, redacts personal data in the model output, returns an anonymised checklist, and does not store the original file. What a quote can contain: the customer's name, flat address, and phone; other people's names and mobiles (contractor staff); signatures and chops; bank account and holder name; other addresses; occasionally an HKID image. Photos' EXIF GPS is removed before upload. PDF metadata is sent as-is (disclosed).

**Report feedback (F1, `FEEDBACK_ENABLED` off until Aaron applies M1 and the privacy notice ships).** A user may send 👍/👎 and an optional comment (≤500 characters) about a company report. Stored: rating, redacted comment, surface, report ref (32-hex cache fingerprint), report version, placement (`slide_in` or `inline`), and `HMAC_SHA256(QUOTE_HASH_SECRET, rc_did)`. The raw device cookie is not stored. Comments are not shown to other users. Not UGC.

**Not in this processing:** company-report search text sent to Gemini (pre-existing; D22 accepted in DEC-0013). This DPIA does not re-open that path except to note it is separate.

## 2. Lawful bases

The upload checkbox is a transparency and acceptance step. It is not the UK GDPR lawful basis.

| Processing | Basis | Note |
|------------|--------|------|
| Quote analysis for the uploader | Art 6(1)(b) — steps for a service the user asks for | The user requests the analysis |
| Third-party data on the quote | Art 6(1)(f) — legitimate interests | Short LIA below |
| Feedback rating and comment | Art 6(1)(f) | Improve reports. Not published |
| Quota and device hashes | Art 6(1)(f) | Fraud and abuse prevention; daily free quota |
| Payments (Airwallex, later) | Art 6(1)(b) | The paid credit the user buys |

### LIA — third-party data on quotes (draft)

**Purpose.** Read a quote the user chose to upload, including names and numbers of people who are not the user, only so the checklist can be produced for that user.

**Necessity.** The quote content is the input. RenoCheck does not mask it before Azure (the "original" is the content, not the camera bytes). A server-side mask would still have to read the same data. The practical reduction is on the user's side: the tip, the photo crop/mask, and photographing terms pages rather than signature or ID pages.

**Balancing.** Those other people have not asked for this service and do not expect their details to go to an AI provider whose resource is in South Korea (Korea Central; processing possibly in any Azure region). Weight against the interest: no RenoCheck copy of the original, output redaction before display or storage, `store: false`, no Files API, no training use by Microsoft's published terms, and a required unticked checkbox that tells the uploader other people's data will be sent. Weight for the risk: the checkbox cannot consent for them; abuse monitoring may store content and a person at Microsoft may review it; the retention period is not stated in current Microsoft docs.

**Draft conclusion.** Legitimate interests is the proposed basis, with the residual risk accepted only when Aaron signs this DPIA. Until then the feature stays off. This LIA is not a determination by a lawyer.

## 3. Art 14(5)(b) — third-party data

People named on a quote are not the user. Art 14 would normally require a privacy notice to them. **Proposed reliance: Art 14(5)(b)** (impossible or disproportionate effort).

- RenoCheck does not keep the original, so it often cannot identify or contact them after the request.
- Contacting them would itself reveal that someone asked for a quote review.
- The classes of data and the transferees are described in the future `/legal` collection statement (§八 3a in the plan) so the information is published.

This reliance is documented here for Aaron. It is not in force until he signs and the public notice ships (F6). F1's feedback notice is separate and is about the person who submits feedback, who is the data subject, so Art 14 does not apply to that person.

## 4. Transfers

Each mechanism is **verify**. Do not treat a row as closed.

| Destination | What moves | Mechanism | Status |
|-------------|------------|-----------|--------|
| Azure Korea Central, South Korea (data at rest, abuse-monitoring store, any stored state) | Quote bytes and model output, for the request | UK adequacy regulations for the Republic of Korea | **verify** [Likely; not confirmed in this draft] |
| Any Azure geography (Global Standard processing) | The same request, transiently | Microsoft DPA / UK IDTA or Addendum, as incorporated in the Azure subscription | **verify** |
| Vercel `sin1` (Singapore) | Request body in function memory, including the upload | Vercel DPA; UK IDTA or Addendum | **verify** |
| Supabase `ap-southeast-1` (Singapore) | Anonymised quote result (later), hashed device id, feedback row. Not the original file | Supabase DPA; UK IDTA or Addendum | **verify** |
| Airwallex (primarily Singapore, Belgium, the Netherlands, Japan, Australia, Malaysia, and the United States, per its Global Customer Privacy Policy v6, 2026-02-26) | Payer data for a credit. RenoCheck does not store card numbers | Airwallex terms; policy cites EU SCCs and the UK IDTA | **verify** |

Airwallex policy URL (read via the plan, 2026-10-20): https://assets.ctfassets.net/e6wv1zvbwa49/6zfth37fc8aEAq9cbN0H6P/b3a83910ca28e335b14d909a38f2451b/-Clean-_-_Global_-_Global_Privacy_Policy__v6__2026.02.26.docx.pdf

## 5. Processors

| Party | Role | Contract | Status |
|-------|------|----------|--------|
| Microsoft (Azure OpenAI) | Processor for quote content (D32) | Products and Services DPA, Product Terms, Universal License Terms for Generative AI, accepted at Azure sign-up. No separate form. Contracting entity for a UK customer is [Unverified] | **verify** — Aaron checks Cost Management + Billing before F6 |
| Vercel | Processor (hosting, `sin1`) | Vercel DPA | **verify** UK IDTA / Addendum |
| Supabase | Processor (database, `ap-southeast-1`) | Supabase DPA | **verify** UK IDTA / Addendum |
| Airwallex | Payment provider for quote credits | Online Payment Terms / DPA. Whether Airwallex is an independent controller or a processor for payer data is [Unverified] | **verify** before F5 |

No other processor is added for F0/F1. There is no Sentry SDK in the repo today.

## 6. Abuse monitoring and possible human review

Microsoft reviews requests with automated classifiers and models. Authorised Microsoft employees may review content when it is flagged, when it is part of a possibly abusive pattern, or when automation is below confidence or unavailable (not only flagged content). Storage is in the resource geography (South Korea, Korea Central; DEC-0016). **Retention period: not stated on the current docs [Unverified]** (checked 2026-10-19). Older material said up to 30 days. Severe or repeated abuse can throttle or suspend the resource.

Modified abuse monitoring is not requested (D33). If it is ever approved, the consent version, §八, and `DISCLAIMER_VERSION` change together, with Aaron's sign-off.

RenoCheck cannot delete Microsoft's copy after send. The DRAFT consent says that.

## 7. Retention (D8)

| Data | Period | How it ends |
|------|--------|-------------|
| Original quote bytes | Not stored | Dropped when the function returns |
| Company name on the quote (extracted and confirmed) | Retained with the `quote_analyses` row | 180 days or account deletion, whichever is earlier. Personal data (people's names, phones, addresses, signatures, bank accounts) is not stored. A company search the user confirms is written to `search_cache` and `search_events` like any other search. |
| Logged-out full checklist analysis (proposed, upload-first flow) | Stored in `quote_pending_analyses` for up to 24 hours | Before email verification the server sends the uploaded PDF, photos, or screenshots to Azure once for the full checklist. The result (item statuses and the extracted company name, no excerpts, no original file) is stored against the SHA-256 hash of a random browser token held in an httpOnly cookie. Before verification the browser receives only the count of vague plus missing items. After verification the row moves into `quote_analyses` for that account and follows the 180-day period. Unclaimed rows expire after 24 hours and are deleted by `purge_quote_pending_analyses()` in the daily purge. The migration is a file only until Aaron approves it. |
| Company search after the user confirms the name | `search_cache` and `search_events` | The same path as any other company search. The search result is shown before verification and is not gated on an account. |
| `report_feedback` | **12 months** (locked for feedback) | Daily purge. F1 adds `/api/cron/purge-feedback`. Aaron applies M1 himself |
| `quote_spend_daily` (global daily spend and call counts, no per-user columns; the planned per-attempt `quote_usage` table was not built) | 30 Hong Kong days | Daily purge: `public.purge_quote_analysis_retention()`, called by Vercel Cron at 18:25 UTC via `GET /api/cron/purge-quote-analysis` (`src/lib/quote-analysis/retention-store.ts`) |
| `quote_analyses` and `quote_analysis_claims` (anonymised result, no evidence text, plus the stored company names) | 180 days, or account deletion if earlier (`on delete cascade`) | The same daily purge deletes analyses and claims older than 180 days |
| Signed-out full-analysis daily counter (1 per network per HKT day) (`auth_otp_rate_limits`) | Until the next Hong Kong midnight | One row per network per HKT day: an IPv4 address, or an IPv6 /64. The row holds only `HMAC_SHA256(AUTH_RATE_LIMIT_SECRET, "quote-anon:" + day_hkt + ":" + network)`, a hit count, and `reset_at`. Used only to rate-limit the signed-out step. Expired rows are deleted on the next limiter call and by the same daily purge. A hit is taken for each signed-out attempt that passes the PDF checks, before the spend hold and the Azure call, so an attempt that is then paused or fails still counts |
| Per-minute burst limiter (server memory only) | Not written to the database | Keyed by the raw client IP (`quote-extract:<ip>` signed out, `quote:<ip>` signed in) and by user id (`quote-user:<id>`), 5 calls per 60 seconds, in the function instance's memory (`src/lib/memory-rate-limit.ts`). Expired keys are pruned only once the map holds more than 5,000 keys, so a key can stay until the instance stops. Not logged |
| `quote_consent_daily` (counts only, no device hash) | Plan default 2 years (D30) | Later |
| Payment rows | No card data. Expiry of a credit is an open product decision (D13, proposal 30 days) | Airwallex holds payer data under its policy |

A quote that is uploaded while signed out and then verified goes to Azure once. The full checklist runs before verification and is held in `quote_pending_analyses`. After email verification the stored result is moved to `quote_analyses`; the file is not sent again and no second analysis runs.

## 8. US$1 cap and quota hashing

- App-side cap **US$1 per HKT day** for quote analysis (D36). Free use stops at US$0.80; US$0.20 remains for paid credits (D36b). Pause copy and resume are in [`quote-provider-paused.md`](../runbooks/quote-provider-paused.md).
- The cap limits how many quote files are sent to Azure. It does not limit company-report Gemini spend.
- Device id `rc_did` is a random 128-bit cookie (`HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1 year`). The database stores only `HMAC_SHA256(QUOTE_HASH_SECRET, rc_did)`, for one feedback vote per device. If `QUOTE_HASH_SECRET` is absent, `/api/feedback` fails closed (503).
- Quote quota does not use `QUOTE_HASH_SECRET`. Signed-in use is counted per account in `quote_analysis_claims`. The signed-out name-reading step is counted per network per HKT day in `auth_otp_rate_limits`, keyed by `HMAC_SHA256(AUTH_RATE_LIMIT_SECRET, "quote-anon:" + day_hkt + ":" + network)` (IPv4 address or IPv6 /64), so the bucket changes daily (see the retention table in §7). If `AUTH_RATE_LIMIT_SECRET` is absent or shorter than 32 characters, that step fails closed (503). Agents check presence only, never the value.
- Hashes are for the quota and for one vote per device. They are not used to build a public profile.

## 9. Feedback (Art 6(1)(f))

Purpose: see whether a report helped, and optional free text, to improve the product. Interests: product quality. The person submits it themselves. Mitigations: flag off by default; not public; ≤500 characters; C0/C1 and bidi characters stripped; comments not logged; 12-month delete; service-role only (RLS on, no policies).

Before insert, the F1 redactor (M1) folds full-width digits, Latin letters, `＠＋－．／` and the ideographic space to ASCII (Chinese punctuation `，。：？！` is left alone), then masks:

- phone numbers, including dotted or double-spaced digits and an optional `852` → `[電話]`
- email, including a spaced or full-width `@` → `[電郵]`
- WhatsApp links → `[電話]`
- HKID-like tokens, including full-width digits → `[身份證]` (a business-registration number such as `BR 12345678` is left unchanged)
- URLs → `[連結]`
- bank-account numbers → `[戶口]`
- address fragments (`室` / `樓` / `座` / Flat / Rm / Floor / `/F`) → `[地址]`
- honorific names (`先生` / `小姐` / `太太` / `女士` / `師傅` / `姑娘` / `經理` / `老闆`, `X sir`, and English `Mr` / `Mrs` / `Ms` / `Miss` / `Mdm` / `Dr` plus a surname) and labelled names → `[姓名]`

**Residual:** numbers spelled in Chinese numerals (九一二三…) and free-form names without an honorific are not caught. The placeholder warning and the not-public rule cover that.

The F1 feedback notice (approved by Aaron 2026-10-20) is published in `/legal/disclaimer` §七 `#feedback-privacy` by PR-F1, with `DISCLAIMER_VERSION` 1.2.1. `FEEDBACK_ENABLED` stays off until M1 is applied. The approved notice discloses the 12-month random device-id cookie (the server stores only the hash), says masking covers common phone and email formats but may not catch everything, and names the rights to restrict and object to the processing.

## 10. ICO

**Fee: paid** by Aaron for MindArk IO Ltd (D39, 2026-10-20).

- Tier 1 (micro: turnover ≤ £632,000 or ≤ 10 staff): £52/year, or £47 by direct debit. Source: https://ico.org.uk/for-organisations/data-protection-fee/data-protection-fee/ (read 2026-10-20).
- **Registration reference:** _Aaron fills this in._ It is not in the repo. Whether the register entry was already live before the fee is unknown to this draft.

## 11. Necessity and proportionality (draft)

Quote analysis is optional. Company search works without it. The file is not kept. The model is the cheapest Aaron chose, with a US$1/day cap. Feedback is optional, one row per device per report, and deleted after 12 months.

Residual risks R2, R3, R5, R7–R12 are in DEC-0013. R6 is retired.

## 11a. Risk assessment (draft)

| Risk | Likelihood | Severity | Measures | Residual |
|------|------------|----------|----------|----------|
| Third-party data on quotes sent to Azure (R3) | Likely | Medium | Tip, crop/mask, no original kept, output redaction, `store:false` | Medium (accepted on signature) |
| Microsoft human review or abuse storage with unstated retention (R7) | Possible | Medium | Disclosed; no MAM; minimise what is sent | Medium |
| Processing in any Azure region (R10) | Certain | Low–Medium | Disclosed; DPA/IDTA (verify) | Low–Medium |
| PII in feedback comments | Possible | Low | Redactor (PR-F1 M1 set), not public, 12-month purge, service-role only | Low |
| Leaked key → spend | Unlikely | Low (financial) | TPM bound, metric alert, rotation | Low |
| Device or IP hashing re-identification | Unlikely | Low | HMAC with secret, daily IP salt, no raw values | Low |

If any residual stays **high** after measures, MindArk IO Ltd consults the ICO before processing (UK GDPR Art 36).

## 12. Sign-off

| | Name | Date | Signature |
|--|------|------|-----------|
| Controller (Aaron, for MindArk IO Ltd) | | | **Not signed** |
| Review before F6 flags on | | | |

Signing this draft means the LIA, Art 14(5)(b) reliance, and the transfer rows have been accepted or updated. It does not by itself publish `/legal` copy.
