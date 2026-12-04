import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { auth } from "@/lib/auth";
import {
  isValidJpegBuffer,
  jsonError,
  readJsonBodyWithLimit,
  verifySameOrigin,
} from "@/lib/apiSecurity";

const OUT_DIR = path.join(process.cwd(), "public", "kanji-kll");
const MAX_REQUEST_BYTES = 1.5 * 1024 * 1024; // 1.5 MB base64 payload ceiling
const MAX_DECODED_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB raw JPEG ceiling

function listSavedNumbers(): number[] {
  if (!fs.existsSync(OUT_DIR)) return [];
  return fs
    .readdirSync(OUT_DIR)
    .map((f) => {
      const m = /^(\d+)\.jpg$/i.exec(f);
      return m ? Number(m[1]) : null;
    })
    .filter((n): n is number => n !== null && n >= 1 && n <= 512)
    .sort((a, b) => a - b);
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Bạn cần đăng nhập để truy cập tài nguyên này.", 401);
  }

  const saved = listSavedNumbers();
  return NextResponse.json(
    { count: saved.length, saved },
    { headers: { "Cache-Control": "private, max-age=60" } }
  );
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return jsonError("Tính năng này chỉ khả dụng trong môi trường phát triển cục bộ.", 403);
  }

  if (!verifySameOrigin(req)) {
    return jsonError("Yêu cầu không hợp lệ (nguồn gốc không được phép).", 403);
  }

  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return jsonError("Chỉ tài khoản quản trị viên mới có quyền lưu tài nguyên này.", 403);
  }

  const parsed = await readJsonBodyWithLimit<{
    num?: number;
    dataUrl?: string;
    writeManifest?: boolean;
  }>(req, MAX_REQUEST_BYTES);

  if (!parsed.ok) {
    return jsonError(parsed.error, parsed.status);
  }

  try {
    const body = parsed.data;

    if (!fs.existsSync(OUT_DIR)) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
    }

    if (body.writeManifest) {
      const saved = listSavedNumbers();
      fs.writeFileSync(
        path.join(OUT_DIR, "manifest.json"),
        JSON.stringify({ updatedAt: new Date().toISOString(), count: saved.length, saved }),
        "utf8"
      );
      return NextResponse.json(
        { ok: true, count: saved.length },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const num = Number(body.num);
    const dataUrl = typeof body.dataUrl === "string" ? body.dataUrl : "";
    if (!Number.isInteger(num) || num < 1 || num > 512) {
      return jsonError("Số thứ tự Kanji không hợp lệ (1..512).", 400);
    }

    const prefix = "data:image/jpeg;base64,";
    if (!dataUrl.startsWith(prefix)) {
      return jsonError("Chỉ chấp nhận dữ liệu ảnh JPEG dạng base64.", 400);
    }

    const buf = Buffer.from(dataUrl.slice(prefix.length), "base64");
    if (buf.length > MAX_DECODED_IMAGE_BYTES || !isValidJpegBuffer(buf)) {
      return jsonError("Tệp ảnh JPEG không hợp lệ hoặc vượt quá dung lượng cho phép.", 400);
    }

    const targetPath = path.join(OUT_DIR, `${num}.jpg`);
    fs.writeFileSync(targetPath, buf);

    return NextResponse.json(
      {
        ok: true,
        num,
        publicUrl: `/kanji-kll/${num}.jpg`,
        bytes: buf.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return jsonError("Không thể lưu ảnh Kanji lúc này.", 500);
  }
}
