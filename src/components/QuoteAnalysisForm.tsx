"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { QuoteReportSkeleton, QuoteVerifyDialog } from "@/components/QuoteVerifyDialog";
import { holdQuoteCompanyName } from "@/lib/quote-analysis/company-name-handoff";
import { prepareQuoteSelection } from "@/lib/quote-analysis/image-client";
import { quoteUnclearSummaryZh } from "@/lib/quote-analysis/copy";
import { usageDetailFromError, type UsageDetailCode } from "@/lib/usage-event";
import { sendUsageEvent } from "@/lib/usage-events-client";
import {
  QUOTE_ACK_ERROR_ZH,
  QUOTE_ACK_LABEL_ZH,
  QUOTE_ANALYSIS_LOCKED_ZH,
  QUOTE_ANALYSIS_SECTION_ZH,
  QUOTE_ANALYSIS_VERIFY_CTA_ZH,
  QUOTE_ANALYSING_ZH,
  QUOTE_FAILED_ZH,
  QUOTE_FILE_HINT_ZH,
  QUOTE_FILE_LABEL_ZH,
  QUOTE_FILE_MIXED_ZH,
  QUOTE_FILE_RESELECT_ZH,
  QUOTE_FILE_TOO_MANY_ZH,
  QUOTE_IMAGE_HEIC_ZH,
  QUOTE_IMAGE_PREPARE_FAILED_ZH,
  QUOTE_IMAGE_TOTAL_SIZE_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_PENDING_EXPIRED_ZH,
  QUOTE_PICK_FIRST_ZH,
  QUOTE_RESULT_LEAD_ZH,
  QUOTE_SUBMIT_ZH,
  QUOTE_UPLOAD_NOTICE_ZH,
} from "@/lib/quote-analysis/copy";

/** Flag only. The files stay in component state. */
export const QUOTE_FILE_PENDING_KEY = "renocheck:quote-upload-pending";

const QUOTE_DROP_DESKTOP_ZH =
  "點擊選擇 PDF、相片或截圖，或拖放到此處（PDF 上限 4MB、最多 6 頁；圖片最多 6 張、合計 4MB）";
const QUOTE_DROP_MOBILE_ZH =
  "輕觸選擇報價單 PDF、相片或截圖（PDF 上限 4MB、最多 6 頁；圖片最多 6 張、合計 4MB）";

const ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

const PREPARE_MESSAGE = {
  mixed: QUOTE_FILE_MIXED_ZH,
  too_many: QUOTE_FILE_TOO_MANY_ZH,
  type: QUOTE_PDF_TYPE_ZH,
  heic: QUOTE_IMAGE_HEIC_ZH,
  decode: QUOTE_IMAGE_PREPARE_FAILED_ZH,
  size: QUOTE_IMAGE_TOTAL_SIZE_ZH,
} as const;

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

type ChecklistItem = { id: string; label: string; status: string; finding: string };

type AnalyzeBody = {
  id?: string;
  error?: string;
  message?: string;
  companyName?: string | null;
  items?: ChecklistItem[];
  pending?: boolean;
  unclearCount?: number;
  signedIn?: boolean;
};

function readFlag(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    // Private mode can block storage. Nothing sensitive is written.
  }
}

