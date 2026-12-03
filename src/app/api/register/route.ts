import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured) {
      return NextResponse.json(
        {
          error:
            "Chưa cấu hình DATABASE_URL trong file .env. Bạn có thể dùng ngay Chế độ Học Nhanh (Khách) hoặc kết nối PostgreSQL Supabase/Neon.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên, email hợp lệ và mật khẩu ít nhất 6 ký tự." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email này đã được đăng ký. Hãy đăng nhập nhé!" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        xp: 50,
        streak: 1,
        lastStudyDate: new Date(),
      },
      select: { id: true, name: true, email: true, xp: true, streak: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Có lỗi xảy ra khi đăng ký tài khoản." },
      { status: 500 }
    );
  }
}
