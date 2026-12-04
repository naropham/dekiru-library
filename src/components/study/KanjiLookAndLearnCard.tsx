"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Eye, EyeOff, Maximize2, Loader2, Info } from "lucide-react";
import { KanjiKllEntry, lookupKanjiLookAndLearn } from "@/data/kanjiLookAndLearnMap";
import { SeraModal } from "@/components/ui/SeraModal";

interface PdfViewport {
  width: number;
  height: number;
}

interface PdfPageProxy {
  getViewport: (opts: { scale: number }) => PdfViewport;
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfViewport;
  }) => { promise: Promise<void> };
}

interface PdfDocProxy {
  getPage: (pageNum: number) => Promise<PdfPageProxy>;
}

const PDFJS_CDN_URL =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
const PDFJS_WORKER_URL =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

let cachedPdfDocPromise: Promise<PdfDocProxy> | null = null;
const memoryImageCache = new Map<number, string | "BLANK">();

export async function getKanjiPdfDoc(): Promise<PdfDocProxy> {
  if (!cachedPdfDocPromise) {
    cachedPdfDocPromise = (async () => {
      const dynamicImport = new Function("u", "return import(u)") as (
        url: string
      ) => Promise<{
        GlobalWorkerOptions: { workerSrc: string };
        getDocument: (params: Record<string, unknown>) => {
          promise: Promise<PdfDocProxy>;
        };
      }>;
      const pdfjs = await dynamicImport(PDFJS_CDN_URL);
      pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;

      const loadingTask = pdfjs.getDocument({
        url: "/api/kanji-look-and-learn/pdf",
        rangeChunkSize: 65536,
        disableAutoFetch: true,
        disableStream: true,
      });
      return loadingTask.promise;
    })();

    cachedPdfDocPromise.catch(() => {
      cachedPdfDocPromise = null;
    });
  }
  return cachedPdfDocPromise;
}

function isCanvasMostlyBlank(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  try {
    const data = ctx.getImageData(0, 0, width, height).data;
    let nonWhite = 0;
    const step = 16;
    const totalSamples = Math.floor(data.length / step);
    for (let i = 0; i < data.length; i += step) {
      if (data[i] < 235 || data[i + 1] < 235 || data[i + 2] < 235) {
        nonWhite++;
      }
    }
    return nonWhite / Math.max(1, totalSamples) < 0.006;
  } catch {
    return false;
  }
}

export async function renderCroppedKanjiFromPdf(
  entry: KanjiKllEntry
): Promise<string | "BLANK"> {
  const pdfDoc = await getKanjiPdfDoc();
  const page = await pdfDoc.getPage(entry.pdfPage);

  const viewport = page.getViewport({ scale: 2.0 });
  const fullCanvas = document.createElement("canvas");
  fullCanvas.width = Math.floor(viewport.width);
  fullCanvas.height = Math.floor(viewport.height);
  const fullCtx = fullCanvas.getContext("2d");
  if (!fullCtx) throw new Error("Canvas unavailable");

  await page.render({ canvasContext: fullCtx, viewport }).promise;

  const sx = Math.floor(fullCanvas.width * entry.crop.leftPct);
  const sy = Math.floor(fullCanvas.height * entry.crop.topPct);
  const sw = Math.floor(fullCanvas.width * entry.crop.widthPct);
  const sh = Math.floor(fullCanvas.height * entry.crop.heightPct);

  const cropCanvas = document.createElement("canvas");
  cropCanvas.width = sw;
  cropCanvas.height = sh;
  const cropCtx = cropCanvas.getContext("2d");
  if (!cropCtx) throw new Error("Crop canvas unavailable");

  cropCtx.fillStyle = "#ffffff";
  cropCtx.fillRect(0, 0, sw, sh);
  cropCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  if (isCanvasMostlyBlank(cropCtx, sw, sh)) {
    return "BLANK";
  }

  return cropCanvas.toDataURL("image/jpeg", 0.9);
}

interface KanjiLookAndLearnCardProps {
  char: string;
}

