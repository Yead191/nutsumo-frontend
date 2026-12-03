"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";

export interface IReferralPerson {
  _id: string;
  name: string;
  image?: string;
  role: "USER" | "ARTISAN";
}

export interface IReferralSummary {
  referralCode: string;
  referralLink: string;
  totalReferred: number;
  customersReferred: number;
  professionalsReferred: number;
  referredBy: IReferralPerson | null;
  referredAt: string | null;
}

export interface IReferredUser extends IReferralPerson {
  verified: boolean;
  joinedAt: string;
}

export interface IReferralCodeCheck {
  valid: boolean;
  referralCode?: string;
  referrer?: { name: string; image?: string };
}

export async function getMyReferralSummaryAction(): Promise<
  FetchResponse<IReferralSummary>
> {
  return nextFetch<IReferralSummary>("/referral/me", {
    method: "GET",
    cache: "no-store",
  });
}

export async function getMyReferralsAction(params: {
  page?: number;
  limit?: number;
  role?: "USER" | "ARTISAN";
} = {}): Promise<FetchResponse<IReferredUser[]>> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
    ...(params.role ? { role: params.role } : {}),
  });
  return nextFetch<IReferredUser[]>(`/referral/my-referrals?${query}`, {
    method: "GET",
    cache: "no-store",
  });
}

export async function validateReferralCodeAction(
  code: string,
): Promise<FetchResponse<IReferralCodeCheck>> {
  return nextFetch<IReferralCodeCheck>(
    `/referral/validate/${encodeURIComponent(code)}`,
    { method: "GET", cache: "no-store" },
  );
}
