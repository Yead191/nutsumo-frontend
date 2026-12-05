import type { Metadata } from "next";
import { ArtisanEarnings } from "@/components/web-pages/artisan-dashboard/earnings";
import {
  getArtisanEarningsAction,
  type BookingPayoutStatus,
} from "@/helpers/next-fetch/apiActions/walletActions";

export const metadata: Metadata = {
  title: "Earnings & Payouts · Nutsumo",
};

const PAYOUT_FILTERS: BookingPayoutStatus[] = ["PENDING", "APPROVED", "RELEASED", "REJECTED"];

export default async function ProEarningsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; payoutStatus?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const payoutStatus = PAYOUT_FILTERS.includes(params.payoutStatus as BookingPayoutStatus)
    ? (params.payoutStatus as BookingPayoutStatus)
    : undefined;

  const res = await getArtisanEarningsAction({ page, limit: 10, payoutStatus });

  if (!res.success || !res.data) {
    return (
      <div className="rounded-[20px] border border-line/80 bg-white p-6 text-sm text-copy">
        {res.message || "We couldn't load your earnings. Please try again."}
      </div>
    );
  }

  return (
    <ArtisanEarnings
      data={res.data}
      pagination={res.pagination}
      payoutStatus={payoutStatus}
    />
  );
}
