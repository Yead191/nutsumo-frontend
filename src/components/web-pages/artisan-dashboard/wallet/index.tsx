"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  withdrawWalletAction,
  type IArtisanWallet,
  type IWithdrawalItem,
  type WithdrawMethod,
} from "@/helpers/next-fetch/apiActions/walletActions";
import { StripeAccountButton } from "@/components/web-pages/artisan-dashboard/overview/StripeAccountButton";
import { PayoutAccountCard, payoutDestinationLabel } from "./PayoutAccountCard";

const money = (value: number) =>
  `GH₵ ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const entryLabel: Record<IArtisanWallet["ledger"][number]["entryType"], string> = {
  CREDIT_RELEASE: "Job released to balance",
  DEBIT_WITHDRAW: "Withdrawal",
  CREDIT_REVERSAL: "Withdrawal returned",
  CREDIT_REFERRAL: "Referral earnings transfer",
};

const withdrawalStatusLabel: Record<IWithdrawalItem["status"], string> = {
  REQUESTED: "Requested",
  PROCESSING: "On its way",
  PAID: "Paid out",
  FAILED: "Failed",
};

const withdrawalMethodLabel: Record<IWithdrawalItem["method"], string> = {
  PAYSTACK: "Paystack",
  STRIPE: "Stripe",
  MOMO: "Mobile money",
  BANK: "Bank",
};

export function ArtisanWallet({
  wallet,
  stripeConnected,
}: {
  wallet: IArtisanWallet;
  stripeConnected: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState("");
  const [methodChoice, setMethodChoice] = useState<WithdrawMethod | null>(null);
  const paystackPayouts = Boolean(wallet.paystackPayouts);
  const paystackReady = paystackPayouts && Boolean(wallet.paystackReady);
  const methods: WithdrawMethod[] = [
    ...(paystackReady ? (["PAYSTACK"] as const) : []),
    ...(stripeConnected ? (["STRIPE"] as const) : []),
  ];
  const method = methodChoice && methods.includes(methodChoice) ? methodChoice : (methods[0] ?? null);
  const canWithdraw = method !== null;
  const feeFlat = wallet.withdrawalFeeFlat ?? 0;
  const feeRate = wallet.withdrawalFeeRate ?? 0;
  const maxWithdrawal = wallet.maximumWithdrawal ?? 0;
  const requested = Number(amount) || 0;
  const fee = requested > 0 ? Math.min(requested, Number((feeFlat + (requested * feeRate) / 100).toFixed(2))) : 0;
  const hasFee = feeFlat > 0 || feeRate > 0;
  const feeLabel = [feeFlat > 0 ? money(feeFlat) : null, feeRate > 0 ? `${feeRate}%` : null].filter(Boolean).join(" + ");

  const refresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  const withdraw = () => {
    if (!method) return;
    startTransition(async () => {
      const result = await withdrawWalletAction(Number(amount), method);
      if (!result.success) {
        toast.error(result.message || "Withdrawal could not be started");
        return;
      }
      toast.success(
        result.data?.status === "PROCESSING"
          ? "Withdrawal on its way. It shows as paid once it lands in your account."
          : result.message || "Withdrawal sent",
      );
      setAmount("");
      refresh();
    });
  };

  return (
    <div className="@container space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line/70 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] font-bold tracking-tight text-title sm:text-[26px]">
            Wallet
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {paystackPayouts
              ? "Released job earnings sit here. A withdrawal sends the amount to your mobile money or bank account, or to your connected Stripe account."
              : "Released job earnings sit here. A withdrawal sends the amount to your connected Stripe account."}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            canWithdraw ? "bg-emerald-50 text-emerald-800" : "bg-[#fff1f3] text-[#d4234c]"
          }`}
        >
          {paystackPayouts
            ? canWithdraw
              ? "Ready to withdraw"
              : "No payout account yet"
            : stripeConnected
              ? "Stripe connected"
              : "Stripe not connected"}
        </span>
      </div>

      <section className="grid gap-3 @2xl:grid-cols-3">
        <article className="rounded-2xl border border-[#FE375D]/20 bg-[#fff7f8] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#d4234c]">Available</p>
          <p className="mt-2 whitespace-nowrap font-display text-2xl font-bold tabular-nums text-title">{money(wallet.available)}</p>
        </article>
        <article className="rounded-2xl border border-line bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">In escrow</p>
          <p className="mt-2 whitespace-nowrap font-display text-2xl font-bold tabular-nums text-title">{money(wallet.inEscrow)}</p>
        </article>
        <article className="rounded-2xl border border-line bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Paid out</p>
          <p className="mt-2 whitespace-nowrap font-display text-2xl font-bold tabular-nums text-title">{money(wallet.lifetimeWithdrawn)}</p>
        </article>
      </section>

      <section className="grid gap-4 @3xl:grid-cols-2">
        <div className="space-y-4">
          {paystackPayouts ? (
            <PayoutAccountCard destination={wallet.destination} ready={paystackReady} />
          ) : null}
          <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <h2 className="font-display text-base font-bold text-title">
              {paystackPayouts ? "Stripe (optional)" : "Stripe"}
            </h2>
            <p className="text-sm text-muted">
              {stripeConnected
                ? paystackPayouts
                  ? "Your Stripe account is connected. You can also withdraw there. Login Stripe opens the Stripe dashboard for this account."
                  : "Your Stripe account is connected. Withdrawals go there. Login Stripe opens the Stripe dashboard for this account."
                : paystackPayouts
                  ? "Prefer Stripe? Connect it to withdraw there instead. Stripe collects identity and bank details on their own page."
                  : "Connect Stripe before you withdraw. Stripe collects identity and bank details on their own page."}
            </p>
            <StripeAccountButton connected={stripeConnected} />
          </div>
        </div>

        <form
          className="space-y-3 rounded-2xl border border-line bg-white p-4"
          onSubmit={(event) => {
            event.preventDefault();
            withdraw();
          }}
        >
          <h2 className="font-display text-base font-bold text-title">Withdraw</h2>
          <p className="text-xs text-muted">
            Minimum {money(wallet.minimumWithdrawal)}
            {maxWithdrawal > 0 ? `, maximum ${money(maxWithdrawal)} at a time` : ""}.
            {hasFee ? ` Withdrawal fee: ${feeLabel}.` : ""} The amount leaves your balance when the transfer is accepted.
          </p>
          {methods.length > 1 ? (
            <fieldset className="space-y-2" disabled={isPending}>
              <legend className="text-xs font-semibold text-title">Send to</legend>
              {methods.map((m) => (
                <label
                  key={m}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors",
                    method === m ? "border-primary bg-primary/5" : "border-line hover:border-primary/40",
                  )}
                >
                  <input
                    type="radio"
                    name="withdraw-method"
                    value={m}
                    checked={method === m}
                    onChange={() => setMethodChoice(m)}
                    className="mt-0.5 accent-[#FE375D]"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold text-title">
                      {m === "PAYSTACK" ? "To my mobile money / bank (Paystack)" : "To Stripe"}
                    </span>
                    {m === "PAYSTACK" && wallet.destination ? (
                      <span className="block break-words text-xs text-muted">{payoutDestinationLabel(wallet.destination)}</span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : method === "PAYSTACK" && wallet.destination ? (
            <p className="break-words text-xs text-muted">
              Sending to {payoutDestinationLabel(wallet.destination)} through Paystack.
            </p>
          ) : null}
          <label className="block text-xs font-semibold text-title">
            Amount
            <input
              required
              type="number"
              min={wallet.minimumWithdrawal}
              max={maxWithdrawal > 0 ? maxWithdrawal : undefined}
              step="0.01"
              value={amount}
              placeholder={`Enter amount to withdraw. Minimum ${money(wallet.minimumWithdrawal)}`}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 py-2 text-sm"
            />
          </label>
          {hasFee && requested > 0 ? (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-copy">
              <p className="flex justify-between gap-3"><span>Withdrawal fee</span><span className="whitespace-nowrap font-semibold tabular-nums text-title">−{money(fee)}</span></p>
              <p className="mt-1 flex justify-between gap-3"><span>You receive</span><span className="whitespace-nowrap font-semibold tabular-nums text-emerald-700">{money(Math.max(0, requested - fee))}</span></p>
            </div>
          ) : null}
          <Button
            type="submit"
            size="sm"
            disabled={isPending || !canWithdraw || wallet.available < wallet.minimumWithdrawal}
          >
            Withdraw
          </Button>
          {!canWithdraw ? (
            <p className="text-xs text-[#d4234c]">
              {paystackPayouts
                ? "Save a payout account or connect Stripe to withdraw."
                : "Connect Stripe to withdraw."}
            </p>
          ) : null}
          <ul className="space-y-2 pt-2">
            {wallet.withdrawals.length === 0 ? (
              <li className="text-xs text-muted">No withdrawals yet.</li>
            ) : (
              wallet.withdrawals.map((item) => (
                <li key={item._id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 font-semibold tabular-nums text-title">
                    {money(item.amount)}
                    {item.fee ? <span className="ml-1 text-xs font-normal text-muted">(fee {money(item.fee)})</span> : null}
                  </span>
                  <span className="shrink-0 text-right text-xs font-semibold text-muted">
                    {withdrawalStatusLabel[item.status] ?? item.status}
                    <span className="block text-[11px] font-normal">
                      {withdrawalMethodLabel[item.method] ?? item.method}
                    </span>
                  </span>
                </li>
              ))
            )}
          </ul>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-display text-base font-bold text-title">Balance activity</h2>
        </div>
        {wallet.ledger.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">Released earnings will show up here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {wallet.ledger.map((entry) => (
              <li key={entry._id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-title">{entryLabel[entry.entryType]}</p>
                  <p className="text-xs text-muted">
                    {new Date(entry.createdAt).toLocaleString()} · Balance {money(entry.balanceAfter)}
                  </p>
                </div>
                <p className={`shrink-0 whitespace-nowrap font-semibold tabular-nums ${entry.entryType === "DEBIT_WITHDRAW" ? "text-rose-700" : "text-emerald-700"}`}>
                  {entry.entryType === "DEBIT_WITHDRAW" ? "−" : "+"}
                  {money(entry.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
