import crypto from "crypto";
import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { authConfig } from "@/lib/auth.config";
import { findUserByIdentifier } from "@/lib/userStore";
import {
  checkRateLimit,
  clearRateLimit,
  recordFailedAttempt,
} from "@/lib/authRateLimit";
import { getClientIp } from "@/lib/apiSecurity";

// Validate AUTH_SECRET strength at production runtime (skip during `next build` static analysis)
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  const secret = (process.env.AUTH_SECRET ?? "").trim();
  if (
    secret.length < 32 ||
    secret.includes("change-me") ||
    secret === "secret"
  ) {
    throw new Error(
      "AUTH_SECRET is missing or too weak for production (minimum 32 random characters required)."
    );
  }
}

// Dummy bcrypt hash used to equalize response timing when user does not exist
const DUMMY_BCRYPT_HASH =
  "$2a$12$KIXQ4vB3c8p1r5t9w2y6u.8M7n4b2v9c1x5z3a7s9d2f4g6h8j0k2";

const LOGIN_MAX_ATTEMPTS_PER_ACCOUNT = 5;
const LOGIN_MAX_ATTEMPTS_PER_IP = 20;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

class RateLimitSigninError extends CredentialsSignin {
  code = "rate_limited";
}

/**
 * Constant-time equality using SHA-256 digests so string length never leaks.
 */
function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

type AdminVerifyResult =
  | { status: "matched" }
  | { status: "wrong-password"; ranBcrypt: boolean }
  | { status: "not-admin" };

/**
 * Verifies administrator credentials strictly from server environment variables.
 * In production, requires ADMIN_PASSWORD_HASH (bcrypt) unless explicitly overridden.
 * Zero credentials are ever stored in source code.
 */
async function verifyAdminFromEnv(
  identifier: string,
  password: string
): Promise<AdminVerifyResult> {
  const adminUsername = (process.env.ADMIN_USERNAME ?? "").trim();
  const adminPasswordHash = (process.env.ADMIN_PASSWORD_HASH ?? "").trim();
  const allowPlainInProd = process.env.ALLOW_PLAINTEXT_ADMIN_PASSWORD === "true";
  const adminPasswordPlain =
    process.env.NODE_ENV === "production" && !allowPlainInProd
      ? ""
      : (process.env.ADMIN_PASSWORD ?? "");

  if (!adminUsername || (!adminPasswordHash && !adminPasswordPlain)) {
    return { status: "not-admin" };
  }

  const normalizedId = identifier.trim().toLowerCase();
  const isUsernameMatch =
    safeEqual(normalizedId, adminUsername.toLowerCase()) ||
    safeEqual(normalizedId, `${adminUsername.toLowerCase()}@dekiru.local`);

  if (!isUsernameMatch) {
    return { status: "not-admin" };
  }

  if (adminPasswordHash) {
    const ok = await bcrypt.compare(password, adminPasswordHash);
    return ok ? { status: "matched" } : { status: "wrong-password", ranBcrypt: true };
  }

  const ok = safeEqual(password, adminPasswordPlain);
  return ok ? { status: "matched" } : { status: "wrong-password", ranBcrypt: false };
}

export const isGoogleOAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_ID.trim().length > 0 &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_CLIENT_SECRET.trim().length > 0
);

const providers: NextAuthConfig["providers"] = [
  ...(isGoogleOAuthConfigured
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          authorization: {
            params: {
              prompt: "select_account",
            },
          },
        }),
      ]
    : []),
  Credentials({
    name: "Tài khoản & Mật khẩu",
    credentials: {
      identifier: { label: "Tên đăng nhập hoặc Email", type: "text" },
      password: { label: "Mật khẩu", type: "password" },
    },
    async authorize(credentials, req) {
      const identifier = String(credentials?.identifier ?? "").trim();
      const password = String(credentials?.password ?? "");

      if (
        !identifier ||
        !password ||
        identifier.length > 120 ||
        Buffer.byteLength(password, "utf8") > 72
      ) {
        return null;
      }

      const clientIp = req instanceof Request ? getClientIp(req) : "local";
      const ipRateKey = `login-ip:${clientIp}`;
      const accountRateKey = `login-acct:${identifier.toLowerCase()}`;

      const ipRate = checkRateLimit(
        ipRateKey,
        LOGIN_MAX_ATTEMPTS_PER_IP,
        LOGIN_WINDOW_MS
      );
      if (!ipRate.allowed) {
        throw new RateLimitSigninError();
      }

      const acctRate = checkRateLimit(
        accountRateKey,
        LOGIN_MAX_ATTEMPTS_PER_ACCOUNT,
        LOGIN_WINDOW_MS
      );
      if (!acctRate.allowed) {
        throw new RateLimitSigninError();
      }

      // 1. Check server-env Administrator credentials (hidden completely from code)
      const adminCheck = await verifyAdminFromEnv(identifier, password);
      if (adminCheck.status === "matched") {
        clearRateLimit(accountRateKey);
        const adminUsername = (process.env.ADMIN_USERNAME ?? "admin").trim();
        return {
          id: "admin-root",
          name: "Quản trị viên",
          email: `${adminUsername}@dekiru.local`,
          username: adminUsername,
          role: "admin" as const,
          image: null,
        };
      }

      // If identifier matched admin username with wrong password, equalize timing (exact 1 bcrypt)
      if (adminCheck.status === "wrong-password") {
        if (!adminCheck.ranBcrypt) {
          await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
        }
        recordFailedAttempt(accountRateKey, LOGIN_WINDOW_MS);
        recordFailedAttempt(ipRateKey, LOGIN_WINDOW_MS);
        return null;
      }

      // 2. Check registered user in PostgreSQL (Prisma) or local hashed store
      const user = await findUserByIdentifier(identifier);
      if (!user || !user.passwordHash) {
        // Constant-time mitigation against user enumeration
        await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
        recordFailedAttempt(accountRateKey, LOGIN_WINDOW_MS);
        recordFailedAttempt(ipRateKey, LOGIN_WINDOW_MS);
        return null;
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        recordFailedAttempt(accountRateKey, LOGIN_WINDOW_MS);
        recordFailedAttempt(ipRateKey, LOGIN_WINDOW_MS);
        return null;
      }

      clearRateLimit(accountRateKey);
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        image: user.image ?? null,
      };
    },
  }),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: isDatabaseConfigured ? PrismaAdapter(prisma) : undefined,
  providers,
});
