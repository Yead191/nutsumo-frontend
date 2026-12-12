import {
  AlertTriangle,
  Ban,
  Banknote,
  Check,
  ClipboardCheck,
  Lock,
  PackageCheck,
  Play,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/cn";

/** The booking fields the timeline needs (both customer and pro bookings have them). */
export interface StageBooking {
  status: string;
  paymentStatus?: string;
  payoutStatus?: string;
  paidAt?: string | null;
  startDate?: string | null;
  deliveredAt?: string | null;
  completionDate?: string | null;
  customerConfirmedAt?: string | null;
  payoutApprovedAt?: string | null;
  payoutReleasedAt?: string | null;
  revisionCount?: number;
  disputeResolution?: { decision?: string; notes?: string } | null;
}

type Audience = "customer" | "pro";
type StepState = "done" | "current" | "todo";

const fmt = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" })
    : null;

const WORK_STARTED = ["IN_PROGRESS", "DELIVERED", "REVISION_REQUESTED", "COMPLETED"];

function nextStep(b: StageBooking, who: Audience, isPaid: boolean): string {
  const released = b.payoutStatus === "RELEASED";
  switch (b.status) {
    case "AWAITING_PAYMENT":
      return who === "customer"
        ? "Pay the deposit into escrow to confirm the booking. The professional starts once it is secured."
        : "Waiting for the client to pay into escrow. Don't start work yet.";
    case "CONFIRMED":
      return who === "customer"
        ? "Your payment is held safely in escrow. The professional will start work soon."
        : "The deposit is secured. Start the work (and share your trip if it is on-site).";
    case "IN_PROGRESS":
      return who === "customer"
        ? "The professional is working. You will be asked to inspect the work when it is delivered."
        : "When you finish, deliver the work with notes and photos so the client can inspect it.";
    case "DELIVERED":
      return who === "customer"
        ? "Inspect the delivered work: confirm completion to release payment, or request a revision."
        : "The client is inspecting your delivery. They will confirm it or ask for changes.";
    case "REVISION_REQUESTED":
      return who === "customer"
        ? "The professional is making the changes you asked for and will deliver again."
        : "The client asked for changes. Fix them and deliver again.";
    case "COMPLETED":
      if (released)
        return who === "customer"
          ? "All done. The professional has been paid."
          : "Paid. The money is in your Nutsumo balance, ready to withdraw.";
      return who === "customer"
        ? "Job confirmed. Nutsumo is releasing the payment to the professional."
        : b.payoutStatus === "APPROVED"
          ? "Payout approved. It moves into your balance when Nutsumo releases it."
          : "Job confirmed. Your payout is waiting for Nutsumo's approval.";
    case "DISPUTED":
      return "A dispute is open. The escrow payment is frozen while Nutsumo's team reviews the case.";
    case "CANCELLED":
      return isPaid ? "This booking was cancelled." : "This booking was cancelled before payment.";
    default:
      return "";
  }
}

export function BookingStageTimeline({
  booking,
  audience,
  className,
}: {
  booking: StageBooking;
  audience: Audience;
  className?: string;
}) {
  const s = booking.status;
  const isPaid =
    booking.paymentStatus === "ESCROW_HELD" ||
    booking.paymentStatus === "PAID" ||
    Boolean(booking.paidAt);
  const revisions = booking.revisionCount || 0;
  const released = booking.payoutStatus === "RELEASED";

  const steps: Array<{
    key: string;
    title: string;
    detail: string;
    icon: typeof Lock;
    state: StepState;
  }> = [
    {
      key: "deposit",
      title: "Paid into escrow",
      detail: isPaid ? fmt(booking.paidAt) || "Secured" : "Awaiting payment",
      icon: Lock,
      state: isPaid ? "done" : s === "AWAITING_PAYMENT" ? "current" : "todo",
    },
    {
      key: "work",
      title: "Work in progress",
      detail: WORK_STARTED.includes(s)
        ? fmt(booking.startDate) || "Started"
        : s === "CONFIRMED"
          ? "Ready to start"
          : "Not started",
      icon: Play,
      state: WORK_STARTED.includes(s) ? "done" : s === "CONFIRMED" ? "current" : "todo",
    },
    {
      key: "delivery",
      title: s === "REVISION_REQUESTED" ? "Re-delivery" : "Delivered",
      detail:
        s === "REVISION_REQUESTED"
          ? "Changes in progress"
          : ["DELIVERED", "COMPLETED"].includes(s)
            ? fmt(booking.deliveredAt) || "Delivered"
            : s === "IN_PROGRESS"
              ? "Due next"
              : "Not yet",
      icon: s === "REVISION_REQUESTED" ? RefreshCw : PackageCheck,
      state: ["DELIVERED", "COMPLETED"].includes(s)
        ? "done"
        : ["IN_PROGRESS", "REVISION_REQUESTED"].includes(s)
          ? "current"
          : "todo",
    },
    {
      key: "inspection",
      title: "Inspection",
      detail:
        s === "DELIVERED"
          ? audience === "customer"
            ? "Your review needed"
            : "Client reviewing"
          : s === "COMPLETED"
            ? revisions
              ? `Approved after ${revisions} revision${revisions > 1 ? "s" : ""}`
              : "Approved"
            : revisions
              ? `${revisions} revision${revisions > 1 ? "s" : ""} requested`
              : "After delivery",
      icon: ClipboardCheck,
      state: s === "COMPLETED" ? "done" : s === "DELIVERED" ? "current" : "todo",
    },
    {
      key: "completed",
      title: "Completed",
      detail:
        s === "COMPLETED"
          ? fmt(booking.completionDate || booking.customerConfirmedAt) || "Confirmed"
          : "Client confirms",
      icon: Check,
      state: s === "COMPLETED" ? "done" : "todo",
    },
    {
      key: "release",
      title: "Payment released",
      detail: released
        ? fmt(booking.payoutReleasedAt) || "Released"
        : booking.payoutStatus === "APPROVED"
          ? "Approved, releasing"
          : s === "COMPLETED"
            ? "Awaiting approval"
            : "After completion",
      icon: Banknote,
      state: released ? "done" : s === "COMPLETED" ? "current" : "todo",
    },
  ];

  const banner =
    s === "DISPUTED"
      ? { tone: "rose", icon: AlertTriangle, text: "Dispute open: the escrow payment is frozen while Nutsumo reviews the case." }
      : s === "CANCELLED"
        ? {
            tone: "slate",
            icon: Ban,
            text:
              booking.disputeResolution?.decision === "REFUND_CUSTOMER"
                ? "Cancelled after a dispute: the client was refunded."
                : "This booking was cancelled.",
          }
        : null;

  return (
    <div className={cn("min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6 shadow-2xs", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-title">Booking progress</h3>
        {revisions > 0 && s !== "COMPLETED" && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
            Revision {revisions}
          </span>
        )}
      </div>

      {banner && (
        <div
          className={cn(
            "mt-3 flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs",
            banner.tone === "rose"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-line bg-smoke text-copy",
          )}
        >
          <banner.icon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {booking.disputeResolution?.decision && s !== "DISPUTED" && (
        <div className="mt-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-950">
          <p className="font-semibold">
            Dispute resolved by Nutsumo:{" "}
            {booking.disputeResolution.decision === "RELEASE_TO_ARTISAN"
              ? "payment released to the professional"
              : booking.disputeResolution.decision === "REFUND_CUSTOMER"
                ? "client refunded"
                : "work resumed"}
          </p>
          {booking.disputeResolution.notes && (
            <p className="mt-1 whitespace-pre-line opacity-90">{booking.disputeResolution.notes}</p>
          )}
        </div>
      )}

      {/*
        Sized by its own width (container query), not the viewport: this card
        sits in narrow columns on some pages. Narrow → vertical timeline;
        wide → horizontal stepper with connector lines and labels below.
      */}
      <div className="@container mt-5">
        <ol className="flex flex-col @2xl:flex-row @2xl:items-start">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isLast = index === steps.length - 1;
            return (
              <li
                key={step.key}
                aria-current={step.state === "current" ? "step" : undefined}
                className={cn(
                  "relative flex min-w-0 gap-3 pb-5 last:pb-0",
                  "@2xl:flex-1 @2xl:basis-0 @2xl:flex-col @2xl:items-center @2xl:gap-0 @2xl:pb-0 @2xl:text-center",
                )}
              >
                {!isLast && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-[15px] top-9 bottom-1 w-0.5 rounded-full",
                      "@2xl:left-[calc(50%+22px)] @2xl:right-[calc(-50%+22px)] @2xl:top-[15px] @2xl:bottom-auto @2xl:h-0.5 @2xl:w-auto",
                      step.state === "done" ? "bg-emerald-400" : "bg-line",
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full",
                    step.state === "done" && "bg-emerald-600 text-white",
                    step.state === "current" && "bg-primary text-white ring-4 ring-primary/15",
                    step.state === "todo" && "border border-line bg-white text-slate-400",
                  )}
                >
                  {step.state === "done" ? <Check className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1 pt-1 @2xl:mt-2.5 @2xl:w-full @2xl:flex-none @2xl:px-1 @2xl:pt-0">
                  <p
                    className={cn(
                      "font-display text-sm font-bold leading-snug @2xl:text-xs @2xl:text-balance",
                      step.state === "todo" ? "text-copy" : "text-title",
                      step.state === "current" && "text-primary",
                    )}
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-muted @2xl:text-[11px] @2xl:text-balance">
                    {step.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="mt-4 rounded-2xl bg-smoke/70 px-4 py-3 text-xs leading-relaxed text-copy">
        <strong className="text-title">What happens next: </strong>
        {nextStep(booking, audience, isPaid)}
      </p>
    </div>
  );
}
