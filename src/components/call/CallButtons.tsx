"use client";

import { Phone, Video } from "lucide-react";
import { cn } from "@/lib/cn";
import { requestCall, type CallType } from "@/lib/call/callClient";

interface CallButtonsProps {
  calleeId: string;
  name?: string;
  image?: string;
  role?: string;
  conversationId?: string;
  bookingId?: string;
  /** icon: round icon buttons (chat header); pill: labelled buttons (cards). */
  variant?: "icon" | "pill";
  className?: string;
}

/** Voice and video call buttons. The call itself is handled by the global CallManager. */
export function CallButtons({ variant = "icon", className, ...target }: CallButtonsProps) {
  const call = (type: CallType) => requestCall({ ...target, type });

  if (variant === "pill") {
    return (
      <div className={cn("flex gap-2", className)}>
        <button
          type="button"
          onClick={() => call("AUDIO")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-title transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
        >
          <Phone className="h-4 w-4" /> Voice call
        </button>
        <button
          type="button"
          onClick={() => call("VIDEO")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-title transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary cursor-pointer"
        >
          <Video className="h-4 w-4" /> Video call
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        onClick={() => call("AUDIO")}
        aria-label={`Voice call ${target.name || ""}`.trim()}
        title="Voice call"
        className="grid h-9 w-9 place-items-center rounded-full text-title transition-colors hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
      >
        <Phone className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        onClick={() => call("VIDEO")}
        aria-label={`Video call ${target.name || ""}`.trim()}
        title="Video call"
        className="grid h-9 w-9 place-items-center rounded-full text-title transition-colors hover:bg-primary/10 hover:text-primary cursor-pointer"
      >
        <Video className="h-[18px] w-[18px]" />
      </button>
    </div>
  );
}
