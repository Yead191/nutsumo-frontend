import { DEFAULT_FEE_RATES, type IFeeRates } from "@/lib/taxCalculator";

const pct = (n: number) => `${Number(n.toFixed(2))}%`;

/** Formatted percentages for marketing and help text, from the live (admin-set) rates. */
export function feeFigures(rates: IFeeRates = DEFAULT_FEE_RATES) {
  // Nutsumo charges only its platform fee: no NHIL, GETFund or VAT.
  const taxes = 0;
  const total = rates.platformFeeRate;
  return {
    nhil: pct(0),
    getFund: pct(0),
    platform: pct(rates.platformFeeRate),
    taxes: pct(taxes),
    total: pct(total),
    net: pct(100 - total),
    totalValue: Number(total.toFixed(2)),
    netValue: Number((100 - total).toFixed(2)),
  };
}

/**
 * Replace {nhil} {getFund} {platform} {taxes} {total} {net} in copy with
 * the live rates, so help text never drifts from what the admin configured.
 */
export function fillFees(text: string, rates: IFeeRates = DEFAULT_FEE_RATES) {
  const f = feeFigures(rates);
  return text.replace(/\{(nhil|getFund|platform|taxes|total|net)\}/g, (_, k: keyof typeof f) => String(f[k]));
}
