"use client";

import Link from "next/link";
import {
  Calendar,
  MapPin,
  ArrowRight,
  ShieldCheck,
  User,
  MessageSquare,
  Receipt,
  Clock,
  Briefcase,
} from "lucide-react";
import type { IBookingItem } from "../types";
import { bookingFeeBreakdown, DEFAULT_FEE_RATES, type IFeeRates } from "@/lib/taxCalculator";
import { bookingContact } from "@/lib/contact-access";

interface ArtisanBookingsListProps {
  bookings: IBookingItem[];
  /** Live fee rates, used only for bookings without stored amounts. */
  feeRates?: IFeeRates;
}

export function ArtisanBookingsList({ bookings, feeRates = DEFAULT_FEE_RATES }: ArtisanBookingsListProps) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-smoke/40 px-5 py-10 text-center sm:p-12">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4">
          <Briefcase className="h-7 w-7" />
        </div>
        <h3 className="font-display text-lg font-bold text-title">
          No active contracts yet
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-muted max-w-md mx-auto">
          When clients accept your quotations, your active contracts and schedules will appear right here with full client contact and payment protection.
        </p>
        <Link
          href="/jobs"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-xs font-semibold shadow-xs transition-all hover:scale-[1.02]"
        >
          <span>Browse Available Jobs &rarr;</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const jobTitle = booking.job?.title || "Contract Service";
        const location = booking.job?.location || "Accra, Ghana";
        const clientName = booking.customer?.name || "Verified Client";
        const clientId = booking.customer?._id;

        const scheduledDate = booking.startDate
          ? new Date(booking.startDate).toLocaleDateString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : booking.job?.preferredDate
            ? new Date(booking.job.preferredDate).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "To be coordinated";

        return (
          <div
            key={booking._id}
            className="rounded-3xl border border-line bg-white p-5 sm:p-6 shadow-xs hover:border-slate-300 transition-all space-y-4"
          >
            {/* TOP ROW */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-muted">
                  #{booking.bookingNumber || booking._id.slice(-8).toUpperCase()}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    booking.status === "AWAITING_PAYMENT"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : booking.status === "CONFIRMED"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : booking.status === "IN_PROGRESS"
                          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                          : booking.status === "DELIVERED"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  <span>
                    {booking.status === "AWAITING_PAYMENT"
                      ? "Awaiting Client Escrow"
                      : booking.status === "CONFIRMED"
                        ? "Ready to Start"
                        : booking.status.replace(/_/g, " ")}
                  </span>
                </span>
              </div>

              <div className="ml-auto text-right">
                <div className="whitespace-nowrap font-display text-lg font-bold tabular-nums text-title">
                  GH₵{booking.totalAmount?.toLocaleString()}
                  <span className="text-[10px] text-muted font-normal ml-1">
                    ({booking.rateType || "FIXED"})
                  </span>
                </div>
                {booking.totalAmount !== undefined && (
                  <span className="text-[10px] text-emerald-700 font-semibold block" title="After the Nutsumo platform fee. No taxes.">
                    Your net payout: GH₵
                    {bookingFeeBreakdown(booking, feeRates).netPayoutAmount.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {/* TITLE & CLIENT DETAILS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="min-w-0">
                <h4 className="break-words font-display text-base font-bold text-title">
                  {jobTitle}
                </h4>

                <div className="mt-2 space-y-1 text-xs text-muted">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted shrink-0" />
                    <span className="min-w-0 break-words">{location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-muted shrink-0" />
                    <span>Schedule: {scheduledDate}</span>
                  </div>
                </div>
              </div>

              {/* CLIENT CONTACT CARD */}
              <div className="min-w-0 rounded-2xl bg-smoke/70 p-3.5 border border-line/70 text-xs space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                  Client Contact
                </span>
                <div className="flex items-center gap-2 font-bold text-title">
                  <User className="h-3.5 w-3.5 shrink-0 text-muted" />
                  <span className="truncate">{clientName}</span>
                </div>
                {clientId && bookingContact(booking).canMessage ? (
                  <Link
                    href={`/pro/messages?recipient=${clientId}`}
                    className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span>Message client on Nutsumo</span>
                  </Link>
                ) : null}
              </div>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="pt-3 border-t border-line/60 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
              <span className="text-muted">
                Payment Status:{" "}
                <strong className="text-title font-semibold">
                  {booking.paymentStatus || "ESCROW HELD"}
                </strong>
              </span>

              {booking.job?._id ? (
                <Link
                  href={`/pro/jobs/${booking.job._id}`}
                  className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                >
                  <span>View Contract Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
