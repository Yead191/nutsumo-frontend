"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight, Mail, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { nextFetch } from "@/helpers/next-fetch/core/NextFetch";
import { phoneVerifierBody } from "@/lib/firebase-phone";
import { PhoneInput, isValidPhone } from "@/components/shared/PhoneInput";
import { verifyOtpHref } from "@/lib/auth-redirect";
import { cn } from "@/lib/cn";

type Method = "email" | "phone";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [method, setMethod] = React.useState<Method>("email");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (method === "email" && !email) {
      setError("Please enter your email address.");
      return;
    }
    if (method === "phone" && !isValidPhone(phone)) {
      setError("Please enter a valid phone number with the country code.");
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const res = await nextFetch("/auth/forget-password", {
        method: "POST",
        body:
          method === "email"
            ? { email: email.trim(), channel: "email" }
            : { phone, channel: "sms", ...phoneVerifierBody() },
      });

      if (!res?.success) {
        const msg = res?.message || "Couldn't send a reset code. Please check and try again.";
        setError(msg);
        toast.error(msg);
        return;
      }

      const channel = res.data?.channel || (method === "email" ? "email" : "sms");
      const sentTo: string | undefined = res.data?.sentTo;
      if (channel === "firebase") toast.info("Verify your phone number to reset your password.");
      else toast.success(sentTo ? `Reset code sent to ${sentTo}.` : res.message || "Reset code sent.");
      router.push(
        verifyOtpHref({
          ...(method === "email" ? { email: email.trim() } : { phone }),
          flow: "reset",
          channel,
          sentTo,
        })
      );
    } catch (err: any) {
      console.error("Forgot password error:", err);
      const msg = err?.message || "Something went wrong. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Brand title */}
      <p className="text-sm font-bold text-slate-900 tracking-tight mb-2">Nutsumo</p>

      {/* Red Eyebrow */}
      <span className="block text-xs font-bold uppercase tracking-wider text-[#FE375D] mb-1.5">
        ACCOUNT RECOVERY
      </span>

      {/* Main Headline */}
      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2">
        Forgot password?
      </h1>

      {/* Subtitle */}
      <p className="text-sm text-slate-500 mb-6">
        Choose how to get a 4-digit code to reset your password.
      </p>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 font-medium animate-in fade-in duration-200">
          {error}
        </div>
      )}

      {/* Email or phone */}
      <div
        role="tablist"
        aria-label="Send the code by"
        className="mb-4 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200/80"
      >
        {(
          [
            { key: "email", label: "Email", Icon: Mail },
            { key: "phone", label: "Phone", Icon: Smartphone },
          ] as const
        ).map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={method === key}
            onClick={() => {
              setMethod(key);
              setError("");
            }}
            className={cn(
              "flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer",
              method === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0 text-[#FE375D]" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {method === "email" ? (
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-bold text-slate-800 mb-1.5"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">We&apos;ll email the code to you.</p>
          </div>
        ) : (
          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-bold text-slate-800 mb-1.5"
            >
              Phone number
            </label>
            <PhoneInput id="phone" required value={phone} onChange={setPhone} />
            <p className="mt-1 text-[11px] text-slate-500">
              Use the number on your account. We&apos;ll text the code to it.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="h-12 sm:h-13 w-full rounded-xl bg-[#FE375D] hover:bg-[#e0284e] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(254,55,93,0.3)] transition-all group disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
              <span>Sending Code...</span>
            </>
          ) : (
            <>
              <span>Send Code</span>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#FE375D] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-xs sm:text-sm text-slate-500">
        Remember your password?{" "}
        <Link
          href="/login"
          className="font-bold text-[#FE375D] hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
