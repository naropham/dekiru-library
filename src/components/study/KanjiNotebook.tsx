"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Pen,
  Feather,
  Brush,
  Pencil,
  Highlighter,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Volume2,
  Check,
  BookOpen,
} from "lucide-react";
import { BookSlug, KanjiItem } from "@/types/dekiru";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface KanjiNotebookProps {
  kanjiItems: KanjiItem[];
  bookSlug: BookSlug;
  lessonNumber: number;
}

type ToolType = "pen" | "calligraphy" | "brush" | "pencil" | "highlighter" | "eraser";
type GridStyle = "kanji-box" | "grid" | "lined";

interface StrokePoint {
  x: number;
  y: number;
  w?: number; // dynamic width for calligraphy brush
}

interface NotebookStroke {
  tool: ToolType;
  color: string;
  size: number;
  points: StrokePoint[];
}

interface NotebookPageData {
  strokes: NotebookStroke[];
  label: string;
}

const TOTAL_PAGES = 10;
const LOGICAL_W = 1400;
const LOGICAL_H = 820;

const INK_COLORS = [
  { hex: "#18181b", name: "Đen mực" },
  { hex: "#1d4ed8", name: "Xanh dương" },
  { hex: "#dc2626", name: "Đỏ chấm bài" },
  { hex: "#15803d", name: "Xanh lá" },
  { hex: "#7c3aed", name: "Tím" },
  { hex: "#ea580c", name: "Cam" },
  { hex: "#78350f", name: "Nâu cổ điển" },
  { hex: "#db2777", name: "Hồng" },
];

const TOOLS: Array<{ id: ToolType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "pen", label: "Bút bi", icon: Pen },
  { id: "calligraphy", label: "Thanh đậm", icon: Feather },
  { id: "brush", label: "Bút lông", icon: Brush },
  { id: "pencil", label: "Bút chì", icon: Pencil },
  { id: "highlighter", label: "Bút nhớ", icon: Highlighter },
  { id: "eraser", label: "Tẩy", icon: Eraser },
];

function createEmptyPages(): NotebookPageData[] {
  return Array.from({ length: TOTAL_PAGES }, (_, idx) => ({
    strokes: [],
    label: `Trang ${idx + 1}`,
  }));
}

function drawSingleStroke(ctx: CanvasRenderingContext2D, stroke: NotebookStroke) {
  const pts = stroke.points;
  if (!pts.length) return;

  ctx.save();
  ctx.lineJoin = "round";

  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineCap = "round";
    ctx.lineWidth = stroke.size * 3.2;
  } else if (stroke.tool === "highlighter") {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = stroke.color;
    ctx.lineCap = "square";
    ctx.lineWidth = stroke.size * 3.4;
  } else if (stroke.tool === "pencil") {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = stroke.color;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.5, stroke.size * 0.85);
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.strokeStyle = stroke.color;
    ctx.lineCap = "round";
    ctx.lineWidth = stroke.size;
  }

  // Single dot click (Kanji 点 / dot stroke)
  if (pts.length === 1) {
    const r = (pts[0].w ?? ctx.lineWidth) / 2;
    ctx.beginPath();
    if (stroke.tool === "calligraphy") {
      ctx.ellipse(pts[0].x, pts[0].y, r * 1.25, r * 0.78, -0.56, 0, Math.PI * 2);
    } else {
      ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = stroke.tool === "eraser" ? "rgba(0,0,0,1)" : stroke.color;
    ctx.fill();
    ctx.restore();
    return;
  }

  // Variable-width smooth interpolated rendering for Calligraphy (Thanh đậm) & Brush (Bút lông)
  if (stroke.tool === "calligraphy" || stroke.tool === "brush") {
    ctx.fillStyle = stroke.color;
    const isCalligraphy = stroke.tool === "calligraphy";

    for (let i = 1; i < pts.length; i += 1) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const w0 = p0.w ?? stroke.size;
      const w1 = p1.w ?? stroke.size;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / 1.4));

      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const x = p0.x + dx * t;
        const y = p0.y + dy * t;
        const r = Math.max(0.7, (w0 + (w1 - w0) * t) / 2);

        ctx.beginPath();
        if (isCalligraphy) {
          // Chiseled Kanji calligraphy nib angled ~-32 deg for crisp thick/thin contrast
          ctx.ellipse(x, y, r * 1.18, r * 0.72, -0.56, 0, Math.PI * 2);
        } else {
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Smooth quadratic Bezier curve for pen, pencil, highlighter, eraser
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

function drawPaperGridOnCanvas(ctx: CanvasRenderingContext2D, style: GridStyle) {
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  if (style === "kanji-box") {
    const cell = 70;
    // Inner crosshairs (dashed)
    ctx.save();
    ctx.strokeStyle = "rgba(180, 198, 214, 0.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (let x = cell / 2; x < LOGICAL_W; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_H);
      ctx.stroke();
    }
    for (let y = cell / 2; y < LOGICAL_H; y += cell) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }
    ctx.restore();

    // Solid outer ô ly lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.48)";
    ctx.lineWidth = 1.1;
    for (let x = 0; x <= LOGICAL_W; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_H);
      ctx.stroke();
    }
    for (let y = 0; y <= LOGICAL_H; y += cell) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }
  } else if (style === "grid") {
    const step = 32;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= LOGICAL_W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_H);
      ctx.stroke();
    }
    for (let y = 0; y <= LOGICAL_H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }
  } else {
    // Lined notebook paper
    const row = 44;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.36)";
    ctx.lineWidth = 1;
    for (let y = row; y < LOGICAL_H; y += row) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(244, 63, 94, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, 0);
    ctx.lineTo(76, LOGICAL_H);
    ctx.stroke();
  }
}

