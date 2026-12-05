"use client";

import { useEffect, useState } from "react";
import { getFeeRatesAction } from "@/helpers/next-fetch/apiActions/settingsActions";
import { DEFAULT_FEE_RATES, type IFeeRates } from "@/lib/taxCalculator";

let cached: IFeeRates | null = null;
let pending: Promise<IFeeRates> | null = null;

/** Live fee rates for client components (defaults until loaded; shared across components). */
export function useFeeRates(): IFeeRates {
  const [rates, setRates] = useState<IFeeRates>(cached ?? DEFAULT_FEE_RATES);
  useEffect(() => {
    if (cached) return;
    let alive = true;
    pending ??= getFeeRatesAction().catch(() => DEFAULT_FEE_RATES);
    pending.then((r) => {
      cached = r;
      if (alive) setRates(r);
    });
    return () => {
      alive = false;
    };
  }, []);
  return rates;
}
