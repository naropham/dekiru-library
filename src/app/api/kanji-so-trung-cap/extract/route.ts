import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

interface ZipEntryMeta {
  fileName: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readZipCentralDirectoryStreamed(fd: number, fileSize: number): ZipEntryMeta[] {
  const tailLen = Math.min(fileSize, 65557);
  const tailBuf = Buffer.alloc(tailLen);
  fs.readSync(fd, tailBuf, 0, tailLen, fileSize - tailLen);

  let eocdPos = -1;
  for (let i = tailLen - 22; i >= 0; i--) {
    if (tailBuf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos === -1) return [];

  const cdSize = tailBuf.readUInt32LE(eocdPos + 12);
  const cdOffset = tailBuf.readUInt32LE(eocdPos + 16);
  if (cdOffset + cdSize > fileSize) return [];

  const cdBuf = Buffer.alloc(cdSize);
  fs.readSync(fd, cdBuf, 0, cdSize, cdOffset);

  const entries: ZipEntryMeta[] = [];
  let ptr = 0;
  while (ptr + 46 <= cdSize && cdBuf.readUInt32LE(ptr) === 0x02014b50) {
    const compressionMethod = cdBuf.readUInt16LE(ptr + 10);
    const compressedSize = cdBuf.readUInt32LE(ptr + 20);
    const fileNameLen = cdBuf.readUInt16LE(ptr + 28);
    const extraLen = cdBuf.readUInt16LE(ptr + 30);
    const commentLen = cdBuf.readUInt16LE(ptr + 32);
    const localHeaderOffset = cdBuf.readUInt32LE(ptr + 42);
    const fileName = cdBuf.subarray(ptr + 46, ptr + 46 + fileNameLen).toString("utf8");

    entries.push({
      fileName,
      compressionMethod,
      compressedSize,
      localHeaderOffset,
    });

    ptr += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

function readZipEntryFromFd(fd: number, entry: ZipEntryMeta): Buffer | null {
  try {
    const lhBuf = Buffer.alloc(30);
    fs.readSync(fd, lhBuf, 0, 30, entry.localHeaderOffset);
    if (lhBuf.readUInt32LE(0) !== 0x04034b50) return null;

    const nameLen = lhBuf.readUInt16LE(26);
    const extraLen = lhBuf.readUInt16LE(28);
    const dataStart = entry.localHeaderOffset + 30 + nameLen + extraLen;

    const compBuf = Buffer.alloc(entry.compressedSize);
    fs.readSync(fd, compBuf, 0, entry.compressedSize, dataStart);

    if (entry.compressionMethod === 0) return compBuf;
    if (entry.compressionMethod === 8) return zlib.inflateRawSync(compBuf);
    return null;
  } catch {
    return null;
  }
}

function decodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function extractSlideDetails(xml: string): {
  largeKanji: string[];
  lines: string[];
} {
  const lines: string[] = [];
  const largeKanjiSet = new Set<string>();
  const kanjiCharRe = /[\u4e00-\u9faf]/g;

  // Detect big-font Kanji runs (sz >= 4400 = 44pt+)
  const runRe = /<a:r\b[^>]*>([\s\S]*?)<\/a:r>/g;
  let rMatch: RegExpExecArray | null;
  while ((rMatch = runRe.exec(xml)) !== null) {
    const body = rMatch[1];
    const szMatch = /sz="(\d+)"/.exec(body);
    const sz = szMatch ? Number(szMatch[1]) : 0;
    if (sz >= 4400) {
      const tMatch = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/.exec(body);
      if (tMatch) {
        const txt = decodeXml(tMatch[1]).trim();
        let km: RegExpExecArray | null;
        while ((km = kanjiCharRe.exec(txt)) !== null) {
          largeKanjiSet.add(km[0]);
        }
      }
    }
  }

  // Extract all paragraphs cleanly
  const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRe.exec(xml)) !== null) {
    const segs = pMatch[1].split(/<a:br\b[^>]*\/>/i);
    for (const seg of segs) {
      const tRe = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g;
      let tMatch: RegExpExecArray | null;
      let text = "";
      while ((tMatch = tRe.exec(seg)) !== null) {
        text += decodeXml(tMatch[1]);
      }
      const cleaned = text.replace(/\s+/g, " ").trim();
      if (cleaned) lines.push(cleaned);
    }
  }

  return {
    largeKanji: Array.from(largeKanjiSet),
    lines,
  };
}

function walkPptxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      out.push(...walkPptxFiles(full));
    } else if (item.name.toLowerCase().endsWith(".pptx")) {
      out.push(full);
    }
  }
  return out;
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Only available in local dev" }, { status: 403 });
  }

  const baseDir = path.join(process.cwd(), "data_sources", "02-so-trung-cap");
  let rootDir = path.join(baseDir, "Kanji Sơ Trung Cấp");
  if (!fs.existsSync(rootDir) && fs.existsSync(baseDir)) {
    const found = fs
      .readdirSync(baseDir, { withFileTypes: true })
      .find((d) => d.isDirectory() && /kanji/i.test(d.name));
    if (found) rootDir = path.join(baseDir, found.name);
  }
  const pptxFiles = walkPptxFiles(rootDir).sort((a, b) =>
    path.basename(a).localeCompare(path.basename(b), undefined, { numeric: true })
  );

  const lessonsResult: {
    lessonNumber: number;
    fileName: string;
    slideCount: number;
    candidateKanji: string[];
    slides: { slideNum: number; largeKanji: string[]; lines: string[] }[];
    error?: string;
  }[] = [];

  for (const fullPath of pptxFiles) {
    const fileName = path.basename(fullPath);
    const numMatch = /(?:bai|bài|lesson)\s*(\d+)/i.exec(fileName);
    const lessonNumber = numMatch ? Number(numMatch[1]) : 0;

    try {
      const stat = fs.statSync(fullPath);
      const fd = fs.openSync(fullPath, "r");
      try {
        const entries = readZipCentralDirectoryStreamed(fd, stat.size);
        const slideEntries = entries
          .filter((e) => /^ppt\/slides\/slide(\d+)\.xml$/i.test(e.fileName))
          .sort((a, b) => {
            const na = Number(/slide(\d+)\.xml$/i.exec(a.fileName)?.[1] ?? 0);
            const nb = Number(/slide(\d+)\.xml$/i.exec(b.fileName)?.[1] ?? 0);
            return na - nb;
          });

        const slides: { slideNum: number; largeKanji: string[]; lines: string[] }[] = [];
        const candidateSet = new Set<string>();

        for (const se of slideEntries) {
          const slideNum = Number(/slide(\d+)\.xml$/i.exec(se.fileName)?.[1] ?? 0);
          const xmlBuf = readZipEntryFromFd(fd, se);
          if (!xmlBuf) continue;
          const details = extractSlideDetails(xmlBuf.toString("utf8"));
          details.largeKanji.forEach((k) => candidateSet.add(k));
          slides.push({
            slideNum,
            largeKanji: details.largeKanji,
            lines: details.lines,
          });
        }

        lessonsResult.push({
          lessonNumber,
          fileName,
          slideCount: slides.length,
          candidateKanji: Array.from(candidateSet),
          slides,
        });
      } finally {
        fs.closeSync(fd);
      }
    } catch (err) {
      lessonsResult.push({
        lessonNumber,
        fileName,
        slideCount: 0,
        candidateKanji: [],
        slides: [],
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  lessonsResult.sort((a, b) => a.lessonNumber - b.lessonNumber);

  // Save extracted JSON so the workspace can consume the exact Kanji from all 15 PPTX files
  const outPath = path.join(
    process.cwd(),
    "src",
    "data",
    "so-trung-cap",
    "kanji-pptx-extracted.json"
  );
  fs.writeFileSync(outPath, JSON.stringify(lessonsResult, null, 2), "utf8");

  return NextResponse.json({
    ok: true,
    totalFilesParsed: lessonsResult.length,
    savedTo: "src/data/so-trung-cap/kanji-pptx-extracted.json",
    summary: lessonsResult.map((l) => ({
      lessonNumber: l.lessonNumber,
      fileName: l.fileName,
      slideCount: l.slideCount,
      candidateKanjiCount: l.candidateKanji.length,
      candidateKanji: l.candidateKanji.join(" "),
    })),
  });
}
