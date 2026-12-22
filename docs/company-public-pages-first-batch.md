# Public company pages — stage-one first batch

Computed read-only from production `search_cache` on 22 Dec 2026 (HKT).

## Selection steps

| Step | Rule | Count |
|------|------|------:|
| 1 | Named companies after merge by BR → MWC reg → normalized name | 426 |
| 2 | Official match (MWC / Companies Registry matched / legal events) | 182 |
| 3 | Drop phone-only, ambiguous nameAlignment, CR ambiguous, CR tier C, CR-error-only, name length < 4, test/probe | 84 |
| 4 | **First batch:** MWC matched + CR matched tier B + BR present + nameAlignment in (`match`, `mwc_authoritative`) + CR status ok + MWC registration no present | **36** |

## Example URLs

- `/company/59478713-AT-CREATIONS-LIMITED` (AT CREATIONS LIMITED)
- `/company/71654113-KIWI-HOME-DESIGN-STUDIO-LIMITED` (KIWI HOME DESIGN STUDIO LIMITED)
- `/company/33520980-一道空間有限公司` (一道空間有限公司)
- `/company/31153775-仕達設計工程有限公司` (仕達設計工程有限公司)
- `/company/32638152-信興裝飾工程有限公司` (信興裝飾工程有限公司)
- `/company/60287286-卓築設計工程有限公司` (卓築設計工程有限公司)
- `/company/31329530-合創發展香港有限公司` (合創發展(香港)有限公司)
- `/company/52877849-合德工程有限公司` (合德工程有限公司)

## Files

- Migration: `supabase/migrations/20261222160000_company_public_pages.sql`
- Rollback: `supabase/rollbacks/20261222160000_company_public_pages.down.sql`
- Backfill (do not run on production from this PR): `scripts/backfill-company-public-pages.sql`
