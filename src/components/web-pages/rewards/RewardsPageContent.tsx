import { Sparkles } from "lucide-react";
import {
  getMyRewardHistoryAction,
  getMyRewardsAction,
} from "@/helpers/next-fetch/apiActions/rewardActions";
import { RewardsView } from "./RewardsView";

const HISTORY_LIMIT = 10;

/** Server part of /account/rewards. */
export async function RewardsPageContent() {
  const [account, history] = await Promise.all([
    getMyRewardsAction(),
    getMyRewardHistoryAction({ page: 1, limit: HISTORY_LIMIT }),
  ]);

  if (!account.success || !account.data) {
    return (
      <div className="space-y-6">
        <div className="border-b border-line/70 pb-5">
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-title sm:text-3xl">
            <Sparkles className="h-7 w-7 text-primary" />
            Nutsumo Rewards
          </h1>
        </div>
        <div className="rounded-[20px] border border-line/80 bg-white p-6 text-sm text-copy">
          {account.message || "We couldn't load your rewards right now. Please try again."}
        </div>
      </div>
    );
  }

  return (
    <RewardsView
      account={account.data}
      initialHistory={history.success && Array.isArray(history.data) ? history.data : []}
      initialPagination={history.pagination}
      limit={HISTORY_LIMIT}
    />
  );
}
