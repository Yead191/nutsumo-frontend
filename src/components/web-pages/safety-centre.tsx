"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  CircleHelp,
  Flag,
  Mail,
  MessagesSquare,
  RotateCcw,
  Scale,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  PROTECTIONS,
  SAFETY_TAGLINE,
  SafetyNoticeModal,
  type SafetyAudience,
} from "@/components/safety/safety-notice";

const TOPICS: Record<SafetyAudience, { icon: LucideIcon; title: string; points: string[] }[]> = {
  customer: [
    {
      icon: ShieldCheck,
      title: "Safety guidelines",
      points: [
        "Keep chats, calls, bookings and payments inside Nutsumo. Never pay a pro by cash, mobile money or bank transfer outside the app.",
        "Choose verified pros: check the badge, ratings and reviews before you book.",
        "Share your address only for confirmed bookings, and use live tracking to see when your pro arrives.",
        "Be cautious if anyone asks you to move off Nutsumo or offers a discount for paying them directly.",
      ],
    },
    {
      icon: Wallet,
      title: "How payments work",
      points: [
        "You pay the agreed price when you confirm a booking. The money is held safely in escrow, not given to the pro yet.",
        "Your pro starts work, then marks it as delivered.",
        "You check the work and tap Approve & release payment. Only then is the pro paid.",
        "Recurring jobs work the same way: each visit is paid and protected on its own, with its own receipt.",
      ],
    },
    {
      icon: Flag,
      title: "Reporting a problem",
      points: [
        "Open the booking and tap the flag icon to report a problem. Funds stay in escrow while we look into it.",
        "For anything else (a suspicious message, someone asking for payment outside the app, unsafe behaviour), contact support with the details.",
        "In an emergency, call the local emergency services first.",
      ],
    },
    {
      icon: RotateCcw,
      title: "Cancellations & refunds",
      points: [
        "Bookings that haven't been paid can be dropped at any time at no cost.",
        "Once paid, your money stays protected. If the job can't go ahead, report it on the booking or contact support and we'll arrange the cancellation and refund.",
        "Recurring plans can be paused, skipped, rescheduled or cancelled at any time. Visits not yet paid are never charged.",
      ],
    },
    {
      icon: Scale,
      title: "Dispute resolution",
      points: [
        "If you and your pro can't agree, open a dispute from the booking. The payment is frozen until it's settled.",
        "Our team reviews messages, photos and delivery proof from both sides.",
        "The outcome is a release to the pro, a full refund or a partial refund, and both sides are told why.",
      ],
    },
  ],
  pro: [
    {
      icon: ShieldCheck,
      title: "Safety guidelines",
      points: [
        "Keep every customer, chat and payment on Nutsumo. Don't ask customers to pay you directly.",
        "Only start work once the booking shows Paid / In escrow: that's your guarantee you'll be paid.",
        "Use live tracking when travelling to a job, and record delivery photos as proof of your work.",
        "Moving customers off the platform can lead to account restrictions and removes all protection.",
      ],
    },
    {
      icon: Wallet,
      title: "How you get paid",
      points: [
        "The customer pays into escrow before you start.",
        "When you deliver and the customer approves, your payout (after fees) is released to your wallet.",
        "Recurring customers pay for each visit before it happens. You're notified when it's secured.",
      ],
    },
    {
      icon: Flag,
      title: "Reporting a problem",
      points: [
        "Open the booking and tap the flag icon to report an issue with a job.",
        "Report any customer who asks to pay off-platform or behaves unsafely: contact support with the details.",
      ],
    },
    {
      icon: RotateCcw,
      title: "Cancellations",
      points: [
        "Unpaid bookings don't block your calendar and can be dropped at no cost.",
        "Paid bookings that are cancelled are reviewed by Nutsumo, so work you've already done is taken into account.",
        "You can end a recurring arrangement at any time; visits already paid stay protected.",
      ],
    },
    {
      icon: Scale,
      title: "Dispute resolution",
      points: [
        "If a customer disputes a job, the payment is frozen, not lost.",
        "Share your delivery notes and photos. Our team reviews both sides fairly before deciding.",
      ],
    },
  ],
};

