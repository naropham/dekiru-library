import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { sanitizeCallbackUrl } from "@/lib/safeRedirect";

// Public APIs required for login/register, floral background, and alphabet/stroke previews
function isPublicApiPath(pathname: string): boolean {
  return (
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/register" ||
    pathname === "/api/floral-bg" ||
    pathname.startsWith("/api/kanji-strokes/")
  );
}

// Public pages accessible freely by guests without needing any JWT decryption overhead
function isAlwaysPublicPage(pathname: string): boolean {
  return pathname === "/" || pathname === "/alphabet" || pathname.startsWith("/alphabet/");
}

const IS_HTTPS_PROD =
  process.env.NODE_ENV === "production" &&
  (Boolean(process.env.VERCEL) || (process.env.AUTH_URL ?? "").startsWith("https://"));

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(self), geolocation=(), payment=(), usb=()"
  );
  if (IS_HTTPS_PROD) {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }
  return res;
}

const SESSION_COOKIE_NAME = IS_HTTPS_PROD
  ? "__Secure-dekiru.session-token"
  : "dekiru.session-token";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Fast-path public APIs & always-public pages (0ms — skips JWE token decryption completely)
  if (
    (pathname.startsWith("/api/") && isPublicApiPath(pathname)) ||
    isAlwaysPublicPage(pathname)
  ) {
    return applySecurityHeaders(NextResponse.next());
  }

  // Skip crypto JWE decryption completely if no session cookie is present
  let isLoggedIn = false;
  if (req.cookies.has(SESSION_COOKIE_NAME)) {
    try {
      const token = await getToken({
        req,
        secret: process.env.AUTH_SECRET,
        cookieName: SESSION_COOKIE_NAME,
      });
      isLoggedIn = Boolean(token?.id || token?.sub || token?.email);
    } catch {
      isLoggedIn = false;
    }
  }

  // 1. Protected API routes
  if (pathname.startsWith("/api/")) {
    if (!isLoggedIn) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "Bạn cần đăng nhập để sử dụng tính năng này." },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        )
      );
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // 2. Visiting /login
  if (pathname === "/login") {
    if (isLoggedIn) {
      const safeCb = sanitizeCallbackUrl(req.nextUrl.searchParams.get("callbackUrl"), "/books");
      return applySecurityHeaders(NextResponse.redirect(new URL(safeCb, req.url)));
    }
    return applySecurityHeaders(NextResponse.next());
  }

  // 3. All other feature pages (/books, /conjugation, /pdf-exam, /dashboard...) require login
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
    const safeReturn = sanitizeCallbackUrl(`${pathname}${search}`, "/books");
    loginUrl.searchParams.set("callbackUrl", safeReturn);
    loginUrl.searchParams.set("reason", "auth_required");
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|ogg|woff2?|ttf)$).*)",
  ],
};
