import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export interface ExtractedAudioTrack {
  id: string;
  title: string;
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

const MAX_XML_INFLATE_BYTES = 2 * 1024 * 1024; // 2 MB cap for slide rels XML
const MAX_MEDIA_INFLATE_BYTES = 25 * 1024 * 1024; // 25 MB cap for audio zip-bomb protection
const DISCOVERY_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface CachedLessonAudio {
  expiresAt: number;
  data: {
    folder: string;
    slidesFound: string[];
    tracks: ExtractedAudioTrack[];
  };
}

const lessonDiscoveryCache = new Map<number, CachedLessonAudio>();

interface ZipEntryMeta {
  fileName: string;
  compressionMethod: number;
  compressedSize: number;
  localHeaderOffset: number;
}

/**
 * Generates an opaque, deterministic track ID without leaking server filesystem paths.
 */
function buildOpaqueTrackId(descriptor: string): string {
  const hash = crypto.createHash("sha256").update(descriptor, "utf8").digest("hex");
  return `trk_${hash.slice(0, 16)}`;
}

function cleanDisplayFileName(name: string): string {
  return name
    .replace(/a╠Ç/g, "à")
    .replace(/a╠ü/g, "á")
    .replace(/a╠â/g, "ã")
    .replace(/a╠ë/g, "ả")
    .replace(/a╠ú/g, "ạ")
    .replace(/e╠Ç/g, "è")
    .replace(/e╠ü/g, "é")
    .replace(/o╠Ç/g, "ò")
    .replace(/o╠ü/g, "ó")
    .replace(/u╠Ç/g, "ù")
    .replace(/u╠ü/g, "ú")
    .replace(/i╠Ç/g, "ì")
    .replace(/i╠ü/g, "í")
    .replace(/╠Ç/g, "")
    .normalize("NFC");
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
    if (ptr + 46 + fileNameLen > end) break;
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

function inflateZipEntry(
  buf: Buffer,
  entry: ZipEntryMeta,
  maxOutputLength: number
): Buffer | null {
  try {
    const lh = entry.localHeaderOffset;
    if (lh < 0 || lh + 30 > buf.length) return null;
    if (buf.readUInt32LE(lh) !== 0x04034b50) return null;
    const nameLen = buf.readUInt16LE(lh + 26);
    const extraLen = buf.readUInt16LE(lh + 28);
    const dataStart = lh + 30 + nameLen + extraLen;
    if (dataStart + entry.compressedSize > buf.length) return null;

    const compressed = buf.subarray(dataStart, dataStart + entry.compressedSize);

    if (entry.compressionMethod === 0) {
      if (compressed.length > maxOutputLength) return null;
      return Buffer.from(compressed);
    }
    if (entry.compressionMethod === 8) {
      return zlib.inflateRawSync(compressed, { maxOutputLength });
    }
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
    return inflateZipEntry(buf, entry, MAX_MEDIA_INFLATE_BYTES);
  } catch {
    return null;
  }
}

/**
 * Determine slide order of embedded audio files inside a .pptx archive.
 */
function buildMediaSlideOrder(buf: Buffer, entries: ZipEntryMeta[]): Map<string, number> {
  const orderMap = new Map<string, number>();
  const relEntries = entries.filter((e) =>
    /^ppt\/slides\/_rels\/slide(\d+)\.xml\.rels$/i.test(e.fileName)
  );

  for (const relEntry of relEntries) {
    const m = relEntry.fileName.match(/slide(\d+)\.xml\.rels$/i);
    if (!m) continue;
    const slideNum = Number(m[1]);
    const relBuf = inflateZipEntry(buf, relEntry, MAX_XML_INFLATE_BYTES);
    if (!relBuf) continue;
    const relXml = relBuf.toString("utf8");

    const mediaRe = /Target="\.\.\/media\/([^"]+)"/gi;
    let rMatch: RegExpExecArray | null;
    while ((rMatch = mediaRe.exec(relXml)) !== null) {
      const key = `ppt/media/${rMatch[1]}`.toLowerCase();
      if (!orderMap.has(key)) {
        orderMap.set(key, slideNum);
      }
    }
  }

  return orderMap;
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
  const normalized = cleanDisplayFileName(relativePath).toLowerCase();
  const numStr = String(lessonNumber);
  const padded = numStr.padStart(2, "0");

  const cleaned = normalized
    .replace(/jpd\s*216/g, "")
    .replace(/jpd\s*226/g, "")
    .replace(/1_7/g, "")
    .replace(/8_15/g, "")
    .replace(/slot\s*\d+/g, "");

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
} {
  const now = Date.now();
  const cached = lessonDiscoveryCache.get(lessonNumber);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const folderName = lessonNumber <= 7 ? "JPD216 1_7" : "JPD226 8_15";
  const baseDir = path.join(process.cwd(), "data_sources", "02-so-trung-cap", folderName);
  const allFiles = walkFiles(baseDir);

  const matchedFiles = allFiles
    .filter((f) => {
      const rel = path.relative(baseDir, f);
      return matchesLessonNumber(rel, lessonNumber);
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const slidesFound: string[] = [];
  const tracks: ExtractedAudioTrack[] = [];

  for (const fullPath of matchedFiles) {
    const ext = path.extname(fullPath).toLowerCase();
    const displayName = cleanDisplayFileName(path.basename(fullPath));
    const relativePath = path.relative(baseDir, fullPath);

    if (AUDIO_EXT_MIME[ext]) {
      tracks.push({
        id: buildOpaqueTrackId(`file:${lessonNumber}:${relativePath}`),
        title: `Hội thoại ${tracks.length + 1}`,
        sourceFile: displayName,
        mimeType: AUDIO_EXT_MIME[ext],
        kind: "file",
        filePath: fullPath,
      });
    } else if (ext === ".pptx" || ext === ".ppt" || ext === ".pdf") {
      slidesFound.push(displayName);

      if (ext === ".pptx") {
        try {
          const buf = fs.readFileSync(fullPath);
          const entries = readZipEntries(buf);
          const mediaSlideOrder = buildMediaSlideOrder(buf, entries);

          const mediaAudios = entries
            .filter((e) => {
              if (!e.fileName.toLowerCase().startsWith("ppt/media/")) return false;
              const mExt = path.extname(e.fileName).toLowerCase();
              return Boolean(AUDIO_EXT_MIME[mExt]);
            })
            .sort((a, b) => {
              const sa = mediaSlideOrder.get(a.fileName.toLowerCase()) ?? 9999;
              const sb = mediaSlideOrder.get(b.fileName.toLowerCase()) ?? 9999;
              if (sa !== sb) return sa - sb;
              return a.fileName.localeCompare(b.fileName, undefined, { numeric: true });
            });

          mediaAudios.forEach((m) => {
            const mExt = path.extname(m.fileName).toLowerCase();
            tracks.push({
              id: buildOpaqueTrackId(`pptx:${lessonNumber}:${relativePath}::${m.fileName}`),
              title: `Hội thoại ${tracks.length + 1}`,
              sourceFile: displayName,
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

  const data = { folder: folderName, slidesFound, tracks };
  lessonDiscoveryCache.set(lessonNumber, {
    expiresAt: now + DISCOVERY_CACHE_TTL_MS,
    data,
  });
  return data;
}
