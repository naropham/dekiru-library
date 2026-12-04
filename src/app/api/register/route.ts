import { NextResponse } from "next/server";
import { createRegisteredUser } from "@/lib/userStore";
import { checkRateLimit, recordFailedAttempt } from "@/lib/authRateLimit";
import {
  getClientIp,
  jsonError,
  readJsonBodyWithLimit,
  sanitizeTextInput,
  verifySameOrigin,
} from "@/lib/apiSecurity";

const REGISTER_MAX_ATTEMPTS = 8;
const REGISTER_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const REGISTER_MAX_BODY_BYTES = 8 * 1024; // 8 KB

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,32}$/;

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Mật khẩu phải có ít nhất 8 ký tự.";
  }
  // bcryptjs processes up to 72 UTF-8 bytes; enforce explicitly to prevent silent truncation
  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Mật khẩu không được vượt quá 72 byte (tối đa khoảng 72 ký tự ASCII).";
  }
  if (!/[A-Z]/.test(password)) {
    return "Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa (A–Z).";
  }
  if (!/[a-z]/.test(password)) {
    return "Mật khẩu phải chứa ít nhất 1 chữ cái viết thường (a–z).";
  }
  if (!/[0-9]/.test(password)) {
    return "Mật khẩu phải chứa ít nhất 1 chữ số (0–9).";
  }
  return null;
}

export async function POST(req: Request) {
  try {
    if (!verifySameOrigin(req)) {
      return jsonError("Yêu cầu không hợp lệ (nguồn gốc không được phép).", 403);
    }

    const ip = getClientIp(req);
    const rateKey = `register:${ip}`;

    const rate = checkRateLimit(rateKey, REGISTER_MAX_ATTEMPTS, REGISTER_WINDOW_MS);
    if (!rate.allowed) {
      return jsonError(
        `Bạn đã gửi quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ${rate.retryAfterMinutes} phút.`,
        429
      );
    }

    const parsed = await readJsonBodyWithLimit<Record<string, unknown>>(
      req,
      REGISTER_MAX_BODY_BYTES
    );
    if (!parsed.ok) {
      return jsonError(parsed.error, parsed.status);
    }

    const body = parsed.data;
    const name = sanitizeTextInput(body.name, 60);
    const email = sanitizeTextInput(body.email, 120).toLowerCase();
    const rawUsername = sanitizeTextInput(body.username, 32);
    const username = rawUsername || email.split("@")[0] || "";
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 2 || name.length > 60) {
      return jsonError("Tên hiển thị phải từ 2 đến 60 ký tự.", 400);
    }

    if (!USERNAME_REGEX.test(username)) {
      return jsonError(
        "Tên đăng nhập phải từ 3–32 ký tự và chỉ gồm chữ cái, số, dấu gạch dưới (_), dấu chấm (.) hoặc gạch ngang (-).",
        400
      );
    }

    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      return jsonError("Vui lòng nhập địa chỉ email hợp lệ.", 400);
    }

    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      return jsonError(pwErr, 400);
    }

    recordFailedAttempt(rateKey, REGISTER_WINDOW_MS);

    const result = await createRegisteredUser({
      name,
      username,
      email,
      password,
    });

    if (!result.ok) {
      return jsonError(result.error, result.status);
    }

    return NextResponse.json(
      { user: result.user },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch (err) {
    console.error("Register error:", err);
    return jsonError("Có lỗi xảy ra khi đăng ký tài khoản. Vui lòng thử lại.", 500);
  }
}
