import type { IBookingItem } from "@/helpers/next-fetch/apiActions/bookingActions";
import { BookingStageTimeline } from "@/components/shared/BookingStageTimeline";

interface BookingEscrowTrackerProps {
  booking: IBookingItem;
}

/** Customer view of the booking stages (deposit → work → delivery → inspection → completion → payment). */
export function BookingEscrowTracker({ booking }: BookingEscrowTrackerProps) {
  return <BookingStageTimeline booking={booking} audience="customer" />;
}
