import type {
  IRecurringPlan,
  RecurringFrequency,
  RecurringPlanStatus,
} from "@/helpers/next-fetch/apiActions/recurringActions";

/** sessionStorage: page to return to after saving a card on Stripe. */
export const CARD_RETURN_KEY = "nutsumo.cardReturnTo";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const FREQUENCY_OPTIONS: { value: RecurringFrequency; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Weekly", hint: "Same day every week" },
  { value: "BIWEEKLY", label: "Every 2 weeks", hint: "Twice a month" },
  { value: "MONTHLY", label: "Monthly", hint: "Same date each month" },
  { value: "DAILY", label: "Daily", hint: "Every day" },
  { value: "CUSTOM", label: "Custom", hint: "Every few days" },
];

export type PlanTone = "green" | "amber" | "blue" | "red" | "gray";

export const PLAN_STATUS: Record<RecurringPlanStatus, { label: string; tone: PlanTone }> = {
  PENDING_PRO: { label: "Waiting for pro", tone: "amber" },
  ACTIVE: { label: "Active", tone: "green" },
  PAUSED: { label: "Paused", tone: "blue" },
  CANCELLED: { label: "Cancelled", tone: "red" },
  DECLINED: { label: "Declined", tone: "red" },
  ENDED: { label: "Ended", tone: "gray" },
};

/** "Weekly on Mon & Thu", "Every 10 days", "One-time booking". */
export function scheduleText(
  p: Pick<IRecurringPlan, "frequency"> & {
    intervalDays?: number | null;
    daysOfWeek?: number[] | null;
  },
) {
  switch (p.frequency) {
    case "ONCE":
      return "One-time booking";
    case "DAILY":
      return "Every day";
    case "WEEKLY": {
      const days = (p.daysOfWeek ?? [])
        .slice()
        .sort((a, b) => a - b)
        .map((d) => WEEKDAYS[d]);
      return days.length > 1 ? `Weekly on ${days.join(" & ")}` : "Every week";
    }
    case "BIWEEKLY":
      return "Every 2 weeks";
    case "MONTHLY":
      return "Every month";
    case "CUSTOM":
      return `Every ${p.intervalDays || 7} days`;
    default:
      return "";
  }
}

/** "Thu 24 Dec" (UTC, so a 09:00 UTC visit never slips a day). */
export function visitDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** "24 Dec 2026" */
export function longDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "YYYY-MM-DD" from an <input type="date"> → ISO at 09:00 UTC (Ghana time). */
export function atNine(ymd: string) {
  return new Date(`${ymd}T09:00:00.000Z`).toISOString();
}

/** ISO → "YYYY-MM-DD" for an <input type="date">. */
export function toYmd(iso?: string | Date | null) {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toISOString().slice(0, 10);
}

/** Local date "YYYY-MM-DD", `offset` days from today. */
export function ymdFromToday(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const ghs = (n: number | null | undefined) =>
  `GH₵ ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** "Weekly on Mon & Thu until 24 Dec 2026" for a job's recurrence. */
export function recurrenceText(r?: {
  frequency: RecurringFrequency;
  intervalDays?: number | null;
  daysOfWeek?: number[] | null;
  endDate?: string | null;
} | null) {
  if (!r?.frequency) return "";
  return `${scheduleText(r)}${r.endDate ? ` until ${longDate(r.endDate)}` : ""}`;
}

/** Bookings carry the plan as an id, or populated. */
export function planIdOf(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && "_id" in (value as Record<string, unknown>)) {
    return String((value as { _id: unknown })._id);
  }
  return null;
}
