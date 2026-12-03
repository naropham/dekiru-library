import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export interface SlideScriptSection {
  label: string;
  lines: string[];
}

export interface ExtractedAudioTrack {
  id: string;
  title: string;
  slideNum?: number;
  slideHint?: string;
  sourceFile: string;
  mimeType: string;
  kind: "file" | "pptx-media";
  filePath: string;
  zipEntry?: string;
  scriptSections: SlideScriptSection[];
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

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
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

/**
 * Extract clean paragraphs from a PowerPoint slide or notesSlide XML,
 * preserving line breaks (<a:br/>) and <a:t xml:space="preserve"> runs.
 */
function extractParagraphsFromXml(xml: string, slideNumToFilter?: number): string[] {
  const lines: string[] = [];
  const pRe = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
  let pMatch: RegExpExecArray | null;

  while ((pMatch = pRe.exec(xml)) !== null) {
    const pBody = pMatch[1];
    // Split paragraph by explicit soft line breaks <a:br .../>
    const segments = pBody.split(/<a:br\b[^>]*\/>/i);
    for (const seg of segments) {
      const tRe = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g;
      let tMatch: RegExpExecArray | null;
      let text = "";
      while ((tMatch = tRe.exec(seg)) !== null) {
        text += decodeXmlEntities(tMatch[1]);
      }
      const cleaned = text.replace(/\s+/g, " ").trim();
      if (!cleaned) continue;
      // Skip bare slide page numbers (e.g., "6" or "31")
      if (slideNumToFilter !== undefined && cleaned === String(slideNumToFilter)) continue;
      lines.push(cleaned);
    }
  }

  return lines;
}

interface SlideParsedInfo {
  slideNum: number;
  title: string;
  lines: string[];
  notesLines: string[];
  mediaPaths: string[];
}

function parsePptxSlides(buf: Buffer, entries: ZipEntryMeta[]): Map<number, SlideParsedInfo> {
  const bySlide = new Map<number, SlideParsedInfo>();
  const entryMap = new Map<string, ZipEntryMeta>();
  for (const e of entries) {
    entryMap.set(e.fileName.toLowerCase(), e);
  }

  const slideEntries = entries.filter((e) => /^ppt\/slides\/slide(\d+)\.xml$/i.test(e.fileName));

  for (const slideEntry of slideEntries) {
    const m = slideEntry.fileName.match(/slide(\d+)\.xml$/i);
    if (!m) continue;
    const slideNum = Number(m[1]);

    const slideBuf = inflateZipEntry(buf, slideEntry);
    const lines = slideBuf ? extractParagraphsFromXml(slideBuf.toString("utf8"), slideNum) : [];

    // Inspect slide relationships for audio media AND speaker notes
    const relEntry = entryMap.get(`ppt/slides/_rels/slide${slideNum}.xml.rels`);
    const mediaPaths: string[] = [];
    let notesLines: string[] = [];

    if (relEntry) {
      const relBuf = inflateZipEntry(buf, relEntry);
      if (relBuf) {
        const relXml = relBuf.toString("utf8");

        const mediaRe = /Target="\.\.\/media\/([^"]+)"/gi;
        let rMatch: RegExpExecArray | null;
        while ((rMatch = mediaRe.exec(relXml)) !== null) {
          mediaPaths.push(`ppt/media/${rMatch[1]}`);
        }

        const notesMatch = relXml.match(/Target="\.\.\/notesSlides\/([^"]+\.xml)"/i);
        if (notesMatch) {
          const notesEntry = entryMap.get(`ppt/notesslides/${notesMatch[1].toLowerCase()}`);
          if (notesEntry) {
            const notesBuf = inflateZipEntry(buf, notesEntry);
            if (notesBuf) {
              notesLines = extractParagraphsFromXml(notesBuf.toString("utf8"), slideNum);
            }
          }
        }
      }
    }

    const title = lines.slice(0, 2).join(" — ").slice(0, 75);
    bySlide.set(slideNum, { slideNum, title, lines, notesLines, mediaPaths });
  }

  return bySlide;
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
  availableFilesSample: string[];
} {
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
    const rawBaseName = path.basename(fullPath);
    const displayName = cleanDisplayFileName(rawBaseName);

    if (AUDIO_EXT_MIME[ext]) {
      tracks.push({
        id: Buffer.from(`file:${fullPath}`).toString("base64url"),
        title: displayName.replace(ext, ""),
        sourceFile: displayName,
        mimeType: AUDIO_EXT_MIME[ext],
        kind: "file",
        filePath: fullPath,
        scriptSections: [],
      });
    } else if (ext === ".pptx" || ext === ".ppt" || ext === ".pdf") {
      slidesFound.push(displayName);

      if (ext === ".pptx") {
        try {
          const buf = fs.readFileSync(fullPath);
          const entries = readZipEntries(buf);
          const parsedSlides = parsePptxSlides(buf, entries);

          // Map each media file to its owning slide
          const mediaToSlide = new Map<string, SlideParsedInfo>();
          for (const slideInfo of Array.from(parsedSlides.values())) {
            for (const mp of slideInfo.mediaPaths) {
              const key = mp.toLowerCase();
              if (!mediaToSlide.has(key)) {
                mediaToSlide.set(key, slideInfo);
              }
            }
          }

          const mediaAudios = entries
            .filter((e) => {
              if (!e.fileName.toLowerCase().startsWith("ppt/media/")) return false;
              const mExt = path.extname(e.fileName).toLowerCase();
              return Boolean(AUDIO_EXT_MIME[mExt]);
            })
            .sort((a, b) => {
              const sa = mediaToSlide.get(a.fileName.toLowerCase())?.slideNum ?? 9999;
              const sb = mediaToSlide.get(b.fileName.toLowerCase())?.slideNum ?? 9999;
              if (sa !== sb) return sa - sb;
              return a.fileName.localeCompare(b.fileName, undefined, { numeric: true });
            });

          mediaAudios.forEach((m, idx) => {
            const mExt = path.extname(m.fileName).toLowerCase();
            const slideInfo = mediaToSlide.get(m.fileName.toLowerCase());

            const scriptSections: SlideScriptSection[] = [];
            if (slideInfo) {
              if (slideInfo.lines.length > 0) {
                scriptSections.push({
                  label: `Nội dung trên Slide ${slideInfo.slideNum}`,
                  lines: slideInfo.lines,
                });
              }
              if (slideInfo.notesLines.length > 0) {
                scriptSections.push({
                  label: `Ghi chú Script (Speaker Notes — Slide ${slideInfo.slideNum})`,
                  lines: slideInfo.notesLines,
                });
              }

              // Check immediate next slide(s) if they carry continuation script/answers without new audio
              const nextSlide = parsedSlides.get(slideInfo.slideNum + 1);
              if (nextSlide && nextSlide.lines.length > 0) {
                const nextHasAudio = nextSlide.mediaPaths.some((p) =>
                  Boolean(AUDIO_EXT_MIME[path.extname(p).toLowerCase()])
                );
                if (!nextHasAudio) {
                  scriptSections.push({
                    label: `Slide kế tiếp (Slide ${nextSlide.slideNum} — Script / Đáp án)`,
                    lines: nextSlide.lines,
                  });
                }
              }
            }

            const slideLabel = slideInfo
              ? `Slide ${slideInfo.slideNum}${slideInfo.title ? ` — ${slideInfo.title}` : ""}`
              : `Audio ${idx + 1}`;

            tracks.push({
              id: Buffer.from(`pptx:${fullPath}::${m.fileName}`).toString("base64url"),
              title: slideLabel,
              slideNum: slideInfo?.slideNum,
              slideHint: slideInfo ? `Slide ${slideInfo.slideNum}` : undefined,
              sourceFile: displayName,
              mimeType: AUDIO_EXT_MIME[mExt],
              kind: "pptx-media",
              filePath: fullPath,
              zipEntry: m.fileName,
              scriptSections,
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
    .map((f) => cleanDisplayFileName(path.relative(baseDir, f).replace(/\\/g, "/")));

  return { folder: folderName, slidesFound, tracks, availableFilesSample };
}
