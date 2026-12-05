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
    <div className={cn("rounded-3xl border border-line bg-white p-5 sm:p-6 shadow-2xs", className)}>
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

      <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <li
              key={step.key}
              aria-current={step.state === "current" ? "step" : undefined}
              className={cn(
                "rounded-2xl border p-3 transition-colors",
                step.state === "done" && "border-emerald-200 bg-emerald-50/60",
                step.state === "current" && "border-primary bg-primary/5 ring-1 ring-primary/30",
                step.state === "todo" && "border-line bg-smoke/40 opacity-75",
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "grid h-7 w-7 place-items-center rounded-xl",
                    step.state === "done" && "bg-emerald-600 text-white",
                    step.state === "current" && "bg-primary text-white",
                    step.state === "todo" && "bg-slate-200 text-slate-600",
                  )}
                >
                  {step.state === "done" ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="text-[10px] font-bold text-muted">{index + 1}</span>
              </div>
              <p className="mt-2 font-display text-xs font-bold leading-tight text-title">{step.title}</p>
              <p className="mt-0.5 text-[11px] leading-tight text-muted">{step.detail}</p>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 rounded-2xl bg-smoke/70 px-4 py-3 text-xs leading-relaxed text-copy">
        <strong className="text-title">What happens next: </strong>
        {nextStep(booking, audience, isPaid)}
      </p>
    </div>
  );
}
