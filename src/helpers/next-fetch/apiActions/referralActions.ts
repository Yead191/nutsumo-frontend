"use server";

import { revalidatePath } from "next/cache";
import { nextFetch, type FetchResponse } from "../core/NextFetch";
import type { IPublicReferralSettings } from "./settingsActions";

export type ReferralRole = "USER" | "ARTISAN";
export type ReferralStatus = "REGISTERED" | "QUALIFIED" | "REJECTED";
export type ReferralEarningKind =
  | "REFERRER_REWARD"
  | "WELCOME_REWARD"
  | "MILESTONE_BONUS"
  | "CAMPAIGN_BONUS";
export type ReferralEarningStatus =
  | "PENDING"
  | "UNDER_REVIEW"
  | "AVAILABLE"
  | "REJECTED"
  | "REVERSED";
export type ReferralTransactionType =
  | "REWARD_PENDING"
  | "REWARD_AVAILABLE"
  | "REWARD_REJECTED"
  | "REWARD_REVERSED"
  | "WITHDRAWAL"
  | "WITHDRAWAL_RETURNED";
export type ReferralWithdrawalMethod = "MOMO" | "BANK" | "NUTSUMO_BALANCE";
export type ReferralWithdrawalStatus = "REQUESTED" | "PAID" | "REJECTED";
export type ReferralMomoNetwork = "MTN" | "VODAFONE" | "AIRTELTIGO";
export type ReferralInviteChannel =
  | "WHATSAPP"
  | "SMS"
  | "FACEBOOK"
  | "X"
  | "TELEGRAM"
  | "EMAIL"
  | "COPY"
  | "SHARE"
  | "OTHER";

export interface IReferralPerson {
  _id: string;
  name: string;
  image?: string;
  role: ReferralRole;
}

export interface IReferralStats {
  invitesSent: number;
  registrations: number;
  customersReferred: number;
  jobSeekersReferred: number;
  firstJobCompleted: number;
  /** Percent of registrations that completed their first job. */
  conversionRate: number;
}

export interface IReferralWallet {
  pending: number;
  underReview: number;
  /** May be negative after a reversal. */
  available: number;
  lifetimeEarned: number;
  withdrawn: number;
  reversed: number;
  currency: string;
  minimumWithdrawal: number;
  canWithdraw: boolean;
}

export interface IReferralCampaign {
  _id: string;
  title: string;
  description?: string;
  type: "MILESTONE" | "PROMOTION";
  threshold: number;
  bonusAmount: number;
  startsAt: string | null;
  endsAt: string | null;
  /** Qualified referrals counted (milestones only). */
  progress: number | null;
  achieved: boolean;
}

export interface IReferralDashboard {
  referralCode: string;
  referralLink: string;
  shareMessage: string;
  program: IPublicReferralSettings;
  stats: IReferralStats;
  wallet: IReferralWallet;
  campaigns: IReferralCampaign[];
  referredBy: IReferralPerson | null;
  referredAt: string | null;
  myWelcome: { status: ReferralStatus; qualifiedAt: string | null } | null;
}

export interface IReferredUser extends IReferralPerson {
  verified: boolean;
  status: ReferralStatus;
  firstJobCompletedAt: string | null;
  reward: { amount: number; status: ReferralEarningStatus } | null;
  joinedAt: string;
}

export interface IReferralEarning {
  _id: string;
  kind: ReferralEarningKind;
  amount: number;
  percent: number | null;
  platformFeeAmount: number | null;
  status: ReferralEarningStatus;
  availableAt?: string | null;
  releasedAt?: string | null;
  reviewNote?: string | null;
  description?: string | null;
  createdAt: string;
  referral?: { referredUser?: { name: string; image?: string; role: ReferralRole } | null } | null;
  campaign?: { title: string; type: "MILESTONE" | "PROMOTION" } | null;
  booking?: { bookingNumber?: string } | null;
}

export interface IReferralTransaction {
  _id: string;
  type: ReferralTransactionType;
  /** Always positive; direction comes from `type`. */
  amount: number;
  /** Available balance after this entry. */
  balanceAfter: number;
  note?: string | null;
  createdAt: string;
}

export interface IReferralWithdrawalDestination {
  accountName?: string;
  bankName?: string;
  accountNumber?: string;
  momoNetwork?: ReferralMomoNetwork;
  momoNumber?: string;
}

