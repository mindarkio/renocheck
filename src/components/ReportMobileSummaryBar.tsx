"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { requestReportSection } from "@/components/report-section-events";
import { useActiveReportSection } from "@/components/use-active-report-section";
import { reportCardHeaderBandLabel } from "@/lib/report-card-legal-degraded-ui";
import {
  buildReportTocEntries,
  reportSectionShortLabel,
} from "@/lib/report-section-toc";
import type { RiskReport } from "@/lib/report-schema";

/**
 * Appears only after the summary card has scrolled away. Desktop keeps the
 * right-hand sidebar. The jump control opens a side panel, not a dropdown.
 */
export function ReportMobileSummaryBar({ report }: { report: RiskReport }) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const bandLabel = reportCardHeaderBandLabel(report);
  const entries = buildReportTocEntries(report);
  const activeId = useActiveReportSection(entries.map((entry) => entry.id));
  const activeShort = activeId
    ? reportSectionShortLabel(
        activeId,
        entries.find((entry) => entry.id === activeId)?.label ?? "",
      )
    : "";
  const line = `風險：${bandLabel}`;

  useEffect(() => {
    const hero = document.getElementById("report-hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry ? !entry.isIntersecting : false);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const panel = document.getElementById(panelId);
    const previously = document.activeElement as HTMLElement | null;
    panel?.querySelector<HTMLElement>("button, a")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>("button, a")];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    const desktop =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(min-width: 1024px)")
        : null;
    const onDesktop = () => {
      if (desktop?.matches) setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    desktop?.addEventListener("change", onDesktop);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      desktop?.removeEventListener("change", onDesktop);
      previously?.focus?.();
    };
  }, [open, panelId]);

  if (!visible) return null;

  return (
    <div
      className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur lg:hidden"
      data-testid="report-mobile-summary"
    >
      <div className="flex min-h-12 items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={line}>
          {line}
        </p>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex min-h-12 max-w-[70%] shrink-0 items-center gap-1.5 px-2 text-sm font-medium text-primary"
        >
          {activeShort ? <span className="sr-only">目前：{activeShort}</span> : null}
          {activeShort ? (
            <span
              aria-hidden
              data-testid="report-jump-current"
              className="max-w-[6.5rem] truncate font-normal text-foreground"
            >
              {activeShort}
            </span>
          ) : null}
          <span>{open ? "快速跳轉 ▴" : "快速跳轉 ▾"}</span>
        </button>
      </div>
      {open
        ? createPortal(
            <div className="fixed inset-0 z-[70] lg:hidden">
              <button
                type="button"
                aria-label="關閉快速跳轉"
                className="absolute inset-0 bg-foreground/40"
                onClick={() => setOpen(false)}
              />
              <div
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-label="快速跳轉"
                data-testid="report-jump-panel"
                className="absolute inset-y-0 right-0 flex w-[min(20rem,86vw)] flex-col border-l border-border bg-card text-foreground shadow-xl"
              >
                <div className="flex min-h-12 items-center justify-between border-b border-border px-4">
                  <p className="text-sm font-semibold text-foreground">快速跳轉</p>
                  <button
                    type="button"
                    className="inline-flex min-h-12 items-center px-2 text-sm font-medium text-primary"
                    onClick={() => setOpen(false)}
                  >
                    關閉
                  </button>
                </div>
                <nav aria-label="快速跳轉" className="flex-1 overflow-y-auto px-2 py-2">
                  <ul className="list-none space-y-1 p-0">
                    {entries.map((entry) => {
                      const current = entry.id === activeId;
                      return (
                        <li key={entry.id}>
                          <a
                            href={`#${entry.id}`}
                            aria-current={current ? "location" : undefined}
                            onClick={(event) => {
                              event.preventDefault();
                              setOpen(false);
                              requestReportSection(entry.id);
                            }}
                            className={`flex min-h-12 items-center gap-2 rounded-md border-l-2 px-3 text-[15px] leading-relaxed ${
                              current
                                ? "border-primary bg-muted font-semibold text-foreground"
                                : "border-transparent text-primary"
                            }`}
                          >
                            <span className="min-w-0 flex-1 break-words">{entry.label}</span>
                            {current ? (
                              <span className="shrink-0 text-xs font-medium text-primary">目前</span>
                            ) : null}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
