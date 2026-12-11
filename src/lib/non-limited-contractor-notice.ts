import { isCorporateEntityName } from "./cause-list/party";
import type { RiskReport } from "./report-schema";

/**
 * A matched Companies Registry row that is a limited company.
 * Shop-name searches must not still warn that the party may be unlimited.
 */
function crMatchedLimitedCompany(report: RiskReport): boolean {
  const cr = report.official.companiesRegistry;
  if (!cr || cr.lookupStatus !== "ok" || cr.matched !== true || cr.matchAmbiguous) {
    return false;
  }
  if (isCorporateEntityName(cr.nameZh ?? "") || isCorporateEntityName(cr.nameEn ?? "")) {
    return true;
  }
  return /private company limited by shares/i.test(cr.companyType ?? "");
}

export function shouldShowNonLimitedContractorNotice(
  report: RiskReport,
): boolean {
  if (crMatchedLimitedCompany(report)) return false;
  const name = (
    report.official.details?.companyName ?? report.entity.searchLabelUsed
  ).trim();
  if (!/\p{L}/u.test(name)) return false;
  return !isCorporateEntityName(name);
}
