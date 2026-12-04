import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { discoverSoTrungCapAudio } from "@/lib/slideAudio";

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

    entries.push({ fileName, compressionMethod, compressedSize, localHeaderOffset });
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

function extractLinesFromSlideXml(xml: string): string[] {
  const lines: string[] = [];
  const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
  let pm: RegExpExecArray | null;
  while ((pm = pRe.exec(xml)) !== null) {
    const segs = pm[1].split(/<a:br\b[^>]*\/>/i);
    for (const seg of segs) {
      const tRe = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g;
      let tm: RegExpExecArray | null;
      let text = "";
      while ((tm = tRe.exec(seg)) !== null) {
        text += decodeXml(tm[1]);
      }
      const cleaned = text.replace(/\s+/g, " ").trim();
      if (cleaned) lines.push(cleaned);
    }
  }
  return lines;
}

interface PptxCache {
  slideLines: Map<number, string[]>;
  mediaToSlide: Map<string, number>;
}

function inspectPptxForAudioContext(fullPath: string): PptxCache {
  const slideLines = new Map<number, string[]>();
  const mediaToSlide = new Map<string, number>();

  try {
    const stat = fs.statSync(fullPath);
    const fd = fs.openSync(fullPath, "r");
    try {
      const entries = readZipCentralDirectoryStreamed(fd, stat.size);

      // 1. Map media file -> slide number via rels
      for (const e of entries) {
        const rm = /^ppt\/slides\/_rels\/slide(\d+)\.xml\.rels$/i.exec(e.fileName);
        if (!rm) continue;
        const slideNum = Number(rm[1]);
        const buf = readZipEntryFromFd(fd, e);
        if (!buf) continue;
        const xml = buf.toString("utf8");
        const mRe = /Target="\.\.\/media\/([^"]+)"/gi;
        let mm: RegExpExecArray | null;
        while ((mm = mRe.exec(xml)) !== null) {
          const key = `ppt/media/${mm[1]}`.toLowerCase();
          if (!mediaToSlide.has(key)) mediaToSlide.set(key, slideNum);
        }
      }

      // 2. Determine which slides are near any audio slide (S-1 .. S+2)
      const neededSlides = new Set<number>();
      for (const sNum of mediaToSlide.values()) {
        for (let d = -1; d <= 2; d++) {
          if (sNum + d >= 1) neededSlides.add(sNum + d);
        }
      }

      // 3. Extract text ONLY from those relevant slides (fast!)
      for (const e of entries) {
        const sm = /^ppt\/slides\/slide(\d+)\.xml$/i.exec(e.fileName);
        if (!sm) continue;
        const slideNum = Number(sm[1]);
        if (!neededSlides.has(slideNum)) continue;
        const buf = readZipEntryFromFd(fd, e);
        if (!buf) continue;
        slideLines.set(slideNum, extractLinesFromSlideXml(buf.toString("utf8")));
      }
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    // ignore unreadable pptx
  }

  return { slideLines, mediaToSlide };
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Only available in local dev" }, { status: 403 });
  }

  const pptxCache = new Map<string, PptxCache>();
  const allLessons: {
    lessonNumber: number;
    trackCount: number;
    tracks: {
      trackIndex: number;
      title: string;
      sourceFile: string;
      slideNum: number | null;
      contextSlides: { slideNum: number; lines: string[] }[];
    }[];
  }[] = [];

  for (let lessonNumber = 1; lessonNumber <= 15; lessonNumber++) {
    const { tracks } = discoverSoTrungCapAudio(lessonNumber);
    const lessonTracks = tracks.map((t, idx) => {
      let slideNum: number | null = null;
      const contextSlides: { slideNum: number; lines: string[] }[] = [];

      if (t.kind === "pptx-media" && t.zipEntry) {
        let cached = pptxCache.get(t.filePath);
        if (!cached) {
          cached = inspectPptxForAudioContext(t.filePath);
          pptxCache.set(t.filePath, cached);
        }
        const sNum = cached.mediaToSlide.get(t.zipEntry.toLowerCase()) ?? null;
        slideNum = sNum;
        if (sNum !== null) {
          for (let d = -1; d <= 2; d++) {
            const targetSlide = sNum + d;
            const lines = cached.slideLines.get(targetSlide);
            if (lines && lines.length > 0) {
              contextSlides.push({ slideNum: targetSlide, lines });
            }
          }
        }
      }

      return {
        trackIndex: idx,
        title: `Hội thoại ${idx + 1}`,
        sourceFile: t.sourceFile,
        slideNum,
        contextSlides,
      };
    });

    allLessons.push({
      lessonNumber,
      trackCount: lessonTracks.length,
      tracks: lessonTracks,
    });
  }

  const outPath = path.join(
    process.cwd(),
    "src",
    "data",
    "so-trung-cap",
    "dialogue-slides-extracted.json"
  );
  fs.writeFileSync(outPath, JSON.stringify(allLessons, null, 2), "utf8");

  return NextResponse.json({
    ok: true,
    savedTo: "src/data/so-trung-cap/dialogue-slides-extracted.json",
    totalLessons: allLessons.length,
    totalTracks: allLessons.reduce((a, l) => a + l.trackCount, 0),
    summary: allLessons.map((l) => ({
      lessonNumber: l.lessonNumber,
      trackCount: l.trackCount,
    })),
  });
}
