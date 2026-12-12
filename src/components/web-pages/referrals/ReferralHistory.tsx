"use client";

import * as React from "react";
import {
  ArrowDownToLine,
  BadgeCheck,
  Gift,
  History,
  Loader2,
  ReceiptText,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { Pagination, type IPaginationData } from "@/components/shared/Pagination";
import type { FetchResponse } from "@/helpers/next-fetch/core/NextFetch";
import {
  getMyReferralEarningsAction,
  getMyReferralTransactionsAction,
  getMyReferralWithdrawalsAction,
  getMyReferralsAction,
  type IReferralEarning,
  type IReferralTransaction,
  type IReferralWithdrawal,
  type IReferredUser,
  type ReferralRole,
  type ReferralTransactionType,
} from "@/helpers/next-fetch/apiActions/referralActions";
import {
  Avatar,
  Chip,
  EARNING_KIND,
  EARNING_STATUS,
  EmptyRow,
  REFERRAL_STATUS,
  WITHDRAWAL_METHOD,
  WITHDRAWAL_STATUS,
  formatDate,
  ghs,
  roleLabel,
} from "./referralUi";

const PAGE_SIZE = 10;

type TabKey = "referrals" | "rewards" | "withdrawals" | "transactions";

/** Paged list state for one tab. Loads lazily the first time it is shown. */
function usePagedList<T>(
  fetcher: (page: number) => Promise<FetchResponse<T[]>>,
  initial?: { items: T[]; pagination?: IPaginationData },
) {
  const [items, setItems] = React.useState<T[]>(initial?.items ?? []);
  const [pagination, setPagination] = React.useState<IPaginationData | undefined>(initial?.pagination);
  const [loaded, setLoaded] = React.useState(Boolean(initial));
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const load = React.useCallback(
    async (page: number) => {
      setLoading(true);
      setError("");
      const res = await fetcher(page).catch(() => null);
      setLoading(false);
      setLoaded(true);
      if (!res?.success) {
        setError(res?.message || "Couldn't load this list. Please try again.");
        return;
      }
      setItems(Array.isArray(res.data) ? res.data : []);
      setPagination(res.pagination);
    },
    [fetcher],
  );

  return { items, pagination, loaded, loading, error, load };
}

const TX_LABEL: Record<ReferralTransactionType, string> = {
  REWARD_PENDING: "Reward pending",
  REWARD_AVAILABLE: "Reward available",
  REWARD_REJECTED: "Reward rejected",
  REWARD_REVERSED: "Reward reversed",
  WITHDRAWAL: "Withdrawal",
  WITHDRAWAL_RETURNED: "Withdrawal returned",
};

function txDirection(type: ReferralTransactionType): "in" | "out" | "neutral" {
  if (type === "REWARD_AVAILABLE" || type === "WITHDRAWAL_RETURNED") return "in";
  if (type === "WITHDRAWAL" || type === "REWARD_REVERSED") return "out";
  return "neutral";
}

function ListShell({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      {error && (
        <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-600">{error}</p>
      )}
      <div className={cn("transition-opacity", loading && "pointer-events-none opacity-50")}>{children}</div>
      {loading && (
        <div className="absolute inset-0 grid place-items-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}

export function ReferralHistory({
  initialReferrals,
  initialPagination,
}: {
  initialReferrals: IReferredUser[];
  initialPagination?: IPaginationData;
}) {
  const [tab, setTab] = React.useState<TabKey>("referrals");
  const [roleFilter, setRoleFilter] = React.useState<ReferralRole | "ALL">("ALL");
  const roleRef = React.useRef<ReferralRole | "ALL">("ALL");

  const fetchReferrals = React.useCallback(
    (page: number) =>
      getMyReferralsAction({
        page,
        limit: PAGE_SIZE,
        role: roleRef.current === "ALL" ? undefined : roleRef.current,
      }),
    [],
  );
  const fetchEarnings = React.useCallback(
    (page: number) => getMyReferralEarningsAction({ page, limit: PAGE_SIZE }),
    [],
  );
  const fetchWithdrawals = React.useCallback(
    (page: number) => getMyReferralWithdrawalsAction({ page, limit: PAGE_SIZE }),
    [],
  );
  const fetchTransactions = React.useCallback(
    (page: number) => getMyReferralTransactionsAction({ page, limit: PAGE_SIZE }),
    [],
  );

  const referrals = usePagedList<IReferredUser>(fetchReferrals, {
    items: initialReferrals,
    pagination: initialPagination,
  });
  const earnings = usePagedList<IReferralEarning>(fetchEarnings);
  const withdrawals = usePagedList<IReferralWithdrawal>(fetchWithdrawals);
  const transactions = usePagedList<IReferralTransaction>(fetchTransactions);

  const changeRole = (key: ReferralRole | "ALL") => {
    if (key === roleRef.current) return;
    roleRef.current = key;
    setRoleFilter(key);
    referrals.load(1);
  };

  const changeTab = (key: TabKey) => {
    setTab(key);
    const list =
      key === "rewards" ? earnings : key === "withdrawals" ? withdrawals : key === "transactions" ? transactions : null;
    if (list && !list.loaded && !list.loading) list.load(1);
  };

  const tabs: TabItem<TabKey>[] = [
    { key: "referrals", label: "My referrals", icon: Users, count: referrals.pagination?.total },
    { key: "rewards", label: "Rewards", icon: Gift },
    { key: "withdrawals", label: "Withdrawals", icon: ArrowDownToLine },
    { key: "transactions", label: "Transactions", icon: History },
  ];

  return (
    <section className="rounded-[20px] border border-line/80 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-lg font-semibold text-title">Activity</h2>
        <Tabs items={tabs} value={tab} onChange={changeTab} />
      </div>

      <div className="mt-4">
        {tab === "referrals" && (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["ALL", "Everyone"],
                  ["USER", "Customers"],
                  ["ARTISAN", "Job seekers / professionals"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeRole(key)}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                    roleFilter === key ? "bg-primary text-white" : "bg-smoke text-copy hover:text-title",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <ListShell loading={referrals.loading} error={referrals.error}>
              {referrals.items.length === 0 ? (
                <EmptyRow
                  icon={UserPlus}
                  title="No referrals yet"
                  text="Share your link. People who sign up with it will appear here."
                />
              ) : (
                <ul className="divide-y divide-line/70">
                  {referrals.items.map((p) => {
                    const s = REFERRAL_STATUS[p.status] ?? REFERRAL_STATUS.REGISTERED;
                    const r = p.reward ? EARNING_STATUS[p.reward.status] : null;
                    return (
                      <li key={p._id} className="flex items-start gap-3 py-3">
                        <Avatar name={p.name} image={p.image} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="min-w-0 max-w-full truncate text-sm font-semibold text-title">{p.name}</p>
                            {p.verified && (
                              <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Verified" />
                            )}
                          </div>
                          <p className="text-xs text-copy">
                            {roleLabel(p.role)} · joined {formatDate(p.joinedAt)}
                            {p.firstJobCompletedAt ? ` · first job ${formatDate(p.firstJobCompletedAt)}` : ""}
                            {!p.verified ? " · not verified yet" : ""}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Chip tone={s.tone}>{s.label}</Chip>
                            {p.reward && r && (
                              <Chip tone={r.tone}>
                                {ghs(p.reward.amount)} · {r.label}
                              </Chip>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ListShell>
            <Pagination pagination={referrals.pagination} onPageChange={referrals.load} />
          </>
        )}

        {tab === "rewards" && (
          <>
            <ListShell loading={earnings.loading} error={earnings.error}>
              {earnings.loaded && earnings.items.length === 0 ? (
                <EmptyRow
                  icon={Gift}
                  title="No rewards yet"
                  text="When someone you invited completes their first job, your reward shows up here."
                />
              ) : (
                <ul className="min-h-24 divide-y divide-line/70">
                  {earnings.items.map((e) => {
                    const kind = EARNING_KIND[e.kind];
                    const status = EARNING_STATUS[e.status];
                    const who = e.referral?.referredUser?.name;
                    const showNote = (e.status === "REJECTED" || e.status === "REVERSED") && e.reviewNote;
                    return (
                      <li key={e._id} className="flex flex-wrap items-start gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {kind && <Chip tone={kind.tone}>{kind.label}</Chip>}
                            {status && <Chip tone={status.tone}>{status.label}</Chip>}
                          </div>
                          <p className="mt-1 text-sm text-title">
                            {e.description ||
                              (e.campaign?.title
                                ? e.campaign.title
                                : who
                                  ? `${who}'s first job`
                                  : "Referral reward")}
                          </p>
                          <p className="text-xs text-copy">
                            {formatDate(e.createdAt)}
                            {e.percent != null && e.platformFeeAmount != null
                              ? ` · ${e.percent}% of ${ghs(e.platformFeeAmount)} platform fee`
                              : ""}
                            {e.booking?.bookingNumber ? ` · booking ${e.booking.bookingNumber}` : ""}
                          </p>
                          {e.status === "PENDING" && e.availableAt && (
                            <p className="mt-0.5 text-[11px] text-amber-700">
                              Available from {formatDate(e.availableAt)}
                            </p>
                          )}
                          {showNote && <p className="mt-0.5 text-[11px] text-rose-700">{e.reviewNote}</p>}
                        </div>
                        <p
                          className={cn(
                            "shrink-0 whitespace-nowrap font-display text-sm font-semibold tabular-nums",
                            e.status === "REJECTED" || e.status === "REVERSED"
                              ? "text-muted line-through"
                              : "text-title",
                          )}
                        >
                          {ghs(e.amount)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ListShell>
            <Pagination pagination={earnings.pagination} onPageChange={earnings.load} />
          </>
        )}

        {tab === "withdrawals" && (
          <>
            <ListShell loading={withdrawals.loading} error={withdrawals.error}>
              {withdrawals.loaded && withdrawals.items.length === 0 ? (
                <EmptyRow
                  icon={ArrowDownToLine}
                  title="No withdrawals yet"
                  text="Withdrawals of your referral earnings will be listed here."
                />
              ) : (
                <ul className="min-h-24 divide-y divide-line/70">
                  {withdrawals.items.map((w) => {
                    const status = WITHDRAWAL_STATUS[w.status];
                    const d = w.destination;
                    const dest =
                      w.method === "MOMO" && d
                        ? [d.momoNetwork, d.momoNumber, d.accountName].filter(Boolean).join(" · ")
                        : w.method === "BANK" && d
                          ? [d.bankName, d.accountNumber, d.accountName].filter(Boolean).join(" · ")
                          : "";
                    return (
                      <li key={w._id} className="flex flex-wrap items-start gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-title">{WITHDRAWAL_METHOD[w.method]}</p>
                            {status && <Chip tone={status.tone}>{status.label}</Chip>}
                          </div>
                          <p className="text-xs text-copy">
                            {formatDate(w.createdAt)}
                            {dest ? ` · ${dest}` : ""}
                          </p>
                          {(w.reference || w.processedAt) && (
                            <p className="text-[11px] text-muted">
                              {w.reference ? `Ref ${w.reference}` : ""}
                              {w.reference && w.processedAt ? " · " : ""}
                              {w.processedAt ? `processed ${formatDate(w.processedAt)}` : ""}
                            </p>
                          )}
                          {w.note && (
                            <p
                              className={cn(
                                "mt-0.5 text-[11px]",
                                w.status === "REJECTED" ? "text-rose-700" : "text-muted",
                              )}
                            >
                              {w.note}
                            </p>
                          )}
                        </div>
                        <p className="shrink-0 whitespace-nowrap font-display text-sm font-semibold tabular-nums text-title">{ghs(w.amount)}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ListShell>
            <Pagination pagination={withdrawals.pagination} onPageChange={withdrawals.load} />
          </>
        )}

        {tab === "transactions" && (
          <>
            <ListShell loading={transactions.loading} error={transactions.error}>
              {transactions.loaded && transactions.items.length === 0 ? (
                <EmptyRow
                  icon={ReceiptText}
                  title="No transactions yet"
                  text="Every change to your referral wallet is recorded here."
                />
              ) : (
                <ul className="min-h-24 divide-y divide-line/70">
                  {transactions.items.map((t) => {
                    const dir = txDirection(t.type);
                    return (
                      <li key={t._id} className="flex items-start justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-title">{TX_LABEL[t.type] ?? t.type}</p>
                          <p className="text-xs text-copy">
                            {new Date(t.createdAt).toLocaleString(undefined, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            · Available {ghs(t.balanceAfter)}
                          </p>
                          {t.note && <p className="text-[11px] text-muted">{t.note}</p>}
                        </div>
                        <p
                          className={cn(
                            "shrink-0 whitespace-nowrap font-display text-sm font-semibold tabular-nums",
                            dir === "in" && "text-emerald-700",
                            dir === "out" && "text-rose-700",
                            dir === "neutral" && "text-muted",
                          )}
                        >
                          {dir === "in" ? "+" : dir === "out" ? "−" : ""}
                          {ghs(t.amount)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ListShell>
            <Pagination pagination={transactions.pagination} onPageChange={transactions.load} />
          </>
        )}
      </div>
    </section>
  );
}
