"use client";

import { useEffect, useState } from "react";
import { Calendar, CalendarDays, CreditCard, Minus, Plus, Repeat } from "lucide-react";
import { cn } from "@/lib/cn";
import { FREQUENCY_OPTIONS, WEEKDAYS } from "@/lib/recurring";
import {
  getSavedCardAction,
  type ISavedCard,
  type RecurringFrequency,
} from "@/helpers/next-fetch/apiActions/recurringActions";

export interface RepeatValue {
  frequency: RecurringFrequency;
  intervalDays: number;
  daysOfWeek: number[];
}

export const ONE_TIME: RepeatValue = { frequency: "ONCE", intervalDays: 7, daysOfWeek: [] };

/** Fields sent to the API for a schedule (intervalDays / daysOfWeek only where they apply). */
export function scheduleFields(v: RepeatValue) {
  return {
    frequency: v.frequency,
    intervalDays: v.frequency === "CUSTOM" ? v.intervalDays : null,
    daysOfWeek: v.frequency === "WEEKLY" ? v.daysOfWeek : [],
  };
}

/** One-time vs recurring, then how often. */
export function RepeatPicker({
  value,
  onChange,
  onceLabel = "One-time job",
  onceHint = "Book it once",
  frequencyOnly,
}: {
  value: RepeatValue;
  onChange: (v: RepeatValue) => void;
  onceLabel?: string;
  onceHint?: string;
  /** Hide the one-time / recurring choice (editing an existing plan). */
  frequencyOnly?: boolean;
}) {
  const recurring = value.frequency !== "ONCE";
  const set = (patch: Partial<RepeatValue>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-3">
      {!frequencyOnly ? (
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup">
          {[
            { on: false, label: onceLabel, hint: onceHint, Icon: CalendarDays },
            { on: true, label: "Recurring job", hint: "Same pro, on repeat", Icon: Repeat },
          ].map((o) => {
            const active = recurring === o.on;
            return (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set({ frequency: o.on ? (recurring ? value.frequency : "WEEKLY") : "ONCE" })}
                className={cn(
                  "cursor-pointer rounded-2xl border p-3.5 text-left transition-colors",
                  active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-line bg-white hover:border-primary/50",
                )}
              >
                <span
                  className={cn(
                    "mb-2 grid h-9 w-9 place-items-center rounded-xl",
                    active ? "bg-primary text-white" : "bg-surface text-copy",
                  )}
                >
                  <o.Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="block text-sm font-semibold text-title">{o.label}</span>
                <span className="block text-xs text-muted">{o.hint}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {recurring ? (
        <div className="space-y-3 rounded-2xl bg-surface/60 p-3.5">
          <p className="text-[13px] font-semibold text-title">How often?</p>
          <div className="flex flex-wrap gap-2">
            {FREQUENCY_OPTIONS.map((f) => {
              const active = value.frequency === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={active}
                  title={f.hint}
                  onClick={() => set({ frequency: f.value })}
                  className={cn(
                    "h-9 cursor-pointer rounded-full border px-4 text-[13px] font-semibold transition-colors",
                    active ? "border-primary bg-primary text-white" : "border-line bg-white text-title hover:border-primary/50",
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {value.frequency === "WEEKLY" ? (
            <div>
              <p className="mb-2 text-xs text-copy">
                Visit days (optional: pick 2 or more for several visits a week)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d, i) => {
                  const active = value.daysOfWeek.includes(i);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      aria-label={d}
                      onClick={() =>
                        set({
                          daysOfWeek: active
                            ? value.daysOfWeek.filter((x) => x !== i)
                            : [...value.daysOfWeek, i].sort((a, b) => a - b),
                        })
                      }
                      className={cn(
                        "grid h-10 w-10 cursor-pointer place-items-center rounded-full border text-xs font-semibold transition-colors",
                        active ? "border-primary bg-primary text-white" : "border-line bg-white text-title hover:border-primary/50",
                      )}
                    >
                      {d.slice(0, 2)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {value.frequency === "CUSTOM" ? (
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
              <span className="text-sm text-title">
                Every <strong className="font-bold">{value.intervalDays}</strong> days
              </span>
              <div className="flex gap-2">
                <StepButton label="Fewer days" onClick={() => set({ intervalDays: Math.max(2, value.intervalDays - 1) })}>
                  <Minus className="h-4 w-4" />
                </StepButton>
                <StepButton label="More days" onClick={() => set({ intervalDays: Math.min(90, value.intervalDays + 1) })}>
                  <Plus className="h-4 w-4" />
                </StepButton>
              </div>
            </div>
          ) : null}

          <p className="text-xs leading-relaxed text-copy">
            Each visit is booked 2 days ahead with the same pro. You can pause, skip, reschedule or cancel any time.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-line bg-white text-title transition-colors hover:border-primary hover:text-primary"
    >
      {children}
    </button>
  );
}

/** Native date input styled like the site's fields. Value is "YYYY-MM-DD". */
export function DateInput({
  label,
  value,
  onChange,
  min,
  required,
  clearable,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
  required?: boolean;
  clearable?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-title">
          {label} {required ? <span className="text-primary">*</span> : null}
        </label>
        {clearable && value ? (
          <button type="button" onClick={() => onChange("")} className="cursor-pointer text-xs font-semibold text-primary">
            Clear
          </button>
        ) : null}
      </div>
      <div className="relative">
        <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="date"
          value={value}
          min={min}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          className="w-full cursor-pointer rounded-xl border border-line bg-white py-2.5 pl-10 pr-3.5 text-base text-title shadow-2xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
        />
      </div>
      {hint ? <p className="mt-1 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 peer-disabled:opacity-50" />
      <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </span>
  );
}

export function cardLabel(card?: ISavedCard | null) {
  if (!card?.last4) return null;
  return `${(card.brand || "Card").toUpperCase()} •••• ${card.last4}`;
}

/** The customer's saved card, loaded once on the client. */
export function useSavedCard(enabled = true) {
  const [card, setCard] = useState<ISavedCard | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    getSavedCardAction().then((res) => {
      if (alive && res.success) setCard(res.data ?? null);
    });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return card;
}

/** Auto-pay switch with the saved card (or a note that it's saved with the first payment). */
export function AutoPayRow({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const card = useSavedCard();
  const label = cardLabel(card);
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
        <CreditCard className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-title">Pay automatically</span>
        <span className="mt-0.5 block text-xs leading-snug text-copy">
          {label
            ? `${label} is charged before each visit. Money stays in escrow until you approve.`
            : "Your card is saved securely with your first payment, then charged before each visit. Money stays in escrow until you approve."}
        </span>
      </span>
      <Switch checked={value} onChange={onChange} label="Pay automatically" />
    </label>
  );
}
