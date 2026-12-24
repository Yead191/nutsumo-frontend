import Link from "next/link";
import {
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hourglass,
  Landmark,
  Lock,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ghs } from "@/components/shared/PaymentBreakdown";
import type {
  BookingPayoutStatus,
  IArtisanEarnings,
  IEarningsBooking,
} from "@/helpers/next-fetch/apiActions/walletActions";

type Pagination = { page: number; totalPage: number; total: number } | undefined;

const PAYOUT_LABEL: Record<BookingPayoutStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-amber-100 text-amber-800" },
  APPROVED: { label: "Approved", className: "bg-sky-100 text-sky-800" },
  RELEASED: { label: "Released", className: "bg-emerald-100 text-emerald-800" },
  REJECTED: { label: "Refunded to client", className: "bg-rose-100 text-rose-700" },
};

const WITHDRAWAL_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  PROCESSING: "On its way",
  PAID: "Paid out",
  FAILED: "Failed",
};

const FILTERS: Array<{ key?: BookingPayoutStatus; label: string }> = [
  { label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "RELEASED", label: "Released" },
  { key: "REJECTED", label: "Refunded" },
];

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function href(page: number, payoutStatus?: BookingPayoutStatus) {
  const q = new URLSearchParams();
  if (page > 1) q.set("page", String(page));
  if (payoutStatus) q.set("payoutStatus", payoutStatus);
  const s = q.toString();
  return `/pro/earnings${s ? `?${s}` : ""}`;
}

/** Where a booking's money is, in words the professional understands. */
function stageOf(b: IEarningsBooking) {
  if (b.payoutStatus === "RELEASED") return "In your Nutsumo balance";
  if (b.payoutStatus === "REJECTED") return "Refunded to the client";
  if (b.payoutStatus === "APPROVED") return "Approved, being released";
  if (b.status === "COMPLETED") return "Waiting for Nutsumo approval";
  if (b.status === "DISPUTED") return "Frozen: dispute open";
  return "Held in escrow until the client confirms";
}

