import type { ReactNode } from "react";
import { reportMetaTextClass } from "@/lib/report-tokens";

/** Collapsed ⓘ. Native details so it stays keyboard-reachable and at least 44px on mobile. */
export function ReportInfoTip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="inline-block max-w-full align-middle">
      <summary
        className="inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-full text-sm leading-none text-primary [&::-webkit-details-marker]:hidden"
        aria-label={label}
      >
        <span aria-hidden>ⓘ</span>
      </summary>
      <div className={`mt-1 max-w-[40em] space-y-1 ${reportMetaTextClass}`}>
        {children}
      </div>
    </details>
  );
}
