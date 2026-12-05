import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/types/next-auth";

const isHttpsProd =
  process.env.NODE_ENV === "production" &&
  (Boolean(process.env.VERCEL) || (process.env.AUTH_URL ?? "").startsWith("https://"));

const trustHostEnabled =
  process.env.NODE_ENV !== "production" ||
  process.env.AUTH_TRUST_HOST === "true" ||
  Boolean(process.env.VERCEL);

/**
 * Edge-compatible Auth.js v5 configuration (no Node fs / prisma / bcrypt imports).
 * Shared between src/middleware.ts (Edge) and src/lib/auth.ts (Node.js).
 */
export const authConfig = {
  trustHost: trustHostEnabled,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    updateAge: 24 * 60 * 60, // refresh token daily
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  cookies: {
    sessionToken: {
      name: isHttpsProd
        ? "__Secure-dekiru.session-token"
        : "dekiru.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttpsProd,
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.role = (user.role ?? "user") as UserRole;
        token.username = user.username ?? null;
      }
      if (account?.provider === "google" && !token.role) {
        token.role = "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.id) session.user.id = String(token.id);
        session.user.role = ((token.role as UserRole) ?? "user") as UserRole;
        session.user.username = (token.username as string | null) ?? null;
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET,
} satisfies NextAuthConfig;
