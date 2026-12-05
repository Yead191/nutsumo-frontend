"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { switchRoleAction } from "@/helpers/next-fetch/apiActions/authActions";

/**
 * Switch the same account between customer and professional mode.
 * Bookings, messages, reviews and wallet stay with the account; only the
 * active dashboard changes. Asks for confirmation first.
 */
export function RoleSwitchButton({
  currentRole,
  email,
  className,
  onDone,
}: {
  currentRole?: string;
  email?: string;
  className?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  if (currentRole !== "USER" && currentRole !== "ARTISAN") return null;
  const target = currentRole === "ARTISAN" ? "USER" : "ARTISAN";
  const targetLabel = target === "ARTISAN" ? "professional" : "customer";

  const run = async () => {
    setBusy(true);
    const res = await switchRoleAction(target);
    setBusy(false);
    if (!res.success || !res.data) {
      toast.error(res.message || "Couldn't switch mode. Please try again.");
      return;
    }
    const { needsVerification, activeBookingsInOtherRole } = res.data;
    toast.success(`You're now in ${targetLabel} mode`);
    if (activeBookingsInOtherRole > 0) {
      toast.info(
        `You still have ${activeBookingsInOtherRole} open booking${activeBookingsInOtherRole === 1 ? "" : "s"} as a ${
          target === "ARTISAN" ? "customer" : "professional"
        }. Switch back any time to manage ${activeBookingsInOtherRole === 1 ? "it" : "them"}.`,
      );
    }
    window.dispatchEvent(new Event("auth-changed"));
    onDone?.();
    setConfirming(false);
    if (target === "ARTISAN" && needsVerification) {
      router.push("/verify-identity?email=" + encodeURIComponent(email || ""));
    } else {
      router.push(target === "ARTISAN" ? "/pro" : "/account");
    }
    router.refresh();
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer",
          className,
        )}
      >
        <ArrowLeftRight className="h-4 w-4 text-slate-400" />
        <span>Switch to {targetLabel} mode</span>
      </button>
    );
  }

  return (
    <div className={cn("rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left", className)}>
      <p className="text-[11px] font-semibold text-slate-900">Switch to {targetLabel} mode?</p>
      <p className="mt-0.5 text-[10px] leading-snug text-slate-600">
        {target === "ARTISAN"
          ? "You can offer services and send quotes. Your customer bookings and messages are kept. New professionals must verify their identity before getting work."
          : "You can post jobs and hire professionals. Your professional profile, jobs, reviews and wallet are kept."}
      </p>
      <div className="mt-2 flex gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={run}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg bg-[#FE375D] text-[11px] font-bold text-white hover:bg-[#e0284e] disabled:opacity-60 cursor-pointer"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
          Switch
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="h-7 flex-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
