"use client";

import { useEffect, useState } from "react";
import {
  pickActiveReportSection,
  REPORT_SECTION_MARKER_PX,
  type ActiveSectionPoint,
} from "@/lib/active-report-section";

function isLaidOut(el: Element): boolean {
  return el.getClientRects().length > 0;
}

/** Heading when it has a box; otherwise the visible section card. */
function targetFor(id: string): Element | null {
  const heading = document.getElementById(id);
  if (heading && isLaidOut(heading)) return heading;
  const section = document.getElementById(`${id}-section`);
  if (section && isLaidOut(section)) return section;
  if (!heading) return null;
  let node: HTMLElement | null = heading.parentElement;
  while (node) {
    if (isLaidOut(node)) return node;
    node = node.parentElement;
  }
  return null;
}

const boxKeys = new WeakMap<Element, string>();
let boxSeq = 0;

function elementBoxKey(el: Element): string {
  const existing = boxKeys.get(el);
  if (existing) return existing;
  boxSeq += 1;
  const key = `box-${boxSeq}`;
  boxKeys.set(el, key);
  return key;
}

export function useActiveReportSection(ids: readonly string[]): string | null {
  const key = ids.join("\0");
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const idList = key.length > 0 ? key.split("\0") : [];

    function update() {
      const points: ActiveSectionPoint[] = [];
      for (const id of idList) {
        const el = targetFor(id);
        if (!el) continue;
        points.push({
          id,
          top: el.getBoundingClientRect().top,
          boxKey: elementBoxKey(el),
        });
      }
      setActive(pickActiveReportSection(points, REPORT_SECTION_MARKER_PX));
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key]);

  return active;
}