export interface IReferralWithdrawal {
  _id: string;
  amount: number;
  method: ReferralWithdrawalMethod;
  destination?: IReferralWithdrawalDestination | null;
  status: ReferralWithdrawalStatus;
  reference?: string | null;
  note?: string | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface IReferralCodeCheck {
  valid: boolean;
  referralCode?: string;
  referrer?: { name: string; image?: string };
  welcomeRewardPercent?: number;
}

type PageParams = { page?: number; limit?: number };

function pageQuery(params: PageParams, extra: Record<string, string | undefined> = {}) {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
  });
  for (const [key, value] of Object.entries(extra)) {
    if (value) query.set(key, value);
  }
  return query.toString();
}

/** GET /referral/me: code, link, programme, stats, wallet, campaigns. */
export async function getMyReferralDashboardAction(): Promise<FetchResponse<IReferralDashboard>> {
  return nextFetch<IReferralDashboard>("/referral/me", { method: "GET", cache: "no-store" });
}

/** GET /referral/my-referrals: people who joined with my link. */
export async function getMyReferralsAction(
  params: PageParams & { role?: ReferralRole } = {},
): Promise<FetchResponse<IReferredUser[]>> {
  return nextFetch<IReferredUser[]>(
    `/referral/my-referrals?${pageQuery(params, { role: params.role })}`,
    { method: "GET", cache: "no-store" },
  );
}

/** GET /referral/earnings: reward history. */
export async function getMyReferralEarningsAction(
  params: PageParams & { status?: ReferralEarningStatus; kind?: ReferralEarningKind } = {},
): Promise<FetchResponse<IReferralEarning[]>> {
  return nextFetch<IReferralEarning[]>(
    `/referral/earnings?${pageQuery(params, { status: params.status, kind: params.kind })}`,
    { method: "GET", cache: "no-store" },
  );
}

/** GET /referral/transactions: referral wallet ledger. */
export async function getMyReferralTransactionsAction(
  params: PageParams = {},
): Promise<FetchResponse<IReferralTransaction[]>> {
  return nextFetch<IReferralTransaction[]>(`/referral/transactions?${pageQuery(params)}`, {
    method: "GET",
    cache: "no-store",
  });
}

/** GET /referral/withdrawals: withdrawal history. */
export async function getMyReferralWithdrawalsAction(
  params: PageParams = {},
): Promise<FetchResponse<IReferralWithdrawal[]>> {
  return nextFetch<IReferralWithdrawal[]>(`/referral/withdrawals?${pageQuery(params)}`, {
    method: "GET",
    cache: "no-store",
  });
}

/** GET /referral/wallet: referral wallet balances. */
export async function getMyReferralWalletAction(): Promise<FetchResponse<IReferralWallet>> {
  return nextFetch<IReferralWallet>("/referral/wallet", { method: "GET", cache: "no-store" });
}

/** POST /referral/withdraw: move available referral earnings out. */
export async function withdrawReferralEarningsAction(payload: {
  amount: number;
  method: ReferralWithdrawalMethod;
  destination?: IReferralWithdrawalDestination;
}): Promise<FetchResponse<IReferralWithdrawal>> {
  const result = await nextFetch<IReferralWithdrawal>("/referral/withdraw", {
    method: "POST",
    body: payload,
  });
  if (result.success) {
    revalidatePath("/account/referrals");
    revalidatePath("/pro/referrals");
    if (payload.method === "NUTSUMO_BALANCE") {
      revalidatePath("/pro");
      revalidatePath("/pro/wallet");
    }
  }
  return result;
}

/** POST /referral/invites: count a share or copy of my link (fire-and-forget). */
export async function logReferralInviteAction(
  channel: ReferralInviteChannel,
): Promise<FetchResponse<unknown>> {
  return nextFetch("/referral/invites", { method: "POST", body: { channel } });
}

/** GET /referral/validate/:code (public): who invited me. */
export async function validateReferralCodeAction(
  code: string,
): Promise<FetchResponse<IReferralCodeCheck>> {
  return nextFetch<IReferralCodeCheck>(`/referral/validate/${encodeURIComponent(code)}`, {
    method: "GET",
    cache: "no-store",
  });
}
