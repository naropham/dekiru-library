import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { auth } from "@/lib/auth";
import { jsonError } from "@/lib/apiSecurity";

const MAX_RANGE_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB cap per Range request

function resolveKanjiLookAndLearnPdf(): string | null {
  const dir = path.join(process.cwd(), "data_sources", "kanji_look_and_learn");
  if (!fs.existsSync(dir)) return null;

  const pdfs = fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".pdf"))
    .map((f) => {
      const fullPath = path.join(dir, f);
      const stat = fs.statSync(fullPath);
      return { name: f, fullPath, size: stat.size };
    })
    .sort((a, b) => b.size - a.size);

  const mainBook =
    pdfs.find(
      (p) =>
        p.name.toLowerCase().includes("look and learn") &&
        !p.name.toLowerCase().includes("mục lục") &&
        !p.name.toLowerCase().includes("muc luc")
    ) ?? pdfs[0];

  return mainBook ? mainBook.fullPath : null;
}

export async function HEAD() {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse(null, { status: 401 });
  }

  const pdfPath = resolveKanjiLookAndLearnPdf();
  if (!pdfPath) {
    return new NextResponse(null, { status: 404 });
  }
  const { size } = fs.statSync(pdfPath);
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Bạn cần đăng nhập để truy cập tài liệu này.", 401);
  }

  const pdfPath = resolveKanjiLookAndLearnPdf();
  if (!pdfPath) {
    return jsonError("Không tìm thấy tài liệu PDF nguồn.", 404);
  }

  const { size } = fs.statSync(pdfPath);
  const rangeHeader = req.headers.get("range");

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match || (!match[1] && !match[2])) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    let start: number;
    let end: number;

    if (!match[1] && match[2]) {
      // Suffix byte range: bytes=-500
      const suffixLength = parseInt(match[2], 10);
      if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      }
      start = Math.max(0, size - suffixLength);
      end = size - 1;
    } else {
      start = parseInt(match[1], 10);
      end = match[2] ? Math.min(parseInt(match[2], 10), size - 1) : size - 1;
    }

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start > end ||
      start >= size
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    // Bound per-request chunk length to prevent RAM exhaustion DoS
    end = Math.min(end, start + MAX_RANGE_CHUNK_BYTES - 1, size - 1);
    const chunkLength = end - start + 1;

    const nodeStream = fs.createReadStream(pdfPath, { start, end });
    const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(chunkLength),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Stream full PDF without loading the entire file into memory
  const fullStream = fs.createReadStream(pdfPath);
  const webFullStream = Readable.toWeb(fullStream) as unknown as ReadableStream<Uint8Array>;
  return new NextResponse(webFullStream, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
