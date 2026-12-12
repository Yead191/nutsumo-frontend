"use client";

import * as React from "react";
import { Landmark, Loader2, Smartphone, Wallet, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import {
  withdrawReferralEarningsAction,
  type IReferralWallet,
  type ReferralMomoNetwork,
  type ReferralRole,
  type ReferralWithdrawalMethod,
} from "@/helpers/next-fetch/apiActions/referralActions";
import { ghs } from "./referralUi";

const inputClass =
  "mt-1 h-[46px] w-full rounded-[10px] border border-line bg-white px-3.5 text-sm text-title outline-none transition-colors focus:border-primary";

const NETWORKS: { value: ReferralMomoNetwork; label: string }[] = [
  { value: "MTN", label: "MTN MoMo" },
  { value: "VODAFONE", label: "Telecel (Vodafone) Cash" },
  { value: "AIRTELTIGO", label: "AirtelTigo Money" },
];

export function ReferralWithdrawModal({
  open,
  onClose,
  onDone,
  wallet,
  role,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  wallet: IReferralWallet;
  role: ReferralRole;
}) {
  const isPro = role === "ARTISAN";
  const [method, setMethod] = React.useState<ReferralWithdrawalMethod>(isPro ? "NUTSUMO_BALANCE" : "MOMO");
  const [amount, setAmount] = React.useState("");
  const [network, setNetwork] = React.useState<ReferralMomoNetwork>("MTN");
  const [momoNumber, setMomoNumber] = React.useState("");
  const [bankName, setBankName] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [accountName, setAccountName] = React.useState("");
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const available = Math.max(0, wallet.available);
  const min = wallet.minimumWithdrawal;

  const methods: {
    key: ReferralWithdrawalMethod;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    ...(isPro
      ? [{ key: "NUTSUMO_BALANCE" as const, label: "Nutsumo balance", hint: "Instant to your Nutsumo balance", icon: Zap }]
      : []),
    { key: "MOMO", label: "Mobile Money", hint: "Paid by Nutsumo, usually within 1–3 working days", icon: Smartphone },
    { key: "BANK", label: "Bank account", hint: "Paid by Nutsumo, usually within 1–3 working days", icon: Landmark },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const value = Number(amount);
    if (!value || value <= 0) return setError("Enter an amount to withdraw.");
    if (value < min) return setError(`The minimum withdrawal is ${ghs(min)}.`);
    if (value > available) return setError(`You can withdraw up to ${ghs(available)}.`);

    let destination: Parameters<typeof withdrawReferralEarningsAction>[0]["destination"];
    if (method === "MOMO") {
      if (!momoNumber.trim() || !accountName.trim())
        return setError("Enter the Mobile Money number and the account name.");
      destination = { momoNetwork: network, momoNumber: momoNumber.trim(), accountName: accountName.trim() };
    } else if (method === "BANK") {
      if (!bankName.trim() || !accountNumber.trim() || !accountName.trim())
        return setError("Enter the bank name, account number and account name.");
      destination = {
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
      };
    }

    setSubmitting(true);
    const res = await withdrawReferralEarningsAction({
      amount: Number(value.toFixed(2)),
      method,
      ...(destination ? { destination } : {}),
    }).catch(() => null);
    setSubmitting(false);

    if (!res?.success) {
      setError(res?.message || "We couldn't start this withdrawal. Please try again.");
      return;
    }
    toast.success(
      method === "NUTSUMO_BALANCE"
        ? `${ghs(value)} moved to your Nutsumo balance`
        : "Withdrawal requested. We'll notify you once it's paid.",
    );
    setAmount("");
    onDone();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={submitting ? undefined : onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="referral-withdraw-title"
        className="relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-smoke hover:text-title"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-smoke text-primary">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <h3 id="referral-withdraw-title" className="font-display text-lg font-bold text-title">
              Withdraw referral earnings
            </h3>
            <p className="text-xs text-muted">
              Available <strong className="text-title">{ghs(available)}</strong> · minimum {ghs(min)}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-xs font-semibold text-title">
            Amount (GH₵)
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                min={min}
                max={available}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`${min.toFixed(2)} – ${available.toFixed(2)}`}
                className={cn(inputClass, "pr-16")}
              />
              <button
                type="button"
                onClick={() => setAmount(available.toFixed(2))}
                className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 cursor-pointer rounded-md bg-smoke px-2 py-1 text-[11px] font-semibold text-primary"
              >
                Max
              </button>
            </div>
          </label>

          <fieldset>
            <legend className="text-xs font-semibold text-title">Send to</legend>
            <div className="mt-1.5 grid gap-2">
              {methods.map((m) => {
                const Icon = m.icon;
                const active = method === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setMethod(m.key);
                      setError("");
                    }}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                      active ? "border-primary bg-smoke" : "border-line bg-white hover:border-primary/50",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                        active ? "bg-primary text-white" : "bg-smoke text-primary",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-title">{m.label}</span>
                      <span className="block text-[11px] text-muted">{m.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {method === "MOMO" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-title sm:col-span-2">
                Network
                <select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value as ReferralMomoNetwork)}
                  className={inputClass}
                >
                  {NETWORKS.map((n) => (
                    <option key={n.value} value={n.value}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-title">
                MoMo number
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={20}
                  value={momoNumber}
                  onChange={(e) => setMomoNumber(e.target.value)}
                  placeholder="024 000 0000"
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-semibold text-title">
                Account name
                <input
                  maxLength={120}
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Name on the wallet"
                  className={inputClass}
                />
              </label>
            </div>
          )}

          {method === "BANK" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-title sm:col-span-2">
                Bank name
                <input
                  maxLength={120}
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. GCB Bank"
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-semibold text-title">
                Account number
                <input
                  inputMode="numeric"
                  maxLength={40}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block text-xs font-semibold text-title">
                Account name
                <input
                  maxLength={120}
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Name on the account"
                  className={inputClass}
                />
              </label>
            </div>
          )}

          {method === "NUTSUMO_BALANCE" && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 ring-1 ring-emerald-200">
              The amount moves instantly to your Nutsumo balance in your Wallet, where you can withdraw it
              with your job earnings.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-11 cursor-pointer rounded-[10px] border border-line bg-white px-5 text-sm font-semibold text-title transition-colors hover:border-title"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {method === "NUTSUMO_BALANCE" ? "Move to balance" : "Request withdrawal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
