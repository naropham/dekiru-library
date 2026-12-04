import { DefaultSession } from "next-auth";

export type UserRole = "admin" | "user";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      username?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: UserRole;
    username?: string | null;
  }
}
