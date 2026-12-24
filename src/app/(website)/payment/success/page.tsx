import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, ArrowRight, Lock, Clock, AlertTriangle, CreditCard, XCircle, RefreshCw, BadgeCheck } from "lucide-react";
import {
  verifyBookingPaymentAction,
  getBookingDetailsAction,
  type IBookingItem,
} from "@/helpers/next-fetch/apiActions/bookingActions";
import { verifySavedCardAction, type ISavedCard } from "@/helpers/next-fetch/apiActions/recurringActions";
import { verifyPaystackPaymentAction } from "@/helpers/next-fetch/apiActions/paymentActions";
import { CardReturnLink } from "@/components/web-pages/recurring/card-return-link";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; provider?: string }>;
}): Promise<Metadata> {
  const { type, provider } = await searchParams;
  if (provider === "paystack") {
    // Paystack sends the customer back here whether or not the payment went through.
    return {
      title: type === "card" ? "Card · Automatic Payments · Nutsumo" : "Payment · Nutsumo",
      description: "Checking your payment on Nutsumo.",
    };
  }
  if (type === "card") {
    return {
      title: "Card Saved · Automatic Payments · Nutsumo",
      description: "Your card is saved for automatic payments on recurring jobs.",
    };
  }
  return {
    title: "Payment Successful · Escrow Deposit Secured · Nutsumo",
    description: "Your escrow payment has been successfully secured on Nutsumo.",
  };
}

interface PaymentSuccessPageProps {
  searchParams: Promise<{
    bookingId?: string;
    session_id?: string;
    /** "card": page to save a card for automatic payments (recurring plans). "membership": pro membership. */
    type?: string;
    /** "paystack" when Paystack sent the customer back (Stripe sends no provider). */
    provider?: string;
    /** Paystack transaction reference (Paystack adds both). */
    reference?: string;
    trxref?: string;
  }>;
}

export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessPageProps) {
  const { bookingId, session_id, type, provider, reference, trxref } = await searchParams;

  const paystackRef = reference || trxref;
  if (provider === "paystack" && paystackRef) {
    return <PaystackReturnView reference={paystackRef} type={type} bookingId={bookingId} />;
  }

  if (type === "card") {
    return <CardSavedView sessionId={session_id} />;
  }

  let booking: IBookingItem | null = null;
  let errorMsg: string | null = null;

  if (session_id) {
    const verifyRes = await verifyBookingPaymentAction(session_id);
    if (verifyRes.success && verifyRes.data) {
      booking = verifyRes.data;
    } else {
      errorMsg = verifyRes.message || "Payment verification in progress";
    }
  }

  // Fallback to fetch booking by bookingId if verify didn't return doc
  if (!booking && bookingId) {
    const bookingRes = await getBookingDetailsAction(bookingId);
    if (bookingRes.success && bookingRes.data) {
      booking = bookingRes.data;
    }
  }

  return <BookingPaidView booking={booking} bookingId={bookingId} />;
}

