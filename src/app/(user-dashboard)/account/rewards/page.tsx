import type { Metadata } from "next";
import { RewardsPageContent } from "@/components/web-pages/rewards/RewardsPageContent";

export const metadata: Metadata = {
  title: "Nutsumo Rewards · Nutsumo",
  description:
    "Earn points on every completed job, unlock Silver and Gold, and use your points for money off your next booking.",
};

export default function CustomerRewardsPage() {
  return <RewardsPageContent />;
}
