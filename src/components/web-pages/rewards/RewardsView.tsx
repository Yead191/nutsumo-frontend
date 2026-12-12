"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgePercent,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  History,
  Loader2,
  Lock,
  PartyPopper,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Pagination, type IPaginationData } from "@/components/shared/Pagination";
import {
  getMyRewardHistoryAction,
  type IRewardAccount,
  type IRewardTier,
  type IRewardTransaction,
  type RewardTierKey,
  type RewardTransactionType,
} from "@/helpers/next-fetch/apiActions/rewardActions";
import { Chip, EmptyRow, formatDate, ghs } from "../referrals/referralUi";

export const pts = (n: number | null | undefined) => Number(n || 0).toLocaleString();

const multiplierLabel = (m: number) => `×${Number(m.toFixed(2))}`;

export const TIER_STYLE: Record<RewardTierKey, { ring: string; badge: string; dot: string; text: string }> = {
  BRONZE: {
    ring: "ring-[#c27a3a]/40",
    badge: "bg-[#f6e7d8] text-[#8a4b16]",
    dot: "bg-[#c27a3a]",
    text: "text-[#8a4b16]",
  },
  SILVER: {
    ring: "ring-slate-300",
    badge: "bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
    text: "text-slate-700",
  },
  GOLD: {
    ring: "ring-amber-300",
    badge: "bg-amber-100 text-amber-800",
    dot: "bg-amber-400",
    text: "text-amber-800",
  },
};

const TX_META: Record<
  RewardTransactionType,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: "emerald" | "rose" | "sky" | "amber" | "slate" | "indigo" }
> = {
  EARN: { label: "Earned", icon: Wrench, tone: "emerald" },
  BONUS: { label: "Bonus", icon: Gift, tone: "indigo" },
  REDEEM: { label: "Used at checkout", icon: BadgePercent, tone: "rose" },
  RELEASE: { label: "Returned", icon: RotateCcw, tone: "sky" },
  REVERSE: { label: "Reversed", icon: RotateCcw, tone: "amber" },
  ADJUST: { label: "Adjustment", icon: Settings2, tone: "slate" },
};

/** Points needed for GH₵1 at the current point value (e.g. 0.01 → 100). */
const pointsPerCediValue = (pointValue: number) => (pointValue > 0 ? Math.round(1 / pointValue) : 0);

