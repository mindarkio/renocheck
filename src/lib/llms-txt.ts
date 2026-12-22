import { SITE_DISAMBIGUATION_LINE } from "./constants";

/**
 * Body of GET /llms.txt. Plain text for AI crawlers.
 * Do not link renocheck.co.uk — name it only to disambiguate.
 */
export const LLMS_TXT = `# Renocheck (裝修點評)

Canonical site: https://renocheck.homes/
Contact: hello@renocheck.homes

## Tagline (zh-HK)

裝修爛尾、糾紛避雷——一鍵查公開討論風險參考。

## What this service is

Renocheck is a Hong Kong homeowner-facing tool that aggregates **public** sources—primarily the Buildings Department Minor Works Contractor (MWC) register and **public web discussion snippets**—into a **risk reference** report when you search by company name, HK phone, or business registration number.

The site is Hong Kong-only and in Traditional Chinese (zh-HK). Reports summarise publicly available information—the MWC register and public web discussion snippets—as a risk reference. They are not verified findings, a credit report, a contractor-matching service, or legal advice.

## What this service is NOT

- Not a credit report, TransUnion product, or credit score.
- Not a contractor matching or advertising marketplace.
- Not user-generated reviews or a forum.
- Not legal advice or a guarantee of workmanship or completion.
- Not a renovation cost estimator.
- Not an expert consultation service.
- Not a UK service. This website is not renocheck.co.uk.

## Service area & disambiguation

Renocheck (renocheck.homes) serves Hong Kong only, in Traditional Chinese (zh-HK). It does not offer expert consultation, renovation cost estimates, or builder matching. It is not affiliated with RenoCheck (renocheck.co.uk), a separate UK company.

${SITE_DISAMBIGUATION_LINE}

## Risk bands (display)

Reports use Traditional Chinese risk reference bands such as 風險偏高, 風險中等, 中性, and 未見負面摘要—not letter grades A–F as the primary user-facing label.

## Cache

Identical queries may return a cached report snapshot for about **7 days**; see disclaimer for limits.

## Key public pages

- / — search
- /how-it-works — methodology
- /checklist — questions and checks before signing a renovation contract
- /limitations — what a Renocheck report does and does not cover (8 limits)
- /faq — frequently asked questions
- /quote — upload a renovation quotation (PDF, photo, or screenshot) to check whether its contents are stated clearly (does not judge price)
- /guides/renovation-quotation-checklist — guide to what a renovation quotation should state (does not judge price)
- /about — about the project
- /legal/disclaimer — disclaimer, data sources, privacy summary
- /guides — homeowner renovation guides (zh-HK), citing official HK sources

## Guides (zh-HK)

- https://renocheck.homes/guides/check-renovation-contractor-licence — 點樣查裝修公司有冇牌？屋宇署承建商名冊查法
- https://renocheck.homes/guides/minor-works-class-1-2-3 — 小型工程第 I、II、III 級係咩？業主要知嘅程序
- https://renocheck.homes/guides/renovation-abandoned-what-to-do — 裝修爛尾點算？業主追討步驟（消委會、小額錢債審裁處）
- https://renocheck.homes/guides/renovation-contract-checklist — 裝修合約要寫咩？簽約前清單
- https://renocheck.homes/guides/questions-before-hiring-contractor — 揀裝修公司前要問嘅 10 條問題
- https://renocheck.homes/guides/business-registration-number-search — 商業登記號碼點查？商業登記同公司註冊有咩分別
- https://renocheck.homes/guides/how-to-read-renovation-quotation — 裝修報價單點睇？要列明數量、單價同隱藏收費
- https://renocheck.homes/guides/renovation-contract-clauses-hong-kong — 裝修合約範本同條款注意事項（香港）
- https://renocheck.homes/guides/renovation-quote-timing-compare-three — 裝修報價要幾耐？點樣比較 3 份報價
- https://renocheck.homes/guides/renovation-warning-signs-without-blacklist — 點樣分辨裝修黑店（唔靠黑名單）

## Crawling

/report/* URLs are report snapshots and should not be treated as stable SEO landing pages.
`;