function Tile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "good";
}) {
  return (
    <div className="@container min-w-0 rounded-[14px] border border-line/80 bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-copy">
        <Icon className={cn("h-4 w-4 shrink-0", tone === "good" ? "text-emerald-600" : "text-primary")} />
        {label}
      </div>
      <p className={cn("mt-1.5 whitespace-nowrap font-display text-base font-semibold tabular-nums @[11rem]:text-xl", tone === "good" ? "text-emerald-700" : "text-title")}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function Line({ label, value, strong, negative }: { label: string; value: number; strong?: boolean; negative?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className={cn("min-w-0", strong ? "font-semibold text-title" : "text-copy")}>{label}</span>
      <span className={cn("shrink-0 whitespace-nowrap tabular-nums", strong ? "font-bold text-title" : "text-title", negative && "text-rose-600")}>
        {negative ? `− ${ghs(value)}` : ghs(value)}
      </span>
    </div>
  );
}

export function ArtisanEarnings({
  data,
  pagination,
  payoutStatus,
}: {
  data: IArtisanEarnings;
  pagination: Pagination;
  payoutStatus?: BookingPayoutStatus;
}) {
  const { totals, bookings, withdrawals } = data;
  // Nutsumo charges no taxes; only older bookings may carry stored tax amounts.
  const legacyTaxes =
    Number(totals.deductions.taxes || 0) ||
    Number(totals.deductions.vat || 0) + Number(totals.deductions.nhil || 0) + Number(totals.deductions.getFund || 0);
  const anyRowTaxes = bookings.some(
    (b) => (b.vatAmount || 0) + (b.nhilAmount || 0) + (b.getFundLevyAmount || 0) > 0,
  );
  const page = pagination?.page ?? 1;
  const totalPage = pagination?.totalPage ?? 1;

  return (
    <div className="@container space-y-6">
      <div className="border-b border-line/70 pb-5">
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          <TrendingUp className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
          Earnings &amp; payouts
        </h1>
        <p className="mt-1 text-xs text-copy sm:text-sm">
          What your paid jobs earned, the Nutsumo platform fee (no taxes), and where each payout is.
        </p>
      </div>

      {/* Totals */}
      <section className="grid grid-cols-2 gap-3 @4xl:grid-cols-4">
        <Tile label="Paid jobs" value={String(totals.bookings)} icon={Receipt} />
        <Tile label="Gross job value" value={ghs(totals.gross)} icon={Landmark} />
        <Tile label="Total deductions" value={ghs(totals.deductions.total)} icon={Receipt} />
        <Tile label="Your net earnings" value={ghs(totals.net)} icon={Banknote} tone="good" />
      </section>

      <div className="grid gap-6 @4xl:grid-cols-2">
        {/* Deductions */}
        <section className="rounded-[20px] border border-line/80 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-title">Deductions breakdown</h2>
          <p className="mt-1 text-xs text-muted">Across all paid jobs. Each job uses the rates in force when it was booked.</p>
          <div className="mt-3">
            <Line label="Gross job value" value={totals.gross} strong />
            {legacyTaxes > 0 && (
              <div className="mt-1 rounded-xl bg-smoke/60 px-3 py-1">
                <Line label="Taxes (older bookings)" value={legacyTaxes} negative />
              </div>
            )}
            <div className="mt-1.5 rounded-xl bg-smoke/60 px-3 py-1">
              <p className="pt-1 text-[11px] font-semibold text-muted">Nutsumo (no taxes, only a platform fee)</p>
              <Line label="Platform fee" value={totals.deductions.platformFee} negative />
            </div>
            <div className="mt-2 border-t border-line/70 pt-1">
              <Line label="Net earnings" value={totals.net} strong />
            </div>
          </div>
        </section>

        {/* Payout stages */}
        <section className="rounded-[20px] border border-line/80 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-title">Where your money is</h2>
          <ol className="mt-4 space-y-3">
            {[
              { icon: Lock, label: "Held in escrow", hint: "Job paid; waiting for the client to confirm completion.", value: totals.payouts.inEscrow },
              { icon: Hourglass, label: "Awaiting Nutsumo approval", hint: "Client confirmed; Nutsumo checks and approves the payout.", value: totals.payouts.awaitingApproval },
              { icon: CheckCircle2, label: "Approved", hint: "Being released into your Nutsumo balance.", value: totals.payouts.approved },
              { icon: Banknote, label: "Released", hint: "In your balance. Withdraw it from Wallet.", value: totals.payouts.released },
            ].map((s) => (
              <li key={s.label} className="flex items-start gap-3 rounded-xl border border-line/70 p-3">
                <s.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-title">{s.label}</p>
                  <p className="text-[11px] text-muted">{s.hint}</p>
                </div>
                <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-title">{ghs(s.value)}</span>
              </li>
            ))}
          </ol>
          <Link href="/pro/wallet" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">
            Go to Wallet to withdraw
          </Link>
        </section>
      </div>

      {/* Per-job table */}
      <section className="rounded-[20px] border border-line/80 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-title">Earnings by job</h2>
          <nav className="flex flex-wrap gap-1.5" aria-label="Filter by payout status">
            {FILTERS.map((f) => (
              <Link
                key={f.label}
                href={href(1, f.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
                  payoutStatus === f.key ? "bg-primary text-white ring-primary" : "bg-white text-copy ring-line hover:text-primary",
                )}
              >
                {f.label}
              </Link>
            ))}
          </nav>
        </div>

        {bookings.length === 0 ? (
          <div className="py-10 text-center">
            <Receipt className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 text-sm font-medium text-title">No paid jobs here yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-copy">
              {payoutStatus
                ? "Nothing matches this payout filter. Try another one."
                : "When a client pays for a booking, its earnings and deductions will appear here."}
            </p>
          </div>
        ) : (
          <div className="-mx-5 mt-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wide text-muted">
                <tr className="border-b border-line/70">
                  <th className="py-2 pr-3 font-semibold">Job</th>
                  <th className="py-2 pr-3 text-right font-semibold">Job amount</th>
                  {anyRowTaxes && <th className="py-2 pr-3 text-right font-semibold">Taxes (older bookings)</th>}
                  <th className="py-2 pr-3 text-right font-semibold">Platform fee</th>
                  <th className="py-2 pr-3 text-right font-semibold">You receive</th>
                  <th className="py-2 font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {bookings.map((b) => {
                  const job = typeof b.job === "object" && b.job ? b.job : null;
                  const taxes = (b.vatAmount || 0) + (b.nhilAmount || 0) + (b.getFundLevyAmount || 0);
                  const badge = PAYOUT_LABEL[b.payoutStatus] ?? PAYOUT_LABEL.PENDING;
                  return (
                    <tr key={b._id} className="align-top">
                      <td className="py-3 pr-3">
                        {job ? (
                          <Link href={`/pro/jobs/${job._id}`} className="font-semibold text-title hover:text-primary">
                            {job.title || "Job"}
                          </Link>
                        ) : (
                          <span className="font-semibold text-title">Job</span>
                        )}
                        <p className="text-[11px] text-muted">
                          #{b.bookingNumber || b._id.slice(-8).toUpperCase()} · paid {formatDate(b.paidAt)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-3 text-right tabular-nums">{ghs(b.totalAmount)}</td>
                      {anyRowTaxes && (
                        <td className="whitespace-nowrap py-3 pr-3 text-right tabular-nums text-rose-600">
                          {taxes > 0 ? `− ${ghs(taxes)}` : "—"}
                        </td>
                      )}
                      <td className="whitespace-nowrap py-3 pr-3 text-right tabular-nums text-rose-600">− {ghs(b.platformServiceFeeAmount)}</td>
                      <td className="whitespace-nowrap py-3 pr-3 text-right font-semibold tabular-nums text-emerald-700">{ghs(b.artisanPayoutAmount)}</td>
                      <td className="py-3">
                        <span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold", badge.className)}>{badge.label}</span>
                        <p className="mt-1 text-[11px] text-muted">
                          {b.payoutStatus === "RELEASED" && b.payoutReleasedAt
                            ? `Released ${formatDate(b.payoutReleasedAt)}`
                            : stageOf(b)}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPage > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4 text-xs">
            <span className="text-muted">
              Page <strong className="text-title">{page}</strong> of <strong className="text-title">{totalPage}</strong>
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={href(page - 1, payoutStatus)} className="inline-flex items-center gap-1 rounded-[10px] border border-line px-3 py-1.5 font-semibold text-title hover:border-primary">
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Link>
              )}
              {page < totalPage && (
                <Link href={href(page + 1, payoutStatus)} className="inline-flex items-center gap-1 rounded-[10px] border border-line px-3 py-1.5 font-semibold text-title hover:border-primary">
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Withdrawals */}
      <section className="rounded-[20px] border border-line/80 bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-title">Withdrawal history</h2>
        {withdrawals.length === 0 ? (
          <p className="py-6 text-sm text-copy">No withdrawals yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line/70">
            {withdrawals.map((w) => (
              <li key={w._id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold tabular-nums text-title">{ghs(w.amount)}</p>
                  <p className="break-words text-[11px] text-muted">
                    {formatDate(w.createdAt)} · {w.method === "MOMO" ? "Mobile money" : w.method === "BANK" ? "Bank" : w.method === "PAYSTACK" ? "Paystack" : "Stripe"}
                    {w.reference ? ` · ref ${w.reference}` : ""}
                    {w.status === "FAILED" && w.failureReason ? ` · ${w.failureReason}` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    w.status === "PAID"
                      ? "bg-emerald-100 text-emerald-800"
                      : w.status === "FAILED"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800",
                  )}
                >
                  {WITHDRAWAL_LABEL[w.status] || w.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
