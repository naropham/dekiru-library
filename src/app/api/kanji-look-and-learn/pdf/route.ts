import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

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

  // Pick the main Kanji Look and Learn textbook (largest PDF, excluding Mục lục)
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
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function GET(req: Request) {
  const pdfPath = resolveKanjiLookAndLearnPdf();
  if (!pdfPath) {
    return NextResponse.json(
      { error: "Kanji Look and Learn PDF not found in data_sources/kanji_look_and_learn/" },
      { status: 404 }
    );
  }

  const { size } = fs.statSync(pdfPath);
  const rangeHeader = req.headers.get("range");

  // Full HTTP Range support so PDF.js fetches ONLY the exact bytes of the requested page (~250KB)
  if (rangeHeader) {
    const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
    if (!match) {
      return new NextResponse("Invalid Range", { status: 416 });
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), size - 1) : size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const chunkLength = end - start + 1;
    const buffer = Buffer.alloc(chunkLength);
    const fd = fs.openSync(pdfPath, "r");
    try {
      fs.readSync(fd, buffer, 0, chunkLength, start);
    } finally {
      fs.closeSync(fd);
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 206,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(chunkLength),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  // Fallback full stream if client didn't send Range header
  const fileBuffer = fs.readFileSync(pdfPath);
  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
