"use client";

import { useRouter } from "next/navigation";

/** Returns to the report the reader opened this page from. */
export function ReportReturnButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
    >
      ← 返回
    </button>
  );
}
