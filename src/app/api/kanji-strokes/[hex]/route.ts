import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export interface KanjiVgStroke {
  index: number;
  d: string;
  numX?: number;
  numY?: number;
}

export interface KanjiVgData {
  hex: string;
  char: string;
  strokeCount: number;
  strokes: KanjiVgStroke[];
}

const memoryCache = new Map<string, KanjiVgData>();

function parseKanjiVgSvg(svg: string, hex: string): KanjiVgData | null {
  const pathRe = /<path\b([^>]*?)\/?>/gi;
  const strokePaths: { index: number; d: string }[] = [];

  let m: RegExpExecArray | null;
  while ((m = pathRe.exec(svg)) !== null) {
    const attrs = m[1];
    const idMatch = /\bid=["'][^"']*-s(\d+)["']/i.exec(attrs);
    const dMatch = /\bd=["']([^"']+)["']/i.exec(attrs);
    if (idMatch && dMatch) {
      strokePaths.push({
        index: Number(idMatch[1]),
        d: dMatch[1].trim(),
      });
    }
  }

  if (strokePaths.length === 0) return null;
  strokePaths.sort((a, b) => a.index - b.index);

  // Extract stroke number label positions from <text transform="matrix(1 0 0 1 X Y)">N</text>
  const numberPositions = new Map<number, { x: number; y: number }>();
  const textRe =
    /<text\b[^>]*transform=["']matrix\(\s*[\d.-]+\s+[\d.-]+\s+[\d.-]+\s+[\d.-]+\s+([\d.-]+)\s+([\d.-]+)\s*\)["'][^>]*>\s*(\d+)\s*<\/text>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = textRe.exec(svg)) !== null) {
    const x = Number(tm[1]);
    const y = Number(tm[2]);
    const num = Number(tm[3]);
    if (!Number.isNaN(x) && !Number.isNaN(y) && num > 0) {
      numberPositions.set(num, { x, y });
    }
  }

  const strokes: KanjiVgStroke[] = strokePaths.map((sp) => {
    const pos = numberPositions.get(sp.index);
    return {
      index: sp.index,
      d: sp.d,
      numX: pos?.x,
      numY: pos?.y,
    };
  });

  const codePoint = parseInt(hex, 16);
  const char = Number.isNaN(codePoint) ? "" : String.fromCodePoint(codePoint);

  return {
    hex,
    char,
    strokeCount: strokes.length,
    strokes,
  };
}

async function fetchSvgFromRemote(hex: string): Promise<string | null> {
  const urls = [
    `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`,
    `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`,
  ];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "Dekiru3D-KanjiGuide/1.0" },
        next: { revalidate: 86400 * 30 },
      });
      clearTimeout(timer);
      if (res.ok) {
        const text = await res.text();
        if (text.includes("<path")) return text;
      }
    } catch {
      // try next mirror
    }
  }

  return null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ hex: string }> }
) {
  const { hex: rawHex } = await context.params;
  const cleanHex = rawHex.toLowerCase().replace(/[^0-9a-f]/g, "").padStart(5, "0");

  if (!cleanHex || cleanHex.length > 6) {
    return NextResponse.json({ error: "Invalid codepoint" }, { status: 400 });
  }

  const cachedMem = memoryCache.get(cleanHex);
  if (cachedMem) {
    return NextResponse.json(cachedMem, {
      headers: { "Cache-Control": "public, max-age=2592000, immutable" },
    });
  }

  const cacheDir = path.join(process.cwd(), "public", "kanji-vg");
  const localSvgPath = path.join(cacheDir, `${cleanHex}.svg`);

  let svgText: string | null = null;
  try {
    if (fs.existsSync(localSvgPath)) {
      svgText = fs.readFileSync(localSvgPath, "utf8");
    }
  } catch {
    // ignore read error
  }

  if (!svgText) {
    svgText = await fetchSvgFromRemote(cleanHex);
    if (svgText && process.env.NODE_ENV === "development") {
      try {
        if (!fs.existsSync(cacheDir)) {
          fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(localSvgPath, svgText, "utf8");
      } catch {
        // non-fatal if disk write fails
      }
    }
  }

  if (!svgText) {
    return NextResponse.json({ error: "Stroke data not found" }, { status: 404 });
  }

  const parsed = parseKanjiVgSvg(svgText, cleanHex);
  if (!parsed) {
    return NextResponse.json({ error: "Failed to parse stroke data" }, { status: 500 });
  }

  memoryCache.set(cleanHex, parsed);
  return NextResponse.json(parsed, {
    headers: { "Cache-Control": "public, max-age=2592000, immutable" },
  });
}
