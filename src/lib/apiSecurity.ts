import { NextResponse } from "next/server";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Extracts a sanitized client IP for rate limiting.
 * Prefers single-value platform headers set by trusted proxies (Cloudflare / Vercel / Nginx).
 */
export function getClientIp(req: Request): string {
  const candidates = [
    req.headers.get("cf-connecting-ip"),
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0],
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",")[0],
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const cleaned = raw.trim().slice(0, 64);
    // Allow standard IPv4 / IPv6 / IPv4-mapped characters only
    if (/^[0-9a-fA-F:.]+$/.test(cleaned)) {
      return cleaned;
    }
  }

  return "local";
}

/**
 * Verifies same-origin for mutating requests (POST / PUT / PATCH / DELETE)
 * as defense-in-depth against CSRF alongside SameSite=Lax cookies.
 */
export function verifySameOrigin(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return false;
  }

  const origin = req.headers.get("origin");
  if (!origin) {
    // Non-browser or same-origin calls without Origin are permitted only if Sec-Fetch-Site wasn't cross-site
    return true;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  const allowedHosts = new Set<string>();
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    allowedHosts.add(host.split(",")[0].trim().toLowerCase());
  }

  const authUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  if (authUrl) {
    try {
      allowedHosts.add(new URL(authUrl).host.toLowerCase());
    } catch {
      // ignore invalid env URL
    }
  }

  if (allowedHosts.size === 0) return false;
  return allowedHosts.has(parsedOrigin.host.toLowerCase());
}

function stripDangerousKeys(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(val, depth + 1);
  }
  return clean;
}

/**
 * Reads and parses a JSON request body with a strict byte cap (prevents JSON/memory bombs)
 * and strips prototype-pollution keys.
 */
export async function readJsonBodyWithLimit<T extends Record<string, unknown>>(
  req: Request,
  maxBytes: number
): Promise<
  { ok: true; data: T } | { ok: false; status: number; error: string }
> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Dữ liệu gửi lên vượt quá dung lượng cho phép.",
      };
    }
  }

  try {
    const reader = req.body?.getReader();
    if (!reader) {
      return { ok: false, status: 400, error: "Thiếu nội dung yêu cầu." };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          try {
            await reader.cancel();
          } catch {
            // ignore cancel errors
          }
          return {
            ok: false,
            status: 413,
            error: "Dữ liệu gửi lên vượt quá dung lượng cho phép.",
          };
        }
        chunks.push(value);
      }
    }

    const combined = Buffer.concat(chunks);
    const parsed: unknown = JSON.parse(combined.toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: "Định dạng dữ liệu JSON không hợp lệ." };
    }

    return { ok: true, data: stripDangerousKeys(parsed) as T };
  } catch {
    return { ok: false, status: 400, error: "Không thể đọc dữ liệu JSON gửi lên." };
  }
}

/**
 * Strips NUL bytes and ASCII control characters from user text inputs.
 */
export function sanitizeTextInput(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Verifies raw JPEG file magic bytes (FF D8 FF).
 */
export function isValidJpegBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 4 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff
  );
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}
