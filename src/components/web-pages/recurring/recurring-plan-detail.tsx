"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  CalendarSync,
  Check,
  ChevronRight,
  CreditCard,
  Loader2,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  SkipForward,
  StickyNote,
  Wallet,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import {
  cancelRecurringPlanAction,
  pauseRecurringPlanAction,
  rescheduleRecurringPlanAction,
  respondRecurringPlanAction,
  resumeRecurringPlanAction,
  setRecurringAutoPayAction,
  setupSavedCardAction,
  skipNextRecurringVisitAction,
  type IRecurringPlan,
} from "@/helpers/next-fetch/apiActions/recurringActions";
import type { FetchResponse } from "@/helpers/next-fetch/core/NextFetch";
import { CARD_RETURN_KEY, atNine, ghs, longDate, scheduleText, toYmd, visitDate, ymdFromToday } from "@/lib/recurring";
import { SafetyReminder } from "@/components/safety/safety-notice";
import { PaymentMethodPicker, usePaymentProvider } from "@/components/shared/PaymentMethodPicker";
import { ConfirmDialog, Dialog, DialogButtons } from "./dialog";
import { DateInput, ONE_TIME, RepeatPicker, Switch, cardLabel, scheduleFields, type RepeatValue } from "./repeat-fields";
import { Avatar, PlanStatusBadge, StatusChip } from "./plan-parts";

type DialogKind = null | "decline" | "cancel" | "reschedule" | "skip" | "pause";

