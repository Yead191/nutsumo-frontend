/**
 * What a customer and a professional may do on one booking, matching the
 * server's rule: messages and calls once the booking is paid, calls only while
 * it's still running. The server has the final say (it also counts their other
 * bookings), so this only decides which buttons to show.
 */
const RUNNING = ["CONFIRMED", "IN_PROGRESS", "DELIVERED", "REVISION_REQUESTED", "DISPUTED"];
const HELD_OR_PAID = ["ESCROW_HELD", "PAID"];

type BookingLike = {
  status?: string | null;
  paymentStatus?: string | null;
  paidAt?: string | Date | null;
};

export function bookingContact(booking: BookingLike | null | undefined): {
  canMessage: boolean;
  canCall: boolean;
} {
  if (!booking) return { canMessage: false, canCall: false };
  const paid = HELD_OR_PAID.includes(booking.paymentStatus || "");
  const running = paid && RUNNING.includes(booking.status || "");
  const wasPaid = paid || Boolean(booking.paidAt) || booking.paymentStatus === "REFUNDED";
  return { canMessage: wasPaid, canCall: running };
}
