"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_RETURN_KEY } from "@/lib/recurring";

/** Back to the plan the customer saved the card from (set before the Stripe redirect). */
export function CardReturnLink() {
  const [href, setHref] = useState("/account/recurring");

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(CARD_RETURN_KEY);
      if (saved && saved.startsWith("/account/recurring")) {
        window.sessionStorage.removeItem(CARD_RETURN_KEY);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is client-only
        setHref(saved);
      }
    } catch {
      // Storage off: keep the default link.
    }
  }, []);

  return (
    <Link
      href={href}
      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#FE375D] hover:bg-[#e0284e] text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-[1.02] cursor-pointer"
    >
      <span>{href === "/account/recurring" ? "Go to repeat bookings" : "Back to your plan"}</span>
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}
