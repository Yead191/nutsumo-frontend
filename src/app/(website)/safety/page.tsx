import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SafetyCentre } from "@/components/web-pages/safety-centre";

export const metadata: Metadata = {
  title: "Safety Centre · Nutsumo",
  description:
    "How Nutsumo protects customers and professionals: escrow payments, support, cancellations, refunds and dispute resolution. Keep every job and payment on Nutsumo.",
};

export default async function SafetyPage() {
  // Pros land on the professional guides first.
  const role = (await cookies()).get("role")?.value;
  return <SafetyCentre initialAudience={role === "ARTISAN" ? "pro" : "customer"} />;
}