export function KanjiLookAndLearnCard({ char }: KanjiLookAndLearnCardProps) {
  const entry = lookupKanjiLookAndLearn(char);
  const [visible, setVisible] = useState(true);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [triedStatic, setTriedStatic] = useState(false);
  const [isBlankPage, setIsBlankPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Step 1: Always point directly to the fixed static image /kanji-kll/{num}.jpg first!
  useEffect(() => {
    if (!entry) return;
    setError(null);
    setIsBlankPage(false);
    setLoading(false);

    const cached = memoryImageCache.get(entry.num);
    if (cached === "BLANK") {
      setImgSrc(null);
      setIsBlankPage(true);
      setTriedStatic(true);
      return;
    }
    if (cached) {
      setImgSrc(cached);
      setTriedStatic(true);
      return;
    }

    setTriedStatic(false);
    setImgSrc(`/kanji-kll/${entry.num}.jpg`);
  }, [entry]);

  // Step 2: Only if static file /kanji-kll/{num}.jpg does not exist yet, extract once from PDF and permanently save it!
  const handleStaticImageError = async () => {
    if (!entry || triedStatic) return;
    setTriedStatic(true);
    setImgSrc(null);
    setLoading(true);
    setError(null);

    try {
      const result = await renderCroppedKanjiFromPdf(entry);
      memoryImageCache.set(entry.num, result);

      if (result === "BLANK") {
        setIsBlankPage(true);
        return;
      }

      setImgSrc(result);

      // Persist permanently to public/kanji-kll/{num}.jpg in local dev so it never needs PDF loading again
      fetch("/api/kanji-look-and-learn/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ num: entry.num, dataUrl: result }),
      }).catch(() => {
        // ignore in production/read-only mode
      });
    } catch {
      setError("Chưa có ảnh cố định cho chữ này và không thể đọc từ file PDF nguồn.");
    } finally {
      setLoading(false);
    }
  };

  if (!entry) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-zinc-200/70 bg-white/65 px-4 py-3 text-xs font-medium text-zinc-500">
        <Info className="h-4 w-4 shrink-0 text-zinc-400" />
        <span>
          Chữ <strong className="font-jp text-zinc-700">「{char}」</strong> không nằm trong bộ
          512 chữ của sách <em>Kanji Look and Learn</em> nên không có ảnh minh họa từ sách này.
        </span>
      </div>
    );
  }

  return (
    <div className="card-3d space-y-3 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-slate-800">
                Mở rộng từ sách Kanji Look and Learn
              </h3>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                #{entry.num} • Bài {entry.lesson}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Hình ảnh minh họa, câu chuyện nhớ, thứ tự nét và từ ghép mở rộng của chữ 「{entry.char}」.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {visible && imgSrc && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="btn-3d-white px-3 py-1.5 text-xs"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Phóng to
            </button>
          )}
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="btn-3d-white px-3 py-1.5 text-xs"
          >
            {visible ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Ẩn ảnh sách
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Hiện ảnh sách
              </>
            )}
          </button>
        </div>
      </div>

      {visible && (
        <div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white/80 py-10 text-xs font-semibold text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              Đang lưu cố định ảnh chữ 「{entry.char}」 (#{entry.num}) từ sách...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs font-semibold text-rose-700">
              {error}
            </div>
          ) : isBlankPage ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs font-semibold text-amber-800">
              Trang {entry.pdfPage} (chữ 「{entry.char}」 #{entry.num}) trong file PDF gốc bị trang trắng nên không có ảnh minh họa.
            </div>
          ) : imgSrc ? (
            <div
              onClick={() => setZoomOpen(true)}
              className="group relative cursor-zoom-in overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-white p-2 shadow-sm transition-all hover:border-amber-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgSrc}
                alt={`Kanji Look and Learn #${entry.num} - ${entry.char}`}
                onError={handleStaticImageError}
                className="mx-auto w-full max-w-4xl rounded-xl object-contain"
              />
            </div>
          ) : null}
        </div>
      )}

      <SeraModal
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`Kanji Look and Learn — 「${entry.char}」 (#${entry.num} • Bài ${entry.lesson})`}
        size="xl"
      >
        {imgSrc && (
          <div className="overflow-auto rounded-xl bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt={`Kanji Look and Learn #${entry.num} - ${entry.char}`}
              className="w-full rounded-lg object-contain"
            />
          </div>
        )}
      </SeraModal>
    </div>
  );
}
