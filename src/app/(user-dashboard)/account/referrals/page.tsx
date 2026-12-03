import type { Metadata } from "next";
import { ReferralsPageContent } from "@/components/web-pages/referrals/ReferralsPageContent";

export const metadata: Metadata = {
  title: "Refer & invite · Nutsumo",
  description: "Share your Nutsumo referral link and see who joined through it.",
};

export default function CustomerReferralsPage() {
  return <ReferralsPageContent />;
}
