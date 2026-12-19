"use client";

import { useEffect, useId, useMemo, useState, type InputHTMLAttributes } from "react";
import { getMarketplaceCategories } from "@/helpers/next-fetch/apiActions/marketplaceActions";

/** Common trades offered first; any other text is accepted too. */
export const PRESET_PROFESSIONS = [
  "Plumber",
  "Electrician",
  "Carpenter",
  "Painter & Decorator",
  "HVAC Specialist",
  "Mason / Builder",
  "Handyman",
  "Roofer",
  "Welder",
];

let cachedCategoryNames: string[] | null = null;

/**
 * Free-text "Primary skill / profession" input. Suggests the preset trades plus
 * every active category name (GET /category?isActive=true&limit=300), but
 * accepts ANY text, e.g. "Uber driver" or "Instagram manager".
 */
export function ProfessionInput({
  value,
  onValueChange,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "list"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const listId = useId();
  const [categoryNames, setCategoryNames] = useState<string[]>(cachedCategoryNames ?? []);

  useEffect(() => {
    if (cachedCategoryNames) return;
    let cancelled = false;
    getMarketplaceCategories()
      .then((res) => {
        const names = (res?.data ?? []).map((c) => c?.name?.trim()).filter(Boolean) as string[];
        cachedCategoryNames = names;
        if (!cancelled) setCategoryNames(names);
      })
      .catch(() => {
        /* suggestions are optional */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const name of [...PRESET_PROFESSIONS, ...categoryNames]) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(name);
    }
    return out;
  }, [categoryNames]);

  return (
    <>
      <input
        type="text"
        autoComplete="off"
        maxLength={100}
        placeholder="Type your profession, e.g. Plumber, Uber driver, Instagram manager"
        {...rest}
        list={listId}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
      />
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </>
  );
}
