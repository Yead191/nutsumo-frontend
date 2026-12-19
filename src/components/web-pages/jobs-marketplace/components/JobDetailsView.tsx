"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { RepeatsInline } from "@/components/web-pages/recurring/plan-parts";
import {
  ArrowLeft,
  Calendar,
  Clock,
  DollarSign,
  MapPin,
  Send,
  ShieldCheck,
  Tag,
  Wrench,
  Sparkles,
  Share2,
  CheckCircle2,
  User,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { SendProposalModal } from "./SendProposalModal";
import type { IJobItem } from "../types";
import { getImageUrl } from "@/lib/getImageUrl";
import { categoryPhoto } from "@/lib/stock-photos";
import { encodeJobDraft } from "@/lib/job-draft";

interface JobDetailsViewProps {
  job: IJobItem;
  currentUserRole?: string | null;
  currentUserId?: string | null;
  /** Open the quote form straight away (pro returning from sign-in via "I can do this job"). */
  openQuote?: boolean;
}

export function JobDetailsView({
  job,
  currentUserRole,
  currentUserId,
  openQuote = false,
}: JobDetailsViewProps) {
  const ownsJob =
    typeof job.customer === "object" && job.customer
      ? job.customer._id === currentUserId
      : job.customer === currentUserId;
  // Professionals coming back from sign-in land straight in the quote form;
  // customers just see the normal job view.
  const [isModalOpen, setIsModalOpen] = useState(
    () => openQuote && currentUserRole === "ARTISAN" && !ownsJob,
  );

  // Drop ?quote=1 so a refresh doesn't reopen the form.
  useEffect(() => {
    if (!openQuote || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("quote")) return;
    url.searchParams.delete("quote");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [openQuote]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const categoryName =
    typeof job.category === "object" && job.category ? job.category.name : "";
  const serviceName =
    typeof job.service === "object" && job.service
      ? job.service.name
      : job.customServiceName || "";

  const isArtisan = currentUserRole === "ARTISAN";
  const isOwner = ownsJob;

  // "I can do this job": sign in (or sign up as a pro), then come back here
  // with the quote form open.
  const quoteReturnPath = `/jobs/${job._id}?quote=1`;
  const proLoginHref = `/login?role=pro&redirect=${encodeURIComponent(quoteReturnPath)}`;
  const proSignupHref = `/signup?role=pro&redirect=${encodeURIComponent(quoteReturnPath)}`;

  const formattedDate = job.preferredDate
    ? new Date(job.preferredDate).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Flexible timeline";

  const postedDate = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  // "Post a job like this": the post-job wizard opens pre-filled.
  const postLikeThisHref = (() => {
    const categoryId =
      typeof job.category === "object" && job.category ? job.category._id : typeof job.category === "string" ? job.category : undefined;
    const serviceId =
      typeof job.service === "object" && job.service ? job.service._id : typeof job.service === "string" ? job.service : undefined;
    try {
      return `/account/post-job?draft=${encodeJobDraft({
        title: job.title,
        description: job.description,
        categoryId: categoryId || undefined,
        categoryName: categoryName || undefined,
        serviceId: serviceId || undefined,
        serviceName: serviceName || undefined,
      })}`;
    } catch {
      return "/account/post-job";
    }
  })();

  // Illustrative cover when the client attached no photos.
  const cover = categoryPhoto(serviceName, categoryName, job.title);
  const customerImage = typeof job.customer === "object" && job.customer?.image ? getImageUrl(job.customer.image) : "";
  const customerName =
    typeof job.customer === "object" && job.customer?.name ? job.customer.name : "Verified Client";

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Job link copied to clipboard!");
    }
  };

  return (
    <div className="space-y-6">
      {/* BREADCRUMBS & TOP NAV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-copy hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to All Jobs</span>
        </Link>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-title ring-1 ring-slate-200 hover:ring-title transition cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share Job</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
        {/* LEFT TWO COLUMNS: JOB DETAILS & SCOPE */}
        <div className="lg:col-span-2 space-y-6">
          {/* HEADER CARD */}
          <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            {cover && !(job.images && job.images.length > 0) ? (
              <div className="relative aspect-[21/8] bg-slate-100">
                <Image src={cover} alt="" fill priority sizes="(min-width: 1024px) 800px, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent" />
              </div>
            ) : null}
            <div className="space-y-4 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Open for Proposals</span>
              </span>

              {categoryName ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <Tag className="h-3 w-3 text-slate-500" />
                  <span>{categoryName}</span>
                </span>
              ) : null}

              {serviceName ? (
                <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-primary">
                  {serviceName}
                </span>
              ) : null}
            </div>

            <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight tracking-[-0.02em] text-title wrap-break-word">
              {job.title}
            </h1>

            <div className="flex flex-wrap items-center gap-y-2 gap-x-5 text-sm text-copy border-t border-slate-100 pt-4">
              <div className="flex min-w-0 items-center gap-1.5 text-slate-700 font-medium">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                <span className="min-w-0 wrap-break-word">
                  {job.location} {job.postCode ? `(${job.postCode})` : ""}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-muted shrink-0" />
                <span>{job.recurrence?.frequency ? "First visit" : "Required"}: {formattedDate}</span>
              </div>

              <RepeatsInline recurrence={job.recurrence} className="text-slate-700" />

              {postedDate ? (
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-muted shrink-0" />
                  <span>Posted {postedDate}</span>
                </div>
              ) : null}
            </div>
            </div>
          </div>

          {/* PHOTOS GALLERY (IF AVAILABLE) */}
          {job.images && job.images.length > 0 ? (
            <div className="rounded-3xl bg-white p-5 sm:p-8 ring-1 ring-slate-200 space-y-4">
              <h2 className="font-display text-lg font-semibold text-title">
                Job Photos & Attachments ({job.images.length})
              </h2>

              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-line">
                <Image
                  src={
                    getImageUrl(job.images[selectedImageIndex]) || job.images[0]
                  }
                  alt="Job photo"
                  fill
                  sizes="(min-width: 1024px) 760px, 100vw"
                  className="object-cover"
                />
              </div>

              {job.images.length > 1 ? (
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {job.images.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative h-16 w-20 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        selectedImageIndex === idx
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={getImageUrl(img) || ""}
                        alt={`Thumbnail ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* DESCRIPTION & SPECIFICATIONS */}
          <div className="rounded-3xl bg-white p-5 sm:p-8 ring-1 ring-slate-200 space-y-4">
            <h2 className="font-display text-xl font-semibold text-title">
              Detailed Description & Requirements
            </h2>
            <div className="max-w-none whitespace-pre-line text-[15px] leading-relaxed text-copy wrap-break-word">
              {job.description}
            </div>
          </div>

          {/* SERVICE EXPECTATIONS & GUARANTEE */}
          <div className="rounded-3xl bg-emerald-50/60 p-5 sm:p-8 ring-1 ring-emerald-100 space-y-3">
            <div className="flex items-center gap-2 text-title font-bold text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Nutsumo Client Protection & Quality Standards</span>
            </div>
            <p className="text-sm text-copy leading-relaxed">
              Every job on Nutsumo is backed by our customer satisfaction
              protocol. As a verified Job Seeker, your quotes are delivered
              straight to the client without third-party markups. Upon
              acceptance, payments are processed with full transparency.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: PROPOSAL CARD & CLIENT SUMMARY */}
        {/* The whole column sticks together, so the client card can't scroll under the budget card. */}
        <div className="space-y-6 self-start lg:sticky lg:top-24">
          {/* BUDGET & PROPOSAL CARD (STICKY) */}
          <div className="rounded-3xl bg-white p-5 sm:p-7 ring-1 ring-slate-200 shadow-[0_18px_40px_-22px_rgba(15,23,42,0.35)] space-y-5">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                {job.recurrence?.frequency ? "Client Budget per Visit" : "Client Target Budget"}
              </span>
              <div className="font-display text-3xl sm:text-4xl font-semibold tabular-nums text-title mt-1 wrap-break-word">
                {job.budget ? `GH₵ ${job.budget.toLocaleString()}` : "Open / Quote"}
              </div>
              <p className="text-[11px] text-muted mt-1">
                Ghana Cedis (GHS) · Propose your best rate
              </p>
            </div>

            {/* ACTION BUTTON */}
            {isOwner ? (
              <div className="rounded-2xl bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-bold">You posted this job</p>
                <p className="text-[11px]">
                  You can review incoming quotations and manage this request in
                  your client dashboard.
                </p>
                <Link
                  href={`/account/jobs/${job._id}`}
                  className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"
                >
                  Manage My Job &rarr;
                </Link>
              </div>
            ) : isArtisan ? (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover text-white py-3.5 px-5 text-base font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>Submit Quotation</span>
              </button>
            ) : currentUserRole ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-100 p-4 border border-line text-xs text-slate-700 space-y-1 text-center">
                  <p className="font-semibold">Looking to submit a quote?</p>
                  <p className="text-[11px] text-muted">
                    You are currently logged in as a customer. To submit quotes,
                    switch to your professional account.
                  </p>
                </div>
                <Link
                  href={postLikeThisHref}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white py-3 px-5 text-sm font-semibold text-title ring-1 ring-slate-200 hover:ring-title transition"
                >
                  <Send className="h-4 w-4" />
                  <span>Post a job like this</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <Link
                  href={proLoginHref}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover text-white py-3.5 px-5 text-base font-semibold transition-colors"
                >
                  <Wrench className="h-4 w-4" />
                  <span>I can do this job</span>
                </Link>
                <p className="text-center text-[12px] leading-relaxed text-copy">
                  New to Nutsumo?{" "}
                  <Link href={proSignupHref} className="font-bold text-primary hover:underline">
                    Sign up
                  </Link>{" "}
                  or{" "}
                  <Link href={proLoginHref} className="font-bold text-primary hover:underline">
                    sign in
                  </Link>{" "}
                  to submit your quote.
                </p>
                <Link
                  href={postLikeThisHref}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white py-3 px-5 text-sm font-semibold text-title ring-1 ring-slate-200 hover:ring-title transition"
                >
                  <Send className="h-4 w-4" />
                  <span>Post a job like this</span>
                </Link>
              </div>
            )}

            {/* KEY POINTS LIST */}
            <div className="space-y-2.5 pt-4 border-t border-line text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Direct client chat upon proposal review</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Zero commission deducted from your quote</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Escrow milestone payout security</span>
              </div>
            </div>
          </div>

          {/* CLIENT SUMMARY CARD */}
          <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200 space-y-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
              Client Information
            </span>

            <div className="flex items-center gap-3">
              <div className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">
                {customerImage ? (
                  <Image src={customerImage} alt="Customer" fill sizes="44px" className="object-cover" />
                ) : (
                  customerName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h4 className="truncate font-display text-base font-semibold text-title">
                  {customerName}
                </h4>
                <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Identity & Phone Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PROPOSAL MODAL */}
      <SendProposalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        job={job}
        currentUserRole={currentUserRole}
      />
    </div>
  );
}
