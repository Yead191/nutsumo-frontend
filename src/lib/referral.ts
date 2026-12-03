"use client";

/**
 * Keeps the referral code from a `?ref=` link for 30 days, so it survives a
 * redirect (/register -> /signup), a Google signup, or a later visit.
 */
const STORAGE_KEY = "nutsumo_ref";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_RX = /^[A-Za-z0-9]{4,32}$/;

export function normalizeReferralCode(code?: string | null) {
  const value = (code || "").trim().toUpperCase();
  return CODE_RX.test(value) ? value : "";
}

export function saveReferralCode(code?: string | null) {
  const value = normalizeReferralCode(code);
  if (!value || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ code: value, savedAt: Date.now() }),
    );
  } catch {
    // Storage blocked (private mode): the code still works for this visit.
  }
}

export function getReferralCode(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "";
    const { code, savedAt } = JSON.parse(raw) as { code?: string; savedAt?: number };
    if (!code || !savedAt || Date.now() - savedAt > TTL_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return "";
    }
    return normalizeReferralCode(code);
  } catch {
    return "";
  }
}

export function clearReferralCode() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
