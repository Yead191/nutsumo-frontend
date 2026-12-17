import type { Metadata } from "next";
import { getMyRecurringPlansAction } from "@/helpers/next-fetch/apiActions/recurringActions";
import { RecurringPlansList } from "@/components/web-pages/recurring/recurring-plans-list";

export const metadata: Metadata = {
  title: "Repeat customers · Nutsumo",
  description: "Regular customers and their book-again requests.",
};

export default async function ProRecurringPage() {
  const res = await getMyRecurringPlansAction();
  return (
    <RecurringPlansList
      isPro
      plans={res.success && Array.isArray(res.data) ? res.data : []}
      error={res.success ? null : res.message || "Couldn't load your repeat customers."}
    />
  );
}
