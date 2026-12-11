"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { QuoteCompanyConfirm } from "@/components/QuoteCompanyConfirm";
import { QuoteReportSkeleton, QuoteVerifyDialog } from "@/components/QuoteVerifyDialog";
import { holdQuoteCompanyName } from "@/lib/quote-analysis/company-name-handoff";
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
  QUOTE_FILE_RESELECT_ZH,
  QUOTE_PDF_TYPE_ZH,
  QUOTE_PICK_FIRST_ZH,
  QUOTE_RESULT_LEAD_ZH,
  QUOTE_SUBMIT_ZH,
  QUOTE_UPLOAD_NOTICE_ZH,
} from "@/lib/quote-analysis/copy";

/** Flag only. The PDF stays in component state. */
export const QUOTE_FILE_PENDING_KEY = "renocheck:quote-upload-pending";

const QUOTE_DROP_DESKTOP_ZH =
  "點擊選擇 PDF 檔案或拖放到此處（上限 4MB、最多 6 頁）";
const QUOTE_DROP_MOBILE_ZH = "輕觸選擇 PDF 報價單（上限 4MB、最多 6 頁）";

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

type ChecklistItem = { id: string; label: string; status: string; finding: string };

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
  // One id is enough: the locked and the result sections never render together.
  const sectionHeadingId = useId();
  const checkboxRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const ackRef = useRef(false);
  const authedRef = useRef(signedIn);
  const inFlight = useRef(false);
  const flowEpoch = useRef(0);
  const requestAbort = useRef<AbortController | null>(null);
  const confirmedRef = useRef<string | null>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const [file, setFile] = useState<File | null>(null);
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
  const [extracted, setExtracted] = useState<string | null | undefined>(undefined);
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [reportItems, setReportItems] = useState<ChecklistItem[] | null>(null);
  const [showPickFirst, setShowPickFirst] = useState(false);

  useEffect(() => {
    authedRef.current = signedIn;
  }, [signedIn]);

  // The checklist replaces the dialog. Land keyboard focus on its heading.
  useLayoutEffect(() => {
    if (!reportItems) return;
    resultHeadingRef.current?.focus();
  }, [reportItems]);

  useLayoutEffect(() => {
    const input = pdfInputRef.current;
    if (!input) return;
    input.setCustomValidity(file ? "" : QUOTE_PICK_FIRST_ZH);
  }, [file]);

  function rememberFile(next: File | null) {
    fileRef.current = next;
    setFile(next);
    if (next) {
      writeFlag(QUOTE_FILE_PENDING_KEY);
      sendUsageEvent("quote_file_pick");
    }
  }

  function syncInputFile(next: File) {
    const input = pdfInputRef.current;
    if (!input || typeof DataTransfer === "undefined") return;
    try {
      const transfer = new DataTransfer();
      transfer.items.add(next);
      input.files = transfer.files;
    } catch {
      // The chosen file still lives in component state.
    }
  }

  function acceptFile(next: File, syncInput: boolean) {
    if (syncInput) syncInputFile(next);
    pdfInputRef.current?.setCustomValidity("");
    setError(null);
    setShowPickFirst(false);
    rememberFile(next);
    maybeAutoRun();
  }

  function clearChosenFile() {
    fileRef.current = null;
    setFile(null);
    clearFlag(QUOTE_FILE_PENDING_KEY);
    const input = pdfInputRef.current;
    if (input) {
      input.value = "";
      input.setCustomValidity(QUOTE_PICK_FIRST_ZH);
    }
    setError(null);
  }

  function takeDroppedFile(list: FileList | null) {
    const next = list?.[0];
    if (!next) return;
    if (!isPdfFile(next)) {
      setError(QUOTE_PDF_TYPE_ZH);
      return;
    }
    acceptFile(next, true);
  }

  function recordStep(
    mode: "extract" | "full",
    outcome: "ok" | "fail",
    detail?: UsageDetailCode,
  ) {
    if (outcome === "ok" && mode === "extract") {
      sendUsageEvent("quote_extract_ok");
      return;
    }
    if (outcome === "ok") {
      sendUsageEvent("quote_analyze_ok");
      return;
    }
    sendUsageEvent(mode === "full" ? "quote_analyze_fail" : "quote_extract_fail", {
      detail: detail ?? "unknown",
    });
  }

  async function postPdf(mode: "extract" | "full") {
    if (!ackRef.current) {
      setError(QUOTE_ACK_ERROR_ZH);
      checkboxRef.current?.focus();
      recordStep(mode, "fail", "ack");
      return null;
    }
    const chosen = fileRef.current;
    if (!chosen || inFlight.current) return null;
    const epoch = flowEpoch.current;
    const abort = new AbortController();
    requestAbort.current = abort;
    inFlight.current = true;
    setPending(true);
    setError(null);
    const data = new FormData();
    data.set("file", chosen);
    data.set("acknowledged", "1");
    if (mode === "full") {
      if (confirmedRef.current) data.set("confirmedCompanyName", confirmedRef.current);
    }
    sendUsageEvent(mode === "full" ? "quote_analyze_start" : "quote_extract_start");
    try {
      const res = await fetch("/api/quote/analyze", {
        method: "POST",
        body: data,
        signal: abort.signal,
      });
      if (epoch !== flowEpoch.current) return null;
      const body = (await res.json().catch(() => null)) as {
        id?: string;
        error?: string;
        companyName?: string | null;
        items?: ChecklistItem[];
        message?: string;
      } | null;
      if (!res.ok || !body) {
        recordStep(mode, "fail", usageDetailFromError(body?.error));
        setError(body?.message ?? QUOTE_FAILED_ZH);
        return null;
      }
      if (body.id) recordStep("full", "ok");
      else if (mode === "extract" && !body.error) recordStep("extract", "ok");
      else if (mode === "full" && "companyName" in body && !body.error && !body.message) {
        recordStep("full", "fail", "auth_required");
      } else recordStep(mode, "fail", usageDetailFromError(body.error));
      return body;
    } catch {
      if (epoch === flowEpoch.current) {
        recordStep(mode, "fail", "network");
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

  async function submitExtraction() {
    const body = await postPdf("extract");
    if (!body) return;
    if (body.id) {
      // The server saw a session (for example a sign-in in another tab) and ran the full analysis.
      authedRef.current = true;
      setAuthed(true);
      showFull(body, true);
      return;
    }
    // Keep the reselect flag until the checklist finishes or the visitor abandons.
    // A reload after the name step otherwise looks like a blank form.
    const name = typeof body.companyName === "string" ? body.companyName : null;
    setExtracted(name);
  }

  async function submitFull(navigate: boolean) {
    const body = await postPdf("full");
    if (!body) return;
    if (!body.id) {
      if (!("items" in body) && "companyName" in body && !body.message) {
        // Name-only reply: the session is gone, so the server treated this as logged out.
        // This is not a failed analysis. The verification dialog is the next step.
        authedRef.current = false;
        setAuthed(false);
        setModalOpen(true);
        return;
      }
      // A 200 without a row (for example not_quotation) still carries a message.
      setError(body.message ?? QUOTE_FAILED_ZH);
      return;
    }
    showFull(body, navigate);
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

  function maybeAutoRun() {
    if (!ackRef.current || !fileRef.current || extracted !== undefined) return;
    if (authedRef.current) void submitFull(true);
    else void submitExtraction();
  }

  function noteMissingPdf() {
    if (!fileRef.current) setShowPickFirst(true);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    noteMissingPdf();
    if (authedRef.current) await submitFull(true);
    else await submitExtraction();
  }

  function abandonAnalysis() {
    flowEpoch.current += 1;
    requestAbort.current?.abort();
    requestAbort.current = null;
    inFlight.current = false;
    fileRef.current = null;
    ackRef.current = false;
    confirmedRef.current = null;
    clearFlag(QUOTE_FILE_PENDING_KEY);
    setFile(null);
    setAcknowledged(false);
    setExtracted(undefined);
    setNameConfirmed(false);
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
    if (!fileRef.current) {
      setError(QUOTE_FILE_RESELECT_ZH);
      return;
    }
    await submitFull(false);
  }

  const showConfirm = extracted !== undefined;

  return (
    <div className="mt-6 space-y-4">
      {pendingFile && !file && extracted === undefined ? (
        <p className="text-sm leading-relaxed text-foreground" role="status">
          {QUOTE_FILE_RESELECT_ZH}
        </p>
      ) : null}
      {showConfirm ? null : (
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{QUOTE_UPLOAD_NOTICE_ZH}</p>
          <div>
            <label htmlFor="quote-pdf" className="text-sm font-medium text-foreground">
              {QUOTE_FILE_LABEL_ZH}
            </label>
            <input
              ref={pdfInputRef}
              id="quote-pdf"
              name="file"
              type="file"
              accept="application/pdf"
              required
              aria-describedby={
                showPickFirst
                  ? "quote-pdf-hint quote-pdf-pick-first"
                  : "quote-pdf-hint"
              }
              onInvalid={() => setShowPickFirst(true)}
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                if (!next) {
                  rememberFile(null);
                  return;
                }
                if (!isPdfFile(next)) {
                  event.target.value = "";
                  setError(QUOTE_PDF_TYPE_ZH);
                  return;
                }
                acceptFile(next, false);
              }}
              className="sr-only"
            />
            {file ? (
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
                  takeDroppedFile(event.dataTransfer.files);
                }}
              >
                <div className="min-w-0">
                  <p className="break-words text-base font-medium text-foreground">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={clearChosenFile}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground sm:w-auto"
                >
                  移除
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  takeDroppedFile(event.dataTransfer.files);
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
                if (event.target.checked) maybeAutoRun();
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
          {pending && !modalOpen ? (
            <p className="text-sm text-muted-foreground" role="status">
              {QUOTE_ANALYSING_ZH}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending}
            onClick={noteMissingPdf}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-60"
          >
            {QUOTE_SUBMIT_ZH}
          </button>
        </form>
      )}
      {showConfirm ? (
        <QuoteCompanyConfirm
          analysisId="pending"
          extractedFromServer={extracted}
          deferPersist
          onConfirmed={(companyName) => {
            confirmedRef.current = companyName;
            setNameConfirmed(true);
          }}
        />
      ) : null}
      {showConfirm && nameConfirmed && !reportItems ? (
        <section className="mt-8" aria-labelledby={sectionHeadingId}>
          <h2 id={sectionHeadingId} className="text-sm font-semibold text-primary">{QUOTE_ANALYSIS_SECTION_ZH}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{QUOTE_ANALYSIS_LOCKED_ZH}</p>
          <div className="pointer-events-none mt-4 select-none blur-sm motion-reduce:blur-none" aria-hidden="true">
            <QuoteReportSkeleton />
          </div>
          <button
            ref={reopenRef}
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {QUOTE_ANALYSIS_VERIFY_CTA_ZH}
          </button>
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
