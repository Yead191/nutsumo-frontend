import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRecurringPlanAction } from "@/helpers/next-fetch/apiActions/recurringActions";
import { RecurringPlanDetail } from "@/components/web-pages/recurring/recurring-plan-detail";

export const metadata: Metadata = {
  title: "Repeat booking · Nutsumo",
};

// Pros who open a customer link (e.g. from a notification) are sent to
// /pro/recurring/[id] by src/proxy.ts before this layout redirects them away.
export default async function CustomerRecurringPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await getRecurringPlanAction(id);
  if (!res.success || !res.data) notFound();
  return <RecurringPlanDetail plan={res.data} />;
}
