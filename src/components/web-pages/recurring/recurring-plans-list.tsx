"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarSync, ShieldCheck } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import type { IRecurringPlan } from "@/helpers/next-fetch/apiActions/recurringActions";
import { PlanCard } from "./plan-parts";

type Tab = "active" | "requests" | "past";

const STATUS: Record<Tab, string[]> = {
  active: ["ACTIVE", "PAUSED"],
  requests: ["PENDING_PRO"],
  past: ["ENDED", "CANCELLED", "DECLINED"],
};

export function RecurringPlansList({
  plans,
  isPro,
  error,
}: {
  plans: IRecurringPlan[];
  isPro?: boolean;
  error?: string | null;
}) {
  const count = (t: Tab) => plans.filter((p) => STATUS[t].includes(p.status)).length;
  const [tab, setTab] = useState<Tab>(isPro && count("requests") > 0 ? "requests" : "active");
  const shown = plans.filter((p) => STATUS[tab].includes(p.status));

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-line/70 pb-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
          {isPro ? "Repeat customers" : "Repeat bookings"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isPro ? "Regular customers and their requests" : "Book again and recurring jobs"}
        </p>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: "active", label: "Active", count: count("active") },
          { key: "requests", label: isPro ? "Requests" : "Waiting", count: count("requests") },
          { key: "past", label: "Past" },
        ]}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      ) : null}

      {shown.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((p) => (
            <PlanCard key={p._id} plan={p} isPro={isPro} />
          ))}
        </div>
      ) : (
        <div className="rounded-[14px] border border-dashed border-line bg-smoke px-5 py-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-primary shadow-2xs">
            <CalendarSync className="h-6 w-6" />
          </span>
          <h3 className="mt-3 text-lg">
            {tab === "requests"
              ? isPro
                ? "No new requests"
                : "Nothing waiting"
              : tab === "past"
                ? "No past plans"
                : "No repeat bookings yet"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-5 text-copy">
            {isPro
              ? "When a past customer books you again or sets up a regular job, it shows up here."
              : "Open a completed booking and choose Book again, or post a job as recurring (weekly, every 2 weeks or monthly)."}
          </p>
          {!isPro && tab === "active" ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link
                href="/account/bookings"
                className="inline-flex items-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                View my bookings
              </Link>
              <Link
                href="/account/post-job"
                className="inline-flex items-center rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-title hover:border-primary hover:text-primary"
              >
                Post a recurring job
              </Link>
            </div>
          ) : null}
        </div>
      )}

      {!isPro && shown.length ? (
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Every visit is paid through Nutsumo and held in escrow until you approve the work.
        </p>
      ) : null}
    </div>
  );
}
