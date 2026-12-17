import Link from "next/link";
import { CalendarSync, ChevronRight, Repeat, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { getImageUrl } from "@/lib/getImageUrl";
import { PLAN_STATUS, ghs, recurrenceText, scheduleText, visitDate, type PlanTone } from "@/lib/recurring";
import type {
  IRecurrence,
  IRecurringPlan,
  RecurringPlanStatus,
} from "@/helpers/next-fetch/apiActions/recurringActions";

const TONES: Record<PlanTone, string> = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  red: "bg-rose-50 text-rose-700 border-rose-200",
  gray: "bg-slate-100 text-slate-700 border-slate-200",
};

export function PlanStatusBadge({ status, className }: { status: RecurringPlanStatus; className?: string }) {
  const s = PLAN_STATUS[status] ?? { label: status, tone: "gray" as const };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold",
        TONES[s.tone],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {s.label}
    </span>
  );
}

/** Booking / payment status chip for a visit row (e.g. "AWAITING_PAYMENT" → "Awaiting payment"). */
export function StatusChip({ value }: { value: string }) {
  const tone: PlanTone =
    value === "COMPLETED" || value === "PAID" || value === "ESCROW_HELD"
      ? "green"
      : value === "CANCELLED" || value === "DISPUTED" || value === "REFUNDED"
        ? "red"
        : value === "AWAITING_PAYMENT" || value === "UNPAID"
          ? "amber"
          : "blue";
  const label =
    value === "ESCROW_HELD"
      ? "In escrow"
      : value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
  return (
    <span className={cn("whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold", TONES[tone])}>
      {label}
    </span>
  );
}

export function Avatar({ name, image, size = 40 }: { name?: string; image?: string; size?: number }) {
  const url = getImageUrl(image);
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 font-display text-xs font-bold text-primary"
      style={{ width: size, height: size }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}

export function PlanCard({ plan, isPro }: { plan: IRecurringPlan; isPro?: boolean }) {
  const other = isPro ? plan.customer : plan.artisan;
  const href = isPro ? `/pro/recurring/${plan._id}` : `/account/recurring/${plan._id}`;
  return (
    <Link
      href={href}
      className="group block rounded-3xl border border-line/80 bg-white p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-md sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          {plan.frequency === "ONCE" ? <RotateCcw className="h-5 w-5" /> : <CalendarSync className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-semibold text-title">{plan.title}</p>
          <p className="mt-0.5 text-xs text-copy">
            {scheduleText(plan)} · {ghs(plan.amount)}
            {plan.frequency !== "ONCE" ? " per visit" : ""}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={other?.name} image={other?.image || other?.profileImage} size={24} />
          <span className="truncate text-xs text-copy">{other?.name}</span>
        </span>
        <span className="flex items-center gap-2">
          {plan.nextRunAt && (plan.status === "ACTIVE" || plan.status === "PENDING_PRO") ? (
            <span className="text-xs font-semibold text-title">Next: {visitDate(plan.nextRunAt)}</span>
          ) : null}
          <PlanStatusBadge status={plan.status} />
        </span>
      </div>
    </Link>
  );
}

/** "Visit N of a recurring plan" card shown on a booking that belongs to a plan. */
export function RecurringVisitLink({
  planId,
  occurrenceNumber,
  scheduledFor,
  isPro,
}: {
  planId: string;
  occurrenceNumber?: number | null;
  scheduledFor?: string | null;
  isPro?: boolean;
}) {
  return (
    <Link
      href={isPro ? `/pro/recurring/${planId}` : `/account/recurring/${planId}`}
      className="group flex items-center gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 transition-colors hover:bg-primary/10"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
        <CalendarSync className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-title">
          {occurrenceNumber ? `Visit ${occurrenceNumber} of a recurring plan` : "Part of a repeat booking"}
        </span>
        <span className="mt-0.5 block text-xs text-copy">
          {scheduledFor ? `Scheduled for ${visitDate(scheduledFor)}. ` : ""}
          {isPro ? "See the full schedule" : "Manage schedule & payments"}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-copy transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Inline "Repeats: Weekly on Mon & Thu until …" for job pages. */
export function RepeatsInline({ recurrence, className }: { recurrence?: IRecurrence | null; className?: string }) {
  if (!recurrence?.frequency) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-medium text-title", className)}>
      <Repeat className="h-3.5 w-3.5 shrink-0 text-primary" />
      <span>
        <span className="font-normal text-muted">Repeats:</span> {recurrenceText(recurrence)}
      </span>
    </span>
  );
}
