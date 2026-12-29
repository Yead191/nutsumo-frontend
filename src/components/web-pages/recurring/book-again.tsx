"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Repeat, RotateCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { rebookAction } from "@/helpers/next-fetch/apiActions/recurringActions";
import type { IBookingItem } from "@/helpers/next-fetch/apiActions/bookingActions";
import { atNine, ghs, ymdFromToday } from "@/lib/recurring";
import { Dialog, DialogButtons } from "./dialog";
import { AutoPayRow, DateInput, ONE_TIME, RepeatPicker, scheduleFields, type RepeatValue } from "./repeat-fields";
import { Avatar } from "./plan-parts";
import { AiPolishButton } from "@/components/assistant/AiWriteButton";

/** "Book again" / "Make it regular" for a completed booking. */
export function BookAgainActions({ booking }: { booking: IBookingItem }) {
  const [mode, setMode] = useState<null | "once" | "recurring">(null);

  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-title">Need this again?</h3>
          <p className="mt-0.5 text-xs text-copy">
            Book {booking.artisan?.name || "the same pro"} again for one visit, or make it a regular job.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => setMode("once")}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Book again
          </button>
          <button
            type="button"
            onClick={() => setMode("recurring")}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-xs font-semibold text-title transition-colors hover:border-primary hover:text-primary sm:text-sm"
          >
            <Repeat className="h-4 w-4" />
            Make it regular
          </button>
        </div>
      </div>

      {mode ? (
        <BookAgainDialog
          key={mode}
          booking={booking}
          initialRecurring={mode === "recurring"}
          onClose={() => setMode(null)}
        />
      ) : null}
    </div>
  );
}

function BookAgainDialog({
  booking,
  initialRecurring,
  onClose,
}: {
  booking: IBookingItem;
  initialRecurring: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [repeat, setRepeat] = useState<RepeatValue>(
    initialRecurring ? { ...ONE_TIME, frequency: "WEEKLY" } : ONE_TIME,
  );
  const [start, setStart] = useState(ymdFromToday(1));
  const [end, setEnd] = useState("");
  const [autoPay, setAutoPay] = useState(true);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const recurring = repeat.frequency !== "ONCE";
  const proName = booking.artisan?.name || "Your pro";

  const submit = async () => {
    if (!start) return toast.error("Pick a date for the visit.");
    if (recurring && end && end < start) return toast.error("The end date must be after the first visit.");
    setBusy(true);
    try {
      const res = await rebookAction({
        bookingId: booking._id,
        ...scheduleFields(repeat),
        startDate: atNine(start),
        endDate: recurring && end ? atNine(end) : null,
        notes: notes.trim() || undefined,
        autoPay: recurring && autoPay,
      });
      if (!res.success || !res.data) {
        toast.error(res.message || "Couldn't send your request");
        setBusy(false);
        return;
      }
      toast.success(recurring ? "Recurring request sent" : "Request sent", {
        description: `${proName} will confirm shortly.`,
      });
      router.push(`/account/recurring/${res.data._id}`);
    } catch {
      toast.error("Couldn't send your request");
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      busy={busy}
      size="lg"
      title="Book again"
      subtitle={`Same pro, same job. ${booking.artisan?.name || "They"} will confirm before anything is charged.`}
      icon={recurring ? <Repeat className="h-6 w-6" /> : <RotateCcw className="h-6 w-6" />}
      footer={
        <DialogButtons
          onCancel={onClose}
          onConfirm={submit}
          busy={busy}
          busyLabel="Sending..."
          confirmLabel={recurring ? "Send recurring request" : "Send booking request"}
          icon={recurring ? <Repeat className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
        />
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-surface/60 p-3">
          <Avatar name={booking.artisan?.name} image={booking.artisan?.image} size={44} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-title">{booking.job?.title}</p>
            <p className="mt-0.5 text-xs text-copy">
              with {booking.artisan?.name} · {ghs(booking.totalAmount)} per visit
            </p>
          </div>
        </div>

        <RepeatPicker value={repeat} onChange={setRepeat} onceLabel="Just once" />

        <DateInput
          label={recurring ? "First visit" : "Visit date"}
          value={start}
          onChange={setStart}
          min={ymdFromToday(1)}
          required
        />

        {recurring ? (
          <>
            <DateInput
              label="End date (optional)"
              value={end}
              onChange={setEnd}
              min={start || ymdFromToday(1)}
              clearable
              hint="Leave empty to keep going until you stop it."
            />
            <AutoPayRow value={autoPay} onChange={setAutoPay} />
          </>
        ) : null}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-title">Note for your pro (optional)</label>
          <textarea
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Same as last time, please bring extra supplies"
            className="w-full resize-none rounded-2xl border border-line bg-white p-3 text-base text-title placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
          />
          <div className="mt-2 flex justify-end">
            <AiPolishButton value={notes} onChange={setNotes} field="note to the professional about the visit" />
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-xs leading-relaxed text-copy">
            Every visit is paid through Nutsumo and held in escrow until you approve the work: covered by support,
            refunds and dispute resolution.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
