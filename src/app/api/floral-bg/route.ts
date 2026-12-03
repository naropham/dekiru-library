import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const GENERATED_LOCAL_PATH =
  "C:\\Users\\Admin\\.gemini\\antigravity\\brain\\550ce475-55e3-44d2-aa30-f3df70b15531\\sakura_fuji_wallpaper_1796304443665.jpg";

export async function GET() {
  const candidates = [
    path.join(process.cwd(), "public", "images", "sakura-fuji-bg.jpg"),
    path.join(process.cwd(), "public", "images", "floral-bg.jpg"),
    GENERATED_LOCAL_PATH,
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      const isPng = filePath.toLowerCase().endsWith(".png");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": isPng ? "image/png" : "image/jpeg",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
  }

  return NextResponse.redirect(
    "https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=1920&auto=format&fit=crop"
  );
}
