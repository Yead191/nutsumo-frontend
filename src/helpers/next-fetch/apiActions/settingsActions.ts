"use server";

import { nextFetch } from "../core/NextFetch";
import { DEFAULT_FEE_RATES, type IFeeRates } from "@/lib/taxCalculator";
import { DEFAULT_REWARD_SETTINGS, type IPublicRewardSettings } from "@/lib/rewards";
import type { IPaymentGateways } from "./paymentActions";

/**
 * Referral programme terms. Rewards are a share of Nutsumo's platform fee on
 * the referred person's first qualifying job (not of the job value).
 */
export interface IPublicReferralSettings {
  enabled: boolean;
  /** % of the platform fee paid to the person who invited. */
  referrerRewardPercent: number;
  /** % of the platform fee paid to the new user (welcome reward). */
  refereeRewardPercent: number;
  maxCombinedPercent: number;
  /** Days a reward stays pending (refund / dispute window). */
  holdDays: number;
  requireVerification: boolean;
  minimumJobAmount: number;
  minimumWithdrawal: number;
  /** Nutsumo's platform fee as a % of the job, e.g. 2.5. */
  platformFeeRate: number;
}

export interface IPublicSettings {
  fees: IFeeRates & { taxRate: number; totalDeductionRate: number };
  referral: IPublicReferralSettings;
  rewards?: Partial<IPublicRewardSettings>;
  /** Which checkout providers are on (same as GET /payments/gateways). */
  payments?: { gateways?: IPaymentGateways };
  updatedAt?: string;
}

/** GET /settings/public: fee rates and referral terms (cached for 5 minutes). */
export async function getPublicSettingsAction() {
  return nextFetch<IPublicSettings>("/settings/public", {
    tags: ["platform-settings"],
    next: { revalidate: 300 },
  });
}

/** The fee rates in force now, or the defaults if they could not be loaded. */
export async function getFeeRatesAction(): Promise<IFeeRates> {
  const res = await getPublicSettingsAction();
  const f = res.success ? res.data?.fees : undefined;
  if (!f) return DEFAULT_FEE_RATES;
  return {
    // Nutsumo charges only the platform fee: no NHIL / GETFund / VAT.
    nhilRate: 0,
    getFundRate: 0,
    platformFeeRate: Number(f.platformFeeRate ?? DEFAULT_FEE_RATES.platformFeeRate),
  };
}

/** Nutsumo Rewards terms in force now, or the defaults if they could not be loaded. */
export async function getRewardSettingsAction(): Promise<IPublicRewardSettings> {
  const res = await getPublicSettingsAction();
  const r = res.success ? res.data?.rewards : undefined;
  return { ...DEFAULT_REWARD_SETTINGS, ...(r || {}) };
}
