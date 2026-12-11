import { describe, expect, it } from "vitest";
import {
  pickActiveReportSection,
  REPORT_SECTION_MARKER_PX,
} from "./active-report-section";

describe("pickActiveReportSection", () => {
  it("returns null before the first section reaches the marker", () => {
    expect(
      pickActiveReportSection(
        [
          { id: "a", top: 400, boxKey: "a" },
          { id: "b", top: 800, boxKey: "b" },
        ],
        REPORT_SECTION_MARKER_PX,
      ),
    ).toBeNull();
  });

  it("keeps the section whose top has passed the marker", () => {
    expect(
      pickActiveReportSection(
        [
          { id: "mwc", top: -20, boxKey: "mwc" },
          { id: "identity", top: 40, boxKey: "identity" },
          { id: "legal", top: 700, boxKey: "legal" },
        ],
        REPORT_SECTION_MARKER_PX,
      ),
    ).toBe("identity");
  });

  it("stays on the first heading when several share one card", () => {
    expect(
      pickActiveReportSection(
        [
          { id: "off-register-heading", top: 30, boxKey: "card" },
          { id: "non-limited-notice-heading", top: 30, boxKey: "card" },
          { id: "cr-identity-heading", top: 500, boxKey: "identity" },
        ],
        REPORT_SECTION_MARKER_PX,
      ),
    ).toBe("off-register-heading");
  });
});
