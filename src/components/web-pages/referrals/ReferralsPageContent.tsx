import { cookies } from "next/headers";
import {
  getMyReferralDashboardAction,
  getMyReferralsAction,
  type ReferralRole,
} from "@/helpers/next-fetch/apiActions/referralActions";
import { ReferralsView } from "./ReferralsView";

/** Server part shared by /account/referrals and /pro/referrals. */
export async function ReferralsPageContent({ fallbackRole }: { fallbackRole: ReferralRole }) {
  const cookieRole = (await cookies()).get("role")?.value;
  // NUTSUMO_BALANCE withdrawals depend on the account's current role, not the URL.
  const role: ReferralRole =
    cookieRole === "ARTISAN" || cookieRole === "USER" ? cookieRole : fallbackRole;

  const [summary, list] = await Promise.all([
    getMyReferralDashboardAction(),
    getMyReferralsAction({ page: 1, limit: 10 }),
  ]);

  if (!summary.success || !summary.data) {
    return (
      <div className="rounded-[20px] border border-line/80 bg-white p-6 text-sm text-copy">
        {summary.message || "We couldn't load your referral details. Please try again."}
      </div>
    );
  }

  return (
    <ReferralsView
      summary={summary.data}
      role={role}
      initialReferrals={list.success && Array.isArray(list.data) ? list.data : []}
      initialPagination={list.pagination}
    />
  );
}
