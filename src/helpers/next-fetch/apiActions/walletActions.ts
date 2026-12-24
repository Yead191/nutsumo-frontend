"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";
import { revalidateTags } from "../core/revalidateTags";
import { revalidatePath } from "next/cache";

export type PayoutMethod = "BANK" | "MOMO";
export type MomoNetwork = "MTN" | "VODAFONE" | "AIRTELTIGO";

export interface IPayoutDestination {
  method: PayoutMethod;
  accountName: string;
  bankName?: string;
  accountNumber?: string;
  momoNetwork?: MomoNetwork;
  momoNumber?: string;
  /** Paystack bank code; required for Paystack bank payouts. */
  bankCode?: string;
}

/** How a withdrawal is sent: Paystack (saved MoMo / bank account) or Stripe. */
export type WithdrawMethod = "PAYSTACK" | "STRIPE";

export interface IWalletLedgerEntry {
  _id: string;
  entryType: "CREDIT_RELEASE" | "DEBIT_WITHDRAW" | "CREDIT_REVERSAL" | "CREDIT_REFERRAL";
  amount: number;
  balanceAfter: number;
  note?: string;
  createdAt: string;
}

export interface IWithdrawalItem {
  _id: string;
  amount: number;
  fee?: number;
  netAmount?: number;
  status: "REQUESTED" | "PROCESSING" | "PAID" | "FAILED";
  method: "BANK" | "MOMO" | "STRIPE" | "PAYSTACK";
  reference?: string;
  failureReason?: string;
  createdAt: string;
}

export interface IArtisanWallet {
  available: number;
  inEscrow: number;
  awaitingRelease: number;
  lifetimeCredited: number;
  lifetimeWithdrawn: number;
  currency: string;
  minimumWithdrawal: number;
  /** Admin-set withdrawal limits and fees (0 = none). */
  maximumWithdrawal?: number;
  withdrawalFeeFlat?: number;
  withdrawalFeeRate?: number;
  completedJobs: number;
  stripeConnected: boolean;
  destination: IPayoutDestination | null;
  /** Paystack payouts are switched on. */
  paystackPayouts?: boolean;
  /** The saved destination is complete enough for a Paystack transfer. */
  paystackReady?: boolean;
  ledger: IWalletLedgerEntry[];
  withdrawals: IWithdrawalItem[];
}

export interface IArtisanDashboard {
  balance: {
    available: number;
    inEscrow: number;
    awaitingRelease: number;
    lifetimeCredited: number;
    lifetimeWithdrawn: number;
  };
  work: {
    pendingQuotes: number;
    acceptedQuotes: number;
    quotesRejected: number;
    quotesWithdrawn: number;
    quotesSent: number;
    awaitingPayment: number;
    activeBookings: number;
    delivered: number;
    completed: number;
    disputed: number;
  };
  presence: {
    liveServices: number;
    servicesInReview: number;
    portfolioItems: number;
    unreadNotifications: number;
  };
  reputation: {
    rating: number;
    reviewsCount: number;
    acceptRate: number;
    responseTimeMinutes: number;
    responseSamples: number;
    completedJobs: number;
  };
  monthly: Array<{ label: string; earned: number; jobs: number }>;
  recentBookings: Array<{
    _id: string;
    bookingNumber?: string;
    status: string;
    payoutStatus?: string;
    artisanPayoutAmount?: number;
    totalAmount?: number;
    updatedAt?: string;
    job?: { _id?: string; title?: string } | string;
  }>;
}

export async function getArtisanDashboardAction(): Promise<
  FetchResponse<IArtisanDashboard>
> {
  return nextFetch<IArtisanDashboard>("/wallet/dashboard", {
    method: "GET",
    cache: "no-store",
    tags: ["artisan-wallet"],
  });
}

export type BookingPayoutStatus = "PENDING" | "APPROVED" | "RELEASED" | "REJECTED";

export interface IEarningsBooking {
  _id: string;
  bookingNumber?: string;
  job?: { _id: string; title?: string } | string | null;
  status: string;
  payoutStatus: BookingPayoutStatus;
  paidAt?: string | null;
  completionDate?: string | null;
  payoutReleasedAt?: string | null;
  totalAmount: number;
  /** Legacy VAT on old bookings only. */
  vatAmount?: number;
  nhilRate?: number;
  nhilAmount?: number;
  getFundLevyRate?: number;
  getFundLevyAmount?: number;
  platformServiceFeeRate?: number;
  platformServiceFeeAmount?: number;
  platformFee?: number;
  artisanPayoutAmount?: number;
}

export interface IArtisanEarnings {
  totals: {
    bookings: number;
    gross: number;
    deductions: {
      /** Legacy VAT from old bookings (usually 0). Show only when > 0. */
      vat?: number;
      nhil: number;
      getFund: number;
      taxes: number;
      platformFee: number;
      total: number;
    };
    net: number;
    payouts: { inEscrow: number; awaitingApproval: number; approved: number; released: number };
  };
  bookings: IEarningsBooking[];
  withdrawals: IWithdrawalItem[];
}

/** GET /wallet/earnings: totals, tax/fee deductions, payout stages, per-job rows. */
export async function getArtisanEarningsAction(params: {
  page?: number;
  limit?: number;
  payoutStatus?: BookingPayoutStatus;
} = {}): Promise<FetchResponse<IArtisanEarnings>> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
    ...(params.payoutStatus ? { payoutStatus: params.payoutStatus } : {}),
  });
  return nextFetch<IArtisanEarnings>(`/wallet/earnings?${query}`, {
    method: "GET",
    cache: "no-store",
    tags: ["artisan-wallet"],
  });
}

export async function getArtisanWalletAction(): Promise<
  FetchResponse<IArtisanWallet>
> {
  return nextFetch<IArtisanWallet>("/wallet", {
    method: "GET",
    cache: "no-store",
    tags: ["artisan-wallet"],
  });
}

export async function connectStripeAccountAction() {
  const result = await nextFetch<{ url: string; connected: boolean }>(
    "/wallet/stripe/connect",
    { method: "POST", cache: "no-store" },
  );
  if (result.success) {
    await revalidateTags(["user-profile"]);
    revalidatePath("/pro");
    revalidatePath("/pro/wallet");
  }
  return result;
}

export async function syncStripeAccountAction() {
  const result = await nextFetch("/wallet/stripe/sync", {
    method: "POST",
    cache: "no-store",
  });
  if (result.success) {
    await revalidateTags(["user-profile"]);
    revalidatePath("/pro");
    revalidatePath("/pro/wallet");
  }
  return result;
}

export async function savePayoutDestinationAction(payload: IPayoutDestination) {
  const result = await nextFetch<IPayoutDestination>("/wallet/destination", {
    method: "PUT",
    body: payload,
    cache: "no-store",
  });
  if (result.success) {
    revalidatePath("/pro");
    revalidatePath("/pro/wallet");
  }
  return result;
}

export async function withdrawWalletAction(amount: number, method?: WithdrawMethod) {
  const result = await nextFetch<IWithdrawalItem>("/wallet/withdraw", {
    method: "POST",
    body: method ? { amount, method } : { amount },
    cache: "no-store",
  });
  if (result.success) {
    revalidatePath("/pro");
    revalidatePath("/pro/wallet");
  }
  return result;
}
