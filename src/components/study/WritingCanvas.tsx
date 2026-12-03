"use client";

import React, { useRef, useState, useEffect } from "react";
import { Eraser, Eye, EyeOff, RotateCcw } from "lucide-react";

interface WritingCanvasProps {
  character: string;
  size?: number;
}

export function WritingCanvas({ character, size = 260 }: WritingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
  };

  useEffect(() => {
    clearCanvas();
  }, [character]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#1E293B";
    setDrawing(true);
    setStrokeCount((s) => s + 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setDrawing(false);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative overflow-hidden rounded-3xl border-4 border-amber-200 bg-[#FFFDF7] shadow-inner"
        style={{ width: size, height: size }}
      >
        {/* Crosshair Genkouyoushi Grid */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-full w-px border-l-2 border-dashed border-amber-200/80" />
          <div className="absolute left-0 top-1/2 h-px w-full border-t-2 border-dashed border-amber-200/80" />
        </div>

        {/* Faint Character Guide */}
        {showGuide && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
            <span
              className="font-handwriting text-slate-300/65"
              style={{ fontSize: size * 0.68, lineHeight: 1 }}
            >
              {character}
            </span>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={size * 2}
          height={size * 2}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 h-full w-full touch-none cursor-crosshair"
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowGuide((g) => !g)}
          className="btn-3d-white px-3 py-1.5 text-xs"
        >
          {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showGuide ? "Ẩn nét mờ" : "Hiện nét mờ"}
        </button>
        <button
          type="button"
          onClick={clearCanvas}
          className="btn-3d-sun px-3 py-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Xóa viết lại
        </button>
        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
          <Eraser className="h-3 w-3" /> {strokeCount} nét
        </span>
      </div>
    </div>
  );
}
