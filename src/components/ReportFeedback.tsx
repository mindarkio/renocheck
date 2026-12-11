"use client";

import { useRef, useState } from "react";
import { FEEDBACK_ERROR_ZH } from "@/lib/feedback-copy-zh";
import { FeedbackInline } from "./FeedbackInline";

type StorageValue = "shown" | "dismissed" | "submitted";

function storageKey(fingerprint: string): string {
  return `renocheck:fb:company_report:${fingerprint}`;
}

function readStorage(fingerprint: string): StorageValue | null {
  const key = storageKey(fingerprint);
  try {
    const local = localStorage.getItem(key);
    if (local === "shown" || local === "dismissed" || local === "submitted") {
      return local;
    }
  } catch {
    // private mode: sessionStorage below
  }
  try {
    const session = sessionStorage.getItem(key);
    if (
      session === "shown" ||
      session === "dismissed" ||
      session === "submitted"
    ) {
      return session;
    }
  } catch {
    return null;
  }
  return null;
}

function writeStorage(fingerprint: string, value: StorageValue): void {
  const key = storageKey(fingerprint);
  try {
    localStorage.setItem(key, value);
    return;
  } catch {
    // fall through
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

/** Bottom-of-report rating only. The mid-page slide-in is not mounted. */
export function ReportFeedback({ fingerprint }: { fingerprint: string }) {
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [comment, setComment] = useState("");
  const [phase, setPhase] = useState<"editing" | "submitting" | "done">(() =>
    readStorage(fingerprint) === "submitted" ? "done" : "editing",
  );
  const [error, setError] = useState<string | null>(null);
  const inlineSectionRef = useRef<HTMLElement>(null);

  async function submit() {
    if (!rating || phase !== "editing") return;
    setPhase("submitting");
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          surface: "company_report",
          reportRef: fingerprint,
          rating,
          ...(comment.trim() ? { comment } : {}),
          placement: "inline",
        }),
      });
      if (res.status === 204 || res.status === 404) {
        writeStorage(fingerprint, "submitted");
        setPhase("done");
        return;
      }
    } catch {
      // The page stays usable. The form remains so they can retry.
    }
    setError(FEEDBACK_ERROR_ZH);
    setPhase("editing");
  }

  function changeRating() {
    setError(null);
    setPhase("editing");
  }

  return (
    <div data-feedback-inline="" className="mt-8 w-full sm:mt-10">
      <FeedbackInline
        sectionRef={inlineSectionRef}
        rating={rating}
        comment={comment}
        done={phase === "done"}
        busy={phase === "submitting"}
        error={error}
        onRating={setRating}
        onComment={setComment}
        onSubmit={() => void submit()}
        onChangeRating={changeRating}
      />
    </div>
  );
}
