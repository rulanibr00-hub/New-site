"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { reviewLimits } from "../lib/review-types";
import { useLocale, useT } from "./locale-provider";

const ratingOptions = [
  [5, "review.excellent"],
  [4, "review.good"],
  [3, "review.okay"],
  [2, "review.bad"],
  [1, "review.terrible"],
] as const;

export function ReviewForm({ tourSlug }: { tourSlug: string }) {
  const t = useT();
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const message = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (sent || error) message.current?.focus();
  }, [sent, error]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourSlug,
          author: String(form.get("author") ?? ""),
          rating: Number(form.get("rating")),
          body: String(form.get("body") ?? ""),
          bookingId: String(form.get("bookingId") ?? ""),
          website: String(form.get("website") ?? ""),
        }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setError(typeof result?.error === "string" && locale === "ru" ? result.error : t("review.failed"));
        return;
      }
      setSent(true);
    } catch {
      setError(controller.signal.aborted
        ? t("review.timeout")
        : t("review.offline"));
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <p className="review-success" role="status" tabIndex={-1} ref={message}>
        {t("review.thanks")}
      </p>
    );
  }

  return (
    <form className="review-form" onSubmit={submit} aria-busy={busy}>
      <h3>{t("review.heading")}</h3>
      <fieldset disabled={busy}>
        <label className="review-field">
          <span>{t("review.name")}</span>
          <input name="author" required minLength={reviewLimits.authorMin} maxLength={reviewLimits.authorMax} autoComplete="given-name" />
        </label>
        <label className="review-field">
          <span>{t("review.rating")}</span>
          <select name="rating" required defaultValue="">
            <option value="" disabled>{t("review.choose")}</option>
            {ratingOptions.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
        <label className="review-field">
          <span>{t("review.text")}</span>
          <textarea name="body" required rows={5} minLength={reviewLimits.bodyMin} maxLength={reviewLimits.bodyMax} />
        </label>
        <label className="review-field">
          <span>{t("review.bookingId")}</span>
          <input name="bookingId" maxLength={20} placeholder="TT-XXXXXXXXXXXX" autoComplete="off" />
          <small>{t("review.bookingHint")}</small>
        </label>
        <div className="review-trap" aria-hidden="true">
          <label>{t("review.website")}<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
      </fieldset>
      <p className="review-note">{t("review.noteBefore")}<a href="/privacy" target="_blank">{t("review.privacyLink")}</a>.</p>
      {error && <p className="review-error" role="alert" tabIndex={-1} ref={message}>{error}</p>}
      <button className="button" type="submit" disabled={busy}>{busy ? t("review.sending") : t("review.send")}</button>
    </form>
  );
}
