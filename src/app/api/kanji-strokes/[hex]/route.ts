import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { consumeRateLimit } from "@/lib/authRateLimit";
import { getClientIp, jsonError } from "@/lib/apiSecurity";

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

// Pinned immutable KanjiVG release tag (never pull mutable @master)
const KANJIVG_TAG = "r20260714";
const MAX_MEMORY_CACHE_SIZE = 500;
const MAX_REMOTE_SVG_BYTES = 256 * 1024; // 256 KB ceiling
const RATE_LIMIT_MAX = 120; // 120 lookups / minute / IP
const RATE_LIMIT_WINDOW_MS = 60_000;

const memoryCache = new Map<string, KanjiVgData>();

function setBoundedMemoryCache(key: string, value: KanjiVgData): void {
  if (memoryCache.size >= MAX_MEMORY_CACHE_SIZE) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, value);
}

function parseKanjiVgSvg(svg: string, hex: string, codePoint: number): KanjiVgData | null {
  const pathRe = /<path\b([^>]*?)\/?>/gi;
  const strokePaths: { index: number; d: string }[] = [];

  let m: RegExpExecArray | null;
  while ((m = pathRe.exec(svg)) !== null) {
    const attrs = m[1];
    const idMatch = /\bid=["'][^"']*-s(\d+)["']/i.exec(attrs);
    const dMatch = /\bd=["']([^"']+)["']/i.exec(attrs);
    if (idMatch && dMatch) {
      // Allow only valid SVG path command characters
      const d = dMatch[1].trim();
      if (/^[0-9a-zA-Z.,\s+-]+$/.test(d)) {
        strokePaths.push({
          index: Number(idMatch[1]),
          d,
        });
      }
    }
  }

  if (strokePaths.length === 0) return null;
  strokePaths.sort((a, b) => a.index - b.index);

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

  const char = String.fromCodePoint(codePoint);

  return {
    hex,
    char,
    strokeCount: strokes.length,
    strokes,
  };
}

async function fetchSvgFromRemote(hex: string): Promise<string | null> {
  const urls = [
    `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@${KANJIVG_TAG}/kanji/${hex}.svg`,
    `https://raw.githubusercontent.com/KanjiVG/kanjivg/${KANJIVG_TAG}/kanji/${hex}.svg`,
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
        const declaredLen = Number(res.headers.get("content-length") ?? "0");
        if (declaredLen > MAX_REMOTE_SVG_BYTES) continue;
        const text = await res.text();
        if (text.length <= MAX_REMOTE_SVG_BYTES && text.includes("<path")) {
          return text;
        }
      }
    } catch {
      // try next mirror
    }
  }

  return null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ hex: string }> }
) {
  const ip = getClientIp(req);
  const rate = consumeRateLimit(`kanji-vg:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS);
  if (!rate.allowed) {
    return jsonError("Quá nhiều yêu cầu tra nét chữ. Vui lòng thử lại sau ít phút.", 429);
  }

  const { hex: rawHex } = await context.params;
  if (!/^[0-9a-fA-F]{1,6}$/.test(rawHex)) {
    return jsonError("Mã ký tự không hợp lệ.", 400);
  }

  const cleanHex = rawHex.toLowerCase().padStart(5, "0");
  const codePoint = parseInt(cleanHex, 16);
  if (!Number.isInteger(codePoint) || codePoint < 0x20 || codePoint > 0x10ffff) {
    return jsonError("Mã Unicode ngoài phạm vi hợp lệ.", 400);
  }

  const cachedMem = memoryCache.get(cleanHex);
  if (cachedMem) {
    return NextResponse.json(cachedMem, {
      headers: {
        "Cache-Control": "public, max-age=2592000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Store newly cached SVGs OUTSIDE public/ (.local-data/kanji-vg) to prevent same-origin SVG XSS
  const privateCacheDir = path.join(process.cwd(), ".local-data", "kanji-vg");
  const privateSvgPath = path.join(privateCacheDir, `${cleanHex}.svg`);
  const legacyPublicSvgPath = path.join(process.cwd(), "public", "kanji-vg", `${cleanHex}.svg`);

  let svgText: string | null = null;
  try {
    if (fs.existsSync(privateSvgPath)) {
      svgText = fs.readFileSync(privateSvgPath, "utf8");
    } else if (fs.existsSync(legacyPublicSvgPath)) {
      svgText = fs.readFileSync(legacyPublicSvgPath, "utf8");
    }
  } catch {
    // ignore read error
  }

  if (!svgText) {
    svgText = await fetchSvgFromRemote(cleanHex);
    if (svgText && process.env.NODE_ENV === "development") {
      try {
        if (!fs.existsSync(privateCacheDir)) {
          fs.mkdirSync(privateCacheDir, { recursive: true, mode: 0o700 });
        }
        fs.writeFileSync(privateSvgPath, svgText, { encoding: "utf8", mode: 0o600 });
      } catch {
        // non-fatal if disk write fails
      }
    }
  }

  if (!svgText) {
    return jsonError("Không tìm thấy dữ liệu nét chữ.", 404);
  }

  const parsed = parseKanjiVgSvg(svgText, cleanHex, codePoint);
  if (!parsed) {
    return jsonError("Không thể phân tích dữ liệu nét chữ.", 500);
  }

  setBoundedMemoryCache(cleanHex, parsed);
  return NextResponse.json(parsed, {
    headers: {
      "Cache-Control": "public, max-age=2592000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
