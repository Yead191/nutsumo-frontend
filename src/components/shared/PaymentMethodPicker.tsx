"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, CreditCard, Loader2, Smartphone } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  getPaymentGatewaysAction,
  type IPaymentGateways,
  type PaymentProvider,
} from "@/helpers/next-fetch/apiActions/paymentActions";

/** Used when the gateway list can't be loaded: the checkout that always worked. */
const FALLBACK_GATEWAYS: IPaymentGateways = { stripe: true, paystack: false };

/** Paystack first: it is the default for Ghana (MoMo + cards in GH₵). */
const ORDER: PaymentProvider[] = ["paystack", "stripe"];

let cached: { at: number; promise: Promise<IPaymentGateways> } | null = null;

function loadGateways(): Promise<IPaymentGateways> {
  if (cached && Date.now() - cached.at < 60_000) return cached.promise;
  const promise = getPaymentGatewaysAction()
    .then((res) =>
      res.success && res.data
        ? { stripe: Boolean(res.data.stripe), paystack: Boolean(res.data.paystack) }
        : FALLBACK_GATEWAYS,
    )
    .catch(() => FALLBACK_GATEWAYS);
  cached = { at: Date.now(), promise };
  return promise;
}

export interface PaymentProviderState {
  /** True until the gateway list has loaded. */
  loading: boolean;
  /** Providers checkout may offer, Paystack first. */
  available: PaymentProvider[];
  /** The provider to send to the backend (null while loading or when none is on). */
  provider: PaymentProvider | null;
  setProvider: (provider: PaymentProvider) => void;
}

/** Loads GET /payments/gateways and keeps the customer's choice. */
export function usePaymentProvider(): PaymentProviderState {
  const [gateways, setGateways] = useState<IPaymentGateways | null>(null);
  const [choice, setChoice] = useState<PaymentProvider | null>(null);

  useEffect(() => {
    let alive = true;
    loadGateways().then((g) => {
      if (alive) setGateways(g);
    });
    return () => {
      alive = false;
    };
  }, []);

  const available = gateways ? ORDER.filter((p) => gateways[p]) : [];
  const provider = choice && available.includes(choice) ? choice : (available[0] ?? null);

  return { loading: !gateways, available, provider, setProvider: setChoice };
}

const OPTIONS: Record<
  "pay" | "card",
  Record<PaymentProvider, { title: string; detail: string; icon: typeof CreditCard }>
> = {
  pay: {
    paystack: {
      title: "Mobile Money or card",
      detail: "Paystack · MTN MoMo, Telecel Cash, AirtelTigo, Visa, Mastercard",
      icon: Smartphone,
    },
    stripe: { title: "Card", detail: "Stripe · Visa, Mastercard", icon: CreditCard },
  },
  card: {
    paystack: {
      title: "Card via Paystack",
      detail: "Visa, Mastercard",
      icon: CreditCard,
    },
    stripe: { title: "Card via Stripe", detail: "Visa, Mastercard", icon: CreditCard },
  },
};

/**
 * "Pay with" chooser. Shows the two options only when both providers are on;
 * with one it renders nothing (that one is used), with none a clear message.
 * `purpose="card"` is for saving a card for automatic payments (cards only).
 */
export function PaymentMethodPicker({
  payment,
  disabled,
  purpose = "pay",
  className,
}: {
  payment: PaymentProviderState;
  disabled?: boolean;
  purpose?: "pay" | "card";
  className?: string;
}) {
  const { loading, available, provider, setProvider } = payment;

  if (loading) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-xs text-muted",
          className,
        )}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading payment options…
      </div>
    );
  }

  if (available.length === 0) {
    return (
      <div
        role="alert"
        className={cn(
          "flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900",
          className,
        )}
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span>Online payment is switched off right now. Please try again later or contact Nutsumo Support.</span>
      </div>
    );
  }

  if (available.length === 1) return null;

  return (
    <fieldset className={cn("space-y-2", className)} disabled={disabled}>
      <legend className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">Pay with</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {available.map((p) => {
          const opt = OPTIONS[purpose][p];
          const Icon = opt.icon;
          const selected = provider === p;
          return (
            <label
              key={p}
              className={cn(
                "relative flex cursor-pointer items-start gap-3 rounded-2xl border bg-white p-3.5 text-left transition-colors",
                selected ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/40",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                name={`payment-provider-${purpose}`}
                value={p}
                checked={selected}
                onChange={() => setProvider(p)}
                className="sr-only"
              />
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                  selected ? "bg-primary text-white" : "bg-primary/10 text-primary",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1 pr-5">
                <span className="block text-sm font-semibold text-title">{opt.title}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted">{opt.detail}</span>
              </span>
              {selected ? (
                <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-primary text-white">
                  <Check className="h-3 w-3" />
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
