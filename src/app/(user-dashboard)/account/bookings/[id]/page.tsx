import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBookingDetailsAction } from "@/helpers/next-fetch/apiActions/bookingActions";
import { BookingDetailsView } from "@/components/web-pages/customer-dashboard/booking-details";
import { getTrackingAction } from "@/helpers/next-fetch/apiActions/trackingActions";

const TRACKABLE = ["CONFIRMED", "IN_PROGRESS", "REVISION_REQUESTED"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const res = await getBookingDetailsAction(id);
  if (!res.success || !res.data) {
    return { title: "Booking Details · Nutsumo" };
  }
  return {
    title: `Booking #${res.data.bookingNumber} · Nutsumo`,
    description: `Confirmed booking with ${res.data.artisan?.name || "verified professional"}`,
  };
}

export default async function CustomerBookingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await getBookingDetailsAction(id);

  if (!res.success || !res.data) {
    notFound();
  }

  // Live tracking only matters while the booking is active.
  const trackingRes = TRACKABLE.includes(res.data.status)
    ? await getTrackingAction(id)
    : null;
  const socketUrl =
    process.env.SOCKET_URL || new URL(process.env.BASE_URL || "http://localhost:5005").origin;

  return (
    <BookingDetailsView
      booking={res.data}
      tracking={trackingRes?.success ? trackingRes.data ?? null : null}
      socketUrl={socketUrl}
    />
  );
}
