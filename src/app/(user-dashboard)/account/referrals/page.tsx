import type { Metadata } from "next";
import { ReferralsPageContent } from "@/components/web-pages/referrals/ReferralsPageContent";

export const metadata: Metadata = {
  title: "Refer & earn · Nutsumo",
  description:
    "Invite anyone to Nutsumo with your referral link and earn a share of Nutsumo's fee when they complete their first job.",
};

export default function CustomerReferralsPage() {
  return <ReferralsPageContent fallbackRole="USER" />;
}
