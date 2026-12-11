export type ActiveSectionPoint = {
  id: string;
  top: number;
  /** Same key means one laid-out box, such as a collapsed card that holds several headings. */
  boxKey: string;
};

/** Line under the sticky jump bar. A section whose top has reached it is current. */
export const REPORT_SECTION_MARKER_PX = 112;

/**
 * Last distinct box whose top has reached the marker.
 * Headings that share one card stay on the first id.
 */
export function pickActiveReportSection(
  points: readonly ActiveSectionPoint[],
  markerPx: number,
): string | null {
  let current: string | null = null;
  let lastBox: string | null = null;
  for (const point of points) {
    if (point.boxKey === lastBox) continue;
    lastBox = point.boxKey;
    if (point.top <= markerPx) current = point.id;
  }
  return current;
}
