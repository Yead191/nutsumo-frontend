// How a pro charges for a service. The backend stores these in upper case
// (HOURLY, DAILY, ...); the UI keeps them in lower case.
export const RATE_TYPES = ["hourly", "daily", "weekly", "monthly", "fixed"] as const;
export type RateTypeKey = (typeof RATE_TYPES)[number];
export type ApiRateType = Uppercase<RateTypeKey>;

export const RATE_TYPE_LABEL: Record<RateTypeKey, string> = {
  hourly: "Hourly",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  fixed: "Fixed",
};

const SUFFIX: Record<RateTypeKey, string> = {
  hourly: "/hr",
  daily: "/day",
  weekly: "/week",
  monthly: "/month",
  fixed: " fixed",
};

const UNIT: Record<RateTypeKey, string> = {
  hourly: "hour",
  daily: "day",
  weekly: "week",
  monthly: "month",
  fixed: "job",
};

export function asRateType(value?: string | null): RateTypeKey {
  const v = String(value || "").toLowerCase();
  return (RATE_TYPES as readonly string[]).includes(v) ? (v as RateTypeKey) : "hourly";
}

export function toApiRateType(value?: string | null): ApiRateType {
  return asRateType(value).toUpperCase() as ApiRateType;
}

/** "/hr", "/day", "/week", "/month" or " fixed". */
export function rateSuffix(value?: string | null): string {
  return SUFFIX[asRateType(value)];
}

/** "hour", "day", "week", "month" or "job". */
export function rateUnit(value?: string | null): string {
  return UNIT[asRateType(value)];
}