export function RecurringPlanDetail({ plan: p, isPro }: { plan: IRecurringPlan; isPro?: boolean }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [repeat, setRepeat] = useState<RepeatValue>(ONE_TIME);
  const [nextDate, setNextDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const payment = usePaymentProvider();

  const other = isPro ? p.customer : p.artisan;
  const once = p.frequency === "ONCE";
  const closed = ["CANCELLED", "DECLINED", "ENDED"].includes(p.status);
  const visits = p.visits ?? [];
  const waiting = visits.find((v) => v.status === "AWAITING_PAYMENT" && v.paymentStatus === "UNPAID");
  const card = p.savedCard;
  const backHref = isPro ? "/pro/recurring" : "/account/recurring";

  const run = async (
    key: string,
    fn: () => Promise<FetchResponse<unknown>>,
    ok: string,
    okMsg?: string,
  ) => {
    setBusy(key);
    try {
      const res = await fn();
      if (!res.success) {
        toast.error(res.message || "Something went wrong");
        return;
      }
      setDialog(null);
      toast.success(ok, okMsg ? { description: okMsg } : undefined);
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  const saveCard = async () => {
    if (!payment.provider) return;
    setBusy("card");
    try {
      const res = await setupSavedCardAction(payment.provider);
      if (!res.success || !res.data?.checkoutUrl) {
        toast.error(res.message || "Couldn't open the card page");
        setBusy(null);
        return;
      }
      try {
        window.sessionStorage.setItem(CARD_RETURN_KEY, window.location.pathname);
      } catch {
        // Storage off: the success page links to Repeat bookings instead.
      }
      toast.success("Redirecting to secure card page...");
      window.location.href = res.data.checkoutUrl;
    } catch {
      toast.error("Couldn't open the card page");
      setBusy(null);
    }
  };

  const openReschedule = () => {
    setRepeat({ frequency: p.frequency, intervalDays: p.intervalDays || 7, daysOfWeek: p.daysOfWeek ?? [] });
    setNextDate(p.nextRunAt ? toYmd(p.nextRunAt) : ymdFromToday(1));
    setEndDate(p.endDate ? toYmd(p.endDate) : "");
    setDialog("reschedule");
  };

  const saveReschedule = () => {
    if (!once && endDate && nextDate && endDate < nextDate) {
      toast.error("The end date must be after the next visit.");
      return;
    }
    run(
      "reschedule",
      () =>
        rescheduleRecurringPlanAction(p._id, {
          ...(once || repeat.frequency === "ONCE" ? {} : scheduleFields(repeat)),
          nextDate: nextDate ? atNine(nextDate) : undefined,
          endDate: once ? undefined : endDate ? atNine(endDate) : null,
        }),
      "Plan updated",
      `${p.artisan?.name || "Your pro"} has been told about the change.`,
    );
  };

  /* ---------- primary actions ---------- */
  let actions: React.ReactNode = null;
  if (isPro && p.status === "PENDING_PRO") {
    actions = (
      <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => setDialog("decline")}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-title transition-colors hover:border-rose-300 hover:text-rose-600"
        >
          <X className="h-4 w-4" />
          Decline
        </button>
        <button
          type="button"
          disabled={busy === "accept"}
          onClick={() =>
            run(
              "accept",
              () => respondRecurringPlanAction(p._id, true),
              "Accepted",
              once ? "The customer will pay to confirm." : "The first visit is booked.",
            )
          }
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover disabled:opacity-50"
        >
          {busy === "accept" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {once ? "Accept booking" : "Accept plan"}
        </button>
      </div>
    );
  } else if (!isPro && waiting) {
    actions = (
      <div className="space-y-2.5">
        <SafetyReminder text="Pay only here: your money is held in escrow until you approve the work. Payments outside Nutsumo aren't protected." />
        <Link
          href={`/account/bookings/${waiting._id}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-primary-hover sm:w-auto"
        >
          <Wallet className="h-4 w-4" />
          Pay for {visitDate(waiting.scheduledFor)} visit
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{isPro ? "Back to repeat customers" : "Back to repeat bookings"}</span>
        </Link>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          {once ? "Book again" : "Recurring job"}
        </h1>
        <p className="text-sm text-muted">{scheduleText(p)}</p>
      </div>

      {/* SUMMARY */}
      <section className="rounded-3xl border border-line/80 bg-white p-5 shadow-2xs sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PlanStatusBadge status={p.status} />
          <p className="font-display text-xl font-bold text-title">
            {ghs(p.amount)}
            <span className="text-xs font-medium text-copy"> / visit</span>
          </p>
        </div>
        <h2 className="mt-3 break-words font-display text-xl font-bold leading-snug text-title">{p.title}</h2>
        <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
          <CalendarSync className="h-3.5 w-3.5" />
          {scheduleText(p)}
        </span>

        {p.nextRunAt && !closed ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-surface/60 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-title">
              <CalendarClock className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-copy">
                {p.status === "PAUSED" ? "Paused. Next visit when resumed" : once ? "Visit date" : "Next visit"}
              </p>
              <p className="text-[15px] font-semibold text-title">{visitDate(p.nextRunAt)}</p>
            </div>
            {!once ? <p className="text-xs text-copy">{p.occurrences} booked</p> : null}
          </div>
        ) : null}

        <div className="mt-4 flex items-center gap-3 border-t border-line/70 pt-4">
          <Avatar name={other?.name} image={other?.image || other?.profileImage} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-copy">{isPro ? "Customer" : "Your professional"}</p>
            <p className="truncate text-[15px] font-semibold text-title">{other?.name}</p>
          </div>
          {!isPro && p.artisan?._id ? (
            <Link
              href={`/browse-pros/${p.artisan._id}`}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-surface px-3 text-xs font-semibold text-title transition-colors hover:text-primary"
            >
              Profile <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>

        {actions ? <div className="mt-5 border-t border-line/70 pt-5">{actions}</div> : null}
      </section>

      {/* NOTES */}
      {p.status === "PENDING_PRO" && !isPro ? (
        <Note tone="info" text={`Waiting for ${p.artisan?.name || "your pro"} to accept. Nothing is charged until they do.`} />
      ) : null}
      {p.status === "PENDING_PRO" && isPro ? (
        <Note
          tone="info"
          text={`${p.customer?.name || "A past customer"} wants to book you ${once ? "again" : "on a regular basis"} at ${ghs(p.amount)} per visit. Every visit is paid into escrow before you start.`}
        />
      ) : null}
      {p.status === "DECLINED" ? (
        <Note
          tone="error"
          text={`Declined${p.declineReason ? `: ${p.declineReason}` : "."}${isPro ? "" : " You can post it as a job to get quotes from other pros."}`}
        />
      ) : null}
      {p.status === "CANCELLED" && p.cancelReason ? <Note tone="error" text={`Cancelled: ${p.cancelReason}`} /> : null}
      {!isPro && p.lastPaymentError && waiting ? (
        <Note
          tone="warning"
          text={`We couldn't charge your saved card (${p.lastPaymentError}). Pay for the visit to keep it.`}
        />
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* DETAILS */}
        <section className="rounded-3xl border border-line/80 bg-white px-5 py-2 shadow-2xs sm:px-6">
          <InfoRow icon={MapPin} label="Location" value={p.location} />
          <InfoRow icon={CalendarDays} label="Started" value={longDate(p.startDate)} />
          {!once ? (
            <InfoRow icon={CalendarDays} label="Ends" value={p.endDate ? longDate(p.endDate) : "When you stop it"} />
          ) : null}
          {p.notes ? <InfoRow icon={StickyNote} label="Note" value={p.notes} /> : null}
          {!once && !isPro ? (
            <InfoRow icon={CreditCard} label="Payment" value={p.autoPay ? "Automatic before each visit" : "You pay for each visit"} last />
          ) : null}
        </section>

        {/* AUTOMATIC PAYMENTS (customer) */}
        {!isPro && !once && !closed ? (
          <section className="rounded-3xl border border-line/80 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <CreditCard className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-title">Automatic payments</p>
                <p className="mt-0.5 text-xs leading-snug text-copy">
                  {cardLabel(card)
                    ? `${cardLabel(card)} is charged 2 days before each visit.`
                    : "Save a card to pay for each visit automatically."}
                </p>
              </div>
              {cardLabel(card) ? (
                <Switch
                  checked={p.autoPay}
                  disabled={busy === "autopay"}
                  label="Automatic payments"
                  onChange={(v) =>
                    run(
                      "autopay",
                      () => setRecurringAutoPayAction(p._id, v),
                      v ? "Automatic payments on" : "Automatic payments off",
                    )
                  }
                />
              ) : null}
            </div>
            {!cardLabel(card) ? (
              <PaymentMethodPicker payment={payment} purpose="card" disabled={busy === "card"} className="mt-3" />
            ) : null}
            {!cardLabel(card) && payment.provider === "paystack" ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                We&apos;ll check your card with GH₵1 and refund it straight away. Only cards can be saved for automatic
                payments, not Mobile Money.
              </p>
            ) : null}
            {!cardLabel(card) ? (
              <button
                type="button"
                disabled={busy === "card" || !payment.provider}
                onClick={saveCard}
                className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
              >
                {busy === "card" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                Save a card securely
              </button>
            ) : null}
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-surface/60 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="text-xs leading-relaxed text-copy">
                Payments are held in escrow and only released to your pro after you approve each visit. Every payment has
                its own receipt.
              </p>
            </div>
          </section>
        ) : null}

        {/* MANAGE */}
        {!closed && (!isPro || p.status !== "PENDING_PRO") ? (
          <section className="rounded-3xl border border-line/80 bg-white px-3 py-2 shadow-2xs sm:px-4">
            {!isPro && p.status === "ACTIVE" && !once ? (
              <>
                <ActionRow
                  icon={SkipForward}
                  label="Skip next visit"
                  hint={p.nextRunAt ? visitDate(p.nextRunAt) : undefined}
                  onClick={() => setDialog("skip")}
                />
                <ActionRow icon={Pause} label="Pause plan" hint="No visits are booked while paused" onClick={() => setDialog("pause")} />
              </>
            ) : null}
            {!isPro && p.status === "PAUSED" ? (
              <ActionRow
                icon={Play}
                label="Resume plan"
                success
                loading={busy === "resume"}
                onClick={() => run("resume", () => resumeRecurringPlanAction(p._id), "Plan resumed")}
              />
            ) : null}
            {!isPro ? (
              <ActionRow
                icon={CalendarClock}
                label={once ? "Change date" : "Reschedule"}
                hint="Change dates or how often"
                onClick={openReschedule}
              />
            ) : null}
            <ActionRow
              icon={XCircle}
              label={p.status === "PENDING_PRO" ? "Withdraw request" : isPro ? "End arrangement" : "Cancel plan"}
              danger
              onClick={() => setDialog("cancel")}
              last
            />
          </section>
        ) : null}
      </div>

      {/* VISITS */}
      {visits.length ? (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold text-title">Visits & payments</h2>
          <div className="space-y-2.5">
            {visits.map((v) => {
              const href = isPro ? (v.job ? `/pro/jobs/${v.job}` : null) : `/account/bookings/${v._id}`;
              const body = (
                <>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface font-display text-[13px] font-bold text-title">
                    {v.occurrenceNumber ? `#${v.occurrenceNumber}` : "1st"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-title">{visitDate(v.scheduledFor || v.createdAt)}</span>
                    <span className="mt-0.5 block text-xs text-copy">
                      #{v.bookingNumber} · {ghs(v.amountPayable ?? v.totalAmount)}
                      {v.paymentSource === "AUTO" ? " · auto-paid" : ""}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1 sm:flex-row sm:items-center">
                    <StatusChip value={v.status} />
                    <StatusChip value={v.paymentStatus} />
                  </span>
                  {href ? <ChevronRight className="h-4 w-4 shrink-0 text-muted" /> : null}
                </>
              );
              const cls = "flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 transition-colors";
              return href ? (
                <Link key={v._id} href={href} className={cn(cls, "hover:border-primary/40")}>
                  {body}
                </Link>
              ) : (
                <div key={v._id} className={cls}>
                  {body}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* DIALOGS */}
      <ConfirmDialog
        open={dialog === "decline"}
        onClose={() => setDialog(null)}
        title="Decline this request?"
        message="The customer will be told so they can find another pro."
        confirmLabel="Decline"
        danger
        busy={busy === "decline"}
        icon={<X className="h-6 w-6" />}
        reason={{ label: "Reason (optional)", placeholder: "e.g. Fully booked on those days" }}
        onConfirm={(note) =>
          run("decline", () => respondRecurringPlanAction(p._id, false, note || undefined), "Request declined")
        }
      />
      <ConfirmDialog
        open={dialog === "cancel"}
        onClose={() => setDialog(null)}
        title={
          p.status === "PENDING_PRO" ? "Withdraw this request?" : isPro ? "End this arrangement?" : "Cancel this plan?"
        }
        message="No new visits will be booked. Unpaid upcoming visits are cancelled; visits already paid stay protected by escrow."
        confirmLabel={p.status === "PENDING_PRO" ? "Withdraw" : isPro ? "End arrangement" : "Cancel plan"}
        danger
        busy={busy === "cancel"}
        icon={<XCircle className="h-6 w-6" />}
        reason={{ label: "Reason (optional)", placeholder: "Let them know why" }}
        onConfirm={(note) =>
          run(
            "cancel",
            () => cancelRecurringPlanAction(p._id, note || undefined),
            p.status === "PENDING_PRO" ? "Request withdrawn" : isPro ? "Arrangement ended" : "Plan cancelled",
          )
        }
      />
      <ConfirmDialog
        open={dialog === "skip"}
        onClose={() => setDialog(null)}
        title={`Skip ${visitDate(p.nextRunAt)}?`}
        message="That visit won't be booked or charged. The plan carries on after it."
        confirmLabel="Skip visit"
        busy={busy === "skip"}
        icon={<SkipForward className="h-6 w-6" />}
        onConfirm={() => run("skip", () => skipNextRecurringVisitAction(p._id), "Visit skipped")}
      />
      <ConfirmDialog
        open={dialog === "pause"}
        onClose={() => setDialog(null)}
        title="Pause this plan?"
        message="No visits are booked or charged until you resume. Your pro is told."
        confirmLabel="Pause plan"
        busy={busy === "pause"}
        icon={<Pause className="h-6 w-6" />}
        onConfirm={() => run("pause", () => pauseRecurringPlanAction(p._id), "Plan paused")}
      />

      <Dialog
        open={dialog === "reschedule"}
        onClose={() => setDialog(null)}
        busy={busy === "reschedule"}
        title={once ? "Change date" : "Reschedule"}
        subtitle="Your pro is notified of any change."
        icon={<CalendarClock className="h-6 w-6" />}
        footer={
          <DialogButtons
            onCancel={() => setDialog(null)}
            onConfirm={saveReschedule}
            busy={busy === "reschedule"}
            busyLabel="Saving..."
            confirmLabel="Save changes"
          />
        }
      >
        <div className="space-y-4">
          {!once ? <RepeatPicker frequencyOnly value={repeat} onChange={setRepeat} /> : null}
          <DateInput
            label={once ? "Visit date" : "Next visit"}
            value={nextDate}
            onChange={setNextDate}
            min={ymdFromToday(0)}
          />
          {!once ? (
            <DateInput
              label="End date (optional)"
              value={endDate}
              onChange={setEndDate}
              min={nextDate || ymdFromToday(0)}
              clearable
              hint="Leave empty to keep going until you stop it."
            />
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}

function Note({ text, tone }: { text: string; tone: "info" | "error" | "warning" }) {
  const style = {
    info: "border-blue-200 bg-blue-50/70 text-blue-600",
    error: "border-rose-200 bg-rose-50/70 text-rose-600",
    warning: "border-amber-300 bg-amber-50 text-amber-700",
  }[tone];
  return (
    <div className={cn("flex gap-3 rounded-2xl border p-4", style)}>
      <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0" />
      <p className="text-sm leading-relaxed text-copy">{text}</p>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  last,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <div className={cn("flex items-start gap-3 py-3", !last && "border-b border-line/60")}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
      <span className="w-20 shrink-0 text-xs text-muted">{label}</span>
      <span className="min-w-0 flex-1 text-sm font-medium text-title [overflow-wrap:anywhere]">{value}</span>
    </div>
  );
}

function ActionRow({
  icon: Icon,
  label,
  hint,
  onClick,
  danger,
  success,
  loading,
  last,
}: {
  icon: LucideIcon;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
  success?: boolean;
  loading?: boolean;
  last?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-smoke/70 disabled:opacity-60",
        !last && "border-b border-line/60",
      )}
    >
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
          danger ? "bg-rose-50 text-rose-600" : success ? "bg-emerald-50 text-emerald-600" : "bg-surface text-title",
        )}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-semibold", danger ? "text-rose-600" : "text-title")}>{label}</span>
        {hint ? <span className="block text-xs text-copy">{hint}</span> : null}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}
