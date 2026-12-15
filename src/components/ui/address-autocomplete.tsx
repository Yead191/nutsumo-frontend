"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2, MapPin, MapPinned } from "lucide-react";
import { cn } from "@/lib/cn";
import { MapPickerModal } from "@/components/ui/map-picker-modal";
import { resolvePlace, searchPlaces, type PlaceSuggestion } from "@/lib/places";

/**
 * Text input with address suggestions as you type (Ghana only).
 * Free typing still works; picking a suggestion fills the field and reports its details.
 * The map button opens a picker at the user's location to pin the exact spot.
 */
export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder,
  className,
  inputClassName,
  icon = false,
  iconClassName,
  required,
  id,
  name,
  ariaLabel,
  pinned,
}: {
  value: string;
  onChange: (text: string) => void;
  onSelect?: (place: PlaceSuggestion) => void;
  placeholder?: string;
  /** Wrapper classes. */
  className?: string;
  inputClassName?: string;
  /** Show a map pin inside the field (the input needs left padding for it). */
  icon?: boolean;
  iconClassName?: string;
  required?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  /** Coordinates already saved: the map opens there and a "pinned" note shows. */
  pinned?: { latitude: number; longitude: number };
}) {
  const listId = useId();
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Only search after the user types, not when the field is prefilled or a suggestion was picked.
  const [typed, setTyped] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mapOpen, setMapOpen] = useState(false);

  const query = typed ? value.trim() : "";
  const searching = query.length >= 3;

  useEffect(() => {
    if (!searching) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      searchPlaces(query, ctrl.signal)
        .then((r) => {
          setItems(r);
          setActive(-1);
          setOpen(true);
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setItems([]);
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 600);
    return () => {
      clearTimeout(t);
      ctrl.abort();
      setLoading(false);
    };
  }, [query, searching]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pick = async (p: PlaceSuggestion) => {
    setTyped(false);
    setOpen(false);
    setItems([]);
    onChange(p.label);
    const full = await resolvePlace(p);
    onSelect?.(full);
  };

  const showList = open && searching && items.length > 0;

  return (
    <div className={className}>
    <div ref={wrapRef} className="relative">
      {icon ? (
        <MapPin
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted",
            iconClassName,
          )}
        />
      ) : null}
      <input
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setTyped(true);
          onChange(e.target.value);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            void pick(items[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={cn(inputClassName, searching && loading ? "!pr-20" : "!pr-12")}
      />
      <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
        {searching && loading ? <Loader2 className="pointer-events-none h-4 w-4 animate-spin text-primary" /> : null}
        <button
          type="button"
          onClick={() => {
            setTyped(false);
            setOpen(false);
            setMapOpen(true);
          }}
          title="Pin your location on the map"
          aria-label="Pin your location on the map"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary/10 text-primary transition hover:bg-primary/20"
        >
          <MapPinned className="h-4 w-4" />
        </button>
      </div>
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg"
        >
          {items.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                // Keep focus in the input so the list doesn't close before the click lands.
                e.preventDefault();
                void pick(p);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left",
                i === active ? "bg-primary/5" : "bg-white",
              )}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <MapPin className="h-4 w-4 text-primary" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-title">{p.title}</span>
                {p.subtitle ? <span className="block truncate text-xs text-muted">{p.subtitle}</span> : null}
              </span>
            </li>
          ))}
          {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? (
            <li role="presentation" className="border-t border-line/70 px-3.5 pt-1.5 pb-0.5 text-right text-[10px] text-muted">
              © OpenStreetMap contributors
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
      {pinned && !showList ? (
        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-success">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Exact spot pinned on the map
        </span>
      ) : null}
      <MapPickerModal
        open={mapOpen}
        initial={pinned}
        onClose={() => setMapOpen(false)}
        onConfirm={(place) => {
          setMapOpen(false);
          onChange(place.label);
          onSelect?.(place);
        }}
      />
    </div>
  );
}
