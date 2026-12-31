"use client";

import * as React from "react";
import type { ConfirmationResult } from "firebase/auth";
import { ArrowRight, Loader2, MessageSquare } from "lucide-react";
import { OtpInput } from "@/components/ui/otp-input";
import { PhoneInput, isValidPhone } from "@/components/shared/PhoneInput";
import {
  confirmPhoneCode,
  phoneErrorMessage,
  resetPhoneVerifier,
  sendPhoneCode,
} from "@/lib/firebase-phone";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

/**
 * Verify a phone number with Firebase: send a text, enter the 6-digit code,
 * then `onVerified` gets the Firebase ID token for /auth/verify-phone.
 * Used by the website's code screen and by the app (through /verify-phone).
 */
export function FirebasePhoneVerify({
  phone: initialPhone,
  editablePhone = false,
  onVerified,
  submitLabel = "Verify",
}: {
  phone: string;
  /** Let them type the number (when we don't know it, e.g. after sign-in). */
  editablePhone?: boolean;
  /** Called with the ID token. Throw an Error to show its message. */
  onVerified: (idToken: string, phone: string) => Promise<void>;
  submitLabel?: string;
}) {
  const containerId = React.useId().replace(/:/g, "") + "-recaptcha";
  const [phone, setPhone] = React.useState(initialPhone);
  const [confirmation, setConfirmation] = React.useState<ConfirmationResult | null>(null);
  const [code, setCode] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [verifying, setVerifying] = React.useState(false);
  const [error, setError] = React.useState("");
  const [resendIn, setResendIn] = React.useState(0);

  React.useEffect(() => () => resetPhoneVerifier(), []);

  React.useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const send = async () => {
    if (!isValidPhone(phone)) {
      setError("Enter your full phone number with the country code.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const result = await sendPhoneCode(phone.trim(), containerId);
      setConfirmation(result);
      setCode("");
      setResendIn(RESEND_SECONDS);
    } catch (e) {
      setError(phoneErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const verify = async (value: string) => {
    if (!confirmation || value.length !== CODE_LENGTH || verifying) return;
    setError("");
    setVerifying(true);
    try {
      const idToken = await confirmPhoneCode(confirmation, value);
      await onVerified(idToken, phone.trim());
    } catch (e) {
      const firebaseCode = (e as { code?: string })?.code;
      setError(firebaseCode ? phoneErrorMessage(e) : (e as Error)?.message || "Verification failed. Please try again.");
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600">{error}</div>
      )}

      {!confirmation ? (
        <>
          {editablePhone ? (
            <div>
              <label htmlFor="verify-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone number on your account
              </label>
              <PhoneInput id="verify-phone" value={phone} onChange={setPhone} />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              We&apos;ll text a 6-digit code to{" "}
              <span className="font-semibold text-slate-800">{phone || "your phone"}</span>.
            </p>
          )}
          <button
            type="button"
            onClick={send}
            disabled={sending || !phone}
            className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FE375D] text-sm font-bold text-white shadow-[0_4px_16px_rgba(254,55,93,0.3)] transition-all hover:bg-[#e0284e] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
            <span>{sending ? "Sending…" : "Send code"}</span>
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            Enter the 6-digit code we texted to <span className="font-semibold text-slate-800">{phone}</span>.
          </p>
          <OtpInput value={code} onChange={setCode} length={CODE_LENGTH} disabled={verifying} onComplete={verify} />
          <button
            type="button"
            onClick={() => verify(code)}
            disabled={verifying || code.length !== CODE_LENGTH}
            className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FE375D] text-sm font-bold text-white shadow-[0_4px_16px_rgba(254,55,93,0.3)] transition-all hover:bg-[#e0284e] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
          >
            {verifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying…</span>
              </>
            ) : (
              <>
                <span>{submitLabel}</span>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-[#FE375D] transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
              </>
            )}
          </button>
          <div className="flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              onClick={send}
              disabled={resendIn > 0 || sending}
              className="cursor-pointer font-semibold text-[#FE375D] disabled:cursor-not-allowed disabled:text-slate-400"
            >
              {resendIn > 0 ? `Send again in ${resendIn}s` : sending ? "Sending…" : "Send the code again"}
            </button>
            {editablePhone && (
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setCode("");
                  setError("");
                }}
                className="cursor-pointer font-semibold text-slate-500 hover:text-slate-800"
              >
                Change number
              </button>
            )}
          </div>
        </>
      )}

      {/* Invisible reCAPTCHA lives here (Firebase requires it on the web). */}
      <div id={containerId} />
    </div>
  );
}
