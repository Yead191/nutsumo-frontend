"use server";

import { revalidatePath } from "next/cache";
import { nextFetch, type FetchResponse } from "../core/NextFetch";
import { revalidateTags } from "../core/revalidateTags";
import type { BookingStatus } from "./bookingActions";
import type { PaymentProvider } from "./paymentActions";

export type RecurringFrequency =
  | "ONCE"
  | "DAILY"
  | "WEEKLY"
  | "BIWEEKLY"
  | "MONTHLY"
  | "CUSTOM";

export type RecurringPlanStatus =
  | "PENDING_PRO"
  | "ACTIVE"
  | "PAUSED"
  | "CANCELLED"
  | "DECLINED"
  | "ENDED";

/** Schedule stored on a job posted as recurring (never ONCE). */
export interface IRecurrence {
  frequency: Exclude<RecurringFrequency, "ONCE">;
  intervalDays?: number | null;
  daysOfWeek?: number[];
  startDate?: string | null;
  endDate?: string | null;
  autoPay?: boolean;
}

export interface ISavedCard {
  brand?: string | null;
  last4?: string | null;
  expMonth?: number | null;
  expYear?: number | null;
  savedAt?: string | null;
  /** Who keeps the card: Stripe, or Paystack (Ghana). */
  provider?: PaymentProvider | null;
}

export interface IRecurringVisit {
  _id: string;
  bookingNumber: string;
  status: BookingStatus;
  paymentStatus: string;
  paymentSource?: "CHECKOUT" | "AUTO";
  scheduledFor?: string | null;
  occurrenceNumber?: number | null;
  totalAmount: number;
  amountPayable?: number | null;
  paidAt?: string | null;
  createdAt: string;
  job?: string;
}

export interface IRecurringPlanUser {
  _id: string;
  name: string;
  image?: string;
  profileImage?: string;
  email?: string;
  phone?: string;
}

export interface IRecurringPlan {
  _id: string;
  customer: IRecurringPlanUser;
  artisan: IRecurringPlanUser;
  originBooking?: string | null;
  originJob?: string | null;
  title: string;
  description: string;
  location: string;
  category?: { _id: string; name: string } | null;
  amount: number;
  rateType: string;
  frequency: RecurringFrequency;
  intervalDays?: number | null;
  daysOfWeek?: number[];
  startDate: string;
  endDate?: string | null;
  nextRunAt?: string | null;
  status: RecurringPlanStatus;
  autoPay: boolean;
  occurrences: number;
  lastBooking?: Partial<IRecurringVisit> | string | null;
  notes?: string;
  declineReason?: string;
  cancelReason?: string;
  lastPaymentError?: string;
  createdAt: string;
  updatedAt: string;
  visits?: IRecurringVisit[];
  savedCard?: ISavedCard | null;
}

export interface IRebookPayload {
  bookingId: string;
  frequency: RecurringFrequency;
  intervalDays?: number | null;
  daysOfWeek?: number[];
  startDate: string;
  endDate?: string | null;
  notes?: string;
  autoPay?: boolean;
}

export interface IReschedulePayload {
  frequency?: RecurringFrequency;
  intervalDays?: number | null;
  daysOfWeek?: number[];
  nextDate?: string;
  endDate?: string | null;
}

const refresh = async (planId?: string) => {
  await revalidateTags(["recurring", "bookings", "my-bookings"]);
  revalidatePath("/account/recurring");
  revalidatePath("/pro/recurring");
  revalidatePath("/account/bookings");
  if (planId) {
    revalidatePath(`/account/recurring/${planId}`);
    revalidatePath(`/pro/recurring/${planId}`);
  }
};

/** GET /recurring/my  Plans for the signed-in customer or pro (by token role). */
export async function getMyRecurringPlansAction(
  status?: string,
): Promise<FetchResponse<IRecurringPlan[]>> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return nextFetch<IRecurringPlan[]>(`/recurring/my${qs}`, {
    method: "GET",
    cache: "no-store",
  });
}

/** GET /recurring/:id  Plan with its visits (bookings) and the customer's saved card. */
export async function getRecurringPlanAction(
  id: string,
): Promise<FetchResponse<IRecurringPlan>> {
  return nextFetch<IRecurringPlan>(`/recurring/${id}`, {
    method: "GET",
    cache: "no-store",
  });
}

