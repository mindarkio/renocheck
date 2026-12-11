export const REPORT_SECTION_EVENT = "renocheck-open-report-section";

export function requestReportSection(id: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(REPORT_SECTION_EVENT, { detail: id }));
}

export function scrollToReportSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
