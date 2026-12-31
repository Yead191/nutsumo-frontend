"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { nextFetch } from "@/helpers/next-fetch/core/NextFetch";
import { phoneVerifierBody } from "@/lib/firebase-phone";
import type { OtpChannel } from "@/lib/auth-redirect";

const RESEND_OTP_ENDPOINT = "/auth/resend-otp";

export type ResendTarget = {
  email?: string;
  phone?: string;
  channel?: OtpChannel;
};

export type ResendResult =
  | { ok: true; channel?: OtpChannel; sentTo?: string }
  | { ok: false; message: string };

export function useResendOtp(cooldownSeconds = 30) {
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const resend = useCallback(
    async (target: ResendTarget | string): Promise<ResendResult> => {
      const t: ResendTarget = typeof target === "string" ? { email: target } : target;
      if (!t.email && !t.phone) {
        const message = "Missing email or phone number. Please start again.";
        toast.error(message, { id: "resend-otp" });
        return { ok: false, message };
      }
      if (resendIn > 0) return { ok: false, message: "" };

      setResendIn(cooldownSeconds);
      try {
        const res = await nextFetch(RESEND_OTP_ENDPOINT, {
          method: "POST",
          body: {
            ...(t.email ? { email: t.email } : { phone: t.phone }),
            ...(t.channel ? { channel: t.channel } : {}),
            ...phoneVerifierBody(),
          },
        });
        if (res?.success) {
          const channel: OtpChannel | undefined =
            res.data?.channel === "sms" || res.data?.channel === "email" || res.data?.channel === "firebase"
              ? res.data.channel
              : t.channel;
          const sentTo: string | undefined = res.data?.sentTo;
          if (channel === "firebase") {
            // Nothing was sent yet: the screen texts the code through Firebase.
            setResendIn(0);
            return { ok: true, channel, sentTo };
          }
          toast.success(sentTo ? `New code sent to ${sentTo}` : res?.message || "New code sent", {
            id: "resend-otp",
          });
          return { ok: true, channel, sentTo };
        }
        // Let them try again straight away, e.g. with the other option.
        setResendIn(0);
        const message = res?.message || "Couldn't send a new code. Please try again.";
        toast.error(message, { id: "resend-otp" });
        return { ok: false, message };
      } catch {
        setResendIn(0);
        const message = "Something went wrong while sending a new code.";
        toast.error(message, { id: "resend-otp" });
        return { ok: false, message };
      }
    },
    [resendIn, cooldownSeconds]
  );

  return { resend, resendIn, isCoolingDown: resendIn > 0 };
}