/** POST /recurring/rebook  "Book again" (ONCE) or a recurring plan from a past booking. */
export async function rebookAction(
  payload: IRebookPayload,
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>("/recurring/rebook", {
    method: "POST",
    body: payload,
  });
  if (res.success) await refresh(res.data?._id);
  return res;
}

/** PATCH /recurring/:id/respond  Pro accepts or declines a request. */
export async function respondRecurringPlanAction(
  id: string,
  accept: boolean,
  reason?: string,
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>(`/recurring/${id}/respond`, {
    method: "PATCH",
    body: { accept, ...(reason ? { reason } : {}) },
  });
  if (res.success) await refresh(id);
  return res;
}

async function patchPlan(
  id: string,
  action: "pause" | "resume" | "skip-next",
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>(`/recurring/${id}/${action}`, {
    method: "PATCH",
  });
  if (res.success) await refresh(id);
  return res;
}

export async function pauseRecurringPlanAction(id: string) {
  return patchPlan(id, "pause");
}

export async function resumeRecurringPlanAction(id: string) {
  return patchPlan(id, "resume");
}

export async function skipNextRecurringVisitAction(id: string) {
  return patchPlan(id, "skip-next");
}

/** PATCH /recurring/:id/reschedule  Change how often, the next visit or the end date. */
export async function rescheduleRecurringPlanAction(
  id: string,
  payload: IReschedulePayload,
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>(`/recurring/${id}/reschedule`, {
    method: "PATCH",
    body: payload,
  });
  if (res.success) await refresh(id);
  return res;
}

/** PATCH /recurring/:id/cancel  Customer cancels / withdraws, or pro ends the arrangement. */
export async function cancelRecurringPlanAction(
  id: string,
  reason?: string,
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>(`/recurring/${id}/cancel`, {
    method: "PATCH",
    body: reason ? { reason } : {},
  });
  if (res.success) await refresh(id);
  return res;
}

/** PATCH /recurring/:id/autopay */
export async function setRecurringAutoPayAction(
  id: string,
  autoPay: boolean,
): Promise<FetchResponse<IRecurringPlan>> {
  const res = await nextFetch<IRecurringPlan>(`/recurring/${id}/autopay`, {
    method: "PATCH",
    body: { autoPay },
  });
  if (res.success) await refresh(id);
  return res;
}

/** GET /recurring/payment-method  The customer's saved card (null when none). */
export async function getSavedCardAction(): Promise<FetchResponse<ISavedCard | null>> {
  return nextFetch<ISavedCard | null>("/recurring/payment-method", {
    method: "GET",
    cache: "no-store",
  });
}

/** DELETE /recurring/payment-method */
export async function removeSavedCardAction(): Promise<FetchResponse<null>> {
  const res = await nextFetch<null>("/recurring/payment-method", {
    method: "DELETE",
  });
  if (res.success) await refresh();
  return res;
}

export interface ISavedCardSetupResult {
  provider?: PaymentProvider;
  checkoutUrl: string;
  sessionId: string;
  /** Paystack reference (starts "nts-card-"), Paystack only. */
  reference?: string;
}

/**
 * POST /recurring/payment-method/setup  Page to save a card: Stripe, or
 * Paystack (a GH₵1 card check that is refunded straight away).
 */
export async function setupSavedCardAction(
  provider?: PaymentProvider,
): Promise<FetchResponse<ISavedCardSetupResult>> {
  return nextFetch<ISavedCardSetupResult>("/recurring/payment-method/setup", {
    method: "POST",
    body: provider ? { provider } : {},
  });
}

/**
 * POST /recurring/payment-method/verify  Called while rendering
 * /payment/success?type=card, so it must not revalidate (not allowed during
 * render). Plan pages read with no-store and pick the card up anyway.
 * Pass a Stripe session id, or `{ reference }` for Paystack.
 */
export async function verifySavedCardAction(
  input: string | { reference: string },
): Promise<FetchResponse<ISavedCard | null>> {
  return nextFetch<ISavedCard | null>("/recurring/payment-method/verify", {
    method: "POST",
    body: typeof input === "string" ? { sessionId: input } : { reference: input.reference },
  });
}
