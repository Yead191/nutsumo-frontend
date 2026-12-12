"use client";

import { Briefcase, Clock, CheckCircle2, TrendingUp } from "lucide-react";
import type { IQuotationItem, IBookingItem } from "../types";

interface ArtisanJobsMetricsProps {
  quotations: IQuotationItem[];
  bookings: IBookingItem[];
}

export function ArtisanJobsMetrics({
  quotations,
  bookings,
}: ArtisanJobsMetricsProps) {
  const activeBookingsCount = bookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "IN_PROGRESS",
  ).length;

  const pendingQuotationsCount = quotations.filter(
    (q) => q.status === "PENDING",
  ).length;

  const acceptedQuotationsCount = quotations.filter(
    (q) => q.status === "ACCEPTED",
  ).length;

  const totalBookedValue = bookings.reduce(
    (acc, b) => acc + (b.totalAmount || 0),
    0,
  );

  return (
    <div className="@container">
    <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3 sm:gap-4">
      {/* ACTIVE CONTRACTS */}
      <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-xs font-semibold text-muted">Active Work</span>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Briefcase className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 truncate font-display text-xl font-bold tabular-nums text-title sm:text-2xl">
          {activeBookingsCount}
        </div>
        <p className="mt-1 text-[11px] text-muted">Confirmed client bookings</p>
      </div>

      {/* PENDING QUOTES */}
      <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-xs font-semibold text-muted">Pending Proposals</span>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 truncate font-display text-xl font-bold tabular-nums text-title sm:text-2xl">
          {pendingQuotationsCount}
        </div>
        <p className="mt-1 text-[11px] text-muted">Awaiting client review</p>
      </div>

      {/* ACCEPTED QUOTES */}
      <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-xs font-semibold text-muted">Won Quotes</span>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 truncate font-display text-xl font-bold tabular-nums text-title sm:text-2xl">
          {acceptedQuotationsCount}
        </div>
        <p className="mt-1 text-[11px] text-muted">Accepted proposals</p>
      </div>

      {/* TOTAL VALUE */}
      <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-xs font-semibold text-muted">Booked Value</span>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 truncate font-display text-xl font-bold tabular-nums text-title sm:text-2xl">
          GH₵{totalBookedValue.toLocaleString()}
        </div>
        <p className="mt-1 text-[11px] text-muted">Total contracts volume</p>
      </div>
    </div>
    </div>
  );
}
