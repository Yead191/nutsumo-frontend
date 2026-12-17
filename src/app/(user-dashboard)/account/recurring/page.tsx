import type { Metadata } from "next";
import { getMyRecurringPlansAction } from "@/helpers/next-fetch/apiActions/recurringActions";
import { RecurringPlansList } from "@/components/web-pages/recurring/recurring-plans-list";

export const metadata: Metadata = {
  title: "Repeat bookings · Nutsumo",
  description: "Book again and recurring jobs with the professionals you trust.",
};

export default async function CustomerRecurringPage() {
  const res = await getMyRecurringPlansAction();
  return (
    <RecurringPlansList
      plans={res.success && Array.isArray(res.data) ? res.data : []}
      error={res.success ? null : res.message || "Couldn't load your repeat bookings."}
    />
  );
}
