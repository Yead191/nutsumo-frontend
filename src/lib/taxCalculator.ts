/**
 * Ghana statutory levies (VAT, NHIL, GETFund) plus the Nutsumo platform fee.
 *
 * The live rates are set by admins (GET /settings/public, see
 * settingsActions.getFeeRatesAction) and frozen onto each booking when it is
 * created. TAX_RATES below are only the fallback defaults used when the live
 * rates could not be loaded; pass the live rates to calculateFeeBreakdown.
 */

export const TAX_RATES = {
  VAT: 15,
  NHIL: 2.5,
  GET_FUND_LEVY: 2.5,
  PLATFORM: 2.5,
} as const;

export interface IFeeRates {
  vatRate: number;
  nhilRate: number;
  getFundRate: number;
  platformFeeRate: number;
}

export const DEFAULT_FEE_RATES: IFeeRates = {
  vatRate: TAX_RATES.VAT,
  nhilRate: TAX_RATES.NHIL,
  getFundRate: TAX_RATES.GET_FUND_LEVY,
  platformFeeRate: TAX_RATES.PLATFORM,
};

/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const STATUTORY_DEDUCTION_PERCENTAGE = 20;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const PLATFORM_FEE_PERCENTAGE = 2.5;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const TOTAL_DEDUCTION_PERCENTAGE = 22.5;
/** @deprecated Rates are configurable; derive from IFeeRates instead. */
export const ARTISAN_NET_PAYOUT_PERCENTAGE = 77.5;

export interface IFeeBreakdown {
  grossAmount: number;
  vatRate: number;
  vatAmount: number;
  nhilRate: number;
  nhilAmount: number;
  getFundLevyRate: number;
  getFundLevyAmount: number;
  /** Taxes only: VAT + NHIL + GETFund. */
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
  money(rates.vatRate + rates.nhilRate + rates.getFundRate + rates.platformFeeRate);

export const calculateFeeBreakdown = (
  amount: number | string,
  rates: IFeeRates = DEFAULT_FEE_RATES,
): IFeeBreakdown => {
  const safeAmount = Math.max(0, Number(amount) || 0);
  const vatAmount = money((safeAmount * rates.vatRate) / 100);
  const nhilAmount = money((safeAmount * rates.nhilRate) / 100);
  const getFundLevyAmount = money((safeAmount * rates.getFundRate) / 100);
  const taxAmount = money(vatAmount + nhilAmount + getFundLevyAmount);
  const platformServiceFeeAmount = money((safeAmount * rates.platformFeeRate) / 100);
  const totalDeductions = money(taxAmount + platformServiceFeeAmount);

  return {
    grossAmount: safeAmount,
    vatRate: rates.vatRate,
    vatAmount,
    nhilRate: rates.nhilRate,
    nhilAmount,
    getFundLevyRate: rates.getFundRate,
    getFundLevyAmount,
    taxRate: money(rates.vatRate + rates.nhilRate + rates.getFundRate),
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
    vatRate?: number;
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
  if (typeof booking.vatAmount !== "number" || typeof booking.artisanPayoutAmount !== "number") {
    return calculateFeeBreakdown(booking.totalAmount, fallbackRates);
  }
  const vatAmount = booking.vatAmount;
  const nhilAmount = booking.nhilAmount ?? 0;
  const getFundLevyAmount = booking.getFundLevyAmount ?? 0;
  const platformServiceFeeAmount = booking.platformServiceFeeAmount ?? 0;
  const taxAmount = money(vatAmount + nhilAmount + getFundLevyAmount);
  const vatRate = booking.vatRate ?? fallbackRates.vatRate;
  const nhilRate = booking.nhilRate ?? fallbackRates.nhilRate;
  const getFundLevyRate = booking.getFundLevyRate ?? fallbackRates.getFundRate;
  const platformServiceFeeRate = booking.platformServiceFeeRate ?? fallbackRates.platformFeeRate;
  return {
    grossAmount: booking.totalAmount,
    vatRate,
    vatAmount,
    nhilRate,
    nhilAmount,
    getFundLevyRate,
    getFundLevyAmount,
    taxRate: money(vatRate + nhilRate + getFundLevyRate),
    taxAmount,
    platformServiceFeeRate,
    platformServiceFeeAmount,
    platformCommissionRate: money(vatRate + nhilRate + getFundLevyRate + platformServiceFeeRate),
    totalDeductions: money(taxAmount + platformServiceFeeAmount),
    netPayoutAmount: booking.artisanPayoutAmount,
  };
};
