"use client";

import * as React from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRIES,
  findCountryByDigits,
  type PhoneCountry,
} from "@/components/shared/phone-countries";

/** "+" then 7–15 digits, first digit not 0 (E.164). */
export function isValidPhone(value: string | null | undefined): boolean {
  return /^\+[1-9]\d{6,14}$/.test((value || "").trim());
}

/** Build an E.164 number: strip spaces, dashes and the leading 0 of the national number. */
export function toE164(country: PhoneCountry, national: string): string {
  const digits = national.replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  return "+" + country.dial + digits;
}

/** Split a saved value into country + national part. Values without "+" stay as typed. */
export function parsePhone(value: string | null | undefined): {
  country: PhoneCountry;
  national: string;
} {
  const raw = (value || "").trim();
  if (raw.startsWith("+")) {
    const digits = raw.replace(/\D/g, "");
    const country = findCountryByDigits(digits);
    if (country) return { country, national: digits.slice(country.dial.length) };
  }
  return { country: DEFAULT_PHONE_COUNTRY, national: raw };
}

type PhoneInputProps = {
  /** E.164 value, e.g. "+233241234567" (or "" when empty). */
  value: string;
  /** Called with the E.164 value ("" when no number is typed). */
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
  /** "auth" matches the sign-in screens, "field" matches dashboard forms. */
  variant?: "auth" | "field";
  className?: string;
};

export function PhoneInput({
  value,
  onChange,
  id,
  name,
  placeholder = "24 123 4567",
  required,
  disabled,
  autoFocus,
  invalid,
  variant = "auth",
  className,
}: PhoneInputProps) {
  const [initial] = React.useState(() => parsePhone(value));
  const [country, setCountry] = React.useState<PhoneCountry>(initial.country);
  const [national, setNational] = React.useState(initial.national);
  const [seenValue, setSeenValue] = React.useState(value);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const wrapRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const listId = React.useId();

  // A new value from the parent (e.g. profile loaded): show it.
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== toE164(country, national)) {
      const next = parsePhone(value);
      setCountry(next.country);
      setNational(next.national);
    }
  }

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PHONE_COUNTRIES;
    const digits = q.replace(/\D/g, "");
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase() === q ||
        (digits.length > 0 && c.dial.startsWith(digits)),
    );
  }, [query]);

  function emit(nextCountry: PhoneCountry, nextNational: string) {
    setCountry(nextCountry);
    setNational(nextNational);
    onChange(toE164(nextCountry, nextNational));
  }

  function pick(c: PhoneCountry) {
    emit(c, national);
    setOpen(false);
    setQuery("");
    buttonRef.current?.focus();
  }

  function onNumberChange(text: string) {
    // A full international number was pasted or typed: pick its country.
    if (text.trim().startsWith("+")) {
      const digits = text.replace(/\D/g, "");
      const found = findCountryByDigits(digits);
      if (found) {
        emit(found, digits.slice(found.dial.length));
        return;
      }
    }
    emit(country, text.replace(/[^\d\s\-().]/g, ""));
  }

  const shell =
    variant === "auth"
      ? "h-11 sm:h-12 rounded-xl bg-[#FFF9FA]/60 border border-slate-200 focus-within:bg-white focus-within:border-[#FE375D] focus-within:ring-2 focus-within:ring-[#FE375D]/15"
      : "min-h-[50px] rounded-[10px] border border-line bg-white focus-within:border-primary";

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <div
        className={cn(
          "flex w-full items-stretch transition-all",
          shell,
          invalid && "border-red-400",
          disabled && "opacity-60",
        )}
      >
        <button
          ref={buttonRef}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`Country code: ${country.name} +${country.dial}. Change`}
          className="flex shrink-0 items-center gap-1.5 border-r border-slate-200 pl-3 pr-2 text-sm font-semibold text-slate-800 cursor-pointer disabled:cursor-not-allowed"
        >
          <span className="text-base leading-none" aria-hidden>
            {country.flag}
          </span>
          <span>+{country.dial}</span>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
        <input
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          value={national}
          onChange={(e) => onNumberChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent px-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none disabled:cursor-not-allowed"
        />
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered[0]) pick(filtered[0]);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setOpen(false);
                  buttonRef.current?.focus();
                }
              }}
              placeholder="Search country or code"
              aria-label="Search country or code"
              className="h-10 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-slate-500">No country found.</li>
            ) : (
              filtered.map((c) => {
                const selected = c.iso === country.iso;
                return (
                  <li key={c.iso} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => pick(c)}
                      className={cn(
                        "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm cursor-pointer hover:bg-[#FFF1F4]",
                        selected && "bg-[#FFF1F4]",
                      )}
                    >
                      <span className="text-base leading-none" aria-hidden>
                        {c.flag}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-slate-800">{c.name}</span>
                      <span className="shrink-0 text-xs font-semibold text-slate-500">+{c.dial}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#FE375D]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