export function SafetyCentre({ initialAudience = "customer" }: { initialAudience?: SafetyAudience }) {
  const [who, setWho] = useState<SafetyAudience>(initialAudience);
  const [open, setOpen] = useState<number | null>(0);
  const [notice, setNotice] = useState(false);

  return (
    <div className="bg-white pb-20 pt-24 sm:pb-28 sm:pt-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-copy">
          <Link href="/" className="transition-colors hover:text-primary">Home</Link>
          <span className="mx-1.5 text-slate-400">/</span>
          <span className="font-semibold text-title" aria-current="page">Safety Centre</span>
        </nav>

        {/* HERO */}
        <section className="relative mt-4 overflow-hidden rounded-[28px] bg-linear-to-br from-[#FF5A78] via-primary to-[#E0284E] px-6 py-10 text-white shadow-[0_30px_60px_-30px_rgba(254,55,93,0.7)] sm:px-10 sm:py-14">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-white/5" />
          <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-white/20">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <p className="relative mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-white/80">Safety Centre</p>
          <h1 className="relative mt-2 max-w-2xl font-display text-3xl font-bold leading-tight text-white! sm:text-[42px]">
            Stay protected on Nutsumo
          </h1>
          <p className="relative mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">{SAFETY_TAGLINE}</p>
        </section>

        {/* AUDIENCE TOGGLE */}
        <div role="tablist" aria-label="Safety audience" className="mt-8 inline-flex rounded-full bg-slate-100 p-1">
          {([
            { value: "customer", label: "For customers" },
            { value: "pro", label: "For professionals" },
          ] as const).map((o) => (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={who === o.value}
              onClick={() => {
                setWho(o.value);
                setOpen(0);
              }}
              className={cn(
                "cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition sm:px-5",
                who === o.value ? "bg-white text-title shadow-sm" : "text-copy hover:text-title",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>

        {/* WHAT NUTSUMO COVERS */}
        <h2 className="mt-8 font-display text-2xl font-bold text-title">What Nutsumo covers</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROTECTIONS[who].map((p) => (
            <div key={p.title} className="rounded-2xl border border-line/70 bg-surface/50 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-primary shadow-2xs">
                <p.icon className="h-5 w-5" />
              </span>
              <p className="mt-3 font-display text-base font-semibold text-title">{p.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-copy">{p.text}</p>
            </div>
          ))}
        </div>

        {/* GUIDES */}
        <h2 className="mt-12 font-display text-2xl font-bold text-title">Guides</h2>
        <div className="mt-4 space-y-3">
          {TOPICS[who].map((t, i) => {
            const expanded = open === i;
            return (
              <div key={t.title} className="overflow-hidden rounded-2xl border border-line/80 bg-white shadow-2xs">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : i)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left sm:px-5"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <t.icon className="h-5 w-5" />
                  </span>
                  <span className="flex-1 font-display text-base font-semibold text-title">{t.title}</span>
                  <ChevronDown className={cn("h-5 w-5 shrink-0 text-copy transition-transform", expanded && "rotate-180")} />
                </button>
                {expanded ? (
                  <ul className="space-y-2.5 px-4 pb-5 sm:px-5 sm:pl-[4.25rem] animate-[fadeUp_.25s_ease_both]">
                    {t.points.map((pt) => (
                      <li key={pt} className="flex gap-2.5 text-sm leading-relaxed text-copy">
                        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* HELP */}
        <h2 className="mt-12 font-display text-2xl font-bold text-title">Need help?</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <HelpLink href="/contact" icon={Mail} label="Contact support" hint="Report a problem or a suspicious request" primary />
          <HelpLink href="/faq" icon={CircleHelp} label="Help & FAQ" hint="Answers about escrow, fees and payouts" />
          <button
            type="button"
            onClick={() => setNotice(true)}
            className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-line/80 bg-white p-4 text-left transition-colors hover:border-primary/40"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-title">
              <MessagesSquare className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-title">See the safety notice again</span>
              <span className="block text-xs text-copy">What off-platform deals lose</span>
            </span>
          </button>
        </div>
      </div>

      <SafetyNoticeModal audience={who} open={notice} onClose={() => setNotice(false)} />
    </div>
  );
}

function HelpLink({
  href,
  icon: Icon,
  label,
  hint,
  primary,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  hint: string;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-line/80 bg-white p-4 transition-colors hover:border-primary/40"
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
          primary ? "bg-primary/10 text-primary" : "bg-surface text-title",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-title">{label}</span>
        <span className="block text-xs text-copy">{hint}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
