"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Mail } from "lucide-react";
import { FirebasePhoneVerify } from "@/components/auth/FirebasePhoneVerify";
import { firebasePhoneEnabled } from "@/lib/firebase-phone";

/** Only our own app may receive the Firebase token. */
const APP_RETURN = /^nutsumo:\/\/[\w\-/]*$/;

function withQuery(base: string, params: Record<string, string>) {
  return base + (base.includes("?") ? "&" : "?") + new URLSearchParams(params).toString();
}

/**
 * The app opens /verify-phone?phone=+233…&purpose=verify|reset&return=nutsumo://verify-phone
 * in an in-app browser. We text the code with Firebase here and send the ID
 * token back to the app, which gives it to /auth/verify-phone.
 */
export function AppPhoneVerify() {
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") || "";
  const purpose = searchParams.get("purpose") === "reset" ? "reset" : "verify";
  const returnParam = searchParams.get("return") || "";
  const returnTo = APP_RETURN.test(returnParam) ? returnParam : "";
  const [done, setDone] = React.useState(false);

  const back = (params: Record<string, string>) => {
    if (!returnTo) return;
    window.location.href = withQuery(returnTo, params);
  };

  if (!returnTo) {
    return (
      <Shell title="Open this from the app">
        <p className="text-sm text-slate-500">
          This page is used by the Nutsumo app to confirm your phone number. Please start again from the app.
        </p>
      </Shell>
    );
  }

  if (!firebasePhoneEnabled) {
    return (
      <Shell title="Text messages unavailable">
        <p className="mb-5 text-sm text-slate-500">
          We can&apos;t send text message codes right now. Go back to the app and get your code by email instead.
        </p>
        <BackButton onClick={() => back({ error: "unavailable" })} label="Back to the app" />
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title="Phone confirmed">
        <p className="text-sm text-slate-500">Taking you back to the Nutsumo app…</p>
      </Shell>
    );
  }

  return (
    <Shell title="Verify your phone">
      <p className="mb-5 text-sm text-slate-500">
        {purpose === "reset"
          ? "Confirm your phone number to reset your password."
          : "Confirm your phone number to finish setting up your account."}
      </p>
      <FirebasePhoneVerify
        phone={phone}
        editablePhone={!phone}
        submitLabel="Verify & return to the app"
        onVerified={async (idToken, verifiedPhone) => {
          setDone(true);
          back({ idToken, phone: verifiedPhone });
        }}
      />
      <div className="mt-6 text-center">
        <p className="text-xs text-slate-500">Can&apos;t get a text message?</p>
        <button
          type="button"
          onClick={() => back({ fallback: "email" })}
          className="mt-2 inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition-colors hover:border-[#FE375D] hover:text-[#FE375D]"
        >
          <Mail className="h-3.5 w-3.5" />
          Get a code by email instead
        </button>
        <button
          type="button"
          onClick={() => back({ cancelled: "1" })}
          className="mt-4 block w-full cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          ← Back to the app
        </button>
      </div>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <p className="mb-2 text-sm font-bold tracking-tight text-slate-900">Nutsumo</p>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#FE375D]">PHONE VERIFICATION</span>
      <h1 className="mb-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-[#FE375D] text-sm font-bold text-white hover:bg-[#e0284e]"
    >
      {label}
    </button>
  );
}
