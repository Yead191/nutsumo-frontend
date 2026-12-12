"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Clock,
  Gift,
  Hourglass,
  Megaphone,
  PartyPopper,
  Percent,
  PiggyBank,
  Send,
  ShieldCheck,
  ShieldQuestion,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { IPaginationData } from "@/components/shared/Pagination";
import type {
  IReferralCampaign,
  IReferralDashboard,
  IReferredUser,
  ReferralRole,
} from "@/helpers/next-fetch/apiActions/referralActions";
import { ReferralShare } from "./ReferralShare";
import { ReferralWithdrawModal } from "./ReferralWithdrawModal";
import { ReferralHistory } from "./ReferralHistory";
import { Avatar, Chip, formatDate, ghs, pct } from "./referralUi";

function StatTile({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
}) {
  return (
    <div className="@container min-w-0 rounded-[14px] border border-line/80 bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-copy">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-smoke">
          <Icon className="h-3.5 w-3.5 text-primary" />
        </span>
        <span className="min-w-0">{label}</span>
      </div>
      <p className="mt-2 whitespace-nowrap font-display text-base font-semibold tabular-nums text-title @[9rem]:text-xl @[12rem]:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function WelcomeBanner({ summary }: { summary: IReferralDashboard }) {
  const { myWelcome, referredBy, referredAt, program } = summary;
  if (!referredBy && !myWelcome) return null;

  const earned = myWelcome?.status === "QUALIFIED";
  const rejected = myWelcome?.status === "REJECTED";

  return (
    <section
      className={cn(
        "flex flex-col gap-3 rounded-[20px] border p-4 sm:flex-row sm:items-center sm:p-5",
        earned ? "border-emerald-200 bg-emerald-50/70" : "border-primary/20 bg-smoke",
      )}
    >
      {referredBy ? (
        <Avatar name={referredBy.name} image={referredBy.image} size={44} />
      ) : (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-primary">
          <Gift className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-title">
          {referredBy ? `You were invited by ${referredBy.name}` : "You joined with an invite"}
          {referredAt ? <span className="font-normal text-muted"> · {formatDate(referredAt)}</span> : null}
        </p>
        <p className="mt-0.5 text-xs text-copy">
          {earned
            ? `You've earned your welcome reward${
                myWelcome?.qualifiedAt ? ` (first job completed ${formatDate(myWelcome.qualifiedAt)})` : ""
              }. See it under Rewards below.`
            : rejected
              ? "This invite isn't eligible for a welcome reward."
              : program.enabled && program.refereeRewardPercent > 0
                ? `Complete your first job on Nutsumo to get your welcome reward: ${pct(
                    program.refereeRewardPercent,
                  )} of Nutsumo's platform fee on that job.`
                : "Complete your first job on Nutsumo to make this invite count."}
        </p>
      </div>
      {earned ? (
        <Chip tone="emerald" className="self-start sm:self-center">
          <PartyPopper className="h-3 w-3" /> Earned
        </Chip>
      ) : !rejected && myWelcome ? (
        <Chip tone="amber" className="self-start sm:self-center">
          <Clock className="h-3 w-3" /> First job pending
        </Chip>
      ) : null}
    </section>
  );
}

function HowItWorks({ summary }: { summary: IReferralDashboard }) {
  const p = summary.program;
  const exampleJob = 1000;
  const fee = (exampleJob * p.platformFeeRate) / 100;
  const steps = [
    {
      icon: Send,
      title: "Share your link",
      text: "Invite anyone: customers who need work done, job seekers, professionals and businesses.",
    },
    {
      icon: BadgeCheck,
      title: "They sign up and get verified",
      text: p.requireVerification
        ? "They verify their email (professionals also verify their identity). Signing up alone doesn't earn a reward."
        : "Signing up or downloading the app alone doesn't earn a reward.",
    },
    {
      icon: BriefcaseBusiness,
      title: "They complete their first job",
      text: `Paid through Nutsumo escrow, completed, approved and the payout released${
        p.minimumJobAmount > 0 ? ` (jobs of at least ${ghs(p.minimumJobAmount)})` : ""
      }.`,
    },
    {
      icon: Gift,
      title: "You both get rewarded",
      text: `You get ${pct(p.referrerRewardPercent)} and they get ${pct(
        p.refereeRewardPercent,
      )} of Nutsumo's platform fee on that job.`,
    },
  ];

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">How it works</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-title">
            Rewards come from Nutsumo&apos;s fee, not the job price
          </h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip tone="indigo">You: {pct(p.referrerRewardPercent)} of fee</Chip>
          <Chip tone="sky">They: {pct(p.refereeRewardPercent)} of fee</Chip>
          <Chip>Platform fee: {pct(p.platformFeeRate)} of job</Chip>
        </div>
      </div>

      <ol className="mt-5 grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-4">
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.title} className="relative rounded-[14px] border border-line/70 bg-smoke/50 p-4">
              <span className="absolute right-3 top-3 font-display text-xs font-bold text-primary/40">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-primary ring-1 ring-line">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 pr-6 text-sm font-semibold text-title">{s.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-copy">{s.text}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-3 @4xl:grid-cols-2">
        <p className="rounded-xl bg-smoke px-4 py-3 text-xs leading-relaxed text-copy">
          <strong className="text-title">Example:</strong> on a {ghs(exampleJob)} job, Nutsumo&apos;s fee is{" "}
          {ghs(fee)}. You&apos;d earn {ghs((fee * p.referrerRewardPercent) / 100)} and the person you invited{" "}
          {ghs((fee * p.refereeRewardPercent) / 100)}. The job price and the professional&apos;s pay don&apos;t change.
        </p>
        <p className="flex gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Rewards stay <strong>pending for {p.holdDays} day{p.holdDays === 1 ? "" : "s"}</strong> (the refund and
            dispute window) before you can withdraw them. Suspicious activity is reviewed, and rewards on refunded
            jobs or fake accounts are cancelled. Only each person&apos;s first completed job counts.
          </span>
        </p>
      </div>
    </section>
  );
}

function WalletCard({
  summary,
  onWithdraw,
}: {
  summary: IReferralDashboard;
  onWithdraw: () => void;
}) {
  const w = summary.wallet;
  const items = [
    { label: "Pending", value: w.pending, icon: Hourglass, hint: `In the ${summary.program.holdDays}-day hold` },
    { label: "Under review", value: w.underReview, icon: ShieldQuestion, hint: "Being checked by Nutsumo" },
    { label: "Lifetime earnings", value: w.lifetimeEarned, icon: PiggyBank },
    { label: "Withdrawn", value: w.withdrawn, icon: ArrowDownToLine },
  ];
  const reason = w.canWithdraw
    ? null
    : w.available < w.minimumWithdrawal
      ? `You can withdraw once you have at least ${ghs(w.minimumWithdrawal)} available.`
      : "Withdrawals aren't available right now.";

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5 shrink-0 text-primary" />
        <h2 className="font-display text-lg font-semibold text-title">Referral wallet</h2>
      </div>
      <p className="mt-1 text-xs text-copy">Referral earnings are kept separately from job earnings.</p>

      <div className="mt-4 grid gap-3 @4xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="flex flex-col justify-between rounded-[14px] bg-primary p-5 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">Available to withdraw</p>
            <p className="mt-2 break-words font-display text-[28px] font-bold leading-tight tabular-nums sm:text-3xl">{ghs(w.available)}</p>
            {w.available < 0 && (
              <p className="mt-1 text-[11px] text-white/80">
                A reversed reward left your balance below zero. New rewards will cover it first.
              </p>
            )}
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={onWithdraw}
              disabled={!w.canWithdraw}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white px-5 text-sm font-semibold text-primary transition-colors hover:bg-smoke disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowDownToLine className="h-4 w-4" />
              Withdraw
            </button>
            {reason && <p className="mt-2 text-[11px] text-white/80">{reason}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {items.map((i) => (
            <StatTile key={i.label} label={i.label} value={ghs(i.value)} icon={i.icon} hint={i.hint} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CampaignCard({ c, now }: { c: IReferralCampaign; now: number }) {
  const isMilestone = c.type === "MILESTONE";
  const progress = Math.max(0, c.progress ?? 0);
  const shown = Math.min(progress, c.threshold);
  const percent = c.achieved ? 100 : c.threshold > 0 ? Math.min(100, (progress / c.threshold) * 100) : 0;
  const startsLater = Boolean(c.startsAt && new Date(c.startsAt).getTime() > now);
  return (
    <li
      className={cn(
        "rounded-[14px] border p-4",
        c.achieved ? "border-emerald-200 bg-emerald-50/60" : "border-line/80 bg-white",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
            c.achieved ? "bg-emerald-600 text-white" : "bg-smoke text-primary",
          )}
        >
          {isMilestone ? <Trophy className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="break-words text-sm font-semibold text-title">{c.title}</p>
            <Chip tone={isMilestone ? "amber" : "indigo"}>{isMilestone ? "Milestone" : "Promotion"}</Chip>
            {c.achieved && (
              <Chip tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> Achieved
              </Chip>
            )}
          </div>
          {c.description && <p className="mt-0.5 text-xs text-copy">{c.description}</p>}
          <p className="mt-1 text-xs font-semibold text-title">
            {isMilestone
              ? `${ghs(c.bonusAmount)} bonus at ${c.threshold} successful referral${c.threshold === 1 ? "" : "s"}`
              : `${ghs(c.bonusAmount)} bonus per successful referral`}
          </p>
          {(c.endsAt || startsLater) && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
              <CalendarClock className="h-3 w-3 shrink-0" />
              {[startsLater ? `Starts ${formatDate(c.startsAt)}` : "", c.endsAt ? `Ends ${formatDate(c.endsAt)}` : ""]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
      </div>
      {isMilestone && c.threshold > 0 && (
        <div className="mt-3">
          <div className="flex justify-between text-[11px] text-copy">
            <span>Progress</span>
            <span className="font-semibold tabular-nums text-title">
              {shown} / {c.threshold}
            </span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-smoke"
            role="progressbar"
            aria-label={`${c.title} progress`}
            aria-valuemin={0}
            aria-valuemax={c.threshold}
            aria-valuenow={shown}
          >
            <div
              className={cn("h-full rounded-full transition-all", c.achieved ? "bg-emerald-600" : "bg-primary")}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
    </li>
  );
}

export function ReferralsView({
  summary,
  role,
  initialReferrals,
  initialPagination,
}: {
  summary: IReferralDashboard;
  role: ReferralRole;
  initialReferrals: IReferredUser[];
  initialPagination?: IPaginationData;
}) {
  const router = useRouter();
  const [withdrawOpen, setWithdrawOpen] = React.useState(false);
  const [historyKey, setHistoryKey] = React.useState(0);
  const [now] = React.useState(() => Date.now());
  const { program, stats } = summary;
  const campaigns = summary.campaigns ?? [];

  const headline = program.enabled
    ? `Invite anyone to Nutsumo. When they complete their first job, you earn ${pct(
        program.referrerRewardPercent,
      )} of Nutsumo's fee and they get ${pct(program.refereeRewardPercent)}.`
    : "Invite friends, customers and professionals to Nutsumo with your personal link.";

  return (
    <div className="@container space-y-6">
      <div className="border-b border-line/70 pb-5">
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          <Gift className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
          Refer &amp; earn
        </h1>
        <p className="mt-1 text-xs text-copy sm:text-sm">
          Share your link with customers, job seekers, professionals and businesses.
          {program.enabled ? " You both benefit when they complete their first job." : ""}
        </p>
      </div>

      {!program.enabled && (
        <p className="rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Referral rewards are paused right now. You can still invite people, and rewards you have already earned
          stay in your referral wallet.
        </p>
      )}

      <WelcomeBanner summary={summary} />

      <ReferralShare
        referralCode={summary.referralCode}
        referralLink={summary.referralLink}
        shareMessage={summary.shareMessage}
        headline={headline}
      />

      <section className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-6">
        <StatTile label="Invitations sent" value={stats.invitesSent} icon={Send} />
        <StatTile label="Registrations" value={stats.registrations} icon={UserPlus} />
        <StatTile label="Customers" value={stats.customersReferred} icon={Users} />
        <StatTile label="Job seekers" value={stats.jobSeekersReferred} icon={Wrench} />
        <StatTile label="First job done" value={stats.firstJobCompleted} icon={CheckCircle2} />
        <StatTile label="Conversion" value={pct(stats.conversionRate)} icon={Percent} />
      </section>

      <WalletCard summary={summary} onWithdraw={() => setWithdrawOpen(true)} />

      {program.enabled && <HowItWorks summary={summary} />}

      {campaigns.length > 0 && (
        <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 shrink-0 text-accent" />
            <h2 className="font-display text-lg font-semibold text-title">Bonuses &amp; milestones</h2>
          </div>
          <p className="mt-1 text-xs text-copy">
            Extra rewards for successful referrals (people who completed their first job).
          </p>
          <ul className="mt-4 grid gap-3 @3xl:grid-cols-2">
            {campaigns.map((c) => (
              <CampaignCard key={c._id} c={c} now={now} />
            ))}
          </ul>
        </section>
      )}

      <ReferralHistory
        key={historyKey}
        initialReferrals={initialReferrals}
        initialPagination={initialPagination}
      />

      <ReferralWithdrawModal
        key={withdrawOpen ? "open" : "closed"}
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onDone={() => {
          setWithdrawOpen(false);
          setHistoryKey((k) => k + 1);
          router.refresh();
        }}
        wallet={summary.wallet}
        role={role}
      />
    </div>
  );
}
