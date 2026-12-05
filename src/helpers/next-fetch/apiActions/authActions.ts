"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { nextFetch, FetchResponse } from "../core/NextFetch";
import { revalidateTags } from "../core/revalidateTags";

export interface GoogleLoginResponseData {
  createToken: string;
  role?: string;
  user?: any;
}

/**
 * Sends Google ID token to the backend to authenticate or register the user.
 * Endpoint: POST /auth/google-login
 */
export async function loginWithGoogle(
  idToken: string,
  referralCode?: string,
  deviceId?: string,
): Promise<FetchResponse<GoogleLoginResponseData>> {
  return nextFetch<GoogleLoginResponseData>("/auth/google-login", {
    method: "POST",
    // referralCode only matters when this creates a new account.
    body: {
      idToken,
      ...(referralCode ? { referralCode } : {}),
      ...(deviceId ? { deviceId } : {}),
    },
  });
}

/**
 * Clears authentication cookies on the server and revalidates layout and user profile tags.
 */
export async function logoutUser(): Promise<{ success: boolean }> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("accessToken");
    cookieStore.delete("role");
  } catch {
    // Ignore if called in read-only phase
  }

  try {
    revalidateTags(["user-profile"]);
    revalidatePath("/", "layout");
  } catch {
    // Ignore in case of environment limitation
  }

  return { success: true };
}

/** Submit Artisan National ID (Front, Back) and Live Selfie */
export async function submitArtisanIdentity(formData: FormData) {
  return nextFetch("/auth/verify-identity", {
    method: "POST",
    body: formData,
  });
}

/** Get Artisan Identity Verification Status */
export async function getIdentityStatus(email?: string) {
  const query = email ? `?email=${encodeURIComponent(email)}` : "";
  return nextFetch(`/auth/identity-status${query}`, {
    method: "GET",
  });
}

export interface ISwitchRoleResult {
  accessToken: string;
  role: "USER" | "ARTISAN";
  identityStatus?: string;
  needsVerification: boolean;
  /** Open bookings the user still has in the role they are leaving. */
  activeBookingsInOtherRole: number;
}

/**
 * POST /user/switch-role: switch between customer (USER) and professional
 * (ARTISAN) on the same account. Data in both roles is kept. On success the
 * new access token and role cookies are stored and cached pages refreshed.
 */
export async function switchRoleAction(
  role: "USER" | "ARTISAN",
): Promise<FetchResponse<ISwitchRoleResult>> {
  const res = await nextFetch<ISwitchRoleResult>("/user/switch-role", {
    method: "POST",
    body: { role },
  });

  if (res.success && res.data?.accessToken) {
    const cookieStore = await cookies();
    const options = { path: "/", maxAge: 60 * 60 * 24 * 7, sameSite: "lax" as const };
    cookieStore.set("accessToken", res.data.accessToken, options);
    cookieStore.set("role", res.data.role, options);
    if (res.data.identityStatus) cookieStore.set("identityStatus", res.data.identityStatus, options);
    revalidateTags(["user-profile"]);
    revalidatePath("/", "layout");
  }

  return res;
}
