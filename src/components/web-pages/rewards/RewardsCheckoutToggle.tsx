"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  getMyRewardsAction,
  getRewardPreviewAction,
  type IRewardAccount,
  type IRewardPreview,
} from "@/helpers/next-fetch/apiActions/rewardActions";

const pts = (n: number | null | undefined) => Number(n || 0).toLocaleString();
const ghs = (n: number | null | undefined) =>
  `GH₵${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * "Use Nutsumo Rewards points" switch for a booking checkout.
 * Reports the chosen state and the resulting preview (discount / amount payable)
 * to the parent, which passes `redeemPoints` to the checkout session.
 */
export function RewardsCheckoutToggle({
  bookingId,
  totalAmount,
  checked,
  onChange,
  disabled,
}: {
  bookingId: string;
  totalAmount: number;
  checked: boolean;
  onChange: (checked: boolean, preview: IRewardPreview | null) => void;
  disabled?: boolean;
}) {
  const [preview, setPreview] = React.useState<IRewardPreview | null>(null);
  const [account, setAccount] = React.useState<IRewardAccount | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    Promise.all([getRewardPreviewAction(bookingId), getMyRewardsAction()])
      .then(([p, a]) => {
        if (!alive) return;
        setPreview(p.success && p.data ? p.data : null);
        setAccount(a.success && a.data ? a.data : null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [bookingId]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-xs text-muted">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking your Nutsumo Rewards points…
      </div>
    );
  }

  // Rewards off or not loadable: show nothing, checkout works as before.
  if (!preview || !preview.enabled) return null;

  const canUse = preview.points > 0 && preview.discount > 0;
  const multiplier = account?.tier?.multiplier ?? 1;
  const perCedi = account?.rules?.pointsPerCedi ?? 1;
  const toEarn = Math.floor(Math.max(0, totalAmount) * perCedi * multiplier);
  const needed = Math.max(0, preview.minRedeemPoints - preview.balance);

  if (!canUse) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 text-xs leading-relaxed text-copy">
          <p className="text-sm font-semibold text-title">
            Earn {toEarn > 0 ? `about ${pts(toEarn)} points` : "points"} on this booking
          </p>
          <p className="mt-0.5">
            You have {pts(preview.balance)} Nutsumo Rewards points.
            {needed > 0
              ? ` Collect ${pts(needed)} more to start using them for money off (minimum ${pts(preview.minRedeemPoints)}).`
              : " Points can't be used on this booking."}{" "}
            <Link href="/account/rewards" className="font-semibold text-primary hover:underline">
              How it works
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors",
        checked ? "border-emerald-300 bg-emerald-50/70" : "border-line bg-white hover:border-primary/40",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
          checked ? "bg-emerald-600 text-white" : "bg-primary/10 text-primary",
        )}
      >
        <Sparkles className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-title">Use Nutsumo Rewards points</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-copy">
          Use <strong className="text-title">{pts(preview.points)} points</strong> → save{" "}
          <strong className="text-emerald-700">{ghs(preview.discount)}</strong>
          <span className="text-muted"> · balance {pts(preview.balance)} pts</span>
        </span>
        {preview.points < preview.balance && (
          <span className="mt-0.5 block text-[11px] text-muted">
            Up to {preview.maxRedeemPercent}% of a booking can be paid with points.
          </span>
        )}
      </span>
      <span className="relative mt-1 inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked, preview)}
          aria-label="Use Nutsumo Rewards points"
        />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
