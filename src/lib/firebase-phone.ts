"use client";

import type { ConfirmationResult, RecaptchaVerifier } from "firebase/auth";

/**
 * Phone codes sent by Firebase Authentication. Firebase texts the code and
 * gives back an ID token, which the backend checks at /auth/verify-phone.
 * The web config is public by design (Firebase web apps ship it to every
 * browser), so Nutsumo's project is the default; NEXT_PUBLIC_FIREBASE_* can
 * point elsewhere. Phone codes go through Firebase only when the backend also
 * has FIREBASE_PROJECT_ID set; otherwise the server texts or emails a code.
 */
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyDAeCFUII2XXUZcaoSMg81FFJVfa3rr61o",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "nutsumootp.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "nutsumootp",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:534120064676:web:17215cb2c7565767862831",
};

export const firebasePhoneEnabled = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId,
);

/** Body field telling the backend this site verifies phones with Firebase. */
export function phoneVerifierBody(): { phoneVerifier?: "firebase" } {
  return firebasePhoneEnabled ? { phoneVerifier: "firebase" } : {};
}

async function getAuthInstance() {
  const [{ initializeApp, getApps, getApp }, { getAuth }] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]);
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getAuth(app);
}

let verifier: RecaptchaVerifier | null = null;

/** Clears the invisible reCAPTCHA so a new one can be made (after errors or unmount). */
export function resetPhoneVerifier() {
  try {
    verifier?.clear();
  } catch {
    // Already cleared.
  }
  verifier = null;
}

/**
 * Texts a code to `phone` (E.164, e.g. "+233241234567"). `containerId` is an
 * element on the page that holds the invisible reCAPTCHA.
 */
export async function sendPhoneCode(phone: string, containerId: string): Promise<ConfirmationResult> {
  const auth = await getAuthInstance();
  const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
  resetPhoneVerifier();
  verifier = new RecaptchaVerifier(auth, containerId, { size: "invisible" });
  try {
    return await signInWithPhoneNumber(auth, phone, verifier);
  } catch (error) {
    resetPhoneVerifier();
    throw error;
  }
}

/** Checks the code and returns the Firebase ID token for the backend. */
export async function confirmPhoneCode(confirmation: ConfirmationResult, code: string): Promise<string> {
  const credential = await confirmation.confirm(code);
  const idToken = await credential.user.getIdToken();
  // We only needed the proof; our own login is separate.
  const auth = await getAuthInstance();
  void auth.signOut().catch(() => {});
  return idToken;
}

/** Plain-language message for a Firebase phone auth error. */
export function phoneErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || "";
  switch (code) {
    case "auth/invalid-phone-number":
    case "auth/missing-phone-number":
      return "That phone number doesn't look right. Use the full number with the country code.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "Too many attempts. Please wait a while, or get the code by email instead.";
    case "auth/invalid-verification-code":
    case "auth/missing-verification-code":
      return "That code isn't right. Check the text message and try again.";
    case "auth/code-expired":
    case "auth/session-expired":
      return "This code has expired. Send a new one.";
    case "auth/captcha-check-failed":
    case "auth/invalid-app-credential":
      return "We couldn't confirm you're not a robot. Please try again.";
    case "auth/operation-not-allowed":
    case "auth/unauthorized-domain":
      return "Text message codes aren't available right now. Please get the code by email instead.";
    case "auth/network-request-failed":
      return "No connection. Check your internet and try again.";
    default:
      return "We couldn't send or check the code. Please try again, or get it by email.";
  }
}
