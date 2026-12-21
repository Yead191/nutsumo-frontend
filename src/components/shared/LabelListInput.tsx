"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { controlClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const MAX_ITEMS = 20;
const MAX_LENGTH = 60;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * A short list of labels (skills, tools) the person types in themselves.
 * Suggestions, e.g. from Nutsumo AI, show as "+ chips" to click in.
 */
export function LabelListInput({
  values,
  onChange,
  placeholder,
  suggestions = [],
  ariaLabel,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  suggestions?: string[];
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const item = raw.trim().slice(0, MAX_LENGTH);
    if (!item) return;
    if (values.some((v) => same(v, item))) {
      setDraft("");
      return;
    }
    if (values.length >= MAX_ITEMS) {
      toast.info(`You can add up to ${MAX_ITEMS}`);
      return;
    }
    onChange([...values, item]);
    setDraft("");
  };

  const open = suggestions.filter((s) => !values.some((v) => same(v, s)));

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            }
          }}
          maxLength={MAX_LENGTH}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className={cn(controlClass, "flex-1")}
        />
        <button
          type="button"
          onClick={() => add(draft)}
          disabled={!draft.trim()}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-line px-3 text-sm font-semibold text-title transition hover:border-primary hover:text-primary disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {values.length ? (
        <div className="flex flex-wrap gap-2">
          {values.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remove ${v}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 py-1.5 pl-3 pr-2 text-xs font-semibold text-primary transition hover:bg-primary/15 cursor-pointer"
            >
              {v}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      ) : null}

      {open.length ? (
        <div>
          <p className="mb-1.5 text-[11px] text-muted">Suggestions: click to add</p>
          <div className="flex flex-wrap gap-2">
            {open.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/40 px-3 py-1.5 text-xs text-title transition hover:border-primary cursor-pointer"
              >
                <Plus className="h-3 w-3 text-primary" />
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
