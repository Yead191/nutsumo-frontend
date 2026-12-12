/**
 * Ghana statutory levies (NHIL, GETFund) plus the Nutsumo platform fee.
 * Nutsumo charges no VAT. Old bookings may still carry a `vatAmount` (legacy);
 * it is kept in the breakdown only so those totals still add up.
 *
 * The live rates are set by admins (GET /settings/public, see
 * settingsActions.getFeeRatesAction) and frozen onto each booking when it is
 * created. TAX_RATES below are only the fallback defaults used when the live
 * rates could not be loaded; pass the live rates to calculateFeeBreakdown.
 */

export const TAX_RATES = {
  NHIL: 2.5,
  GET_FUND_LEVY: 2.5,
  PLATFORM: 2.5,
} as const;

export interface IFeeRates {
  nhilRate: number;
  getFundRate: number;
  platformFeeRate: number;
}

export const DEFAULT_FEE_RATES: IFeeRates = {
  nhilRate: TAX_RATES.NHIL,
  getFundRate: TAX_RATES.GET_FUND_LEVY,
  platformFeeRate: TAX_RATES.PLATFORM,
};

/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const STATUTORY_DEDUCTION_PERCENTAGE = 5;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const PLATFORM_FEE_PERCENTAGE = 2.5;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const TOTAL_DEDUCTION_PERCENTAGE = 7.5;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const ARTISAN_NET_PAYOUT_PERCENTAGE = 92.5;

export interface IFeeBreakdown {
  grossAmount: number;
  /** Legacy VAT on old bookings only (0 for everything new). Show only when > 0. */
  vatAmount: number;
  nhilRate: number;
  nhilAmount: number;
  getFundLevyRate: number;
  getFundLevyAmount: number;
  /** Taxes only: NHIL + GETFund (+ legacy VAT on old bookings). */
  taxRate: number;
  taxAmount: number;
  platformServiceFeeRate: number;
  platformServiceFeeAmount: number;
  platformCommissionRate: number;
  totalDeductions: number;
  netPayoutAmount: number;
}

const money = (n: number) => Number((Number(n) || 0).toFixed(2));

export const totalDeductionRate = (rates: IFeeRates = DEFAULT_FEE_RATES) =>
  money(rates.nhilRate + rates.getFundRate + rates.platformFeeRate);

export const calculateFeeBreakdown = (
  amount: number | string,
  rates: IFeeRates = DEFAULT_FEE_RATES,
): IFeeBreakdown => {
  const safeAmount = Math.max(0, Number(amount) || 0);
  const nhilAmount = money((safeAmount * rates.nhilRate) / 100);
  const getFundLevyAmount = money((safeAmount * rates.getFundRate) / 100);
  const taxAmount = money(nhilAmount + getFundLevyAmount);
  const platformServiceFeeAmount = money((safeAmount * rates.platformFeeRate) / 100);
  const totalDeductions = money(taxAmount + platformServiceFeeAmount);

  return {
    grossAmount: safeAmount,
    vatAmount: 0,
    nhilRate: rates.nhilRate,
    nhilAmount,
    getFundLevyRate: rates.getFundRate,
    getFundLevyAmount,
    taxRate: money(rates.nhilRate + rates.getFundRate),
    taxAmount,
    platformServiceFeeRate: rates.platformFeeRate,
    platformServiceFeeAmount,
    platformCommissionRate: totalDeductionRate(rates),
    totalDeductions,
    netPayoutAmount: money(safeAmount - totalDeductions),
  };
};

/** Breakdown stored on a booking (rates frozen at booking time), with a fallback. */
export const bookingFeeBreakdown = (
  booking: {
    totalAmount: number;
    vatAmount?: number;
    nhilRate?: number;
    nhilAmount?: number;
    getFundLevyRate?: number;
    getFundLevyAmount?: number;
    platformServiceFeeRate?: number;
    platformServiceFeeAmount?: number;
    artisanPayoutAmount?: number;
  },
  fallbackRates: IFeeRates = DEFAULT_FEE_RATES,
): IFeeBreakdown => {
  if (typeof booking.artisanPayoutAmount !== "number" || typeof booking.nhilAmount !== "number") {
    return calculateFeeBreakdown(booking.totalAmount, fallbackRates);
  }
  const vatAmount = Math.max(0, booking.vatAmount ?? 0);
  const nhilAmount = booking.nhilAmount ?? 0;
  const getFundLevyAmount = booking.getFundLevyAmount ?? 0;
  const platformServiceFeeAmount = booking.platformServiceFeeAmount ?? 0;
  const taxAmount = money(vatAmount + nhilAmount + getFundLevyAmount);
  const nhilRate = booking.nhilRate ?? fallbackRates.nhilRate;
  const getFundLevyRate = booking.getFundLevyRate ?? fallbackRates.getFundRate;
  const platformServiceFeeRate = booking.platformServiceFeeRate ?? fallbackRates.platformFeeRate;
  const total = booking.totalAmount || 0;
  const legacyVatRate = total > 0 && vatAmount > 0 ? (vatAmount / total) * 100 : 0;
  return {
    grossAmount: booking.totalAmount,
    vatAmount,
    nhilRate,
    nhilAmount,
    getFundLevyRate,
    getFundLevyAmount,
    taxRate: money(legacyVatRate + nhilRate + getFundLevyRate),
    taxAmount,
    platformServiceFeeRate,
    platformServiceFeeAmount,
    platformCommissionRate: money(legacyVatRate + nhilRate + getFundLevyRate + platformServiceFeeRate),
    totalDeductions: money(taxAmount + platformServiceFeeAmount),
    netPayoutAmount: booking.artisanPayoutAmount,
  };
};
