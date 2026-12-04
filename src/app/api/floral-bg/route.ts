import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

let cachedBg: { buffer: Buffer; contentType: string } | null = null;

export async function GET() {
  if (cachedBg) {
    return new NextResponse(new Uint8Array(cachedBg.buffer), {
      status: 200,
      headers: {
        "Content-Type": cachedBg.contentType,
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const candidates = [
    path.join(process.cwd(), "public", "images", "sakura-fuji-bg.jpg"),
    path.join(process.cwd(), "public", "images", "floral-bg.jpg"),
  ];

  for (const filePath of candidates) {
    try {
      const buffer = await fs.readFile(filePath);
      const contentType = filePath.toLowerCase().endsWith(".png")
        ? "image/png"
        : "image/jpeg";
      cachedBg = { buffer, contentType };
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      // try next candidate
    }
  }

  return NextResponse.redirect(
    "https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=1920&auto=format&fit=crop"
  );
}
