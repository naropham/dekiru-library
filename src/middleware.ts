import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { sanitizeCallbackUrl } from "@/lib/safeRedirect";

// Public pages accessible without authentication (first-time visitors can use Alphabet freely)
const PUBLIC_PAGE_PATHS = new Set(["/", "/alphabet", "/login"]);

// Public APIs required for login/register, floral background, and alphabet/stroke previews
function isPublicApiPath(pathname: string): boolean {
  return (
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/register" ||
    pathname === "/api/floral-bg" ||
    pathname.startsWith("/api/kanji-strokes/")
  );
}

function isPublicPagePath(pathname: string): boolean {
  if (PUBLIC_PAGE_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/alphabet/")) return true;
  return false;
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
  if (process.env.NODE_ENV === "production") {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }
  return res;
}

const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Secure-dekiru.session-token"
    : "dekiru.session-token";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Fast-path public APIs without token decryption overhead
  if (pathname.startsWith("/api/") && isPublicApiPath(pathname)) {
    return applySecurityHeaders(NextResponse.next());
  }

  let isLoggedIn = false;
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

  // 2. Already signed in & visiting /login -> redirect safely (blocks open redirects & /\evil.com)
  if (pathname === "/login" && isLoggedIn) {
    const safeCb = sanitizeCallbackUrl(req.nextUrl.searchParams.get("callbackUrl"), "/books");
    return applySecurityHeaders(NextResponse.redirect(new URL(safeCb, req.url)));
  }

  // 3. Public pages allowed for guests (Home + Alphabet + Login)
  if (isPublicPagePath(pathname)) {
    return applySecurityHeaders(NextResponse.next());
  }

  // 4. All other feature pages (/books, /conjugation, /pdf-exam, /dashboard...) require login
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
