import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export interface ExtractedAudioTrack {
  id: string;
  title: string;
  slideHint?: string;
  sourceFile: string;
  mimeType: string;
  kind: "file" | "pptx-media";
  filePath: string;
  zipEntry?: string;
}

const AUDIO_EXT_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".mp4": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
  ".webm": "audio/webm",
};

interface ZipEntryMeta {
  fileName: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

function readZipEntries(buf: Buffer): ZipEntryMeta[] {
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return [];

  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const entries: ZipEntryMeta[] = [];

  let ptr = cdOffset;
  const end = Math.min(buf.length, cdOffset + cdSize);
  while (ptr + 46 <= end && buf.readUInt32LE(ptr) === 0x02014b50) {
    const compressionMethod = buf.readUInt16LE(ptr + 10);
    const compressedSize = buf.readUInt32LE(ptr + 20);
    const fileNameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOffset = buf.readUInt32LE(ptr + 42);
    const fileName = buf.subarray(ptr + 46, ptr + 46 + fileNameLen).toString("utf8");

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

function inflateZipEntry(buf: Buffer, entry: ZipEntryMeta): Buffer | null {
  try {
    const lh = entry.localHeaderOffset;
    if (buf.readUInt32LE(lh) !== 0x04034b50) return null;
    const nameLen = buf.readUInt16LE(lh + 26);
    const extraLen = buf.readUInt16LE(lh + 28);
    const dataStart = lh + 30 + nameLen + extraLen;
    const compressed = buf.subarray(dataStart, dataStart + entry.compressedSize);

    if (entry.compressionMethod === 0) return Buffer.from(compressed);
    if (entry.compressionMethod === 8) return zlib.inflateRawSync(compressed);
    return null;
  } catch {
    return null;
  }
}

export function extractZipEntryBuffer(pptxPath: string, targetEntry: string): Buffer | null {
  try {
    const buf = fs.readFileSync(pptxPath);
    const entries = readZipEntries(buf);
    const entry = entries.find((e) => e.fileName === targetEntry);
    if (!entry) return null;
    return inflateZipEntry(buf, entry);
  } catch {
    return null;
  }
}

function extractSlideTitleFromXml(xml: string): string {
  const re = /<a:t>([^<]+)<\/a:t>/g;
  const filtered: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    const cleaned = match[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim();
    if (cleaned.length > 0) filtered.push(cleaned);
    if (filtered.length >= 4) break;
  }
  return filtered.join(" ").slice(0, 90);
}

/**
 * Inspect ppt/slides/_rels/slideN.xml.rels to map ppt/media/<file> -> Slide N & Title
 */
function buildMediaSlideMap(buf: Buffer, entries: ZipEntryMeta[]): Map<string, { slideNum: number; title: string }> {
  const map = new Map<string, { slideNum: number; title: string }>();
  const relEntries = entries.filter((e) =>
    /^ppt\/slides\/_rels\/slide(\d+)\.xml\.rels$/i.test(e.fileName)
  );

  for (const relEntry of relEntries) {
    const m = relEntry.fileName.match(/slide(\d+)\.xml\.rels$/i);
    if (!m) continue;
    const slideNum = Number(m[1]);
    const relBuf = inflateZipEntry(buf, relEntry);
    if (!relBuf) continue;
    const relXml = relBuf.toString("utf8");

    const mediaRefs: string[] = [];
    const mediaRe = /Target="\.\.\/media\/([^"]+)"/gi;
    let rMatch: RegExpExecArray | null;
    while ((rMatch = mediaRe.exec(relXml)) !== null) {
      mediaRefs.push(`ppt/media/${rMatch[1]}`);
    }
    if (!mediaRefs.length) continue;

    // Extract title from the corresponding slide XML
    let slideTitle = "";
    const slideXmlEntry = entries.find(
      (e) => e.fileName.toLowerCase() === `ppt/slides/slide${slideNum}.xml`
    );
    if (slideXmlEntry) {
      const slideBuf = inflateZipEntry(buf, slideXmlEntry);
      if (slideBuf) {
        slideTitle = extractSlideTitleFromXml(slideBuf.toString("utf8"));
      }
    }

    for (const mediaPath of mediaRefs) {
      if (!map.has(mediaPath.toLowerCase())) {
        map.set(mediaPath.toLowerCase(), { slideNum, title: slideTitle });
      }
    }
  }

  return map;
}

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function matchesLessonNumber(relativePath: string, lessonNumber: number): boolean {
  const normalized = relativePath.normalize("NFC").toLowerCase();
  const numStr = String(lessonNumber);
  const padded = numStr.padStart(2, "0");

  // Strip known course codes & range prefixes before matching lesson digits
  const cleaned = normalized
    .replace(/jpd\s*216/g, "")
    .replace(/jpd\s*226/g, "")
    .replace(/1_7/g, "")
    .replace(/8_15/g, "");

  const patterns = [
    new RegExp(`(?:bài|bai|lesson|unit|dai|第|l|b|k|課)\\s*0?${numStr}(?:[^0-9]|$)`, "i"),
    new RegExp(`(^|[^0-9])${padded}([^0-9]|$)`),
    new RegExp(`(^|[\\\\/_\\-\\s.()\\[\\]])0?${numStr}([\\\\/_\\-\\s.課()\\[\\]]|$)`),
  ];

  return patterns.some((re) => re.test(cleaned));
}

export function discoverSoTrungCapAudio(lessonNumber: number): {
  folder: string;
  slidesFound: string[];
  tracks: ExtractedAudioTrack[];
  availableFilesSample: string[];
} {
  const folderName = lessonNumber <= 7 ? "JPD216 1_7" : "JPD226 8_15";
  const baseDir = path.join(process.cwd(), "data_sources", "02-so-trung-cap", folderName);
  const allFiles = walkFiles(baseDir);

  const matchedFiles = allFiles.filter((f) => {
    const rel = path.relative(baseDir, f);
    return matchesLessonNumber(rel, lessonNumber);
  });

  const slidesFound: string[] = [];
  const tracks: ExtractedAudioTrack[] = [];

  for (const fullPath of matchedFiles) {
    const ext = path.extname(fullPath).toLowerCase();
    const baseName = path.basename(fullPath);

    if (AUDIO_EXT_MIME[ext]) {
      tracks.push({
        id: Buffer.from(`file:${fullPath}`).toString("base64url"),
        title: baseName.replace(ext, ""),
        sourceFile: baseName,
        mimeType: AUDIO_EXT_MIME[ext],
        kind: "file",
        filePath: fullPath,
      });
    } else if (ext === ".pptx" || ext === ".ppt" || ext === ".pdf") {
      slidesFound.push(baseName);

      if (ext === ".pptx") {
        try {
          const buf = fs.readFileSync(fullPath);
          const entries = readZipEntries(buf);
          const mediaSlideMap = buildMediaSlideMap(buf, entries);

          const mediaAudios = entries
            .filter((e) => {
              if (!e.fileName.toLowerCase().startsWith("ppt/media/")) return false;
              const mExt = path.extname(e.fileName).toLowerCase();
              return Boolean(AUDIO_EXT_MIME[mExt]);
            })
            .sort((a, b) => {
              const sa = mediaSlideMap.get(a.fileName.toLowerCase())?.slideNum ?? 9999;
              const sb = mediaSlideMap.get(b.fileName.toLowerCase())?.slideNum ?? 9999;
              if (sa !== sb) return sa - sb;
              return a.fileName.localeCompare(b.fileName, undefined, { numeric: true });
            });

          mediaAudios.forEach((m, idx) => {
            const mExt = path.extname(m.fileName).toLowerCase();
            const slideInfo = mediaSlideMap.get(m.fileName.toLowerCase());
            const slideLabel = slideInfo
              ? `Slide ${slideInfo.slideNum}${slideInfo.title ? ` — ${slideInfo.title}` : ""}`
              : `Audio ${idx + 1}`;
            tracks.push({
              id: Buffer.from(`pptx:${fullPath}::${m.fileName}`).toString("base64url"),
              title: slideLabel,
              slideHint: slideInfo ? `Slide ${slideInfo.slideNum}` : undefined,
              sourceFile: baseName,
              mimeType: AUDIO_EXT_MIME[mExt],
              kind: "pptx-media",
              filePath: fullPath,
              zipEntry: m.fileName,
            });
          });
        } catch {
          // ignore unreadable pptx
        }
      }
    }
  }

  const availableFilesSample = allFiles
    .slice(0, 30)
    .map((f) => path.relative(baseDir, f).replace(/\\/g, "/"));

  return { folder: folderName, slidesFound, tracks, availableFilesSample };
}
