const isProd = process.env.NODE_ENV === "production";
// Only enforce HTTPS-only headers (HSTS & upgrade-insecure-requests) on real HTTPS deployments
// (Vercel or AUTH_URL="https://..."), never when running `npm start` locally on http://localhost:3000
const isHttpsProd =
  isProd &&
  (Boolean(process.env.VERCEL) || (process.env.AUTH_URL ?? "").startsWith("https://"));

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  isProd
    ? "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://images.unsplash.com",
  "font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com",
  isProd
    ? "connect-src 'self' data: blob: https://cdn.jsdelivr.net https://accounts.google.com"
    : "connect-src 'self' ws: wss: data: blob: https://cdn.jsdelivr.net https://accounts.google.com",
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  ...(isHttpsProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ...(isHttpsProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  transpilePackages: ["three"],
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
