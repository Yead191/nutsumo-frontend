import { Gift, Landmark, Receipt } from "lucide-react";
import { cn } from "@/lib/cn";
import { bookingFeeBreakdown, type IFeeRates } from "@/lib/taxCalculator";

export const ghs = (value: number | null | undefined) =>
  `GH₵ ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const pct = (n: number) => `${Number(n.toFixed(2))}%`;

interface BreakdownBooking {
  totalAmount: number;
  discountAmount?: number;
  amountPayable?: number | null;
  vatRate?: number;
  vatAmount?: number;
  nhilRate?: number;
  nhilAmount?: number;
  getFundLevyRate?: number;
  getFundLevyAmount?: number;
  platformServiceFeeRate?: number;
  platformServiceFeeAmount?: number;
  artisanPayoutAmount?: number;
}

function Row({
  label,
  value,
  strong,
  muted,
  negative,
}: {
  label: React.ReactNode;
  value: string;
  strong?: boolean;
  muted?: boolean;
  negative?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-1.5 text-xs sm:text-sm", muted && "text-muted")}>
      <span className={cn(strong ? "font-semibold text-title" : "text-copy")}>{label}</span>
      <span className={cn("tabular-nums", strong ? "font-bold text-title" : "text-title", negative && "text-rose-600")}>
        {negative ? `− ${value}` : value}
      </span>
    </div>
  );
}

/**
 * Transparent money breakdown for a booking.
 * - Customer: what they pay (the job amount; older bookings may show a legacy
 *   referral discount line when `discountAmount > 0`).
 * - Both: how the job amount is split into taxes (VAT, NHIL, GETFund), the
 *   Nutsumo platform fee, and the professional's net payout. Taxes and the
 *   platform fee are shown as separate groups.
 */
export function PaymentBreakdown({
  booking,
  audience,
  fallbackRates,
  className,
}: {
  booking: BreakdownBooking;
  audience: "customer" | "pro";
  fallbackRates?: IFeeRates;
  className?: string;
}) {
  const fees = bookingFeeBreakdown(booking, fallbackRates);
  const discount = Number(booking.discountAmount || 0);
  const payable =
    typeof booking.amountPayable === "number" ? booking.amountPayable : booking.totalAmount - discount;

  return (
    <div className={cn("rounded-2xl border border-line bg-white p-4", className)}>
      {audience === "customer" && (
        <div className="mb-3 border-b border-line/70 pb-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
            <Receipt className="h-3.5 w-3.5" /> What you pay
          </p>
          <Row label="Agreed job amount" value={ghs(booking.totalAmount)} />
          {discount > 0 && (
            <Row
              label={
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <Gift className="h-3.5 w-3.5" /> Referral discount
                </span>
              }
              value={ghs(discount)}
              negative
            />
          )}
          <Row label="Total paid into escrow" value={ghs(payable)} strong />
          {discount > 0 && (
            <p className="mt-1 text-[11px] text-muted">
              Nutsumo covers the discount; the professional&apos;s payout is unchanged.
            </p>
          )}
        </div>
      )}

      <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
        <Landmark className="h-3.5 w-3.5" />
        {audience === "customer" ? "How the job amount is split" : "Your payout breakdown"}
      </p>
      <Row label="Job amount" value={ghs(fees.grossAmount)} />

      <div className="mt-1 rounded-xl bg-smoke/60 px-3 py-1.5">
        <p className="pt-1 text-[11px] font-semibold text-muted">Statutory taxes</p>
        <Row label={`VAT (${pct(fees.vatRate)})`} value={ghs(fees.vatAmount)} negative />
        <Row label={`NHIL (${pct(fees.nhilRate)})`} value={ghs(fees.nhilAmount)} negative />
        <Row label={`GETFund levy (${pct(fees.getFundLevyRate)})`} value={ghs(fees.getFundLevyAmount)} negative />
        <Row label={`Taxes subtotal (${pct(fees.taxRate)})`} value={ghs(fees.taxAmount)} muted />
      </div>

      <div className="mt-1.5 rounded-xl bg-smoke/60 px-3 py-1.5">
        <p className="pt-1 text-[11px] font-semibold text-muted">Nutsumo</p>
        <Row
          label={`Platform fee (${pct(fees.platformServiceFeeRate)})`}
          value={ghs(fees.platformServiceFeeAmount)}
          negative
        />
      </div>

      <div className="mt-2 border-t border-line/70 pt-1">
        <Row
          label={audience === "pro" ? "You receive" : "Professional receives"}
          value={ghs(fees.netPayoutAmount)}
          strong
        />
      </div>
    </div>
  );
}
