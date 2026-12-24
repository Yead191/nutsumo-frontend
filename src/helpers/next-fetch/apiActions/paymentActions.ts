"use server";

import { nextFetch, type FetchResponse } from "../core/NextFetch";

/** Who takes the money at checkout. Paystack = Ghana Mobile Money + cards (GHS). */
export type PaymentProvider = "stripe" | "paystack";

/** Which providers checkout may offer right now (set by the admin). */
export interface IPaymentGateways {
  stripe: boolean;
  paystack: boolean;
}

/** GET /payments/gateways (public). */
export async function getPaymentGatewaysAction(): Promise<FetchResponse<IPaymentGateways>> {
  return nextFetch<IPaymentGateways>("/payments/gateways", {
    method: "GET",
    tags: ["payment-gateways"],
    next: { revalidate: 60 },
  });
}

export type PaystackPaymentType =
  | "BOOKING_ESCROW_PAYMENT"
  | "SAVE_CARD"
  | "MEMBERSHIP"
  | "MEMBERSHIP_TRIAL";

export interface IPaystackVerifyResult {
  reference: string;
  /** Paystack status: "success", "failed", "abandoned", ... */
  status: string;
  message?: string | null;
  type: PaystackPaymentType | null;
  bookingId?: string | null;
  paid: boolean;
  escrowHeld?: boolean;
  card?: {
    brand?: string | null;
    last4?: string | null;
    expMonth?: number | null;
    expYear?: number | null;
    savedAt?: string | null;
  } | null;
}

/**
 * GET /payments/paystack/verify?reference=...  Called while rendering
 * /payment/success after Paystack sends the browser back (also when the
 * payment was cancelled or failed), so it must not revalidate.
 */
export async function verifyPaystackPaymentAction(
  reference: string,
): Promise<FetchResponse<IPaystackVerifyResult>> {
  return nextFetch<IPaystackVerifyResult>(
    `/payments/paystack/verify?reference=${encodeURIComponent(reference)}`,
    { method: "GET", cache: "no-store" },
  );
}

export interface IPaystackBank {
  name: string;
  code: string;
  type?: string;
}

/** GET /payments/paystack/banks?type=ghipss|mobile_money  Ghana banks or MoMo networks. */
export async function getPaystackBanksAction(
  type: "ghipss" | "mobile_money" = "ghipss",
): Promise<FetchResponse<IPaystackBank[]>> {
  return nextFetch<IPaystackBank[]>(`/payments/paystack/banks?type=${type}`, {
    method: "GET",
    tags: ["paystack-banks"],
    next: { revalidate: 3600 },
  });
}
