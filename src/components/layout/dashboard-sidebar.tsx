"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  Briefcase,
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  CreditCard,
  DollarSign,
  Layers,
  Award,
  FileCheck,
  Gem,
  Gift,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/cn";

function getSidebarIcon(label: string) {
  const norm = label.toLowerCase();
  if (norm.includes("reward")) return Gem;
  if (norm.includes("refer") || norm.includes("invite")) return Gift;
  if (norm.includes("booking")) return CalendarCheck;
  if (norm.includes("dashboard") || norm.includes("overview")) return LayoutDashboard;
  if (norm.includes("post")) return PlusCircle;
  if (norm.includes("request") || norm.includes("job")) return ClipboardList;
  if (norm.includes("message")) return MessageSquare;
  if (norm.includes("saved")) return Bookmark;
  if (norm.includes("notification")) return Bell;
  if (norm.includes("review")) return Star;
  if (norm.includes("application") || norm.includes("verif")) return FileCheck;
  if (norm.includes("dispute")) return ShieldCheck;
  if (norm.includes("professional") || norm.includes("member")) return UserRound;
  if (norm.includes("profile")) return UserRound;
  if (norm.includes("security")) return ShieldCheck;
  if (norm.includes("password")) return KeyRound;
  if (norm.includes("service")) return DollarSign;
  if (norm.includes("portfolio")) return Layers;
  if (norm.includes("reputation")) return Award;
  if (norm.includes("subscription") || norm.includes("membership") || norm.includes("pricing")) return CreditCard;
  return Briefcase;
}

export function DashboardSidebar({
  items,
}: {
  items: { href: string; label: string }[];
}) {
  const pathname = usePathname();

  return (
    <aside className="w-full min-w-0 shrink-0 self-stretch lg:self-start lg:w-64 xl:w-72 lg:sticky lg:top-24 z-20">
      <nav
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-y-auto lg:max-h-[calc(100vh-7.5rem)] lg:rounded-[20px] lg:border lg:border-line/70 lg:bg-white lg:p-2.5 lg:shadow-xs scrollbar-none"
        aria-label="Account"
      >
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/account/bookings" && pathname.startsWith("/account/bookings")) ||
            (item.href === "/account" && pathname === "/account") ||
            (item.href === "/pro/jobs" && pathname.startsWith("/pro/jobs/")) ||
            (item.href === "/pro/pricing" && pathname.startsWith("/pro/transactions")) ||
            (item.href === "/account/messages" && pathname.startsWith("/account/messages")) ||
            (item.href === "/pro/messages" && pathname.startsWith("/pro/messages"));
          const Icon = getSidebarIcon(item.label);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-[12px] px-3.5 py-2 font-display text-[13px] font-medium transition-all duration-200 lg:py-2.5 lg:text-[14px]",
                active
                  ? "bg-primary text-white shadow-sm font-semibold"
                  : "border border-line bg-white text-title hover:bg-smoke hover:text-primary lg:border-transparent",
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5 lg:gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active ? "text-white" : "text-muted group-hover:text-primary",
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>
              <ChevronRight
                className={cn(
                  "hidden h-3.5 w-3.5 shrink-0 transition-transform lg:block",
                  active
                    ? "text-white/80"
                    : "text-muted/40 group-hover:translate-x-0.5 group-hover:text-primary",
                )}
              />
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
