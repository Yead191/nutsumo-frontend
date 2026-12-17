import { redirect } from "next/navigation";
import getProfile from "@/helpers/next-fetch/core/getProfile";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { NavServer } from "@/components/layout/NavServer";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { SafetyNoticeGate } from "@/components/safety/safety-notice";

const items = [
  { href: "/pro", label: "Overview" },
  { href: "/pro/wallet", label: "Wallet" },
  { href: "/pro/earnings", label: "Earnings & Payouts" },
  { href: "/pro/profile", label: "Professional Profile" },
  { href: "/pro/services", label: "Services & Rates" },
  { href: "/pro/portfolio", label: "Portfolio Showcase" },
  { href: "/pro/reputation", label: "Reputation & Badges" },
  { href: "/pro/jobs", label: "Jobs & Schedule" },
  { href: "/pro/recurring", label: "Repeat customers" },
  { href: "/pro/messages", label: "Messages" },
  { href: "/pro/notifications", label: "Notifications" },
  { href: "/pro/reviews", label: "Reviews" },
  { href: "/pro/referrals", label: "Refer & earn" },
  { href: "/pro/password", label: "Password" },
  { href: "/safety", label: "Safety Centre" },
];

export default async function AgentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getProfile();

  // If not authenticated, redirect to login
  if (!user) {
    redirect("/login?redirect=/pro");
  }

  // If authenticated but user role is not ARTISAN, deny access to artisan dashboard
  if (user.role !== "ARTISAN") {
    redirect("/account");
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface pt-20 sm:pt-24">
      <NavServer />
      <div className="container-site flex flex-1 flex-col items-stretch gap-5 pt-5 pb-12 lg:flex-row lg:items-start lg:gap-8 lg:pt-8 lg:pb-16">
        <DashboardSidebar items={items} />
        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col">
          {children}
        </div>
      </div>
      <AssistantWidget />
      <SafetyNoticeGate audience="pro" />
    </div>
  );
}
