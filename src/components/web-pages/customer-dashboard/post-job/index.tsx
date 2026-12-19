"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Calendar,
  Sparkles,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { PhotoUploader } from "./components/PhotoUploader";
import { CategorySelector } from "./components/CategorySelector";
import type { PostJobWizardProps, PostJobFormData, PostJobSelection } from "./types";
import { AiPillButton, AiPolishButton, useAiWrite } from "@/components/assistant/AiWriteButton";
import { createJobAction } from "@/helpers/next-fetch/apiActions/jobActions";
import {
  AutoPayRow,
  DateInput,
  ONE_TIME,
  RepeatPicker,
  scheduleFields,
  type RepeatValue,
} from "@/components/web-pages/recurring/repeat-fields";
import { atNine, longDate, scheduleText, ymdFromToday } from "@/lib/recurring";

const TITLE_MAX = 150;
const DESCRIPTION_MAX = 5000;
const CUSTOM_MAX = 150;
const POSTCODE_MAX = 10;

/** The backend accepts post codes up to 10 characters; drop spaces/dashes from longer GhanaPost codes. */
function normalizePostCode(value: string) {
  let code = value.trim();
  if (code.length > POSTCODE_MAX) code = code.replace(/\s+/g, "");
  if (code.length > POSTCODE_MAX) code = code.replace(/-/g, "");
  return code.length > POSTCODE_MAX ? "" : code;
}

/** A picked day as an ISO time the backend won't treat as "in the past" (today → shortly from now). */
function preferredDateIso(ymd: string) {
  const nineAm = new Date(atNine(ymd)).getTime();
  const soon = Date.now() + 30 * 60 * 1000;
  return new Date(Math.max(nineAm, soon)).toISOString();
}

const STEPS = [
  { id: 1, title: "Job Scope", subtitle: "Category & Details" },
  { id: 2, title: "When & Where", subtitle: "Location & Date" },
  { id: 3, title: "Budget & Photos", subtitle: "Pricing & Media" },
  { id: 4, title: "Review & Post", subtitle: "Confirm Details" },
];

