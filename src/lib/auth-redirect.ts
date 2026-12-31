/**
 * Helpers shared by the login / signup / verify pages:
 *  - a safe internal `redirect` / `next` param (same-site paths only)
 *  - blocking Nutsumo staff accounts, which sign in on the staff dashboard.
 */

/**
 * Returns `raw` only when it is a same-site path ("/jobs/123?quote=1").
 * Anything else (absolute URLs, "//evil.com", "/\\evil.com", javascript:)
 * falls back to `fallback`.
 */
export function safeRedirectPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.includes("\\")) return fallback;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return fallback;
  }
  if (value.length > 1000) return fallback;
  try {
    const url = new URL(value, "https://nutsumo.local");
    if (url.origin !== "https://nutsumo.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Reads `redirect` (or `next`) from search params and makes it safe. */
export function redirectFromParams(
  params: { get(name: string): string | null } | null | undefined,
  fallback = "/",
): string {
  return safeRedirectPath(params?.get("redirect") || params?.get("next"), fallback);
}

/** `?redirect=...` suffix (with the given joiner) or "" when there is no custom target. */
export function redirectQuery(target: string | null | undefined, joiner: "?" | "&" = "&"): string {
  const safe = safeRedirectPath(target, "");
  return safe && safe !== "/" ? `${joiner}redirect=${encodeURIComponent(safe)}` : "";
}

export const STAFF_ROLES = ["ADMIN", "SUPER_ADMIN"] as const;

export const STAFF_ACCOUNT_MESSAGE =
  "This is a Nutsumo staff account. Please use the staff dashboard.";

export function isStaffRole(role: string | null | undefined): boolean {
  return Boolean(role && (STAFF_ROLES as readonly string[]).includes(String(role).toUpperCase()));
}

/** `firebase`: the phone is verified with Firebase on this site (no server code). */
export type OtpChannel = "sms" | "email" | "firebase";

/** Link to the code screen. `email` or `phone` is the account identifier. */
export function verifyOtpHref(opts: {
  email?: string;
  phone?: string;
  flow: "verify" | "reset";
  role?: string;
  channel?: OtpChannel | string;
  sentTo?: string;
  /** The account's phone, for verifying it with Firebase after sign-up. */
  phoneNumber?: string;
  redirect?: string | null;
}): string {
  const q = new URLSearchParams();
  if (opts.email) q.set("email", opts.email);
  else if (opts.phone) q.set("phone", opts.phone);
  q.set("flow", opts.flow);
  if (opts.role) q.set("role", opts.role);
  if (opts.channel === "sms" || opts.channel === "email" || opts.channel === "firebase") q.set("channel", opts.channel);
  if (opts.channel === "firebase" && opts.phoneNumber && opts.email) q.set("phoneNumber", opts.phoneNumber);
  if (opts.sentTo) q.set("sentTo", opts.sentTo);
  return "/verify-otp?" + q.toString() + redirectQuery(opts.redirect);
}
