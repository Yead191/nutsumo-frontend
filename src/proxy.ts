import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const accessToken = request.cookies.get("accessToken")?.value;
  const role = request.cookies.get("role")?.value;

  // Nutsumo staff sign in on the separate staff dashboard, not the website:
  // end that session and explain on the login page.
  if (accessToken && (role === "ADMIN" || role === "SUPER_ADMIN")) {
    const res = NextResponse.redirect(new URL("/login?staff=1", request.url));
    res.cookies.delete("accessToken");
    res.cookies.delete("role");
    res.cookies.delete("identityStatus");
    return res;
  }

  // Protect Artisan / Agent Dashboard (/pro and /pro/*)
  if (pathname === "/pro" || pathname.startsWith("/pro/")) {
    if (!accessToken) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    // If user is logged in but role is explicitly not ARTISAN, redirect to user dashboard
    if (role && role !== "ARTISAN") {
      return NextResponse.redirect(new URL("/account", request.url));
    }
  }

  // Protect Client / User Dashboard (/account and /account/*)
  if (pathname === "/account" || pathname.startsWith("/account/")) {
    if (!accessToken) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    // Recurring-plan links are shared by both sides (notifications use the
    // customer path): send pros to the same plan in their dashboard.
    if (role === "ARTISAN" && pathname.startsWith("/account/recurring")) {
      const proUrl = new URL(pathname.replace(/^\/account\/recurring/, "/pro/recurring"), request.url);
      proUrl.search = search;
      return NextResponse.redirect(proUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/pro", "/pro/:path*", "/account", "/account/:path*"],
};
