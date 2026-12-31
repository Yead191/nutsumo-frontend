"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ArrowRight, Mail, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import Cookies from "js-cookie";
import { nextFetch, type FetchResponse } from "@/helpers/next-fetch/core/NextFetch";
import { useResendOtp } from "@/hooks/useResendOtp";
import { OtpInput } from "@/components/ui/otp-input";
import {
  isStaffRole,
  redirectFromParams,
  redirectQuery,
  type OtpChannel,
} from "@/lib/auth-redirect";
import { rejectStaffSession } from "@/lib/staff-session";
import { FirebasePhoneVerify } from "@/components/auth/FirebasePhoneVerify";

export const RESET_TOKEN_KEY = "nutsumo:resetToken";
const OTP_LENGTH = 4;

export function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  // Forgot password by phone: the phone number is the identifier.
  const phone = email ? "" : searchParams.get("phone") || "";
  const channelParam = searchParams.get("channel");
  // The number to verify with Firebase: from sign-up, or the reset phone.
  const firebasePhone = searchParams.get("phoneNumber") || phone;
  const flow = searchParams.get("flow") === "reset" ? "reset" : "verify";
  const roleParam = searchParams.get("role") || "";
  const redirectTo = redirectFromParams(searchParams, "");

  const [code, setCode] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [sent, setSent] = React.useState<{ channel?: OtpChannel; sentTo?: string }>(() => ({
    channel:
      channelParam === "sms" || channelParam === "email" || channelParam === "firebase"
        ? channelParam
        : phone
          ? "sms"
          : undefined,
    sentTo: searchParams.get("sentTo") || undefined,
  }));
  const { resend, resendIn, isCoolingDown } = useResendOtp();

  const sentToLabel =
    sent.sentTo ||
    (sent.channel === "sms" ? phone || "your phone" : email || "your email");

  const handleResend = async (channel: OtpChannel) => {
    setError("");
    const result = await resend(email ? { email, channel } : { phone, channel });
    if (result.ok) {
      setSent({ channel: result.channel || channel, sentTo: result.sentTo });
      setCode("");
    } else if (result.message) {
      setError(result.message);
    }
  };

  // After a correct code (or Firebase check): reset password, or sign in.
  const handleSuccess = React.useCallback(
    async (response: FetchResponse) => {
      toast.success(response?.message || "Code verified.");

      // Password Reset flow
      if (flow === "reset") {
        const data = response.data;
        const token =
          typeof data === "string"
            ? data
            : (data?.createToken || data?.resetPasswordToken || data?.token);

        if (!token) {
          toast.error("Could not obtain reset authorization. Please try again.");
          return;
        }

        sessionStorage.setItem(RESET_TOKEN_KEY, token);
        router.push("/reset-password");
        return;
      }

      // Account Verification flow
      const userRole = response.data?.role || roleParam;
      const createToken = response.data?.createToken;

      // Staff accounts use the separate staff dashboard, not the website.
      if (isStaffRole(response.data?.role)) {
        await rejectStaffSession();
        router.push("/login?staff=1");
        return;
      }

      if (createToken) {
        Cookies.set("accessToken", createToken, { expires: 7, path: "/" });
      }
      if (userRole) {
        Cookies.set("role", userRole, { expires: 7, path: "/" });
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth-changed"));
      }

      // If Artisan, route directly to ID Card & Selfie Verification!
      if (userRole === "ARTISAN") {
        toast.info("Please verify your National ID and selfie to complete registration.");
        router.push(
          `/verify-identity?email=${encodeURIComponent(email || response.data?.email || "")}${redirectQuery(redirectTo)}`
        );
        return;
      }

      // Signed in by the verification: go straight back to where they were.
      if (createToken && redirectTo) {
        router.push(redirectTo);
        router.refresh();
        return;
      }

      toast.success("Account verified! You can now log in.");
      router.push("/login" + redirectQuery(redirectTo, "?"));
    },
    [email, flow, roleParam, router, redirectTo]
  );

  const handleVerify = React.useCallback(
    async (otpToSubmit: string) => {
      if (!email && !phone) {
        toast.error("Missing email or phone number. Please start again.");
        return;
      }
      if (otpToSubmit.length !== OTP_LENGTH) {
        toast.error("Please enter the " + OTP_LENGTH + "-digit code.");
        return;
      }

      setIsSubmitting(true);
      setError("");
      try {
        const response = await nextFetch("/auth/verify-email", {
          method: "POST",
          body: {
            ...(email ? { email } : { phone }),
            oneTimeCode: Number(otpToSubmit),
          },
        });

        if (!response?.success) {
          const msg = response?.message || "Invalid or expired code.";
          setError(msg);
          toast.error(msg);
          setCode("");
          return;
        }

        await handleSuccess(response);
      } catch (err: any) {
        console.error("verify-otp error:", err);
        toast.error(err?.message || "Verification failed. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, phone, handleSuccess]
  );

  // Phone verified with Firebase: the backend checks the ID token.
  const handleFirebaseVerified = async (idToken: string) => {
    const response = await nextFetch("/auth/verify-phone", {
      method: "POST",
      body: { idToken, ...(email ? { email } : { phone }) },
    });
    if (!response?.success) {
      throw new Error(response?.message || "Phone verification failed. Please try again.");
    }
    await handleSuccess(response);
  };


  return (
    <div className="w-full max-w-md mx-auto">
      {/* Brand title */}
      <p className="text-sm font-bold text-slate-900 tracking-tight mb-2">Nutsumo</p>

      {/* Red Eyebrow */}
      <span className="block text-xs font-bold uppercase tracking-wider text-[#FE375D] mb-1.5">
        ACCOUNT VERIFICATION
      </span>

      {/* Main Headline */}
      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2">
        Verify your account
      </h1>

      {sent.channel === "firebase" ? (
        <div className="space-y-6">
          <p className="text-sm text-slate-500">
            {flow === "reset"
              ? "Confirm your phone number to reset your password."
              : "Confirm your phone number to finish setting up your account."}
          </p>
          <FirebasePhoneVerify
            phone={firebasePhone}
            editablePhone={!firebasePhone}
            onVerified={handleFirebaseVerified}
            submitLabel={flow === "reset" ? "Verify & Continue" : "Verify"}
          />
          <div className="text-center">
            <p className="text-xs text-slate-500">Can&apos;t get a text message?</p>
            <button
              type="button"
              onClick={() => handleResend("email")}
              disabled={isCoolingDown || (!email && !phone)}
              className="mt-2 inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition-colors hover:border-[#FE375D] hover:text-[#FE375D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mail className="h-3.5 w-3.5" />
              Get a code by email instead
            </button>
          </div>
          <div className="pt-2 text-center">
            <Link href="/login" className="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800">
              ← Back to Sign in
            </Link>
          </div>
        </div>
      ) : (
      <>
      {/* Subtitle */}
      <p className="text-sm text-slate-500 mb-6">
        We sent a code {sent.channel === "sms" ? "by text message " : ""}to{" "}
        <span className="font-semibold text-slate-800 break-all">{sentToLabel}</span>.
        Enter it below. Codes last 10 minutes.
      </p>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 font-medium animate-in fade-in duration-200">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {/* OTP Input */}
        <OtpInput
          value={code}
          onChange={setCode}
          length={OTP_LENGTH}
          disabled={isSubmitting}
          onComplete={(full) => handleVerify(full)}
        />

        {/* Submit Button */}
        <button
          type="button"
          onClick={() => handleVerify(code)}
          disabled={isSubmitting || code.length !== OTP_LENGTH}
          className="h-12 sm:h-13 w-full rounded-xl bg-[#FE375D] hover:bg-[#e0284e] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(254,55,93,0.3)] transition-all group disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
              <span>Verifying...</span>
            </>
          ) : (
            <>
              <span>{flow === "reset" ? "Verify & Continue" : "Verify"}</span>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#FE375D] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </>
          )}
        </button>

        {/* Resend code: by text message or email */}
        <div className="text-center">
          <p className="text-xs text-slate-500">
            {isCoolingDown
              ? "Didn't get it? You can send a new code in " + resendIn + "s."
              : "Didn't get it? Send a new code by:"}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleResend("sms")}
              disabled={isCoolingDown || (!email && !phone)}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#FE375D] hover:text-[#FE375D] transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Text message
            </button>
            <button
              type="button"
              onClick={() => handleResend("email")}
              disabled={isCoolingDown || (!email && !phone)}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#FE375D] hover:text-[#FE375D] transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" />
              Email
            </button>
          </div>
        </div>

        {/* Back Link */}
        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            ← Back to Sign in
          </Link>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
