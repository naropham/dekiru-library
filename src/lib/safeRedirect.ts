/**
 * Edge-safe and Client-safe redirect sanitizer.
 * Prevents Open Redirect attacks including WHATWG backslash normalization (e.g. `/\evil.com`),
 * protocol-relative URLs (`//evil.com`), control-character smuggling, and redirect loops.
 */
export function sanitizeCallbackUrl(
  rawUrl: string | null | undefined,
  fallback = "/books"
): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;

  const trimmed = rawUrl.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 512 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const sentinel = "https://dekiru.internal";
    const parsed = new URL(trimmed, sentinel);
    if (parsed.origin !== sentinel) {
      return fallback;
    }

    const cleanPath = parsed.pathname;
    if (
      !cleanPath.startsWith("/") ||
      cleanPath.startsWith("//") ||
      cleanPath === "/login" ||
      cleanPath.startsWith("/api/")
    ) {
      return fallback;
    }

    return `${cleanPath}${parsed.search}`;
  } catch {
    return fallback;
  }
}