export function KanjiNotebook({
  kanjiItems,
  bookSlug,
  lessonNumber,
}: KanjiNotebookProps) {
  const { speechRate } = useApp();
  const storageKey = `dekiru-kanji-notebook-v1-${bookSlug}-${lessonNumber}`;

  const [pages, setPages] = useState<NotebookPageData[]>(createEmptyPages);
  const [pageIdx, setPageIdx] = useState(0);
  const [redoStacks, setRedoStacks] = useState<Record<number, NotebookStroke[]>>({});
  const [tool, setTool] = useState<ToolType>("pen");
  const [color, setColor] = useState("#18181b");
  const [size, setSize] = useState(4);
  const [gridStyle, setGridStyle] = useState<GridStyle>("kanji-box");
  const [refKanji, setRefKanji] = useState<KanjiItem | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<NotebookStroke | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Load 10 saved notebook pages for this lesson
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === TOTAL_PAGES) {
          setPages(parsed);
          setPageIdx(0);
          setRedoStacks({});
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setPages(createEmptyPages());
    setPageIdx(0);
    setRedoStacks({});
  }, [storageKey]);

  const persistPages = useCallback(
    (nextPages: NotebookPageData[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextPages));
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 1200);
      } catch {
        // ignore quota errors
      }
    },
    [storageKey]
  );

  // Redraw ink canvas cleanly whenever current page or its strokes change
  const redrawCanvas = useCallback(
    (strokes: NotebookStroke[], activeStroke?: NotebookStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      for (const s of strokes) {
        drawSingleStroke(ctx, s);
      }
      if (activeStroke) {
        drawSingleStroke(ctx, activeStroke);
      }
    },
    []
  );

  const currentPage = pages[pageIdx] ?? pages[0];

  useEffect(() => {
    redrawCanvas(currentPage.strokes);
  }, [currentPage, redrawCanvas]);

  const getLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
    const y = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLogicalCoords(e);
    const now = performance.now();
    lastTimeRef.current = now;

    const initialWidth =
      tool === "calligraphy"
        ? Math.max(2.5, size * 1.45)
        : tool === "brush"
          ? Math.max(2, size * (e.pressure && e.pressure > 0 ? 0.6 + e.pressure * 1.4 : 1.45))
          : size;

    const newStroke: NotebookStroke = {
      tool,
      color,
      size,
      points: [{ ...pt, w: initialWidth }],
    };

    isDrawingRef.current = true;
    activeStrokeRef.current = newStroke;
    redrawCanvas(currentPage.strokes, newStroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getLogicalCoords(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    const dist = Math.hypot(dx, dy);

    // Filter tiny jitter (< 1.5 logical px)
    if (dist < 1.5) return;

    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    lastTimeRef.current = now;

    if (activeStrokeRef.current.tool === "calligraphy") {
      // Authentic Kanji thick-thin (Thanh đậm):
      // Downward / slow strokes press thick; horizontal / upward flicks glide thin!
      const speed = dist / dt;
      const base = activeStrokeRef.current.size;
      const uy = dy / Math.max(0.001, dist); // +1 straight down, -1 straight up, 0 horizontal
      const ux = Math.abs(dx) / Math.max(0.001, dist);

      let dirFactor = 1.0;
      if (uy > 0.25) {
        // Downward stroke (nét sổ dọc, phẩy, mác) -> đậm
        dirFactor = 1.15 + uy * 0.72;
      } else if (uy < -0.15) {
        // Upward flick (nét hất, móc lên) -> thanh mảnh
        dirFactor = Math.max(0.36, 0.72 + uy * 0.45);
      } else {
        // Horizontal stroke (nét ngang) -> thanh vừa sắc nét
        dirFactor = 0.78 + (1 - ux) * 0.3;
      }

      const speedFactor = Math.max(0.45, Math.min(1.25, 1.12 - speed * 0.28));
      const pressureFactor =
        e.pressure && e.pressure > 0 && e.pressure !== 0.5 ? 0.55 + e.pressure * 1.35 : 1;

      const targetW = Math.max(
        base * 0.32,
        Math.min(base * 2.35, base * dirFactor * speedFactor * pressureFactor)
      );
      const prevW = prev.w ?? base;
      pt.w = Math.round((prevW * 0.55 + targetW * 0.45) * 10) / 10;
    } else if (activeStrokeRef.current.tool === "brush") {
      const speed = dist / dt; // logical px per ms
      const base = activeStrokeRef.current.size;
      const pressureFactor =
        e.pressure && e.pressure > 0 && e.pressure !== 0.5 ? 0.5 + e.pressure * 1.5 : 1;
      const targetW = Math.max(
        base * 0.4,
        Math.min(base * 2.2, (base * 1.75 - speed * base * 0.35) * pressureFactor)
      );
      const prevW = prev.w ?? base;
      pt.w = Math.round((prevW * 0.65 + targetW * 0.35) * 10) / 10;
    }

    pts.push(pt);
    redrawCanvas(currentPage.strokes, activeStrokeRef.current);
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    isDrawingRef.current = false;
    activeStrokeRef.current = null;

    // Smooth calligraphic tail taper (Harai) at the end of Kanji thick-thin strokes
    if (finished.tool === "calligraphy" && finished.points.length >= 7) {
      const n = finished.points.length;
      const taperCount = Math.min(8, Math.max(3, Math.floor(n * 0.22)));
      for (let i = 0; i < taperCount; i += 1) {
        const idx = n - taperCount + i;
        const frac = (i + 1) / taperCount; // 0 -> 1 toward end tip
        const origW = finished.points[idx].w ?? finished.size;
        const factor = 1 - frac * 0.72; // smoothly taper down to 28% at the tip
        finished.points[idx].w = Math.max(1.1, Math.round(origW * factor * 10) / 10);
      }
    }

    setPages((prev) => {
      const next = prev.map((p, idx) =>
        idx === pageIdx ? { ...p, strokes: [...p.strokes, finished] } : p
      );
      persistPages(next);
      return next;
    });

    // Clear redo stack for this page once a new stroke is committed
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
  };

  const handleUndo = useCallback(() => {
    if (!currentPage.strokes.length) return;
    const removed = currentPage.strokes[currentPage.strokes.length - 1];
    const nextPages = pages.map((p, idx) =>
      idx === pageIdx ? { ...p, strokes: p.strokes.slice(0, -1) } : p
    );
    setPages(nextPages);
    persistPages(nextPages);
    setRedoStacks((rPrev) => ({
      ...rPrev,
      [pageIdx]: [...(rPrev[pageIdx] ?? []), removed],
    }));
  }, [currentPage.strokes, pageIdx, pages, persistPages]);

  const handleRedo = useCallback(() => {
    const stack = redoStacks[pageIdx] ?? [];
    if (!stack.length) return;
    const restored = stack[stack.length - 1];
    const nextPages = pages.map((p, idx) =>
      idx === pageIdx ? { ...p, strokes: [...p.strokes, restored] } : p
    );
    setPages(nextPages);
    persistPages(nextPages);
    setRedoStacks((rPrev) => ({
      ...rPrev,
      [pageIdx]: (rPrev[pageIdx] ?? []).slice(0, -1),
    }));
  }, [pageIdx, pages, persistPages, redoStacks]);

  // Keyboard shortcuts: Ctrl+Z (Undo) & Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if (key === "y" || (key === "z" && e.shiftKey)) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleClearCurrentPage = () => {
    if (!currentPage.strokes.length) return;
    setPages((prev) => {
      const next = prev.map((p, idx) => (idx === pageIdx ? { ...p, strokes: [] } : p));
      persistPages(next);
      return next;
    });
    setRedoStacks((prev) => ({ ...prev, [pageIdx]: [] }));
  };

  const handleExportPng = () => {
    const out = document.createElement("canvas");
    out.width = LOGICAL_W;
    out.height = LOGICAL_H;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    drawPaperGridOnCanvas(ctx, gridStyle);
    if (canvasRef.current) {
      ctx.drawImage(canvasRef.current, 0, 0);
    }

    const link = document.createElement("a");
    link.download = `dekiru-kanji-notebook-bai-${lessonNumber}-trang-${pageIdx + 1}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const canUndo = currentPage.strokes.length > 0;
  const canRedo = (redoStacks[pageIdx]?.length ?? 0) > 0;

  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_252px]">
      {/* LEFT: Wide 10-Page Japanese Ô Ly Notebook Sheet */}
      <div className="card-3d flex h-full flex-col overflow-hidden rounded-2xl p-3 sm:p-4">
        {/* Page Navigation Header (Pages 1..10) */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Trước
            </button>

            <div className="flex flex-wrap items-center gap-1">
              {pages.map((p, idx) => {
                const isCurrent = idx === pageIdx;
                const hasInk = p.strokes.length > 0;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPageIdx(idx)}
                    className={`relative flex h-7 min-w-[28px] items-center justify-center rounded-lg border px-2 text-xs font-bold transition-all ${
                      isCurrent
                        ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950"
                    }`}
                  >
                    {idx + 1}
                    {hasInk && (
                      <span
                        title="Trang có ghi chú"
                        className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ${
                          isCurrent ? "bg-emerald-400" : "bg-sky-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={pageIdx === TOTAL_PAGES - 1}
              onClick={() => setPageIdx((i) => Math.min(TOTAL_PAGES - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900 disabled:opacity-40"
            >
              Sau <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
            <span>
              Trang <strong className="text-zinc-900">{pageIdx + 1}</strong> / {TOTAL_PAGES} •{" "}
              {currentPage.strokes.length} nét
            </span>
            <kbd className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-500 sm:inline">
              Ctrl+Z
            </kbd>
            {savedNotice && (
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                ✓ Đã tự lưu
              </span>
            )}
          </div>
        </div>

        {/* Two-Layer Paper + Ink Canvas */}
        <div className="relative w-full overflow-hidden rounded-xl border-2 border-zinc-200/90 bg-[#fffdf7] shadow-inner">
          {/* Layer 1: Crisp SVG Ô ly Paper Background (NEVER erased by Eraser tool!) */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${LOGICAL_W} ${LOGICAL_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              {gridStyle === "kanji-box" && (
                <pattern
                  id="kanji-oly-pattern"
                  width="70"
                  height="70"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 35 0 L 35 70 M 0 35 L 70 35"
                    fill="none"
                    stroke="rgba(180,198,214,0.48)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <path
                    d="M 70 0 L 0 0 0 70"
                    fill="none"
                    stroke="rgba(148,163,184,0.52)"
                    strokeWidth="1.15"
                  />
                </pattern>
              )}
              {gridStyle === "grid" && (
                <pattern
                  id="small-grid-pattern"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="rgba(148,163,184,0.34)"
                    strokeWidth="1"
                  />
                </pattern>
              )}
              {gridStyle === "lined" && (
                <pattern
                  id="lined-notebook-pattern"
                  width="100"
                  height="44"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="44"
                    x2="100"
                    y2="44"
                    stroke="rgba(148,163,184,0.38)"
                    strokeWidth="1"
                  />
                </pattern>
              )}
            </defs>

            <rect
              width={LOGICAL_W}
              height={LOGICAL_H}
              fill={
                gridStyle === "kanji-box"
                  ? "url(#kanji-oly-pattern)"
                  : gridStyle === "grid"
                    ? "url(#small-grid-pattern)"
                    : "url(#lined-notebook-pattern)"
              }
            />
            {gridStyle === "lined" && (
              <line
                x1="76"
                y1="0"
                x2="76"
                y2={LOGICAL_H}
                stroke="rgba(244,63,94,0.35)"
                strokeWidth="1.5"
              />
            )}
          </svg>

          {/* Layer 2: Transparent Interactive Ink Canvas */}
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={`relative z-10 block aspect-[1400/820] w-full touch-none ${
              tool === "eraser" ? "cursor-cell" : "cursor-crosshair"
            }`}
          />
        </div>
      </div>

      {/* RIGHT: Full-Height Vertical Drawing Tool Dock (flush with Notebook top & bottom) */}
      <aside className="card-3d flex h-full flex-col justify-between gap-2.5 rounded-2xl p-3.5">
        <div className="space-y-3">
          {/* 1. Pen Styles & Eraser */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
              Loại bút & Tẩy
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TOOLS.map((t) => {
                const Icon = t.icon;
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? t.id === "eraser"
                          ? "border-rose-600 bg-rose-600 text-white"
                          : "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Ink Colors */}
          <div className="space-y-1.5 border-t border-zinc-200/70 pt-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
                Màu viết
              </p>
              <label
                title="Chọn màu tùy chỉnh"
                className="cursor-pointer rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-bold text-zinc-600 hover:border-zinc-900"
              >
                <span>+ Màu</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    if (tool === "eraser") setTool("pen");
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {INK_COLORS.map((c) => {
                const active = color.toLowerCase() === c.hex && tool !== "eraser";
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => {
                      setColor(c.hex);
                      if (tool === "eraser") setTool("pen");
                    }}
                    style={{ backgroundColor: c.hex }}
                    className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 ${
                      active
                        ? "scale-110 border-zinc-900 ring-2 ring-zinc-300"
                        : "border-white shadow-sm"
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Stroke Thickness */}
          <div className="space-y-1.5 border-t border-zinc-200/70 pt-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
                {tool === "eraser" ? "Cỡ tẩy" : "Cỡ nét"}
              </p>
              <span className="font-mono text-[11px] font-bold text-zinc-600">{size}px</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: "Mảnh", val: 2 },
                { label: "Vừa", val: 4 },
                { label: "Đậm", val: 7 },
                { label: "To", val: 11 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setSize(p.val)}
                  className={`rounded-md border py-1 text-[11px] font-bold transition-colors ${
                    size === p.val
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={1}
              max={18}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="h-1.5 w-full accent-zinc-900"
            />
          </div>

          {/* 4. Paper Grid Style */}
          <div className="space-y-1.5 border-t border-zinc-200/70 pt-2.5">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-zinc-400">
              <Grid3X3 className="h-3 w-3" /> Kiểu giấy ô ly
            </p>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: "kanji-box", label: "Ô Kanji" },
                  { id: "grid", label: "Ô nhỏ" },
                  { id: "lined", label: "Kẻ ngang" },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGridStyle(g.id)}
                  className={`rounded-md border py-1 text-[11px] font-bold transition-colors ${
                    gridStyle === g.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Actions: Undo (Ctrl+Z) / Redo / Clear / Export */}
          <div className="space-y-1.5 border-t border-zinc-200/70 pt-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
              Thao tác
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                title="Hoàn tác (Ctrl+Z)"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" /> Ctrl+Z
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={handleRedo}
                title="Làm lại (Ctrl+Y)"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900 disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" /> Làm lại
              </button>
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleClearCurrentPage}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa trang
              </button>
              <button
                type="button"
                onClick={handleExportPng}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
              >
                <Download className="h-3.5 w-3.5" /> Lưu PNG
              </button>
            </div>
          </div>
        </div>

        {/* 6. Compact Lesson Kanji Reference */}
        {kanjiItems.length > 0 && (
          <div className="space-y-2 border-t border-zinc-200/70 pt-2.5">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-zinc-400">
              <BookOpen className="h-3 w-3" /> Kanji Bài {lessonNumber}
            </p>
            <div className="flex flex-wrap gap-1">
              {kanjiItems.map((k) => {
                const active = refKanji?.id === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      setRefKanji(active ? null : k);
                      if (!active && k.compounds[0]) {
                        speakJapanese(k.compounds[0].reading, { rate: speechRate });
                      }
                    }}
                    className={`font-jp flex h-8 w-8 items-center justify-center rounded-lg border text-sm font-black transition-colors ${
                      active
                        ? "border-rose-500 bg-rose-50 text-rose-700"
                        : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-900"
                    }`}
                  >
                    {k.char}
                  </button>
                );
              })}
            </div>

            {refKanji && (
              <div className="space-y-1 rounded-xl border border-rose-200 bg-rose-50/80 p-2.5 text-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-jp font-black text-rose-700">
                    {refKanji.char} ({refKanji.hanViet})
                  </span>
                  {refKanji.compounds[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(refKanji.compounds[0].reading, { rate: speechRate })
                      }
                      className="rounded bg-white p-1 text-sky-700 hover:bg-sky-50"
                      title="Nghe từ ghép mẫu"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="font-semibold text-zinc-800">{refKanji.meaning}</p>
                <p className="font-jp text-[11px] font-medium text-sky-800">
                  On: {refKanji.onyomi.join("・") || "—"} • Kun:{" "}
                  {refKanji.kunyomi.join("・") || "—"}
                </p>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
