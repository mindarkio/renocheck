"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getOrCreateAnonId } from "@/lib/anon-id";
import type { RiskReport } from "@/lib/report-schema";

const RETRY_FAILED_ZH = "重新查詢暫時未能完成，請稍後再試。";

type SearchBody = {
  companyName?: string;
  phone?: string;
  br?: string;
};

/**
 * Rebuild the search body from the stored query echo.
 * Registration numbers chosen in the register picker are not on the report,
 * so this rerun is the typed query, not that picked row.
 */
export function searchBodyFromReport(report: RiskReport): SearchBody | null {
  const echo = report.entity.queryEcho.trim();
  if (!echo || echo === "—") return null;
  const parts = echo
    .split(" · ")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  if (report.entity.matchType === "phone") {
    const phone = report.entity.normalizedPhone || parts[parts.length - 1];
    const companyName =
      parts.length > 1 ? parts.slice(0, -1).join(" · ") : undefined;
    return companyName ? { companyName, phone } : { phone };
  }
  if (report.entity.matchType === "br") {
    const br = parts[parts.length - 1];
    const companyName =
      parts.length > 1 ? parts.slice(0, -1).join(" · ") : undefined;
    return companyName ? { companyName, br } : { br };
  }
  return { companyName: echo };
}

export function CompaniesRegistryRetry({ report }: { report: RiskReport }) {
  const router = useRouter();
  const body = searchBodyFromReport(report);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!body) return null;

  async function retry() {
    if (!body || pending) return;
    setPending(true);
    setMessage(null);
    try {
      const anonId = getOrCreateAnonId();
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body,
          ...(anonId ? { anonId } : {}),
          // Explicit marker: a retry repeats an earlier search and never
          // creates or publishes a public company page by itself.
          searchOrigin: "registry_retry",
        }),
      });
      if (!res.ok) {
        setMessage(RETRY_FAILED_ZH);
        return;
      }
      const data = (await res.json()) as {
        fingerprint?: string;
        report?: unknown;
      };
      if (!data.fingerprint) {
        setMessage(RETRY_FAILED_ZH);
        return;
      }
      try {
        sessionStorage.setItem(
          `renocheck:report:${data.fingerprint}`,
          JSON.stringify(data.report),
        );
      } catch {
        // private mode — the report page can still read the API
      }
      router.push(`/report/${data.fingerprint}`);
    } catch {
      setMessage(RETRY_FAILED_ZH);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void retry()}
        disabled={pending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 sm:w-auto"
      >
        {pending ? "查詢中" : "重新查詢"}
      </button>
      {message ? (
        <p className="text-sm text-foreground" aria-live="polite">
          {message}
        </p>
      ) : null}
    </div>
  );
}
