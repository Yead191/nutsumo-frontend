import Cookies from "js-cookie";
import { toast } from "sonner";
import { logoutUser } from "@/helpers/next-fetch/apiActions/authActions";
import { STAFF_ACCOUNT_MESSAGE } from "@/lib/auth-redirect";

/**
 * Nutsumo staff (ADMIN / SUPER_ADMIN) sign in on the separate staff dashboard,
 * not on the website: drop any session cookies and tell them where to go.
 */
export async function rejectStaffSession(): Promise<string> {
  for (const name of ["accessToken", "role", "identityStatus"]) {
    Cookies.remove(name, { path: "/" });
    Cookies.remove(name);
  }
  try {
    localStorage.removeItem("user");
  } catch {
    // storage unavailable
  }
  try {
    await logoutUser();
  } catch {
    // server cookies may already be gone
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-changed"));
  }
  toast.error(STAFF_ACCOUNT_MESSAGE, { duration: 8000 });
  return STAFF_ACCOUNT_MESSAGE;
}
