"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";

export type RewardTierKey = "BRONZE" | "SILVER" | "GOLD";
export type RewardTransactionType = "EARN" | "BONUS" | "REDEEM" | "RELEASE" | "REVERSE" | "ADJUST";

export interface IRewardTier {
  key: RewardTierKey;
  name: string;
  threshold: number;
  multiplier: number;
}

export interface IRewardNextTier extends IRewardTier {
  pointsToGo: number;
  /** 0..1 progress from the current tier threshold to the next. */
  progress: number;
}

export interface IRewardRules {
  pointsPerCedi: number;
  /** GH₵ value of one point, e.g. 0.01. */
  pointValue: number;
  minRedeemPoints: number;
  maxRedeemPercent: number;
  welcomeBonusPoints: number;
}

export interface IRewardTransaction {
  _id: string;
  type: RewardTransactionType;
  /** Signed: + adds, − spends. */
  points: number;
  balanceAfter: number;
  booking: { _id: string; bookingNumber: string } | null;
  description?: string;
  createdAt: string;
}

export interface IRewardAccount {
  enabled: boolean;
  points: number;
  lifetimePoints: number;
  redeemedPoints: number;
  /** GH₵ value of the current balance. */
  pointsValue: number;
  tier: { key: RewardTierKey; name: string; multiplier: number };
  nextTier: IRewardNextTier | null;
  tiers: IRewardTier[];
  canRedeem: boolean;
  rules: IRewardRules;
  recent: IRewardTransaction[];
}

export interface IRewardPreview {
  enabled: boolean;
  balance: number;
  /** Points that would be used on this booking (0 = not enough points). */
  points: number;
  discount: number;
  amountPayable: number;
  minRedeemPoints: number;
  maxRedeemPercent: number;
}

/** GET /rewards/me: balance, tier, rules and recent activity. */
export async function getMyRewardsAction(): Promise<FetchResponse<IRewardAccount>> {
  return nextFetch<IRewardAccount>("/rewards/me", { method: "GET", cache: "no-store" });
}

/** GET /rewards/me/history: paginated points ledger. */
export async function getMyRewardHistoryAction(
  params: { page?: number; limit?: number } = {},
): Promise<FetchResponse<IRewardTransaction[]>> {
  const q = new URLSearchParams();
  q.set("page", String(params.page ?? 1));
  q.set("limit", String(params.limit ?? 10));
  return nextFetch<IRewardTransaction[]>(`/rewards/me/history?${q.toString()}`, {
    method: "GET",
    cache: "no-store",
  });
}

/** GET /rewards/preview/:bookingId: what using points on this booking would do. */
export async function getRewardPreviewAction(
  bookingId: string,
): Promise<FetchResponse<IRewardPreview>> {
  return nextFetch<IRewardPreview>(`/rewards/preview/${bookingId}`, {
    method: "GET",
    cache: "no-store",
  });
}
