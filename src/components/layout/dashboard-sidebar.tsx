"use client";

import { useEffect, useRef } from "react";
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
  Layers,
  Award,
  FileCheck,
  Gem,
  Gift,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  Repeat,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/cn";

function getSidebarIcon(label: string) {
  const norm = label.toLowerCase();
  if (norm.includes("repeat")) return Repeat;
  if (norm.includes("safety")) return ShieldCheck;
  if (norm.includes("reward")) return Gem;
  if (norm.includes("refer") || norm.includes("invite")) return Gift;
  if (norm.includes("booking")) return CalendarCheck;
  if (norm.includes("dashboard") || norm.includes("overview")) return LayoutDashboard;
  if (norm.includes("post")) return PlusCircle;
  if (norm.includes("request")) return ClipboardList;
  if (norm.includes("job")) return Briefcase;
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
  // A list of services and prices, for every kind of work (not a trade tool).
  if (norm.includes("service")) return ClipboardList;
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
  const navRef = useRef<HTMLElement>(null);

  // On phones the menu is a horizontal strip: bring the current page's tab into view
  // instead of leaving it cut off at the edge.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || nav.scrollWidth <= nav.clientWidth) return;
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) return;
    const target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [pathname]);

  return (
    <aside className="relative w-full min-w-0 shrink-0 self-stretch lg:self-start lg:w-64 xl:w-72 lg:sticky lg:top-24 z-20">
      {/* Edge fade hints that the strip scrolls sideways (phones/tablets only). */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-linear-to-l from-surface to-transparent lg:hidden" />
      <nav
        ref={navRef}
        className="relative -mx-1 flex gap-1.5 overflow-x-auto px-1 pr-8 pb-1 lg:pr-2.5 lg:mx-0 lg:flex-col lg:overflow-y-auto lg:max-h-[calc(100vh-7.5rem)] lg:rounded-[20px] lg:border lg:border-line/70 lg:bg-white lg:p-2.5 lg:shadow-xs scrollbar-none"
        aria-label="Account"
      >
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/account/bookings" && pathname.startsWith("/account/bookings")) ||
            (item.href === "/account/recurring" && pathname.startsWith("/account/recurring/")) ||
            (item.href === "/pro/recurring" && pathname.startsWith("/pro/recurring/")) ||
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
              aria-current={active ? "page" : undefined}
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