function clearFlag(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function QuoteAnalysisForm({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const sectionHeadingId = useId();
  const checkboxRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const ackRef = useRef(false);
  const authedRef = useRef(signedIn);
  const inFlight = useRef(false);
  const flowEpoch = useRef(0);
  const requestAbort = useRef<AbortController | null>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const summaryHeadingRef = useRef<HTMLHeadingElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [authed, setAuthed] = useState(signedIn);
  const [modalOpen, setModalOpen] = useState(false);
  const pendingFile = useSyncExternalStore(
    () => () => {},
    () => readFlag(QUOTE_FILE_PENDING_KEY),
    () => false,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preparing, setPreparing] = useState(false);
  /** null until the logged-out analysis has been stored. Holds only the count. */
  const [unclearCount, setUnclearCount] = useState<number | null>(null);
  const [reportItems, setReportItems] = useState<ChecklistItem[] | null>(null);
  const [showPickFirst, setShowPickFirst] = useState(false);

  useEffect(() => {
    authedRef.current = signedIn;
  }, [signedIn]);

  // After a reload the stored logged-out result is still bound to this browser's cookie.
  // Restore only the count summary.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/quote/pending", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json().catch(() => null)) as AnalyzeBody | null;
        if (cancelled || !body?.pending || typeof body.unclearCount !== "number") return;
        clearFlag(QUOTE_FILE_PENDING_KEY);
        setUnclearCount(body.unclearCount);
        if (body.signedIn) {
          authedRef.current = true;
          setAuthed(true);
        }
      } catch {
        // No stored result to restore.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    if (!reportItems) return;
    resultHeadingRef.current?.focus();
  }, [reportItems]);

  useLayoutEffect(() => {
    if (unclearCount === null || reportItems) return;
    summaryHeadingRef.current?.focus();
  }, [unclearCount, reportItems]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.setCustomValidity(files.length > 0 ? "" : QUOTE_PICK_FIRST_ZH);
  }, [files]);

  // Native required-checkbox bubble: show the Chinese message instead of the browser's English one.
  useLayoutEffect(() => {
    const box = checkboxRef.current;
    if (!box) return;
    box.setCustomValidity(acknowledged ? "" : QUOTE_ACK_ERROR_ZH);
  }, [acknowledged]);

  function rememberFiles(next: File[]) {
    filesRef.current = next;
    setFiles(next);
    if (next.length > 0) {
      writeFlag(QUOTE_FILE_PENDING_KEY);
      sendUsageEvent("quote_file_pick");
    }
  }

  async function acceptSelection(list: FileList | null) {
    const chosen = list ? Array.from(list) : [];
    if (chosen.length === 0) return;
    setError(null);
    setShowPickFirst(false);
    setPreparing(true);
    try {
      const prepared = await prepareQuoteSelection(chosen);
      if (!prepared.ok) {
        if (inputRef.current) inputRef.current.value = "";
        setError(PREPARE_MESSAGE[prepared.reason]);
        return;
      }
      inputRef.current?.setCustomValidity("");
      rememberFiles(prepared.files);
    } finally {
      setPreparing(false);
    }
  }

  function clearChosenFiles() {
    filesRef.current = [];
    setFiles([]);
    clearFlag(QUOTE_FILE_PENDING_KEY);
    const input = inputRef.current;
    if (input) {
      input.value = "";
      input.setCustomValidity(QUOTE_PICK_FIRST_ZH);
    }
    setError(null);
  }

  function recordStep(outcome: "ok" | "fail", detail?: UsageDetailCode) {
    if (outcome === "ok") {
      sendUsageEvent("quote_analyze_ok");
      return;
    }
    sendUsageEvent("quote_analyze_fail", { detail: detail ?? "unknown" });
  }

  async function postFiles() {
    if (!ackRef.current) {
      setError(QUOTE_ACK_ERROR_ZH);
      checkboxRef.current?.focus();
      recordStep("fail", "ack");
      return null;
    }
    const chosen = filesRef.current;
    if (chosen.length === 0 || inFlight.current) return null;
    const epoch = flowEpoch.current;
    const abort = new AbortController();
    requestAbort.current = abort;
    inFlight.current = true;
    setPending(true);
    setError(null);
    const data = new FormData();
    for (const file of chosen) data.append("file", file);
    data.set("acknowledged", "1");
    sendUsageEvent("quote_analyze_start");
    try {
      const res = await fetch("/api/quote/analyze", {
        method: "POST",
        body: data,
        signal: abort.signal,
      });
      if (epoch !== flowEpoch.current) return null;
      const body = (await res.json().catch(() => null)) as AnalyzeBody | null;
      if (!res.ok || !body) {
        recordStep("fail", usageDetailFromError(body?.error));
        setError(body?.message ?? QUOTE_FAILED_ZH);
        return null;
      }
      if (body.id || body.pending) recordStep("ok");
      else recordStep("fail", usageDetailFromError(body.error));
      return body;
    } catch {
      if (epoch === flowEpoch.current) {
        recordStep("fail", "network");
        setError(QUOTE_FAILED_ZH);
      }
      return null;
    } finally {
      if (requestAbort.current === abort) requestAbort.current = null;
      if (epoch === flowEpoch.current) {
        inFlight.current = false;
        setPending(false);
      }
    }
  }

  /** One analysis per upload, whether signed in or not. */
  async function submitAnalysis() {
    const body = await postFiles();
    if (!body) return;
    if (body.id) {
      authedRef.current = true;
      setAuthed(true);
      showFull(body, true);
      return;
    }
    if (body.pending && typeof body.unclearCount === "number") {
      clearFlag(QUOTE_FILE_PENDING_KEY);
      // The files are no longer needed: the result is stored on the server.
      filesRef.current = [];
      setFiles([]);
      setUnclearCount(body.unclearCount);
      return;
    }
    if (body.message) setError(body.message);
  }

  /** After verification: read the stored result. Never sends the files again. */
  async function claimStoredResult() {
    if (inFlight.current) return;
    const epoch = flowEpoch.current;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/quote/claim", { method: "POST" });
      if (epoch !== flowEpoch.current) return;
      const body = (await res.json().catch(() => null)) as AnalyzeBody | null;
      if (!res.ok || !body?.id) {
        setError(body?.message ?? QUOTE_FAILED_ZH);
        if (res.status === 404) {
          setUnclearCount(null);
          setModalOpen(false);
        }
        return;
      }
      showFull(body, true);
    } catch {
      if (epoch === flowEpoch.current) setError(QUOTE_FAILED_ZH);
    } finally {
      if (epoch === flowEpoch.current) {
        inFlight.current = false;
        setPending(false);
      }
    }
  }

  function showFull(
    body: { id?: string; companyName?: string | null; items?: ChecklistItem[] },
    navigate: boolean,
  ) {
    if (!body.id) return;
    clearFlag(QUOTE_FILE_PENDING_KEY);
    holdQuoteCompanyName(body.id, typeof body.companyName === "string" ? body.companyName : null);
    if (navigate) {
      router.push(`/quote/analyses/${body.id}`);
      router.refresh();
      return;
    }
    setModalOpen(false);
    setReportItems(body.items ?? []);
  }

  function noteMissingFile() {
    if (filesRef.current.length === 0) setShowPickFirst(true);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    noteMissingFile();
    await submitAnalysis();
  }

  function abandonAnalysis() {
    flowEpoch.current += 1;
    requestAbort.current?.abort();
    requestAbort.current = null;
    inFlight.current = false;
    filesRef.current = [];
    ackRef.current = false;
    clearFlag(QUOTE_FILE_PENDING_KEY);
    setFiles([]);
    setAcknowledged(false);
    setUnclearCount(null);
    setReportItems(null);
    setModalOpen(false);
    setError(null);
    setPending(false);
    setShowPickFirst(false);
    requestAnimationFrame(() => document.getElementById("quote-pdf")?.focus());
  }

  const epochAtRender = flowEpoch.current;

  async function afterLogin() {
    if (flowEpoch.current !== epochAtRender) return;
    authedRef.current = true;
    setAuthed(true);
    if (flowEpoch.current !== epochAtRender) return;
    await claimStoredResult();
  }

  const showSummary = unclearCount !== null && !reportItems;
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <div className="mt-6 space-y-4">
      {pendingFile && files.length === 0 && unclearCount === null && !reportItems ? (
        <p className="text-sm leading-relaxed text-foreground" role="status">
          {QUOTE_FILE_RESELECT_ZH}
        </p>
      ) : null}
      {showSummary || reportItems ? null : (
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{QUOTE_UPLOAD_NOTICE_ZH}</p>
          <div>
            <label htmlFor="quote-pdf" className="text-sm font-medium text-foreground">
              {QUOTE_FILE_LABEL_ZH}
            </label>
            <input
              ref={inputRef}
              id="quote-pdf"
              name="file"
              type="file"
              accept={ACCEPT}
              multiple
              required
              aria-describedby={
                showPickFirst
                  ? "quote-pdf-hint quote-pdf-pick-first"
                  : "quote-pdf-hint"
              }
              onInvalid={() => setShowPickFirst(true)}
              onChange={(event) => {
                const next = event.target.files;
                if (!next || next.length === 0) {
                  rememberFiles([]);
                  return;
                }
                void acceptSelection(next);
              }}
              className="sr-only"
            />
            {files.length > 0 ? (
              <div
                className={`mt-2 flex w-full flex-col gap-3 rounded-xl border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                  dragOver ? "border-primary" : "border-border"
                }`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  void acceptSelection(event.dataTransfer.files);
                }}
              >
                <div className="min-w-0">
                  {files.length === 1 ? (
                    <p className="break-words text-base font-medium text-foreground">{files[0]!.name}</p>
                  ) : (
                    <ol className="list-decimal pl-5 text-base font-medium text-foreground">
                      {files.map((file, index) => (
                        <li key={`${index}-${file.name}`} className="break-words">
                          {file.name}
                        </li>
                      ))}
                    </ol>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {files.length > 1 ? `${files.length} 張圖片，合計 ` : ""}
                    {formatFileSize(totalSize)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearChosenFiles}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground sm:w-auto"
                >
                  移除
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  void acceptSelection(event.dataTransfer.files);
                }}
                className={`mt-2 flex min-h-[120px] w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center text-base text-foreground ${
                  dragOver ? "border-primary bg-muted" : "border-border bg-muted/40"
                }`}
              >
                <span className="sm:hidden">{QUOTE_DROP_MOBILE_ZH}</span>
                <span className="hidden sm:inline">{QUOTE_DROP_DESKTOP_ZH}</span>
              </button>
            )}
            <p id="quote-pdf-hint" className="mt-1 text-sm text-muted-foreground">
              {QUOTE_FILE_HINT_ZH}
            </p>
            {showPickFirst ? (
              <p id="quote-pdf-pick-first" className="mt-1 text-sm text-muted-foreground">
                {QUOTE_PICK_FIRST_ZH}
              </p>
            ) : null}
          </div>
          <label className="flex min-h-12 items-start gap-3 py-2 text-sm text-foreground md:py-0">
            <input
              ref={checkboxRef}
              id="quote-ack"
              type="checkbox"
              name="acknowledged"
              value="1"
              checked={acknowledged}
              onChange={(event) => {
                ackRef.current = event.target.checked;
                setAcknowledged(event.target.checked);
                setError(null);
              }}
              required
              className="mt-1 size-5 shrink-0"
              aria-describedby={error && !modalOpen ? "quote-ack-error" : undefined}
            />
            <span>{QUOTE_ACK_LABEL_ZH}</span>
          </label>
          {error && !modalOpen ? (
            <p id="quote-ack-error" className="text-sm text-[var(--brand-coral-emphasis)]" role="alert">
              {error}
            </p>
          ) : null}
          {(pending || preparing) && !modalOpen ? (
            <p className="text-sm text-muted-foreground" role="status">
              {QUOTE_ANALYSING_ZH}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending || preparing}
            onClick={noteMissingFile}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60"
          >
            {QUOTE_SUBMIT_ZH}
          </button>
        </form>
      )}
      {showSummary ? (
        <section className="mt-8" aria-labelledby={sectionHeadingId}>
          <h2
            id={sectionHeadingId}
            ref={summaryHeadingRef}
            tabIndex={-1}
            className="text-sm font-semibold text-primary focus-visible:outline-hidden"
          >
            {QUOTE_ANALYSIS_SECTION_ZH}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-foreground" role="status">
            {quoteUnclearSummaryZh(unclearCount ?? 0)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{QUOTE_ANALYSIS_LOCKED_ZH}</p>
          <div className="pointer-events-none mt-4 select-none blur-sm motion-reduce:blur-none" aria-hidden="true">
            <QuoteReportSkeleton />
          </div>
          {error && !modalOpen ? (
            <p className="mt-3 text-sm text-[var(--brand-coral-emphasis)]" role="alert">
              {error === QUOTE_PENDING_EXPIRED_ZH ? error : error}
            </p>
          ) : null}
          {authed ? (
            <button
              ref={reopenRef}
              type="button"
              disabled={pending}
              onClick={() => void claimStoredResult()}
              className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
            >
              查看完整詳細報告
            </button>
          ) : (
            <button
              ref={reopenRef}
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              {QUOTE_ANALYSIS_VERIFY_CTA_ZH}
            </button>
          )}
        </section>
      ) : null}
      {reportItems ? (
        <section className="mt-8" aria-labelledby={sectionHeadingId}>
          <h2
            id={sectionHeadingId}
            ref={resultHeadingRef}
            tabIndex={-1}
            className="text-sm font-semibold text-primary focus-visible:outline-hidden"
          >
            {QUOTE_ANALYSIS_SECTION_ZH}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{QUOTE_RESULT_LEAD_ZH}</p>
          <ol className="mt-4 space-y-4">
            {reportItems.map((item) => (
              <li key={item.id} className="text-sm leading-relaxed">
                <p className="font-medium text-foreground">{item.label}</p>
                <p className="mt-1 text-muted-foreground">{item.finding}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <QuoteVerifyDialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          requestAnimationFrame(() => reopenRef.current?.focus());
        }}
        onAbandon={abandonAnalysis}
        onVerified={afterLogin}
        verified={authed && !signedIn}
        pending={pending}
        error={modalOpen ? error : null}
        pendingLabel={QUOTE_ANALYSING_ZH}
      />
    </div>
  );
}
