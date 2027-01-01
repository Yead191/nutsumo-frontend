"use client";

import { BookingHeader } from "./components/BookingHeader";
import { BookingEscrowTracker } from "./components/BookingEscrowTracker";
import { CustomerEscrowActionCard } from "./components/CustomerEscrowActionCard";
import { HiredArtisanCard } from "./components/HiredArtisanCard";
import { bookingContact } from "@/lib/contact-access";
import { BookingContractCard } from "./components/BookingContractCard";
import { CustomerTrackingCard } from "@/components/web-pages/live-tracking/CustomerTrackingCard";
import { BookAgainActions } from "@/components/web-pages/recurring/book-again";
import { RecurringVisitLink } from "@/components/web-pages/recurring/plan-parts";
import { planIdOf } from "@/lib/recurring";
import type { BookingDetailsViewProps } from "./types";

export function BookingDetailsView({ booking, tracking, socketUrl }: BookingDetailsViewProps) {
  const planId = planIdOf(booking.recurringPlan);
  return (
    <div className="space-y-6 max-w-4xl">
      {/* 1. HEADER */}
      <BookingHeader booking={booking} />

      {/* PART OF A RECURRING PLAN */}
      {planId ? (
        <RecurringVisitLink
          planId={planId}
          occurrenceNumber={booking.occurrenceNumber}
          scheduledFor={booking.scheduledFor}
        />
      ) : null}

      {/* 2. ESCROW LIFECYCLE TRACKER */}
      <BookingEscrowTracker booking={booking} />

      {/* 3. ESCROW ACTION CARD (PAYMENT / DELIVERY INSPECTION / COMPLETED) */}
      <CustomerEscrowActionCard booking={booking} />

      {/* BOOK AGAIN / MAKE IT REGULAR */}
      {booking.status === "COMPLETED" ? <BookAgainActions booking={booking} /> : null}

      {/* LIVE TRACKING (on-site jobs, while the professional travels) */}
      {tracking?.isOnSite && (
        <CustomerTrackingCard
          bookingId={booking._id}
          socketUrl={socketUrl}
          initialTracking={tracking}
        />
      )}

      {/* 4. HIRED ARTISAN CONTACT */}
      <HiredArtisanCard artisan={booking.artisan} {...bookingContact(booking)} />

      {/* 5. CONTRACT & TERMS */}
      <BookingContractCard booking={booking} />
    </div>
  );
}
