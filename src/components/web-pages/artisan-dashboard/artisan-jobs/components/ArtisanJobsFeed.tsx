"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MapPin,
  Calendar,
  Sparkles,
  ArrowRight,
  Briefcase,
  ExternalLink,
  Search,
  Filter,
  X,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { saveJobAlertAction } from "@/helpers/next-fetch/apiActions/jobAlertActions";
import { SendProposalModal } from "@/components/web-pages/jobs-marketplace/components/SendProposalModal";
import {
  ServiceCategoryFilterModal,
  type FilterSelection,
} from "@/components/shared/ServiceCategoryFilterModal";
import { Pagination, type IPaginationData } from "@/components/shared/Pagination";
import type { IJobItem } from "../types";
import { AiPillButton, useAiWrite } from "@/components/assistant/AiWriteButton";
import { getMarketplaceCategories } from "@/helpers/next-fetch/apiActions/marketplaceActions";

interface ArtisanJobsFeedProps {
  availableJobs: IJobItem[];
  pagination?: IPaginationData | null;
  initialParams?: {
    searchTerm?: string;
    category?: string;
    service?: string;
  };
}

export function ArtisanJobsFeed({
  availableJobs,
  pagination,
  initialParams,
}: ArtisanJobsFeedProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState(
    initialParams?.searchTerm || searchParams.get("searchTerm") || "",
  );
  const [activeCategory, setActiveCategory] = useState<string>(
    initialParams?.category || searchParams.get("category") || "",
  );
  const [activeService, setActiveService] = useState<string>(
    initialParams?.service || searchParams.get("service") || "",
  );
  const [filterLabel, setFilterLabel] = useState<string>("");

  // Modals state
  const [selectedJobForProposal, setSelectedJobForProposal] = useState<IJobItem | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const applyUrlParams = (newParams: {
    searchTerm?: string;
    category?: string;
    service?: string;
    page?: number;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "leads"); // Ensure leads tab remains active

    if (newParams.searchTerm !== undefined) {
      if (newParams.searchTerm.trim()) {
        params.set("searchTerm", newParams.searchTerm.trim());
      } else {
        params.delete("searchTerm");
      }
    }

    if (newParams.category !== undefined) {
      if (newParams.category) {
        params.set("category", newParams.category);
      } else {
        params.delete("category");
      }
    }

    if (newParams.service !== undefined) {
      if (newParams.service) {
        params.set("service", newParams.service);
      } else {
        params.delete("service");
      }
    }

    if (newParams.page !== undefined) {
      if (newParams.page > 1) {
        params.set("page", String(newParams.page));
      } else {
        params.delete("page");
      }
    } else {
      params.delete("page"); // reset to page 1 on filter/search change
    }

    startTransition(() => {
      router.push(`/pro/jobs?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyUrlParams({ searchTerm, category: activeCategory, service: activeService });
  };

  const handleApplyFilter = (selection: FilterSelection) => {
    const catId = selection.categoryId || "";
    const srvId = selection.serviceId || "";
    setActiveCategory(catId);
    setActiveService(srvId);

    const label = selection.serviceName
      ? `${selection.serviceName} (Service)`
      : selection.categoryName
        ? `${selection.categoryName} (Category)`
        : "";
    setFilterLabel(label);

    applyUrlParams({
      searchTerm,
      category: catId,
      service: srvId,
    });
  };

  const handleClearFilter = () => {
    setActiveCategory("");
    setActiveService("");
    setFilterLabel("");
    applyUrlParams({ searchTerm, category: "", service: "" });
  };

  const handleResetAll = () => {
    setSearchTerm("");
    setActiveCategory("");
    setActiveService("");
    setFilterLabel("");
    startTransition(() => {
      router.push("/pro/jobs?tab=leads");
    });
  };

  const handlePageChange = (newPage: number) => {
    applyUrlParams({
      searchTerm,
      category: activeCategory,
      service: activeService,
      page: newPage,
    });
  };

  // "Ask AI": turn what the pro typed ("I repair phones", "social media") into
  // matching categories + keywords, then filter the feed with the best match.
  const { run: runAi, busy: aiBusy } = useAiWrite();
  const [aiCategories, setAiCategories] = useState<{ _id: string; name: string }[]>([]);
  const [aiKeywords, setAiKeywords] = useState<string[]>([]);

  const askAi = async () => {
    const text = searchTerm.trim();
    if (text.length < 2) {
      toast.error("Type the kind of work you do, then tap Ask AI.");
      return;
    }
    const data = await runAi({ kind: "search", text, field: "job leads search" });
    if (!data) return;

    let names = new Map<string, string>();
    if (data.categoryIds?.length) {
      try {
        const res = await getMarketplaceCategories();
        names = new Map((res.data ?? []).map((c) => [c._id, c.name]));
      } catch {
        /* names are cosmetic */
      }
    }
    const cats = (data.categoryIds ?? [])
      .filter((id) => names.has(id))
      .map((id) => ({ _id: id, name: names.get(id) as string }));
    const keywords = Array.from(
      new Set(
        [data.workName, ...(data.suggestions ?? [])]
          .map((k) => (k || "").trim())
          .filter((k) => k.length >= 2),
      ),
    ).slice(0, 6);
    setAiCategories(cats);
    setAiKeywords(keywords);

    if (cats[0]) {
      applyAiCategory(cats[0]);
    } else if (keywords[0]) {
      applyAiKeyword(keywords[0]);
    } else {
      toast.info("AI couldn't match that to a kind of work. Try different words.");
    }
  };

  const applyAiCategory = (cat: { _id: string; name: string }) => {
    setActiveCategory(cat._id);
    setActiveService("");
    setFilterLabel(`${cat.name} (Category)`);
    setSearchTerm("");
    applyUrlParams({ searchTerm: "", category: cat._id, service: "" });
  };

  const applyAiKeyword = (keyword: string) => {
    setSearchTerm(keyword);
    applyUrlParams({ searchTerm: keyword, category: activeCategory, service: activeService });
  };

  const hasActiveFilter = Boolean(activeCategory || activeService || searchTerm.trim());
  const [savingAlert, setSavingAlert] = useState(false);

  const saveAlert = async () => {
    const keywords = searchTerm.trim();
    if (keywords.length < 2) {
      toast.error("Type the kind of job you want alerts for");
      return;
    }
    setSavingAlert(true);
    try {
      const res = await saveJobAlertAction({
        keywords,
        category: activeCategory || undefined,
        service: activeService || undefined,
      });
      if (res.success) {
        toast.success("Alert saved. New matching jobs will notify you.");
      } else {
        toast.error(res.message || "Could not save the alert");
      }
    } catch {
      toast.error("Could not save the alert");
    } finally {
      setSavingAlert(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* SEARCH & FILTER BAR (SORT REMOVED) */}
      <div className="rounded-3xl border border-line bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* SEARCH INPUT */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search available jobs (e.g. chef, driver, cleaning, wiring)..."
              className="w-full rounded-2xl border border-line bg-smoke/50 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-title placeholder:text-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
            />
          </form>

          <AiPillButton
            label="Ask AI"
            size="md"
            loading={aiBusy}
            onClick={askAi}
            title="Describe the work you do and AI finds matching jobs"
            className="justify-center rounded-2xl py-2.5 text-xs"
          />

          <button
            type="button"
            onClick={saveAlert}
            disabled={savingAlert}
            className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-bold text-title hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {savingAlert ? "Saving..." : "Alert me"}
          </button>

          {/* FILTER MODAL TRIGGER BUTTON */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl sm:flex-none border px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                activeCategory || activeService
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-line bg-smoke/50 text-title hover:bg-white hover:border-title"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>
                {activeCategory || activeService
                  ? "Filtered"
                  : "Filter Category / Service"}
              </span>
              {(activeCategory || activeService) && (
                <span className="h-2 w-2 rounded-full bg-primary" />
              )}
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetAll}
                title="Reset filters"
                className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-white text-muted hover:text-primary hover:border-primary transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* AI SUGGESTIONS */}
        {(aiCategories.length > 0 || aiKeywords.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-line/60">
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              AI suggests:
            </span>
            {aiCategories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => applyAiCategory(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activeCategory === cat._id
                    ? "border-primary bg-primary text-white"
                    : "border-primary/25 bg-primary/5 text-primary hover:bg-primary/10"
                }`}
              >
                {cat.name}
              </button>
            ))}
            {aiKeywords.map((keyword) => (
              <button
                key={keyword}
                type="button"
                onClick={() => applyAiKeyword(keyword)}
                className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-title hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                &ldquo;{keyword}&rdquo;
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAiCategories([]);
                setAiKeywords([]);
              }}
              className="text-xs text-muted hover:text-primary cursor-pointer"
              aria-label="Hide AI suggestions"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* ACTIVE FILTER CHIP */}
        {(activeCategory || activeService) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-line/60">
            <span className="text-xs text-muted">Active Filter:</span>
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary border border-primary/20">
              <span className="truncate">{filterLabel || "Selected Category/Service"}</span>
              <button
                type="button"
                onClick={handleClearFilter}
                className="shrink-0 hover:text-rose-950 cursor-pointer"
                aria-label="Clear filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* HEADER & FEED STATUS */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pb-1">
        <p className="text-xs text-muted">
          Showing <strong>{availableJobs.length}</strong> active client request
          {availableJobs.length !== 1 ? "s" : ""} open for bids.
          {pagination && pagination.total > availableJobs.length
            ? ` (${pagination.total} total available)`
            : ""}
        </p>

        <div className="flex items-center gap-3">
          {isPending && (
            <span className="text-xs font-semibold text-primary animate-pulse">
              Updating...
            </span>
          )}
          <Link
            href="/jobs"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>Marketplace</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* JOBS LIST OR EMPTY STATE */}
      {availableJobs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-smoke/40 px-5 py-10 text-center sm:p-12">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary mb-4">
            <Briefcase className="h-7 w-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-title">
            No matching jobs found
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-muted max-w-md mx-auto">
            {hasActiveFilter
              ? "No active requests match your current search or filter. Try clearing filters to see more opportunities."
              : "We notify Job Seekers as soon as new client requests matching your skills are posted. Check back soon!"}
          </p>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={handleResetAll}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2 text-xs font-semibold text-title hover:border-title transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <Link
              href="/jobs"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2 text-xs font-semibold shadow-xs transition-all hover:scale-[1.02]"
            >
              <span>Explore All Jobs &rarr;</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availableJobs.map((job) => {
            const categoryName =
              typeof job.category === "object" && job.category
                ? job.category.name
                : "";
            const serviceName =
              typeof job.service === "object" && job.service
                ? job.service.name
                : job.customServiceName || "";

            const formattedDate = job.preferredDate
              ? new Date(job.preferredDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })
              : "Flexible";

            return (
              <div
                key={job._id}
                className="rounded-3xl border border-line bg-white p-5 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="min-w-0 truncate rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      {serviceName || categoryName || "Service Request"}
                    </span>

                    <span className="shrink-0 whitespace-nowrap font-display text-sm font-black tabular-nums text-title">
                      {job.budget != null ? `GH₵${job.budget.toLocaleString()}` : "Open budget"}
                    </span>
                  </div>

                  <Link
                    href={`/pro/jobs/${job._id}`}
                    className="font-display text-base font-bold text-title hover:text-primary transition-colors line-clamp-1"
                  >
                    {job.title}
                  </Link>

                  <p className="mt-1.5 text-xs text-copy line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-muted border-t border-line/60 pt-2.5">
                    <div className="flex min-w-0 items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{job.location}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>{formattedDate}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-line/60 flex items-center justify-between gap-2">
                  <Link
                    href={`/pro/jobs/${job._id}`}
                    className="text-xs font-semibold text-muted hover:text-title transition-colors"
                  >
                    View Details
                  </Link>

                  <button
                    type="button"
                    onClick={() => setSelectedJobForProposal(job)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Send Proposal</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PAGINATION */}
      {pagination && (
        <Pagination itemLabel="jobs"
          pagination={pagination}
          onPageChange={handlePageChange}
        />
      )}

      {/* FILTER MODAL (SCROLL PAGINATION) */}
      <ServiceCategoryFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={handleApplyFilter}
        initialCategoryId={activeCategory}
        initialServiceId={activeService}
      />

      {/* PROPOSAL MODAL */}
      {selectedJobForProposal && (
        <SendProposalModal
          isOpen={Boolean(selectedJobForProposal)}
          onClose={() => setSelectedJobForProposal(null)}
          job={selectedJobForProposal}
          currentUserRole="ARTISAN"
        />
      )}
    </div>
  );
}
