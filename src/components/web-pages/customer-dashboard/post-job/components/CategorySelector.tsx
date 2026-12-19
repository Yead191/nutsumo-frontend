"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Search,
  Loader2,
  Check,
  X,
  ChevronDown,
  Sparkles,
  Tag,
  PenLine,
  Plus,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { getCatalogServices } from "@/helpers/next-fetch/apiActions/artisanActions";
import { AiPillButton, useAiWrite } from "@/components/assistant/AiWriteButton";
import type { IPostJobCategory, IPostJobService, PostJobSelection } from "../types";

interface CategorySelectorProps {
  /** Every active category (the page loads them all). */
  categories: IPostJobCategory[];
  initialServices?: IPostJobService[];
  selection: PostJobSelection;
  onChange: (patch: Partial<PostJobSelection>) => void;
  /** What the customer typed in the search box (lifted so "Continue" can use it). */
  search: string;
  onSearchChange: (value: string) => void;
}

type CatalogService = IPostJobService & {
  category?: { _id: string; name: string } | string | null;
};

const MAX_CUSTOM = 150;

/**
 * Step 1 "What kind of work?": search categories and catalog services, or post
 * any job in the customer's own words (no category needed). "Ask AI" turns what
 * they typed into matching categories.
 */
export function CategorySelector({
  categories,
  initialServices = [],
  selection,
  onChange,
  search,
  onSearchChange,
}: CategorySelectorProps) {
  const [services, setServices] = useState<CatalogService[]>(initialServices as CatalogService[]);
  const [servicePage, setServicePage] = useState(1);
  const [serviceHasMore, setServiceHasMore] = useState(true);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [aiSuggest, setAiSuggest] = useState<{
    ids: string[];
    workName: string;
    suggestions: string[];
  } | null>(null);
  const { run: runAi, loading: aiLoading } = useAiWrite();

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isFetchingRef = useRef(false);
  const requestIdRef = useRef(0);

  const typed = search.trim();
  const query = typed.toLowerCase();

  const matchingCategories = useMemo(
    () => (query ? categories.filter((c) => c.name.toLowerCase().includes(query)) : categories),
    [categories, query],
  );
  const aiCategories = useMemo(
    () =>
      (aiSuggest?.ids ?? [])
        .map((id) => categories.find((c) => c._id === id))
        .filter((c): c is IPostJobCategory => Boolean(c)),
    [aiSuggest, categories],
  );

  const fetchServices = useCallback(async (page: number, q: string, reset = false) => {
    if (!reset && isFetchingRef.current) return;
    isFetchingRef.current = true;
    const requestId = ++requestIdRef.current;
    setIsLoadingServices(true);
    try {
      const res = await getCatalogServices({ page, limit: 15, searchTerm: q.trim() || undefined });
      if (requestId !== requestIdRef.current && reset) return;
      if (res?.success && Array.isArray(res.data)) {
        const rows = res.data as CatalogService[];
        setServices((prev) => (reset ? rows : [...prev, ...rows]));
        setServiceHasMore(res.pagination ? page < res.pagination.totalPage : rows.length >= 15);
        setServicePage(page);
      } else {
        if (reset) setServices([]);
        setServiceHasMore(false);
      }
    } catch {
      if (reset) setServices([]);
      setServiceHasMore(false);
    } finally {
      setIsLoadingServices(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Debounced catalog search while the list is open.
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => fetchServices(1, search, true), 250);
    return () => clearTimeout(timer);
  }, [search, isOpen, fetchServices]);

  // Close the list when clicking elsewhere.
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || isLoadingServices || !serviceHasMore) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) {
      fetchServices(servicePage + 1, search, false);
    }
  };

  const pickService = (srv: CatalogService) => {
    const cat = typeof srv.category === "object" && srv.category ? srv.category : null;
    const catId = cat?._id || (typeof srv.category === "string" ? srv.category : "");
    const catName = cat?.name || categories.find((c) => c._id === catId)?.name || "";
    onChange({
      service: srv._id,
      serviceName: srv.name,
      category: catId,
      categoryName: catName,
      customServiceName: "",
      notListed: false,
    });
    setIsOpen(false);
  };

  /** Pick a category; `workName` keeps the customer's own words as the service name. */
  const pickCategory = (cat: IPostJobCategory, workName?: string) => {
    onChange({
      category: cat._id,
      categoryName: cat.name,
      service: "",
      serviceName: "",
      customServiceName: (workName ?? "").trim().slice(0, MAX_CUSTOM),
      notListed: false,
    });
    setIsOpen(false);
    setShowAllCategories(false);
  };

  /** Any job is allowed: post what they typed, without a category. */
  const postTyped = (text: string) => {
    onChange({
      category: "",
      categoryName: "",
      service: "",
      serviceName: "",
      customServiceName: text.trim().slice(0, MAX_CUSTOM),
      notListed: true,
    });
    setIsOpen(false);
    setShowAllCategories(false);
  };

  const clearSelection = () => {
    onChange({
      category: "",
      categoryName: "",
      service: "",
      serviceName: "",
      customServiceName: "",
      notListed: false,
    });
  };

  const askAi = async () => {
    if (typed.length < 2) {
      toast.info('Type what you need first. Any job works, e.g. "Instagram marketing" or "ride to the airport".');
      return;
    }
    const out = await runAi({ kind: "search", text: typed, field: "job category search" });
    if (!out) return;
    const ids = (out.categoryIds ?? []).filter((id) => categories.some((c) => c._id === id));
    const workName = (out.workName || typed).trim();
    setAiSuggest({ ids, workName, suggestions: out.suggestions ?? [] });
    if (!ids.length) {
      postTyped(workName);
      toast.success(`No exact category, so we'll post "${workName}" as your own job.`);
    } else {
      setIsOpen(true);
    }
  };

  const hasSelection = Boolean(selection.service || selection.category || selection.notListed);
  const selectedCategory = categories.find((c) => c._id === selection.category);
  const categoryLabel = selection.categoryName || selectedCategory?.name || "";

  const rowClass = (active: boolean) =>
    cn(
      "flex w-full items-center justify-between gap-3 rounded-xl p-2.5 text-left transition-colors cursor-pointer",
      active ? "bg-rose-50 font-bold text-[#FE375D]" : "text-title hover:bg-smoke",
    );

  return (
    <div className="space-y-3" ref={containerRef}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <label className="block text-xs font-semibold text-title">
          What kind of work do you need? <span className="text-[#FE375D]">*</span>
        </label>
        {!hasSelection ? (
          <AiPillButton label="Ask AI" loading={aiLoading === "search"} onClick={askAi} />
        ) : null}
      </div>

      {hasSelection ? (
        /* SELECTED CHIP */
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3.5 shadow-2xs">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white">
              <Check className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <p className="break-words text-xs font-bold text-title sm:text-sm">
                {selection.service
                  ? selection.serviceName
                  : selection.notListed
                    ? selection.customServiceName || "Your own job"
                    : categoryLabel}
              </p>
              <p className="text-[11px] text-muted">
                {selection.notListed
                  ? "Not listed: no category needed, pros who do this can still find it"
                  : selection.service
                    ? categoryLabel
                      ? `Category: ${categoryLabel}`
                      : "Service"
                    : "Category"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearSelection}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition hover:bg-emerald-100 hover:text-title cursor-pointer"
            title="Change"
            aria-label="Change what kind of work"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        /* SEARCH INPUT & LIST */
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            maxLength={MAX_CUSTOM}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setAiSuggest(null);
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (!matchingCategories.length && typed.length >= 2) postTyped(typed);
              }
              if (e.key === "Escape") setIsOpen(false);
            }}
            placeholder="e.g. Instagram marketing, plumber, airport ride, private chef..."
            className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-9 text-base text-title shadow-2xs placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] sm:text-sm"
            aria-label="What kind of work do you need?"
          />
          {isLoadingServices ? (
            <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#FE375D]" />
          ) : (
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          )}

          {isOpen && (
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-xl"
            >
              {/* Post exactly what they typed: always offered first when they typed something */}
              {typed.length >= 2 ? (
                <button type="button" onClick={() => postTyped(typed)} className={rowClass(false)}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <PenLine className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block break-words text-xs font-semibold">
                        Post &ldquo;{typed}&rdquo; as your own job
                      </span>
                      <span className="block text-[10px] text-muted">
                        {matchingCategories.length
                          ? "Or pick a category below"
                          : "No category needed: pros who do this can still find it"}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-bold text-[#FE375D]">Use</span>
                </button>
              ) : null}

              {/* AI suggestions first */}
              {aiCategories.length ? (
                <div className="mt-1 rounded-xl bg-primary/5 p-2.5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" /> Nutsumo AI suggests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {aiCategories.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => pickCategory(c, aiSuggest?.workName)}
                        className="rounded-full border border-primary/20 bg-white px-3 py-1 text-xs font-semibold text-title hover:border-primary cursor-pointer"
                      >
                        {c.name}
                      </button>
                    ))}
                    {aiSuggest?.workName && aiSuggest.workName.toLowerCase() !== query ? (
                      <button
                        type="button"
                        onClick={() => postTyped(aiSuggest.workName)}
                        className="rounded-full border border-dashed border-primary/40 bg-white px-3 py-1 text-xs font-semibold text-primary hover:border-primary cursor-pointer"
                      >
                        Post &ldquo;{aiSuggest.workName}&rdquo; as your own job
                      </button>
                    ) : null}
                  </div>
                  {aiSuggest?.suggestions?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {aiSuggest.suggestions.slice(0, 6).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            onSearchChange(s);
                            setAiSuggest(null);
                          }}
                          className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-copy ring-1 ring-line hover:ring-primary cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Categories (all of them, filtered by the search) */}
              {matchingCategories.length ? (
                <div className="mt-1">
                  <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Categories
                  </p>
                  {matchingCategories.map((cat) => (
                    <button key={cat._id} type="button" onClick={() => pickCategory(cat)} className={rowClass(false)}>
                      <span className="flex min-w-0 items-center gap-2">
                        <Tag className="h-3.5 w-3.5 shrink-0 text-muted" />
                        <span className="break-words text-xs font-semibold">{cat.name}</span>
                      </span>
                      <span className="shrink-0 text-[11px] font-bold text-[#FE375D]">Select</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {/* Catalog services */}
              {services.length ? (
                <div className="mt-1">
                  <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Services
                  </p>
                  {services.map((srv) => {
                    const catName = typeof srv.category === "object" && srv.category ? srv.category.name : "";
                    return (
                      <button key={srv._id} type="button" onClick={() => pickService(srv)} className={rowClass(selection.service === srv._id)}>
                        <span className="flex min-w-0 items-center gap-2">
                          <Wrench className="h-3.5 w-3.5 shrink-0 text-muted" />
                          <span className="min-w-0">
                            <span className="block break-words text-xs font-semibold">{srv.name}</span>
                            {catName ? <span className="block text-[10px] text-muted">{catName}</span> : null}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] font-bold text-[#FE375D]">Select</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {isLoadingServices ? (
                <div className="flex items-center justify-center gap-1.5 p-2.5 text-center text-xs text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FE375D]" />
                  <span>Searching…</span>
                </div>
              ) : null}

              {/* Always offered at the end */}
              {typed.length < 2 ? (
                <button type="button" onClick={() => postTyped("")} className={cn(rowClass(false), "mt-1 border-t border-line/50")}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Plus className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold">Not listed? Describe what you need</span>
                  </span>
                </button>
              ) : !matchingCategories.length && !services.length && !isLoadingServices ? (
                <p className="p-3 text-center text-[11px] text-muted">
                  Nothing in our list matches yet. That&apos;s fine: post it as your own job above, or tap{" "}
                  <strong>Ask AI</strong> for the closest categories.
                </p>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Browse every category */}
      {!hasSelection ? (
        <div>
          <button
            type="button"
            onClick={() => setShowAllCategories((v) => !v)}
            className="text-[11px] font-semibold text-[#FE375D] hover:underline cursor-pointer"
          >
            {showAllCategories ? "Hide categories" : `Or browse all ${categories.length} categories`}
          </button>
          {showAllCategories ? (
            <div className="mt-2 flex max-h-64 flex-wrap gap-1.5 overflow-y-auto rounded-2xl border border-line bg-smoke/40 p-3">
              {matchingCategories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => pickCategory(c)}
                  className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-title hover:border-primary cursor-pointer"
                >
                  {c.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => postTyped(typed)}
                className="rounded-full border border-dashed border-primary/50 bg-white px-3 py-1 text-xs font-semibold text-primary hover:border-primary cursor-pointer"
              >
                Not listed
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Own words: required when not listed, optional under a category */}
      {selection.notListed ? (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-title">
            What do you need? <span className="text-[#FE375D]">*</span>
          </label>
          <input
            type="text"
            value={selection.customServiceName}
            maxLength={MAX_CUSTOM}
            autoFocus={!selection.customServiceName}
            onChange={(e) => onChange({ customServiceName: e.target.value })}
            placeholder="e.g. Instagram page management"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base text-title shadow-2xs placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] sm:text-sm"
          />
          <p className="mt-1 text-[11px] text-muted">
            Can&apos;t find your category? Describe the job and pros across all kinds of work can still see it.
          </p>
        </div>
      ) : selection.category && !selection.service ? (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-title">
            Which service? <span className="font-normal text-muted">(Optional)</span>
          </label>
          <input
            type="text"
            value={selection.customServiceName}
            maxLength={MAX_CUSTOM}
            onChange={(e) => onChange({ customServiceName: e.target.value })}
            placeholder="e.g. Ceiling fan installation"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base text-title shadow-2xs placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] sm:text-sm"
          />
        </div>
      ) : null}
    </div>
  );
}