function BookingPaidView({ booking, bookingId }: { booking: IBookingItem | null; bookingId?: string }) {
  const targetBookingId = booking?._id || bookingId;
  const bookingNumber = booking?.bookingNumber || "CONFIRMED";
  const amount = booking?.totalAmount;
  const jobTitle = booking?.job?.title || "Home Service";

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 pt-28 pb-16 sm:px-6 sm:pb-20 bg-slate-50/50">
      <div className="w-full max-w-xl rounded-3xl border border-line bg-white p-5 sm:p-10 shadow-xl space-y-6 text-center animate-in fade-in zoom-in-95 duration-300">
        {/* SUCCESS ICON */}
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-inner">
          <CheckCircle2 className="h-10 w-10 stroke-[2.2]" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 uppercase tracking-wider mb-2">
            <Lock className="h-3.5 w-3.5" />
            <span>Escrow Deposit Secured</span>
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-title tracking-tight">
            Payment Successfully Held in Escrow!
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
            Your funds are safely protected under Nutsumo Assurance. The professional has been notified to start work immediately.
          </p>
        </div>

        {/* BOOKING INFO TILE */}
        <div className="rounded-2xl border border-line bg-smoke/60 p-4 text-left space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-2 border-b border-line/60">
            <span className="text-muted font-medium">Booking Reference:</span>
            <span className="font-mono font-bold text-title">#{bookingNumber}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-2 border-b border-line/60">
            <span className="text-muted font-medium">Service Scope:</span>
            <span className="min-w-0 max-w-full font-bold text-title truncate sm:max-w-xs">{jobTitle}</span>
          </div>

          {amount !== undefined && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-2 border-b border-line/60">
              <span className="text-muted font-medium">Secured Amount:</span>
              <span className="whitespace-nowrap font-display font-bold text-base tabular-nums text-[#FE375D]">
                GH₵ {amount.toLocaleString()}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="text-muted font-medium">Escrow Status:</span>
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              ESCROW HELD (100% Protected)
            </span>
          </div>
        </div>

        {/* ESCROW GUARANTEE CALLOUT */}
        <div className="rounded-2xl bg-blue-50/70 p-4 border border-blue-100 text-left flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-950 space-y-1">
            <p className="font-bold">How Nutsumo Escrow Protects You:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
              <li>The professional begins work with guaranteed milestone funding.</li>
              <li>Funds are NOT released until you inspect the delivered work.</li>
              <li>You have full control to approve completion or request adjustments.</li>
            </ul>
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          {targetBookingId ? (
            <Link
              href={`/account/bookings/${targetBookingId}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>View Booking & Track Progress</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/account/bookings"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>Go to My Bookings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}

          <DashboardLink />
        </div>
      </div>
    </div>
  );
}

async function CardSavedView({ sessionId }: { sessionId?: string }) {
  const res = sessionId ? await verifySavedCardAction(sessionId) : null;
  return <CardResultView ok={Boolean(res?.success)} card={res?.data} message={res?.message} />;
}

function CardResultView({ ok, card, message }: { ok: boolean; card?: ISavedCard | null; message?: string }) {
  const label = card?.last4 ? `${(card.brand || "Card").toUpperCase()} •••• ${card.last4}` : null;

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 pt-28 pb-16 sm:px-6 sm:pb-20 bg-slate-50/50">
      <div className="w-full max-w-xl rounded-3xl border border-line bg-white p-5 sm:p-10 shadow-xl space-y-6 text-center">
        <div
          className={`mx-auto grid h-20 w-20 place-items-center rounded-3xl border shadow-inner ${
            ok ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-amber-50 text-amber-600 border-amber-100"
          }`}
        >
          {ok ? <CreditCard className="h-10 w-10 stroke-[2.2]" /> : <AlertTriangle className="h-10 w-10 stroke-[2.2]" />}
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-title tracking-tight">
            {ok ? "Card saved for automatic payments" : "We couldn't confirm your card"}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
            {ok
              ? `${label ? `${label} is` : "Your card is"} saved securely. Turn on automatic payments on a recurring plan to pay for each visit without lifting a finger.`
              : message || "The card page didn't finish. Please try saving your card again from your plan."}
          </p>
        </div>

        {ok ? (
          <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-100 text-left flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Your card is charged 2 days before each visit. Payments are held in escrow and only released to your pro
              after you approve the work.
            </p>
          </div>
        ) : null}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <CardReturnLink />
          <DashboardLink />
        </div>
      </div>
    </div>
  );
}

/** Paystack transaction statuses that may still turn into a success. */
const PENDING_STATUSES = ["pending", "ongoing", "processing", "queued"];

/**
 * Paystack sends the customer back to /payment/success whether the payment
 * went through, failed or was closed, so check it before showing success.
 */
async function PaystackReturnView({
  reference,
  type,
  bookingId,
}: {
  reference: string;
  type?: string;
  bookingId?: string;
}) {
  const verify = await verifyPaystackPaymentAction(reference);
  const result = verify.success ? verify.data : undefined;
  const paid = Boolean(result?.paid);
  const status = (result?.status || "").toLowerCase();
  const pending = !paid && PENDING_STATUSES.includes(status);
  const reason = result?.message || (!verify.success ? verify.message : undefined) || undefined;

  const kind =
    type === "card" || result?.type === "SAVE_CARD"
      ? "card"
      : type === "membership" || result?.type === "MEMBERSHIP" || result?.type === "MEMBERSHIP_TRIAL"
        ? "membership"
        : "booking";

  const checkAgainHref = `/payment/success?${new URLSearchParams({
    ...(bookingId ? { bookingId } : {}),
    ...(type ? { type } : {}),
    provider: "paystack",
    reference,
  }).toString()}`;

  if (kind === "card") {
    if (!paid) {
      return (
        <PaymentNotCompletedView
          pending={pending}
          title={pending ? "We're still checking your card" : "Card not saved"}
          reason={reason}
          fallback="The card check didn't finish, so no card was saved. Please try saving your card again from your plan."
          checkAgainHref={pending ? checkAgainHref : undefined}
          action={<CardReturnLink />}
        />
      );
    }
    const saved = await verifySavedCardAction({ reference });
    const card = (saved.success ? saved.data : null) || result?.card || null;
    return (
      <CardResultView
        ok={saved.success || Boolean(result?.card)}
        card={card}
        message={saved.message}
      />
    );
  }

  if (kind === "membership") {
    if (!paid) {
      return (
        <PaymentNotCompletedView
          pending={pending}
          reason={reason}
          checkAgainHref={pending ? checkAgainHref : undefined}
          action={<PrimaryLink href="/pro">Back to your dashboard</PrimaryLink>}
          hideDashboard
        />
      );
    }
    return <MembershipActiveView />;
  }

  const targetBookingId = result?.bookingId || bookingId;
  if (!paid) {
    return (
      <PaymentNotCompletedView
        pending={pending}
        reason={reason}
        checkAgainHref={pending ? checkAgainHref : undefined}
        action={
          <PrimaryLink href={targetBookingId ? `/account/bookings/${targetBookingId}` : "/account/bookings"}>
            {targetBookingId ? "Try paying again" : "Go to My Bookings"}
          </PrimaryLink>
        }
      />
    );
  }

  let booking: IBookingItem | null = null;
  const bookingRes = await verifyBookingPaymentAction(reference, "reference");
  if (bookingRes.success && bookingRes.data) booking = bookingRes.data;
  if (!booking && targetBookingId) {
    const detailsRes = await getBookingDetailsAction(targetBookingId);
    if (detailsRes.success && detailsRes.data) booking = detailsRes.data;
  }
  return <BookingPaidView booking={booking} bookingId={targetBookingId || undefined} />;
}

function PaymentNotCompletedView({
  pending,
  title,
  reason,
  fallback,
  checkAgainHref,
  action,
  hideDashboard,
}: {
  pending?: boolean;
  title?: string;
  reason?: string;
  fallback?: string;
  checkAgainHref?: string;
  action: ReactNode;
  hideDashboard?: boolean;
}) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 pt-28 pb-16 sm:px-6 sm:pb-20 bg-slate-50/50">
      <div className="w-full max-w-xl rounded-3xl border border-line bg-white p-5 sm:p-10 shadow-xl space-y-6 text-center">
        <div
          className={`mx-auto grid h-20 w-20 place-items-center rounded-3xl border shadow-inner ${
            pending ? "bg-amber-50 text-amber-600 border-amber-100" : "bg-rose-50 text-rose-600 border-rose-100"
          }`}
        >
          {pending ? <Clock className="h-10 w-10 stroke-[2.2]" /> : <XCircle className="h-10 w-10 stroke-[2.2]" />}
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-title tracking-tight">
            {title || (pending ? "We're still confirming your payment" : "Payment not completed")}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
            {pending
              ? "If you approved a Mobile Money prompt, it can take a minute to confirm. Check again shortly."
              : fallback || "Your payment didn't go through. You can try again whenever you're ready."}
          </p>
          {reason ? (
            <p className="mt-3 inline-block max-w-md rounded-xl bg-slate-50 px-3 py-2 text-xs text-copy">
              Reason: {reason}
            </p>
          ) : null}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          {checkAgainHref ? (
            <Link
              href={checkAgainHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-6 py-3 text-xs sm:text-sm font-semibold text-title hover:border-title transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Check again</span>
            </Link>
          ) : null}
          {action}
          {hideDashboard ? null : <DashboardLink />}
        </div>
      </div>
    </div>
  );
}

function MembershipActiveView() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 pt-28 pb-16 sm:px-6 sm:pb-20 bg-slate-50/50">
      <div className="w-full max-w-xl rounded-3xl border border-line bg-white p-5 sm:p-10 shadow-xl space-y-6 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-inner">
          <BadgeCheck className="h-10 w-10 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-title tracking-tight">
            Your membership is active
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
            Thanks! Your payment went through and your membership benefits are now on your account.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <PrimaryLink href="/pro">Go to your dashboard</PrimaryLink>
        </div>
      </div>
    </div>
  );
}

function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
    >
      <span>{children}</span>
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

function DashboardLink() {
  return (
    <Link
      href="/account"
      className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-xs sm:text-sm font-semibold text-muted hover:text-title hover:border-title transition-colors cursor-pointer"
    >
      Dashboard
    </Link>
  );
}
