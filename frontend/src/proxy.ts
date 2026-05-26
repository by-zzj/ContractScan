import { type NextRequest, NextResponse } from "next/server";

const ACCESS_TOKEN_COOKIE = "access_token";

/** Pages that do not require authentication. */
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/pricing",
  "/invite",
  "/auth",
];

/** Pages that logged-in users should be redirected away from. */
const AUTH_PAGES = ["/login", "/signup"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function isApiPath(pathname: string): boolean {
  return pathname.startsWith("/api");
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never block API routes or static assets — leave that to backend auth.
  if (isApiPath(pathname)) {
    return NextResponse.next();
  }

  const hasToken = request.cookies.has(ACCESS_TOKEN_COOKIE);

  // Redirect unauthenticated users away from protected pages.
  if (!hasToken && !isPublicPath(pathname) && !isAuthPage(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from login / signup.
  if (hasToken && isAuthPage(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
