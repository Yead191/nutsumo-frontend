"use client";

import { RATE_TYPES, RATE_TYPE_LABEL, type RateTypeKey } from "@/lib/rate-type";

export function RateTypePicker({
  value,
  onChange,
}: {
  value: RateTypeKey;
  onChange: (value: RateTypeKey) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Rate type"
      className="grid grid-cols-5 gap-1 rounded-xl border border-line bg-slate-100 p-1"
    >
      {RATE_TYPES.map((type) => {
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(type)}
            className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
              active ? "bg-white text-primary shadow-2xs" : "text-muted hover:text-title"
            }`}
          >
            {RATE_TYPE_LABEL[type]}
          </button>
        );
      })}
    </div>
  );
}