export function PostJobWizard({
  categories,
  initialServices = [],
  initialDraft = null,
}: PostJobWizardProps) {
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<PostJobFormData>({
    title: initialDraft?.title ?? "",
    description: initialDraft?.description ?? "",
    category: initialDraft?.categoryId ?? "",
    categoryName: initialDraft?.categoryName ?? "",
    service: initialDraft?.serviceId ?? "",
    serviceName: initialDraft?.serviceName ?? "",
    customServiceName: "",
    notListed: false,
    location: initialDraft?.location ?? "",
    postCode: "",
    workMode: "ON_SITE",
    budget: initialDraft?.budget ? String(initialDraft.budget) : "",
    preferredDate: initialDraft?.preferredDate ?? "",
    images: [],
  });

  // How often: one-time or a recurring job with the same pro.
  const [repeat, setRepeat] = useState<RepeatValue>(ONE_TIME);
  const [endDate, setEndDate] = useState("");
  const [autoPay, setAutoPay] = useState(true);
  const recurring = repeat.frequency !== "ONCE";

  // What the customer typed in "What kind of work?" (used when they continue without picking).
  const [workSearch, setWorkSearch] = useState("");
  const { run: runAi, loading: aiLoading } = useAiWrite();

  const selectedCategoryObj = categories.find((c) => c._id === formData.category);
  const selectedServiceObj = selectedCategoryObj?.services?.find(
    (s) => s._id === formData.service,
  );
  const categoryLabel = formData.categoryName || selectedCategoryObj?.name || "";

  const updateSelection = (patch: Partial<PostJobSelection>) =>
    setFormData((prev) => ({ ...prev, ...patch }));

  /** "Write with AI": draft a title + description from whatever they typed. */
  const writeWithAi = async () => {
    const seed =
      formData.title.trim() ||
      formData.customServiceName.trim() ||
      workSearch.trim() ||
      formData.serviceName?.trim() ||
      categoryLabel;
    const existing = formData.description.trim();
    if (seed.length < 2 && existing.length < 2) {
      toast.info('Write a few words first, e.g. "leaking kitchen tap", and Nutsumo AI writes the rest.');
      return;
    }
    const out = await runAi({
      kind: "job",
      text: seed.length >= 2 ? seed : existing,
      context: seed.length >= 2 && existing ? existing : undefined,
      field: "job post",
    });
    if (!out) return;
    const aiCategory = out.categoryId ? categories.find((c) => c._id === out.categoryId) : undefined;
    setFormData((prev) => {
      const next = {
        ...prev,
        title: (out.title || prev.title).slice(0, TITLE_MAX),
        description: (out.description || prev.description).slice(0, DESCRIPTION_MAX),
      };
      const hasWork = Boolean(prev.category || prev.service);
      if (!hasWork && aiCategory) {
        // A job with no category gets the AI's best match, keeping the customer's own words.
        return {
          ...next,
          category: aiCategory._id,
          categoryName: aiCategory.name,
          service: "",
          serviceName: "",
          customServiceName: (prev.customServiceName || out.workName || "").slice(0, CUSTOM_MAX),
          notListed: false,
        };
      }
      if (!hasWork && !prev.notListed && out.workName) {
        return { ...next, notListed: true, customServiceName: out.workName.slice(0, CUSTOM_MAX) };
      }
      return next;
    });
    toast.success("Drafted with Nutsumo AI. Check it and change anything you like.");
  };

  const validateStep = (step: number, data: PostJobFormData = formData) => {
    if (step === 1) {
      if (data.notListed && data.customServiceName.trim().length < 3) {
        toast.error("Tell us what you need (at least 3 characters).");
        return false;
      }
      if (data.customServiceName.trim().length > CUSTOM_MAX) {
        toast.error(`Keep the service name under ${CUSTOM_MAX} characters.`);
        return false;
      }
      if (!data.title.trim() || data.title.trim().length < 3) {
        toast.error("Please enter a job title (at least 3 characters)");
        return false;
      }
      if (data.title.trim().length > TITLE_MAX) {
        toast.error(`Keep the job title under ${TITLE_MAX} characters.`);
        return false;
      }
      if (!data.description.trim() || data.description.trim().length < 10) {
        toast.error("Please describe your problem or project in detail (at least 10 characters)");
        return false;
      }
      if (data.description.trim().length > DESCRIPTION_MAX) {
        toast.error(`Keep the description under ${DESCRIPTION_MAX} characters.`);
        return false;
      }
    }
    if (step === 2) {
      if (data.location.trim().length < 2) {
        toast.error("Please enter the service location or city");
        return false;
      }
      if (data.preferredDate && data.preferredDate < ymdFromToday()) {
        toast.error("Pick a date from today onwards.");
        return false;
      }
      if (recurring && !data.preferredDate) {
        toast.error("Pick the date of the first visit.");
        return false;
      }
      if (recurring && endDate && data.preferredDate && endDate < data.preferredDate) {
        toast.error("The end date must be after the first visit.");
        return false;
      }
    }
    if (step === 3) {
      const budgetNum = Number(data.budget);
      if (!data.budget || Number.isNaN(budgetNum) || budgetNum <= 0) {
        toast.error("Please enter a valid estimated budget");
        return false;
      }
    }
    return true;
  };

  /** Any kind of work is allowed: if nothing was picked, post it in their own words. */
  const ensureWorkChosen = (): PostJobFormData => {
    if (formData.category || formData.service || formData.notListed) return formData;
    const words = (workSearch.trim().length >= 3 ? workSearch : formData.title).trim().slice(0, CUSTOM_MAX);
    if (words.length < 3) return formData;
    const patch: Partial<PostJobSelection> = {
      notListed: true,
      customServiceName: words,
      category: "",
      categoryName: "",
      service: "",
      serviceName: "",
    };
    updateSelection(patch);
    return { ...formData, ...patch };
  };

  const handleNext = () => {
    const data = currentStep === 1 ? ensureWorkChosen() : formData;
    if (validateStep(currentStep, data)) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return;
    }

    setIsSubmitting(true);
    try {
      const dataPayload = new FormData();

      // JSON payload (unpacked by the backend's parseFormData). Matches the
      // createJob schema: category / service are optional, customServiceName ≤ 150.
      const jobJsonPayload: Record<string, unknown> = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        location: formData.location.trim(),
        budget: Number(formData.budget),
        workMode: formData.workMode,
      };

      if (formData.category && !formData.notListed) jobJsonPayload.category = formData.category;
      if (formData.service && formData.service !== "CUSTOM" && !formData.notListed) {
        jobJsonPayload.service = formData.service;
      }
      const customName = formData.customServiceName.trim().slice(0, CUSTOM_MAX);
      if (customName && !jobJsonPayload.service) jobJsonPayload.customServiceName = customName;
      const postCode = normalizePostCode(formData.postCode);
      if (postCode) jobJsonPayload.postCode = postCode;
      if (
        typeof formData.latitude === "number" &&
        typeof formData.longitude === "number"
      ) {
        jobJsonPayload.latitude = formData.latitude;
        jobJsonPayload.longitude = formData.longitude;
      }
      if (formData.preferredDate) {
        jobJsonPayload.preferredDate = preferredDateIso(formData.preferredDate);
      }

      if (recurring) {
        jobJsonPayload.recurrence = {
          ...scheduleFields(repeat),
          startDate: formData.preferredDate ? atNine(formData.preferredDate) : null,
          endDate: endDate ? atNine(endDate) : null,
          autoPay,
        };
      }

      dataPayload.append("data", JSON.stringify(jobJsonPayload));

      // The same plain fields again as multipart fields (they take precedence on
      // the backend), so they must carry exactly the same values.
      Object.entries(jobJsonPayload).forEach(([key, value]) => {
        if (value === undefined || value === null || typeof value === "object") return;
        dataPayload.append(key, String(value));
      });

      // Append image files
      formData.images.forEach((file) => {
        dataPayload.append("images", file);
      });

      const res = await createJobAction(dataPayload);

      if (res.success && res.data) {
        toast.success("Job posted successfully! Job Seekers are being notified 🎉");
        router.push(`/account/jobs/${res.data._id}`);
      } else {
        toast.error(res.message || "Failed to post job. Please try again.");
      }
    } catch {
      toast.error("An error occurred while creating the job.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-line/70 pb-4">
        <div className="min-w-0">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-[#FE375D] transition-colors mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Cancel & Back</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-title tracking-tight">
            Post a Service Request
          </h1>
        </div>
      </div>

      {initialDraft ? (
        <div className="flex items-start gap-3 rounded-2xl bg-primary/5 p-4 text-sm text-title ring-1 ring-primary/20">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            <strong className="font-semibold">Drafted by Nutsumo Assistant.</strong> We filled in what you told us.
            Check each step, add photos if you like, and edit anything before you post.
          </p>
        </div>
      ) : null}

      {/* STEPPER PROGRESS */}
      <div className="grid grid-cols-4 gap-2 sm:gap-4">
        {STEPS.map((s) => {
          const isDone = s.id < currentStep;
          const isCurrent = s.id === currentStep;

          return (
            <div
              key={s.id}
              className={cn(
                "rounded-2xl border p-3 sm:p-3.5 transition-all text-left",
                isCurrent
                  ? "border-[#FE375D] bg-[#FE375D]/5 ring-1 ring-[#FE375D]"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-line/70 bg-white opacity-60",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid h-6 w-6 place-items-center rounded-full text-xs font-bold shrink-0",
                    isCurrent
                      ? "bg-[#FE375D] text-white"
                      : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700",
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : s.id}
                </span>
                <span className="font-display text-xs font-bold text-title truncate hidden sm:inline">
                  {s.title}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* STEP CONTAINER */}
      <div className="rounded-3xl border border-line bg-white p-5 sm:p-8 shadow-xs">
        {/* STEP 1: JOB SCOPE & CATEGORY */}
        {currentStep === 1 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="font-display text-lg font-bold text-title">
                1. What do you need help with?
              </h2>
              <p className="text-xs text-muted">
                Type any kind of work. Pick a category if one fits, or post it in your own words.
              </p>
            </div>

            {/* What kind of work: categories, catalog services or the customer's own words */}
            <CategorySelector
              categories={categories}
              initialServices={initialServices}
              selection={{
                category: formData.category,
                categoryName: formData.categoryName,
                service: formData.service,
                serviceName: formData.serviceName,
                customServiceName: formData.customServiceName,
                notListed: formData.notListed,
              }}
              onChange={updateSelection}
              search={workSearch}
              onSearchChange={setWorkSearch}
            />

            {/* Describe the job */}
            <div className="space-y-4 border-t border-line/60 pt-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-title">Describe the job</h3>
                  <p className="text-[11px] text-muted">
                    A clear title and a few details help the right professionals find it.
                  </p>
                </div>
                <AiPillButton
                  label="Write with AI"
                  loading={aiLoading === "job"}
                  onClick={writeWithAi}
                />
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-title mb-1.5">
                  Job Title <span className="text-[#FE375D]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  maxLength={TITLE_MAX}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Manage my Instagram page, or Fix a leaking kitchen sink"
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base sm:text-sm text-title placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs"
                />
              </div>

              {/* Description */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-title">
                    Detailed Description <span className="text-[#FE375D]">*</span>
                  </label>
                  <AiPolishButton
                    label="Improve"
                    value={formData.description}
                    onChange={(text) =>
                      setFormData((prev) => ({ ...prev, description: text.slice(0, DESCRIPTION_MAX) }))
                    }
                    field="job description"
                    context={formData.title.trim() || undefined}
                  />
                </div>
                <textarea
                  value={formData.description}
                  maxLength={DESCRIPTION_MAX}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  rows={5}
                  placeholder="Describe what you need, any sizes or quantities, the current situation and anything the professional should know..."
                  className="w-full rounded-xl border border-line bg-white p-3.5 text-base sm:text-sm text-title placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: LOCATION & SCHEDULE */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="font-display text-lg font-bold text-title">
                2. Where and when should the work take place?
              </h2>
              <p className="text-xs text-muted">
                Location enables our automated matching engine to notify nearby verified pros.
              </p>
            </div>

            {/* On-site or remote */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                How will the work be done?
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
                {([
                  { value: "ON_SITE", label: "At my location", hint: "The professional comes to you. You can follow their trip live." },
                  { value: "REMOTE", label: "Remotely", hint: "No visit needed (e.g. online or delivered work)." },
                ] as const).map((option) => {
                  const active = formData.workMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setFormData({ ...formData, workMode: option.value })}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        active ? "border-primary bg-smoke" : "border-line bg-white hover:border-primary/50"
                      }`}
                    >
                      <span className="block text-xs sm:text-sm font-semibold text-title">{option.label}</span>
                      <span className="block text-[11px] text-muted">{option.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                Service Address / Neighborhood <span className="text-[#FE375D]">*</span>
              </label>
              <AddressAutocomplete
                icon
                value={formData.location}
                onChange={(text) =>
                  setFormData((current) => ({ ...current, location: text }))
                }
                onSelect={(place) =>
                  setFormData((current) => ({
                    ...current,
                    latitude: place.latitude ?? current.latitude,
                    longitude: place.longitude ?? current.longitude,
                    postCode: current.postCode || place.postCode || "",
                  }))
                }
                placeholder="e.g. East Legon, Accra or 12 Ring Road, Kumasi"
                inputClassName="w-full rounded-xl border border-line bg-white pl-10 pr-3.5 py-2.5 text-base sm:text-sm text-title placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs"
                pinned={
                  typeof formData.latitude === "number" && typeof formData.longitude === "number"
                    ? { latitude: formData.latitude, longitude: formData.longitude }
                    : undefined
                }
              />
            </div>

            {/* Postcode */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                Postal / Zip Code
              </label>
              <input
                type="text"
                value={formData.postCode}
                maxLength={14}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, postCode: e.target.value }))
                }
                placeholder="e.g. GA1234567"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base sm:text-sm text-title placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs"
              />
            </div>

            {/* One-time or recurring (the picker shows "How often?" itself when recurring) */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                One-time or recurring?
              </label>
              <RepeatPicker value={repeat} onChange={setRepeat} />
            </div>

            {/* Preferred Date / first visit */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                {recurring ? (
                  <>
                    First visit <span className="text-[#FE375D]">*</span>
                  </>
                ) : (
                  "Preferred Date / Deadline"
                )}
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="date"
                  value={formData.preferredDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) =>
                    setFormData({ ...formData, preferredDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-line bg-white pl-10 pr-3.5 py-2.5 text-base sm:text-sm text-title focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-muted mt-1">
                {recurring
                  ? "Later visits follow the schedule you picked above."
                  : "Leave blank if your schedule is flexible."}
              </p>
            </div>

            {recurring ? (
              <>
                <DateInput
                  label="End date (optional)"
                  value={endDate}
                  onChange={setEndDate}
                  min={formData.preferredDate || new Date().toISOString().split("T")[0]}
                  clearable
                  hint="Leave empty to keep going until you stop it."
                />
                <AutoPayRow value={autoPay} onChange={setAutoPay} />
              </>
            ) : null}
          </div>
        )}

        {/* STEP 3: BUDGET & PHOTOS */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-display text-lg font-bold text-title">
                3. What is your estimated budget?
              </h2>
              <p className="text-xs text-muted">
                Professionals will propose competitive quotes based on this target amount.
              </p>
            </div>

            {/* Budget */}
            <div>
              <label className="block text-xs font-semibold text-title mb-1.5">
                {recurring ? "Budget per visit (GH₵ GHS)" : "Estimated Budget (GH₵ GHS)"}{" "}
                <span className="text-[#FE375D]">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-sm font-bold text-title">
                  GH₵
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formData.budget}
                  onChange={(e) =>
                    setFormData({ ...formData, budget: e.target.value })
                  }
                  placeholder="150"
                  className="w-full rounded-xl border border-line bg-white pl-14 pr-3.5 py-2.5 text-base sm:text-sm font-display font-bold text-title placeholder:text-muted focus:border-[#FE375D] focus:outline-none focus:ring-1 focus:ring-[#FE375D] shadow-2xs"
                />
              </div>
            </div>

            {/* Photos Uploader */}
            <PhotoUploader
              files={formData.images}
              onChange={(files) => setFormData({ ...formData, images: files })}
            />
          </div>
        )}

        {/* STEP 4: REVIEW & CONFIRM */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-display text-lg font-bold text-title">
                4. Review and publish your request
              </h2>
              <p className="text-xs text-muted">
                Make sure everything looks right before sending it to local Job Seekers.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-smoke/60 p-4 sm:p-5 space-y-4">
              <div>
                <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
                  Job Title
                </span>
                <h3 className="break-words font-display text-base font-bold text-title mt-0.5">
                  {formData.title}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-line/60 text-xs">
                <div className="min-w-0 break-words">
                  <span className="text-muted block">Category:</span>
                  <span className="font-bold text-title">
                    {formData.notListed || !categoryLabel ? "Not listed" : categoryLabel}
                  </span>
                </div>
                <div className="min-w-0 break-words">
                  <span className="text-muted block">Service:</span>
                  <span className="font-bold text-title">
                    {formData.service
                      ? formData.serviceName || selectedServiceObj?.name || "Selected service"
                      : formData.customServiceName.trim() || "Any"}
                  </span>
                </div>
                <div className="min-w-0 break-words">
                  <span className="text-muted block">{recurring ? "Budget per visit:" : "Est. Budget:"}</span>
                  <span className="whitespace-nowrap tabular-nums font-display font-bold text-base text-[#FE375D]">
                    GH₵ {formData.budget}
                  </span>
                </div>
                <div className="min-w-0 break-words">
                  <span className="text-muted block">Location:</span>
                  <span className="font-semibold text-title">
                    {formData.location} {formData.postCode ? `(${formData.postCode})` : ""}
                  </span>
                </div>
                <div className="min-w-0 break-words">
                  <span className="text-muted block">{recurring ? "First visit:" : "Preferred Date:"}</span>
                  <span className="font-semibold text-title">
                    {formData.preferredDate ? longDate(atNine(formData.preferredDate)) : "Flexible"}
                  </span>
                </div>
                <div className="min-w-0 break-words">
                  <span className="text-muted block">Repeats:</span>
                  <span className="font-semibold text-title">
                    {recurring
                      ? `${scheduleText(repeat)}${endDate ? ` until ${longDate(atNine(endDate))}` : ""}`
                      : "One-time job"}
                  </span>
                </div>
                {recurring ? (
                  <div className="min-w-0 break-words">
                    <span className="text-muted block">Payment:</span>
                    <span className="font-semibold text-title">
                      {autoPay ? "Automatic before each visit" : "Pay for each visit"}
                    </span>
                  </div>
                ) : null}
                <div className="min-w-0 break-words">
                  <span className="text-muted block">Photos:</span>
                  <span className="font-semibold text-title">
                    {formData.images.length} Attached
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-line/60">
                <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
                  Description
                </span>
                <p className="mt-1 break-words text-xs sm:text-sm text-copy whitespace-pre-line leading-relaxed">
                  {formData.description}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-rose-50/60 p-4 border border-rose-100 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-[#FE375D] shrink-0 mt-0.5" />
              <div className="text-xs text-rose-950 leading-relaxed">
                <strong className="block font-bold">Instant Marketplace Matching:</strong>
                As soon as you click Publish, verified local Job Seekers matching this category will receive real-time push alerts and email notifications. You can expect proposals right in your dashboard!
              </div>
            </div>
          </div>
        )}

        {/* BOTTOM CONTROLS */}
        <div className="mt-8 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3">
          {currentStep > 1 ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-muted hover:text-title hover:border-title transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < STEPS.length ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-6 py-2.5 text-xs sm:text-sm font-semibold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-5 sm:px-7 py-3 text-sm font-semibold shadow-md transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50 ml-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Publishing Request...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Publish Service Request</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
