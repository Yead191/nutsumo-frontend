import Link from "next/link";
import { ArrowRight, Coins, Crown, Gift, Sparkles, Wrench } from "lucide-react";
import type { IPublicRewardSettings } from "@/lib/rewards";

const num = (n: number) => Number(n || 0).toLocaleString("en-GH");
const mult = (m: number) => `×${Number(Number(m || 1).toFixed(2))}`;

/** Guest-facing promo for Nutsumo Rewards (customer loyalty points). */
export function RewardsPromoSection({ rules }: { rules: IPublicRewardSettings }) {
  if (!rules.enabled) return null;

  const perCedi = rules.pointValue > 0 ? Math.round(1 / rules.pointValue) : 100;
  const perks = [
    {
      icon: Wrench,
      title: "Earn on every job",
      text: `${num(rules.pointsPerCedi)} point${rules.pointsPerCedi === 1 ? "" : "s"} for every GH₵1 you spend on completed jobs.`,
    },
    {
      icon: Coins,
      title: "Save on your next booking",
      text: `${num(perCedi)} points = GH₵1 off at checkout. Nutsumo pays the discount, your pro's pay stays the same.`,
    },
    {
      icon: Crown,
      title: "Unlock Silver and Gold",
      text: `Earn faster as you go: ${mult(rules.silverMultiplier)} points at Silver, ${mult(rules.goldMultiplier)} at Gold.`,
    },
  ];
  const tiers = [
    { name: "Bronze", from: 0, m: 1, dot: "bg-[#c27a3a]" },
    { name: "Silver", from: rules.silverThreshold, m: rules.silverMultiplier, dot: "bg-slate-300" },
    { name: "Gold", from: rules.goldThreshold, m: rules.goldMultiplier, dot: "bg-amber-400" },
  ];

  return (
    <section className="bg-white py-20 sm:py-28 lg:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Nutsumo Rewards</p>
          <h2 className="mt-3 font-display text-3xl font-semibold text-title sm:text-4xl lg:text-[44px] lg:leading-[1.1]">
            Get rewarded every time you get it done
          </h2>
          <p className="mt-4 max-w-lg text-base text-copy sm:text-lg">
            Book trusted pros, collect points on every completed job and turn them into money off your next one.
            {rules.welcomeBonusPoints > 0 ? ` New members start with ${num(rules.welcomeBonusPoints)} bonus points.` : ""}
          </p>

          <ul className="mt-8 space-y-6">
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-title">{title}</p>
                  <p className="mt-0.5 text-[15px] text-copy">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-base font-semibold text-white hover:bg-primary-hover transition-colors"
            >
              Join and start earning <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/account/rewards"
              className="inline-flex items-center rounded-lg border border-title px-6 py-3 text-base font-semibold text-title hover:bg-title hover:text-white transition-colors"
            >
              See my points
            </Link>
          </div>
        </div>

        {/* Visual: a rewards card and the tier ladder */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative overflow-hidden rounded-[24px] bg-linear-to-br from-primary via-[#e8305a] to-[#8a1d35] p-6 text-white shadow-[0_30px_60px_-30px_rgba(254,55,93,0.8)] sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-white/25">
                <Crown className="h-3.5 w-3.5" /> Silver member
              </span>
              <Sparkles className="h-6 w-6 text-white/80" />
            </div>
            <p className="relative mt-6 text-xs font-semibold uppercase tracking-wide text-white/75">Points balance</p>
            <p className="relative mt-1 font-display text-4xl font-bold tabular-nums sm:text-5xl">
              1,340 <span className="text-base font-semibold text-white/80">pts</span>
            </p>
            <p className="relative mt-1 text-sm text-white/85">
              Worth GH₵{(1340 * (rules.pointValue || 0.01)).toFixed(2)} off your next booking
            </p>
            <div className="relative mt-6">
              <div className="flex justify-between text-[11px] font-semibold">
                <span>Silver</span>
                <span>Gold</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-[38%] rounded-full bg-white" />
              </div>
            </div>
          </div>

          <ol className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {tiers.map((t) => (
              <li key={t.name} className="min-w-0 rounded-2xl border border-line bg-white p-3 text-center sm:p-4">
                <span className={`mx-auto block h-2.5 w-2.5 rounded-full ${t.dot}`} />
                <p className="mt-2 text-sm font-semibold text-title">{t.name}</p>
                <p className="font-display text-lg font-bold text-primary">{mult(t.m)}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted">
                  {t.from > 0 ? `${num(t.from)}+ pts` : "Start here"}
                </p>
              </li>
            ))}
          </ol>
          <p className="relative mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
            <Gift className="h-3.5 w-3.5" /> Use points on up to {rules.maxRedeemPercent}% of a booking.
          </p>
        </div>
      </div>
    </section>
  );
}
