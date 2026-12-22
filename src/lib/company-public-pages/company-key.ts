/** Stable company identity across spelling variants. */

export function buildCompanyKey(input: {
  brNo?: string | null;
  mwcRegistrationNo?: string | null;
  displayName: string;
}): string {
  const br = input.brNo?.trim();
  if (br) return `br:${br}`;
  const mwc = input.mwcRegistrationNo?.trim();
  if (mwc) return `mwc:${mwc}`;
  const normalized = input.displayName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
  return `name:${normalized}`;
}
