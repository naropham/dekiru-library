import fs from "fs";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import type { UserRole } from "@/types/next-auth";

export interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  image?: string | null;
  createdAt: string;
}

const LOCAL_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_USERS_FILE = path.join(LOCAL_DIR, "users.json");

const UNIFORM_CONFLICT_ERROR =
  "Email hoặc tên đăng nhập này đã được sử dụng. Vui lòng chọn thông tin khác hoặc đăng nhập.";

// Sequential in-process write mutex to prevent race conditions on .local-data/users.json
let localWriteChain: Promise<void> = Promise.resolve();

function withLocalStoreLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const result = localWriteChain.then(fn, fn);
  localWriteChain = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function readLocalUsers(): StoredUserRecord[] {
  try {
    if (!fs.existsSync(LOCAL_USERS_FILE)) return [];
    const raw = fs.readFileSync(LOCAL_USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: StoredUserRecord[]): void {
  if (!fs.existsSync(LOCAL_DIR)) {
    fs.mkdirSync(LOCAL_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = `${LOCAL_USERS_FILE}.${process.pid}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), {
    encoding: "utf-8",
    mode: 0o600,
  });
  fs.renameSync(tmpFile, LOCAL_USERS_FILE);
}

/**
 * Finds a registered user by email OR username (case-insensitive).
 * Uses PostgreSQL via Prisma exclusively when DATABASE_URL is configured;
 * otherwise uses the gitignored local bcrypt store.
 */
export async function findUserByIdentifier(identifier: string): Promise<StoredUserRecord | null> {
  const norm = identifier.trim().toLowerCase();
  if (!norm) return null;

  if (isDatabaseConfigured) {
    try {
      const user = await prisma.user.findUnique({ where: { email: norm } });
      if (user && user.passwordHash && user.email) {
        return {
          id: user.id,
          name: user.name ?? user.email.split("@")[0],
          email: user.email,
          username: user.email.split("@")[0],
          passwordHash: user.passwordHash,
          role: "user",
          image: user.image,
          createdAt: user.createdAt.toISOString(),
        };
      }
      return null;
    } catch (err) {
      console.error("Prisma lookup error:", err);
      return null;
    }
  }

  const localUsers = readLocalUsers();
  return (
    localUsers.find(
      (u) => u.email.toLowerCase() === norm || u.username.toLowerCase() === norm
    ) ?? null
  );
}

export async function createRegisteredUser(params: {
  name: string;
  username: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: Omit<StoredUserRecord, "passwordHash"> }
  | { ok: false; status: number; error: string }
> {
  const name = params.name.trim();
  const username = params.username.trim().toLowerCase();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  // Prevent registering the reserved admin username or synthetic admin email (read strictly from env)
  const envAdminUser = (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase();
  const envAdminSyntheticEmail = envAdminUser ? `${envAdminUser}@dekiru.local` : "";
  if (
    envAdminUser &&
    (username === envAdminUser ||
      email === envAdminUser ||
      email === envAdminSyntheticEmail)
  ) {
    return {
      ok: false,
      status: 409,
      error: UNIFORM_CONFLICT_ERROR,
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (isDatabaseConfigured) {
    try {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return {
          ok: false,
          status: 409,
          error: UNIFORM_CONFLICT_ERROR,
        };
      }

      const created = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          xp: 50,
          streak: 1,
          lastStudyDate: new Date(),
        },
        select: { id: true, name: true, email: true, image: true, createdAt: true },
      });

      return {
        ok: true,
        user: {
          id: created.id,
          name: created.name ?? name,
          email: created.email ?? email,
          username,
          role: "user",
          image: created.image,
          createdAt: created.createdAt.toISOString(),
        },
      };
    } catch (err) {
      console.error("Prisma create user error:", err);
      return {
        ok: false,
        status: 500,
        error: "Không thể kết nối cơ sở dữ liệu khi đăng ký.",
      };
    }
  }

  // Local secure hashed store (gitignored .local-data/users.json) protected by write mutex
  return withLocalStoreLock(() => {
    const localUsers = readLocalUsers();
    if (
      localUsers.some(
        (u) =>
          u.email.toLowerCase() === email || u.username.toLowerCase() === username
      )
    ) {
      return {
        ok: false as const,
        status: 409,
        error: UNIFORM_CONFLICT_ERROR,
      };
    }

    const newUser: StoredUserRecord = {
      id: `usr_${crypto.randomBytes(12).toString("hex")}`,
      name,
      username,
      email,
      passwordHash,
      role: "user",
      image: null,
      createdAt: new Date().toISOString(),
    };

    localUsers.push(newUser);
    writeLocalUsers(localUsers);

    const { passwordHash: _omitted, ...safeUser } = newUser;
    void _omitted;
    return { ok: true as const, user: safeUser };
  });
}