function HeroCard({ account }: { account: IRewardAccount }) {
  const { tier, nextTier, rules } = account;
  const progress = nextTier ? Math.max(0, Math.min(1, nextTier.progress)) : 1;
  const toRedeem = Math.max(0, rules.minRedeemPoints - account.points);

  return (
    <section className="relative overflow-hidden rounded-[20px] bg-linear-to-br from-primary via-[#e8305a] to-[#8a1d35] p-5 text-white shadow-[0_24px_48px_-28px_rgba(254,55,93,0.7)] sm:p-7">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-black/10 blur-3xl" />

      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white ring-1 ring-white/25">
              <Crown className="h-3.5 w-3.5" /> {tier.name} member
            </span>
            {tier.multiplier > 1 && (
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-primary">
                {multiplierLabel(tier.multiplier)} points
              </span>
            )}
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-white/75">Points balance</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 font-display text-4xl font-bold tabular-nums leading-none sm:text-5xl">
            {pts(account.points)}
            <span className="text-base font-semibold text-white/80 sm:text-lg">pts</span>
          </p>
          <p className="mt-2 text-sm text-white/85">
            Worth <strong className="font-semibold text-white">{ghs(account.pointsValue)}</strong> off your next booking
          </p>
        </div>

        <div className="min-w-0 rounded-[16px] bg-white/12 p-4 ring-1 ring-white/20 backdrop-blur-sm">
          {nextTier ? (
            <>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-white">{tier.name}</span>
                <span className="font-semibold text-white">{nextTier.name}</span>
              </div>
              <div
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/25"
                role="progressbar"
                aria-label={`Progress to ${nextTier.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
              >
                <div className="h-full rounded-full bg-white transition-all" style={{ width: `${progress * 100}%` }} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/85">
                <strong className="text-white">{pts(nextTier.pointsToGo)} pts</strong> to {nextTier.name} (
                {multiplierLabel(nextTier.multiplier)} points on every job)
              </p>
            </>
          ) : (
            <p className="flex items-start gap-2 text-sm leading-relaxed text-white">
              <PartyPopper className="mt-0.5 h-4 w-4 shrink-0" />
              You&apos;re at the top tier. Every job earns {multiplierLabel(tier.multiplier)} points.
            </p>
          )}
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-3 text-xs">
            <div className="min-w-0">
              <dt className="text-white/70">Lifetime points</dt>
              <dd className="mt-0.5 truncate font-display text-base font-semibold tabular-nums">{pts(account.lifetimePoints)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-white/70">Points used</dt>
              <dd className="mt-0.5 truncate font-display text-base font-semibold tabular-nums">{pts(account.redeemedPoints)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="relative mt-5 flex flex-col gap-3 border-t border-white/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-white/90">
          {account.canRedeem ? (
            <>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              You can use your points at checkout on your next booking.
            </>
          ) : (
            <>
              <Lock className="mt-0.5 h-4 w-4 shrink-0" />
              {toRedeem > 0
                ? `Collect ${pts(toRedeem)} more points to start using them (minimum ${pts(rules.minRedeemPoints)}).`
                : "Using points isn't available right now."}
            </>
          )}
        </p>
        <Link
          href="/account/post-job"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-white px-4 text-sm font-semibold text-primary transition-colors hover:bg-smoke"
        >
          Post a request <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function TierLadder({ account }: { account: IRewardAccount }) {
  const tiers: IRewardTier[] = [...(account.tiers ?? [])].sort((a, b) => a.threshold - b.threshold);
  const currentIndex = Math.max(
    0,
    tiers.findIndex((t) => t.key === account.tier.key),
  );

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">Tiers</p>
      <h2 className="mt-1 font-display text-lg font-semibold text-title">Earn more as you go</h2>
      <p className="mt-1 text-xs text-copy">Your tier is based on lifetime points, so using points never moves you down.</p>

      <ol className="mt-5 grid gap-3 sm:grid-cols-3">
        {tiers.map((t, i) => {
          const style = TIER_STYLE[t.key] ?? TIER_STYLE.BRONZE;
          const isCurrent = i === currentIndex;
          const unlocked = i <= currentIndex;
          const toGo = Math.max(0, t.threshold - account.lifetimePoints);
          return (
            <li
              key={t.key}
              className={cn(
                "relative flex min-w-0 flex-col rounded-[16px] border p-4 transition-shadow",
                isCurrent ? "border-primary/40 bg-primary/5 shadow-sm ring-2 ring-primary/15" : "border-line/80 bg-white",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", style.badge)}>
                  <span className={cn("h-2 w-2 rounded-full", style.dot)} />
                  {t.name}
                </span>
                {isCurrent ? (
                  <span className="whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                    You&apos;re here
                  </span>
                ) : unlocked ? (
                  <Chip tone="emerald">
                    <CheckCircle2 className="h-3 w-3" /> Unlocked
                  </Chip>
                ) : (
                  <Chip>
                    <Lock className="h-3 w-3" /> Locked
                  </Chip>
                )}
              </div>
              <p className="mt-4 font-display text-2xl font-bold tabular-nums text-title">
                {multiplierLabel(t.multiplier)}
                <span className="ml-1 text-sm font-medium text-copy">points</span>
              </p>
              <p className="mt-1 text-xs text-copy">
                {t.threshold > 0 ? `From ${pts(t.threshold)} lifetime points` : "Where everyone starts"}
              </p>
              {!unlocked && toGo > 0 && (
                <p className={cn("mt-3 text-[11px] font-semibold", style.text)}>{pts(toGo)} pts to go</p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function HowItWorks({ account }: { account: IRewardAccount }) {
  const r = account.rules;
  const perCedi = pointsPerCediValue(r.pointValue);
  const steps = [
    {
      icon: Wrench,
      title: "Book and complete jobs",
      text: `Earn ${pts(r.pointsPerCedi)} point${r.pointsPerCedi === 1 ? "" : "s"} for every GH₵1 you spend once the job is done and the pro is paid.`,
    },
    {
      icon: Crown,
      title: "Climb the tiers",
      text: "Silver and Gold members earn extra points on every job with a points multiplier.",
    },
    {
      icon: Coins,
      title: "Use points at checkout",
      text: perCedi > 0
        ? `${pts(perCedi)} points = GH₵1 off. Use them once you have at least ${pts(r.minRedeemPoints)} points.`
        : `Use your points once you have at least ${pts(r.minRedeemPoints)} points.`,
    },
    {
      icon: Gift,
      title: "Welcome bonus",
      text: r.welcomeBonusPoints > 0
        ? `New members get ${pts(r.welcomeBonusPoints)} points to start with.`
        : "Keep an eye out for bonus points from Nutsumo.",
    },
  ];

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">How it works</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-title">Points on every job you book</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip tone="emerald">{pts(r.pointsPerCedi)} pt / GH₵1</Chip>
          {perCedi > 0 && <Chip tone="indigo">{pts(perCedi)} pts = GH₵1</Chip>}
          <Chip>Up to {r.maxRedeemPercent}% off</Chip>
        </div>
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.title} className="relative min-w-0 rounded-[14px] border border-line/70 bg-smoke/50 p-4">
              <span className="absolute right-3 top-3 font-display text-xs font-bold text-primary/40">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-primary ring-1 ring-line">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 pr-6 text-sm font-semibold text-title">{s.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-copy">{s.text}</p>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 flex gap-2.5 rounded-xl bg-smoke px-4 py-3 text-xs leading-relaxed text-copy">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          A discount can cover up to <strong className="text-title">{r.maxRedeemPercent}%</strong> of a booking. Nutsumo
          pays for it, so the professional&apos;s pay never changes. Points used on a booking that is later refunded
          are returned, and points earned on it are taken back.
        </span>
      </p>
    </section>
  );
}

function HistoryRow({ tx }: { tx: IRewardTransaction }) {
  const meta = TX_META[tx.type] ?? TX_META.ADJUST;
  const Icon = meta.icon;
  const positive = tx.points >= 0;
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
          positive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="min-w-0 truncate text-sm font-semibold text-title">{tx.description || meta.label}</p>
          <Chip tone={meta.tone}>{meta.label}</Chip>
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
          <span>{formatDate(tx.createdAt)}</span>
          {tx.booking && (
            <>
              <span aria-hidden>·</span>
              <Link href={`/account/bookings/${tx.booking._id}`} className="font-medium text-primary hover:underline">
                Booking #{tx.booking.bookingNumber || tx.booking._id.slice(-8).toUpperCase()}
              </Link>
            </>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "inline-flex items-center gap-0.5 font-display text-sm font-bold tabular-nums",
            positive ? "text-emerald-700" : "text-rose-600",
          )}
        >
          {positive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {positive ? "+" : "−"}
          {pts(Math.abs(tx.points))}
        </p>
        <p className="mt-0.5 text-[11px] tabular-nums text-muted">Bal. {pts(tx.balanceAfter)}</p>
      </div>
    </li>
  );
}

function RewardHistory({
  initialHistory,
  initialPagination,
  limit,
}: {
  initialHistory: IRewardTransaction[];
  initialPagination?: IPaginationData;
  limit: number;
}) {
  const [items, setItems] = React.useState(initialHistory);
  const [pagination, setPagination] = React.useState<IPaginationData | undefined>(initialPagination);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = async (page: number) => {
    setLoading(true);
    setError(null);
    const res = await getMyRewardHistoryAction({ page, limit });
    if (res.success && Array.isArray(res.data)) {
      setItems(res.data);
      setPagination(res.pagination);
    } else {
      setError(res.message || "Couldn't load your points history.");
    }
    setLoading(false);
  };

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <h2 className="font-display text-lg font-semibold text-title">Points history</h2>
        </div>
        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted" aria-label="Loading" />}
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200">{error}</p>
      )}

      {items.length === 0 ? (
        <EmptyRow
          icon={Sparkles}
          title="No points activity yet"
          text="Points you earn on completed jobs, bonuses and points you use at checkout will show up here."
        />
      ) : (
        <ul className={cn("mt-2 divide-y divide-line/60 transition-opacity", loading && "opacity-60")}>
          {items.map((tx) => (
            <HistoryRow key={tx._id} tx={tx} />
          ))}
        </ul>
      )}

      <Pagination pagination={pagination} itemLabel="entries" onPageChange={(p) => void load(p)} />
    </section>
  );
}

export function RewardsView({
  account,
  initialHistory,
  initialPagination,
  limit,
}: {
  account: IRewardAccount;
  initialHistory: IRewardTransaction[];
  initialPagination?: IPaginationData;
  limit: number;
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-line/70 pb-5">
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          <Sparkles className="h-7 w-7 shrink-0 text-primary" />
          Nutsumo Rewards
        </h1>
        <p className="mt-1 text-xs text-copy sm:text-sm">
          Earn points on every completed job and use them for money off your next booking.
        </p>
      </div>

      {!account.enabled && (
        <p className="rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Nutsumo Rewards is paused right now. Your points are safe and will be here when it&apos;s back.
        </p>
      )}

      <HeroCard account={account} />
      <TierLadder account={account} />
      <HowItWorks account={account} />
      <RewardHistory initialHistory={initialHistory} initialPagination={initialPagination} limit={limit} />
    </div>
  );
}
