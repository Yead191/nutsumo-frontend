"use client";

import { useState } from "react";
import { Star, X, Loader2, CheckCircle2, ShieldCheck, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { confirmBookingCompletionAction } from "@/helpers/next-fetch/apiActions/bookingActions";
import {
  REVIEW_CRITERIA,
  averageOfCriteria,
  type ReviewCriteriaScores,
  type ReviewCriterionKey,
} from "@/lib/reviewCriteria";
import { AiPolishButton } from "@/components/assistant/AiWriteButton";

interface ConfirmCompletionModalProps {
  bookingId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function verdict(score: number) {
  if (score >= 4.5) return "Exceptional";
  if (score >= 3.5) return "Good";
  if (score >= 2.5) return "Average";
  return "Below expectations";
}

export function ConfirmCompletionModal({
  bookingId,
  isOpen,
  onClose,
  onSuccess,
}: ConfirmCompletionModalProps) {
  const [scores, setScores] = useState<ReviewCriteriaScores>({});
  const [hover, setHover] = useState<{ key: ReviewCriterionKey; value: number } | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const overall = averageOfCriteria(scores);
  const scoredCount = REVIEW_CRITERIA.filter((c) => (scores[c.key] ?? 0) > 0).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (overall === null) {
      toast.error("Please score all five criteria.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await confirmBookingCompletionAction(bookingId, {
        rating: overall,
        feedback: feedback.trim() || undefined,
        ...(scores as Record<ReviewCriterionKey, number>),
      });

      if (res.success) {
        toast.success("Job confirmed. The payout goes to the professional after the final check.");
        onSuccess();
        onClose();
      } else {
        toast.error(res.message || "Failed to confirm completion");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={!isSubmitting ? onClose : undefined}
      />

      <div className="relative w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl bg-white p-5 sm:p-8 shadow-2xl border border-line z-10 animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-smoke hover:text-title transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 pr-8">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <CheckCircle2 className="h-6 w-6 stroke-[2]" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-title">Confirm the job is done</h3>
            <p className="text-xs text-muted">
              Rate the professional on five points. Your review helps other clients choose.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* FIVE CRITERIA */}
          <div className="rounded-2xl border border-line bg-white divide-y divide-line/60">
            {REVIEW_CRITERIA.map((criterion) => {
              const value = scores[criterion.key] ?? 0;
              const shown = hover?.key === criterion.key ? hover.value : value;
              return (
                <div key={criterion.key} className="flex flex-col items-start gap-1 px-4 py-2.5 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between min-[420px]:gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-title">{criterion.label}</p>
                    <p className="text-[11px] text-muted">{criterion.hint}</p>
                  </div>
                  <div className="-ml-1 flex shrink-0 items-center min-[420px]:ml-0" role="radiogroup" aria-label={criterion.label}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={value === star}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        onClick={() => setScores((s) => ({ ...s, [criterion.key]: star }))}
                        onMouseEnter={() => setHover({ key: criterion.key, value: star })}
                        onMouseLeave={() => setHover(null)}
                        className="p-1 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* OVERALL */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl bg-smoke/60 px-4 py-3">
            <span className="text-xs font-semibold text-title">Overall rating</span>
            {overall !== null ? (
              <span className="flex items-center gap-1.5 text-sm font-bold text-title">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {overall.toFixed(1)} / 5 · {verdict(overall)}
              </span>
            ) : (
              <span className="text-xs text-muted">{scoredCount} of 5 scored</span>
            )}
          </div>

          {/* FEEDBACK COMMENT */}
          <div>
            <label htmlFor="review-feedback" className="block text-xs font-semibold text-title mb-1.5">
              Your review <span className="text-muted font-normal">(optional)</span>
            </label>
            <textarea
              id="review-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="What went well? What could be better?"
              className="w-full rounded-2xl border border-line bg-smoke/40 p-3 text-base sm:text-sm text-title placeholder:text-muted focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
            />
            <div className="mt-2 flex justify-end">
              <AiPolishButton value={feedback} onChange={setFeedback} field="customer review of the professional" />
            </div>
          </div>

          {/* ESCROW RELEASE NOTICE */}
          <div className="rounded-2xl bg-emerald-50/70 p-3.5 border border-emerald-100 text-xs text-emerald-950 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              By confirming, you say you have inspected the work and are happy with it. Nutsumo
              then releases the escrow payment to the professional. If something is wrong, request
              a revision instead.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 *:justify-center sm:flex-row sm:items-center sm:justify-end sm:gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-full border border-line bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-muted hover:text-title hover:border-title transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || overall === null}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Confirming…</span>
                </>
              ) : (
                <>
                  <ThumbsUp className="h-4 w-4" />
                  <span>Confirm &amp; release payment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
