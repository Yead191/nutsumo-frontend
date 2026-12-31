"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, ArrowRight, UserCheck, Wrench, Gift } from "lucide-react";
import { toast } from "sonner";
import { useGoogleLogin } from "@react-oauth/google";
import { nextFetch } from "@/helpers/next-fetch/core/NextFetch";
import { phoneVerifierBody } from "@/lib/firebase-phone";
import { loginWithGoogle } from "@/helpers/next-fetch/apiActions/authActions";
import { GoogleIcon } from "@/components/ui/google-icon";
import Cookies from "js-cookie";
import { cn } from "@/lib/cn";
import {
  clearReferralCode,
  getReferralCode,
  normalizeReferralCode,
  saveReferralCode,
} from "@/lib/referral";
import { validateReferralCodeAction } from "@/helpers/next-fetch/apiActions/referralActions";
import { getDeviceId } from "@/lib/deviceId";
import { ProfessionInput } from "@/components/shared/ProfessionInput";
import { PhoneInput, isValidPhone } from "@/components/shared/PhoneInput";
import {
  isStaffRole,
  redirectFromParams,
  redirectQuery,
  verifyOtpHref,
} from "@/lib/auth-redirect";
import { rejectStaffSession } from "@/lib/staff-session";

export function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // ?role=pro opens the professional form (e.g. from "I can do this job").
  const [role, setRole] = React.useState<"USER" | "ARTISAN">(() => {
    const r = (searchParams.get("role") || "").toLowerCase();
    return r === "pro" || r === "artisan" ? "ARTISAN" : "USER";
  });
  // Same-site path to return to after the account is ready.
  const redirectTo = redirectFromParams(searchParams, "/");

  // Referral: ?ref=CODE from an invite link (also remembered for 30 days).
  const [referralCode, setReferralCode] = React.useState("");
  const [referrerName, setReferrerName] = React.useState("");
  const [welcomePercent, setWelcomePercent] = React.useState<number | null>(null);

  React.useEffect(() => {
    const fromUrl = normalizeReferralCode(searchParams.get("ref"));
    if (fromUrl) saveReferralCode(fromUrl);
    const code = fromUrl || getReferralCode();
    if (!code) return;
    let cancelled = false;
    validateReferralCodeAction(code).then((res) => {
      if (cancelled) return;
      if (res?.success && res.data?.valid) {
        setReferralCode(code);
        setReferrerName(res.data.referrer?.name || "");
        setWelcomePercent(
          typeof res.data.welcomeRewardPercent === "number" && res.data.welcomeRewardPercent > 0
            ? res.data.welcomeRewardPercent
            : null,
        );
      } else {
        clearReferralCode();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // Form fields matching the mobile app screens
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [trade, setTrade] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);

  const [isLoading, setIsLoading] = React.useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !email || !password || !phone) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!isValidPhone(phone)) {
      setError("Please enter a valid phone number with the country code.");
      return;
    }

    if (role === "ARTISAN" && trade.trim().length < 2) {
      setError("Please tell us your profession (type any kind of work you do).");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setIsLoading(true);

      const res = await nextFetch("/auth/register", {
        method: "POST",
        body: {
          name,
          email,
          password,
          phone,
          role,
          trade: role === "ARTISAN" ? trade.trim() : undefined,
          referralCode: referralCode || undefined,
          deviceId: getDeviceId() || undefined,
          ...phoneVerifierBody(),
        },
      });

      // Email already registered but not verified: the server sent a new code.
      if (
        !res?.success &&
        (res?.sentTo || res?.channel || res?.message?.toLowerCase().includes("not verified"))
      ) {
        toast.info(res?.message || "You already have an account. Enter the code we sent to verify it.");
        router.push(
          verifyOtpHref({
            email: res?.email || email,
            flow: "verify",
            role,
            channel: res?.channel,
            sentTo: res?.sentTo,
            phoneNumber: phone,
            redirect: redirectTo,
          })
        );
        return;
      }

      if (!res?.success) {
        const msg = res?.message || "Registration failed. Please try again.";
        setError(msg);
        toast.error(msg);
        return;
      }

      clearReferralCode();
      const verification = res.data?.verification as
        | { channel?: "sms" | "email" | "firebase"; sentTo?: string }
        | undefined;
      toast.success(
        verification?.channel === "firebase"
          ? "Account created. Verify your phone number to continue."
          : verification?.sentTo
          ? `Account created. We sent a code to ${verification.sentTo}.`
          : res.message || "Account created. Enter the code we sent you."
      );
      router.push(
        verifyOtpHref({
          email,
          flow: "verify",
          role,
          channel: verification?.channel,
          sentTo: verification?.sentTo,
          phoneNumber: phone,
          redirect: redirectTo,
        })
      );
    } catch (err: any) {
      console.error("Signup error:", err);
      const msg = err?.message || "Network error. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (tokenResponse: any) => {
    try {
      setIsGoogleLoading(true);
      const res = await loginWithGoogle(
        tokenResponse.access_token,
        referralCode || undefined,
        getDeviceId() || undefined,
      );
      if (res?.success) {
        clearReferralCode();
        const token =
          (res.data as any)?.createToken ||
          (res.data as any)?.accessToken ||
          (res.data as any)?.token;
        const userRole = res.data?.role || "USER";
        if (isStaffRole(userRole)) {
          setError(await rejectStaffSession());
          return;
        }
        if (token) Cookies.set("accessToken", token, { expires: 7, path: "/" });
        if (userRole) Cookies.set("role", userRole, { expires: 7, path: "/" });

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth-changed"));
        }

        toast.success("Signed up with Google successfully!");
        router.push(redirectTo);
        router.refresh();
      } else {
        toast.error(res?.message || "Google sign up failed");
      }
    } catch (err) {
      console.error(err);
      toast.error("Google sign up failed");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => toast.error("Google signup was cancelled or failed"),
  });

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Brand title */}
      <p className="text-sm font-bold text-slate-900 tracking-tight mb-2">Nutsumo</p>

      {/* Role Toggle Tabs */}
      <div className="mb-4 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
        <button
          type="button"
          onClick={() => {
            setRole("USER");
            setError("");
          }}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-3 text-center text-xs leading-tight font-bold rounded-xl transition-all cursor-pointer",
            role === "USER"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
          )}
        >
          <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#FE375D]" />
          <span>Customer</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRole("ARTISAN");
            setError("");
          }}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-3 text-center text-xs leading-tight font-bold rounded-xl transition-all cursor-pointer",
            role === "ARTISAN"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
          )}
        >
          <Wrench className="h-3.5 w-3.5 shrink-0 text-[#FE375D]" />
          <span>Professional / Worker</span>
        </button>
      </div>

      {/* Red Eyebrow */}
      <span className="block text-xs font-bold uppercase tracking-wider text-[#FE375D] mb-1.5">
        {role === "USER" ? "YOUR CUSTOMER ACCOUNT" : "PROFESSIONAL REGISTRATION"}
      </span>

      {/* Main Headline */}
      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2">
        Create account
      </h1>

      {/* Subtitle */}
      <p className="text-sm text-slate-500 mb-6">
        {role === "USER"
          ? "Sign up to find trusted Job Seekers, compare quotes and manage your services with ease."
          : "Sign up as a Professional to showcase your skills  formal or informal  connect with clients, get verified, and grow your work."}
      </p>

      {referralCode && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary/20 bg-smoke p-3 text-xs text-title">
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            {referrerName ? (
              <>
                Invited by <strong>{referrerName}</strong>.
              </>
            ) : (
              "You're signing up with an invite."
            )}{" "}
            {welcomePercent ? (
              <span className="text-copy">
                Complete your first job on Nutsumo to get a welcome reward worth {welcomePercent}% of
                Nutsumo&apos;s fee on that job.
              </span>
            ) : (
              <span className="text-copy">Referral code {referralCode}</span>
            )}
          </span>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 font-medium animate-in fade-in duration-200">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Full Name */}
        <div>
          <label
            htmlFor="name"
            className="block text-xs font-bold text-slate-800 mb-1"
          >
            Full name *
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            className="h-11 sm:h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
          />
        </div>

        {/* Email Address */}
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-bold text-slate-800 mb-1"
          >
            Email address *
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="h-11 sm:h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
          />
        </div>

        {/* Phone number with country code */}
        <div>
          <label
            htmlFor="phone"
            className="block text-xs font-bold text-slate-800 mb-1"
          >
            Phone number *
          </label>
          <PhoneInput id="phone" required value={phone} onChange={setPhone} />
          <p className="mt-1 text-[11px] text-slate-500">
            We&apos;ll text a code to this number to verify your account.
          </p>
        </div>

        {/* Primary Trade for Artisan */}
        {role === "ARTISAN" && (
          <div>
            <label
              htmlFor="trade"
              className="block text-xs font-bold text-slate-800 mb-1"
            >
              Primary Skill / Profession *
            </label>
            <ProfessionInput
              id="trade"
              required
              value={trade}
              onValueChange={setTrade}
              className="h-11 sm:h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Pick a suggestion or type any kind of work you do.
            </p>
          </div>
        )}

        {/* Password */}
        <div>
          <label
            htmlFor="password"
            className="block text-xs font-bold text-slate-800 mb-1"
          >
            Password (min 8 characters) *
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 sm:h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 pr-11 pl-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-bold text-slate-800 mb-1"
          >
            Confirm Password *
          </label>
          <input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            className="h-11 sm:h-12 w-full rounded-xl bg-[#FFF9FA]/60 border border-slate-200 px-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FE375D] focus:ring-2 focus:ring-[#FE375D]/15 transition-all outline-none"
          />
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400 pt-1">
          By clicking Signup, you agree to Nutsumo&apos;s Terms of Service and Privacy Policy.
        </p>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="h-12 sm:h-13 w-full rounded-xl bg-[#FE375D] hover:bg-[#e0284e] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(254,55,93,0.3)] transition-all group disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Signup</span>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#FE375D] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </span>
            </>
          )}
        </button>
      </form>

      {/* Google Sign up for User */}
      {role === "USER" && (
        <>
          <div className="relative my-4 flex items-center">
            <div className="w-full border-t border-slate-200" />
            <span className="shrink-0 bg-white px-3 text-xs text-slate-400 select-none">
              or
            </span>
            <div className="w-full border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={() => googleLogin()}
            disabled={isGoogleLoading}
            className="h-12 w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center gap-3 text-sm font-semibold text-slate-700 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            ) : (
              <GoogleIcon className="h-4.5 w-4.5" />
            )}
            <span>Sign in with Google</span>
          </button>
        </>
      )}

      {/* Footer Login Link */}
      <p className="mt-5 text-center text-xs sm:text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href={"/login" + redirectQuery(redirectTo, "?")}
          className="font-bold text-[#FE375D] hover:underline"
        >
          Login
        </Link>
      </p>
    </div>
  );
}
