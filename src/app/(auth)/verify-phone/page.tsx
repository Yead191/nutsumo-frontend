import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { AppPhoneVerify } from "@/components/auth/AppPhoneVerify";

export const metadata: Metadata = {
  title: "Verify your phone | Nutsumo",
  robots: { index: false, follow: false },
};

/** Opened by the Nutsumo app to verify a phone number with Firebase. */
export default function VerifyPhonePage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <AppPhoneVerify />
    </Suspense>
  );
}
