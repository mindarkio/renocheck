/**
 * Fixed /company/[slug] builders.
 * Priority: BR + name → MWC registration no + name → stable name slug.
 *
 * Output is limited to what the route guard SLUG_RE and the DB slug checks accept:
 * ASCII letters/digits, CJK Unified Ideographs, CJK Extension A, CJK Compatibility
 * Ideographs, plus . _ - . NFKC folds fullwidth Latin/digits to ASCII first.
 */

const MAX_SLUG_LEN = 120;

const DISALLOWED =
  /[^A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff.\-]/g;

/** Keep letters, digits, CJK, dot, underscore, hyphen. Collapse runs of separators. */
export function slugifyCompanyName(name: string): string {
  const cleaned = name
    .normalize("NFKC")
    .trim()
    .replace(/[（(]/g, "")
    .replace(/[）)]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(DISALLOWED, "")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  return cleaned.slice(0, 80) || "company";
}

export function slugifyMwcRegistrationNo(regNo: string): string {
  return regNo
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/\//g, "-")
    .replace(DISALLOWED, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildCompanySlug(input: {
  displayName: string;
  brNo?: string | null;
  mwcRegistrationNo?: string | null;
}): string {
  const namePart = slugifyCompanyName(input.displayName);
  const br = input.brNo?.normalize("NFKC").trim();
  if (br) {
    return clampSlug(br + "-" + namePart);
  }
  const mwc = input.mwcRegistrationNo?.normalize("NFKC").trim();
  if (mwc) {
    return clampSlug(slugifyMwcRegistrationNo(mwc) + "-" + namePart);
  }
  return clampSlug(namePart);
}

function clampSlug(slug: string): string {
  const s = slug.slice(0, MAX_SLUG_LEN).replace(/[-.]+$/g, "");
  return s.length > 0 ? s : "company";
}

/** Alternate spelling slug for alias redirect (name-only form when BR exists). */
export function buildNameOnlyAliasSlug(displayName: string): string {
  return clampSlug(slugifyCompanyName(displayName));
}
