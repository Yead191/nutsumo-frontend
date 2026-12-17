import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRecurringPlanAction } from "@/helpers/next-fetch/apiActions/recurringActions";
import { RecurringPlanDetail } from "@/components/web-pages/recurring/recurring-plan-detail";

export const metadata: Metadata = {
  title: "Repeat customer · Nutsumo",
};

export default async function ProRecurringPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await getRecurringPlanAction(id);
  if (!res.success || !res.data) notFound();
  return <RecurringPlanDetail plan={res.data} isPro />;
}
