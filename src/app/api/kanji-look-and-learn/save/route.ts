import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "public", "kanji-kll");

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
  const saved = listSavedNumbers();
  return NextResponse.json({ count: saved.length, saved });
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Only available in local development" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as { num?: number; dataUrl?: string; writeManifest?: boolean };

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
      return NextResponse.json({ ok: true, count: saved.length });
    }

    const num = Number(body.num);
    const dataUrl = typeof body.dataUrl === "string" ? body.dataUrl : "";
    if (!Number.isInteger(num) || num < 1 || num > 512) {
      return NextResponse.json({ error: "Invalid Kanji number (1..512)" }, { status: 400 });
    }

    const prefix = "data:image/jpeg;base64,";
    if (!dataUrl.startsWith(prefix)) {
      return NextResponse.json({ error: "Expected JPEG base64 dataUrl" }, { status: 400 });
    }

    const buf = Buffer.from(dataUrl.slice(prefix.length), "base64");
    const targetPath = path.join(OUT_DIR, `${num}.jpg`);
    fs.writeFileSync(targetPath, buf);

    return NextResponse.json({
      ok: true,
      num,
      publicUrl: `/kanji-kll/${num}.jpg`,
      bytes: buf.length,
    });
  } catch {
    return NextResponse.json({ error: "Failed to save Kanji image" }, { status: 500 });
  }
}
