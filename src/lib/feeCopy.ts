import { DEFAULT_FEE_RATES, type IFeeRates } from "@/lib/taxCalculator";

const pct = (n: number) => `${Number(n.toFixed(2))}%`;

/** Formatted percentages for marketing and help text, from the live (admin-set) rates. */
export function feeFigures(rates: IFeeRates = DEFAULT_FEE_RATES) {
  const taxes = rates.vatRate + rates.nhilRate + rates.getFundRate;
  const total = taxes + rates.platformFeeRate;
  return {
    vat: pct(rates.vatRate),
    nhil: pct(rates.nhilRate),
    getFund: pct(rates.getFundRate),
    platform: pct(rates.platformFeeRate),
    taxes: pct(taxes),
    total: pct(total),
    net: pct(100 - total),
    totalValue: Number(total.toFixed(2)),
    netValue: Number((100 - total).toFixed(2)),
  };
}

/**
 * Replace {vat} {nhil} {getFund} {platform} {taxes} {total} {net} in copy with
 * the live rates, so help text never drifts from what the admin configured.
 */
export function fillFees(text: string, rates: IFeeRates = DEFAULT_FEE_RATES) {
  const f = feeFigures(rates);
  return text.replace(/\{(vat|nhil|getFund|platform|taxes|total|net)\}/g, (_, k: keyof typeof f) => String(f[k]));
}
