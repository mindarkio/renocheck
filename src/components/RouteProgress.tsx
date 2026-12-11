"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const SHOW_DELAY_MS = 120;

type PendingNav = { from: string; visible: boolean };

function isModifiedClick(event: MouseEvent): boolean {
  return (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  );
}

/** Internal same-tab navigations. Hash-only and external links stay put. */
function internalNavigationHref(anchor: HTMLAnchorElement): string | null {
  if (anchor.target === "_blank" || anchor.hasAttribute("download")) return null;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#")) return null;
  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  if (
    url.pathname === window.location.pathname &&
    url.search === window.location.search
  ) {
    return null;
  }
  return url.pathname + url.search;
}

/**
 * Thin navy bar during client navigations. It waits briefly so a fast
 * transition does not flash. The bar itself does not move, including when
 * the user prefers reduced motion.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [nav, setNav] = useState<PendingNav | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    function clearTimer() {
      if (timer.current == null) return;
      window.clearTimeout(timer.current);
      timer.current = null;
    }

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || isModifiedClick(event)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (!internalNavigationHref(anchor)) return;
      clearTimer();
      setNav({ from: pathname, visible: false });
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setNav((current) =>
          current && current.from === pathname
            ? { from: pathname, visible: true }
            : current,
        );
      }, SHOW_DELAY_MS);
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimer();
    };
  }, [pathname]);

  if (!nav?.visible || nav.from !== pathname) return null;

  return (
    <div
      role="progressbar"
      aria-label="頁面載入中"
      className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-0.5 bg-primary motion-reduce:transition-none"
    />
  );
}
