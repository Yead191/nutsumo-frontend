"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import {
  savePayoutDestinationAction,
  type IPayoutDestination,
  type MomoNetwork,
  type PayoutMethod,
} from "@/helpers/next-fetch/apiActions/walletActions";
import { getPaystackBanksAction, type IPaystackBank } from "@/helpers/next-fetch/apiActions/paymentActions";

/** Vodafone Ghana is now Telecel: show the new name, keep the stored value. */
export const MOMO_NETWORK_LABEL: Record<MomoNetwork, string> = {
  MTN: "MTN MoMo",
  VODAFONE: "Telecel Cash",
  AIRTELTIGO: "AirtelTigo Money",
};

const NETWORKS: MomoNetwork[] = ["MTN", "VODAFONE", "AIRTELTIGO"];

const inputClass = "mt-1 h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm font-normal";

/** One-line summary of a saved payout account. */
export function payoutDestinationLabel(d: IPayoutDestination): string {
  if (d.method === "MOMO") {
    const network = d.momoNetwork ? MOMO_NETWORK_LABEL[d.momoNetwork] : "Mobile money";
    return `${network} · ${d.momoNumber || "no number"}`;
  }
  const last4 = d.accountNumber ? d.accountNumber.slice(-4) : "";
  return `${d.bankName || "Bank"}${last4 ? ` · ••••${last4}` : ""}`;
}

/** Saved MoMo / bank account that Paystack withdrawals are sent to. */
export function PayoutAccountCard({
  destination,
  ready,
}: {
  destination: IPayoutDestination | null;
  ready: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState(!destination);
  const [method, setMethod] = useState<PayoutMethod>(destination?.method ?? "MOMO");
  const [accountName, setAccountName] = useState(destination?.accountName ?? "");
  const [momoNetwork, setMomoNetwork] = useState<MomoNetwork>(destination?.momoNetwork ?? "MTN");
  const [momoNumber, setMomoNumber] = useState(destination?.momoNumber ?? "");
  const [bankCode, setBankCode] = useState(destination?.bankCode ?? "");
  const [accountNumber, setAccountNumber] = useState(destination?.accountNumber ?? "");
  const [banks, setBanks] = useState<IPaystackBank[] | null>(null);
  const [banksLoading, setBanksLoading] = useState(false);
  const [banksError, setBanksError] = useState<string | null>(null);

  const loadBanks = async () => {
    if (banks || banksLoading) return;
    setBanksLoading(true);
    setBanksError(null);
    try {
      const res = await getPaystackBanksAction("ghipss");
      if (res.success && Array.isArray(res.data)) setBanks(res.data);
      else setBanksError(res.message || "Couldn't load the list of banks");
    } catch {
      setBanksError("Couldn't load the list of banks");
    } finally {
      setBanksLoading(false);
    }
  };

  const chooseMethod = (next: PayoutMethod) => {
    setMethod(next);
    if (next === "BANK") void loadBanks();
  };

  const startEditing = () => {
    setEditing(true);
    if (method === "BANK") void loadBanks();
  };

  const save = () => {
    const name = accountName.trim();
    if (!name) {
      toast.error("Enter the name on the account");
      return;
    }
    let payload: IPayoutDestination;
    if (method === "MOMO") {
      const number = momoNumber.replace(/\s+/g, "");
      if (!number) {
        toast.error("Enter your mobile money number");
        return;
      }
      payload = { method, accountName: name, momoNetwork, momoNumber: number };
    } else {
      const bank = banks?.find((b) => b.code === bankCode);
      const number = accountNumber.replace(/\s+/g, "");
      if (!bankCode || !bank) {
        toast.error("Choose your bank");
        return;
      }
      if (!number) {
        toast.error("Enter your account number");
        return;
      }
      payload = { method, accountName: name, bankName: bank.name, bankCode: bank.code, accountNumber: number };
    }

    startTransition(async () => {
      const res = await savePayoutDestinationAction(payload);
      if (!res.success) {
        toast.error(res.message || "Couldn't save your payout account");
        return;
      }
      toast.success("Payout account saved");
      setEditing(false);
      router.refresh();
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-title">Payout account</h2>
        {destination && !editing ? (
          <button
            type="button"
            onClick={startEditing}
            className="cursor-pointer text-xs font-semibold text-primary hover:underline"
          >
            Change
          </button>
        ) : null}
      </div>

      {destination && !editing ? (
        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            {destination.method === "MOMO" ? <Smartphone className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
          </span>
          <div className="min-w-0 text-sm">
            <p className="break-words font-semibold text-title">{payoutDestinationLabel(destination)}</p>
            <p className="break-words text-xs text-muted">{destination.accountName}</p>
            {ready ? (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Ready for withdrawals
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#d4234c]">
                Some details are missing. Tap Change and pick your bank again so we can send money here.
              </p>
            )}
          </div>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <p className="text-sm text-muted">
            Withdrawals are sent here through Paystack. Use an account in your own name.
          </p>

          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payout method">
            {(["MOMO", "BANK"] as PayoutMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={method === m}
                onClick={() => chooseMethod(m)}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                  method === m ? "border-primary bg-primary/5 text-primary" : "border-line text-copy hover:border-primary/40",
                )}
              >
                {m === "MOMO" ? <Smartphone className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                {m === "MOMO" ? "Mobile money" : "Bank account"}
              </button>
            ))}
          </div>

          {method === "MOMO" ? (
            <>
              <label className="block text-xs font-semibold text-title">
                Network
                <select
                  value={momoNetwork}
                  onChange={(e) => setMomoNetwork(e.target.value as MomoNetwork)}
                  className={inputClass}
                >
                  {NETWORKS.map((n) => (
                    <option key={n} value={n}>
                      {MOMO_NETWORK_LABEL[n]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-title">
                Mobile money number
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={momoNumber}
                  placeholder="e.g. 024 123 4567"
                  onChange={(e) => setMomoNumber(e.target.value)}
                  className={inputClass}
                />
              </label>
            </>
          ) : (
            <>
              <label className="block text-xs font-semibold text-title">
                Bank
                <select
                  required
                  value={bankCode}
                  disabled={banksLoading || !banks}
                  onChange={(e) => setBankCode(e.target.value)}
                  className={inputClass}
                >
                  <option value="">{banksLoading ? "Loading banks…" : "Choose your bank"}</option>
                  {(banks ?? []).map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              {banksError ? (
                <p className="text-xs text-[#d4234c]">
                  {banksError}.{" "}
                  <button type="button" onClick={() => void loadBanks()} className="cursor-pointer font-semibold underline">
                    Try again
                  </button>
                </p>
              ) : null}
              <label className="block text-xs font-semibold text-title">
                Account number
                <input
                  required
                  inputMode="numeric"
                  value={accountNumber}
                  placeholder="Your bank account number"
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className={inputClass}
                />
              </label>
            </>
          )}

          <label className="block text-xs font-semibold text-title">
            Name on the account
            <input
              required
              autoComplete="name"
              value={accountName}
              placeholder="As registered with your network or bank"
              onChange={(e) => setAccountName(e.target.value)}
              className={inputClass}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save payout account
            </Button>
            {destination ? (
              <Button type="button" size="sm" variant="ghost" disabled={isPending} onClick={() => setEditing(false)}>
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
