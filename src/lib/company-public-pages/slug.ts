/**
 * Fixed /company/[slug] builders.
 * Priority: BR + name → MWC registration no + name → stable name slug.
 */

const MAX_SLUG_LEN = 120;

/** Keep letters, digits, CJK, dot, underscore, hyphen. Collapse runs of separators. */
export function slugifyCompanyName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[（(]/g, "")
    .replace(/[）)]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}.\-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  return cleaned.slice(0, 80) || "company";
}

export function slugifyMwcRegistrationNo(regNo: string): string {
  return regNo
    .trim()
    .replace(/\s+/g, "-")
    .replace(/\//g, "-")
    .replace(/[^\p{L}\p{N}.\-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildCompanySlug(input: {
  displayName: string;
  brNo?: string | null;
  mwcRegistrationNo?: string | null;
}): string {
  const namePart = slugifyCompanyName(input.displayName);
  const br = input.brNo?.trim();
  if (br) {
    return clampSlug(br + "-" + namePart);
  }
  const mwc = input.mwcRegistrationNo?.trim();
  if (mwc) {
    return clampSlug(slugifyMwcRegistrationNo(mwc) + "-" + namePart);
  }
  return clampSlug(namePart);
}

function clampSlug(slug: string): string {
  const s = slug.slice(0, MAX_SLUG_LEN).replace(/-+$/g, "");
  return s.length > 0 ? s : "company";
}

/** Alternate spelling slug for alias redirect (name-only form when BR exists). */
export function buildNameOnlyAliasSlug(displayName: string): string {
  return clampSlug(slugifyCompanyName(displayName));
}
