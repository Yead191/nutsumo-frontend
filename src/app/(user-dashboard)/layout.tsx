import { redirect } from "next/navigation";
import getProfile from "@/helpers/next-fetch/core/getProfile";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { NavServer } from "@/components/layout/NavServer";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { SafetyNoticeGate } from "@/components/safety/safety-notice";

const items = [
  { href: "/account/bookings", label: "My Bookings" },
  { href: "/account/recurring", label: "Repeat bookings" },
  { href: "/account", label: "Service Requests" },
  { href: "/account/post-job", label: "Post a request" },
  { href: "/account/messages", label: "Messages" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/saved", label: "Saved pros" },
  { href: "/account/rewards", label: "Nutsumo Rewards" },
  { href: "/account/referrals", label: "Refer & earn" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/password", label: "Password" },
  { href: "/safety", label: "Safety Centre" },
];

export default async function UserDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getProfile();

  // If not authenticated, redirect to login
  if (!user) {
    redirect("/login?redirect=/account");
  }

  // If user is an artisan, redirect them to pro dashboard
  if (user.role === "ARTISAN") {
    redirect("/pro");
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
      <SafetyNoticeGate audience="customer" />
    </div>
  );
}
