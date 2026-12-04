"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Hash,
  Video,
  Loader2,
} from "lucide-react";
import type { KanjiVgData } from "@/app/api/kanji-strokes/[hex]/route";
import { fetchKanjiVgData } from "@/lib/kanjiGrader";

interface KanjiStrokeGuideProps {
  character: string;
  compact?: boolean;
}

const SPEEDS = [
  { label: "0.6x", value: 0.6 },
  { label: "1x", value: 1 },
  { label: "1.6x", value: 1.6 },
] as const;

export function KanjiStrokeGuide({ character, compact = false }: KanjiStrokeGuideProps) {
  const [vg, setVg] = useState<KanjiVgData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x default
  const [showNumbers, setShowNumbers] = useState(true);

  // Playback cursor: activeStrokeIdx (0..N-1), strokeProgress (0..1)
  const [activeStrokeIdx, setActiveStrokeIdx] = useState(0);
  const [strokeProgress, setStrokeProgress] = useState(0);
  const [brushTip, setBrushTip] = useState<{ x: number; y: number } | null>(null);

  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const lengthsRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Keep latest mutable refs for smooth RAF loop
  const stateRef = useRef({
    idx: 0,
    prog: 0,
    pauseGap: 0,
    playing: true,
    speed: 1,
    total: 0,
  });

  stateRef.current.playing = isPlaying;
  stateRef.current.speed = SPEEDS[speedIdx].value;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    setVg(null);
    setActiveStrokeIdx(0);
    setStrokeProgress(0);
    setBrushTip(null);
    pathRefs.current = [];
    lengthsRef.current = [];
    stateRef.current.idx = 0;
    stateRef.current.prog = 0;
    stateRef.current.pauseGap = 0;
    stateRef.current.total = 0;

    fetchKanjiVgData(character).then((data) => {
      if (cancelled) return;
      if (data && data.strokes.length > 0) {
        setVg(data);
        stateRef.current.total = data.strokes.length;
        setIsPlaying(true);
      } else {
        setError(true);
        setIsPlaying(false);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [character]);

  // Measure SVG path lengths once rendered
  useEffect(() => {
    if (!vg) return;
    lengthsRef.current = vg.strokes.map((_, i) => {
      const el = pathRefs.current[i];
      if (!el) return 60;
      try {
        return Math.max(el.getTotalLength(), 8);
      } catch {
        return 60;
      }
    });
  }, [vg]);

  // Smooth RAF animation loop
  useEffect(() => {
    if (!vg || vg.strokes.length === 0) return;

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.08);
      lastTimeRef.current = now;

      const s = stateRef.current;
      if (s.playing && s.total > 0) {
        if (s.pauseGap > 0) {
          s.pauseGap -= dt;
        } else {
          const curLen = lengthsRef.current[s.idx] ?? 50;
          // Normalize duration by stroke length (short stroke ~0.38s, long stroke ~0.85s)
          const strokeDuration = Math.max(0.36, Math.min(0.9, curLen / 85)) / s.speed;
          s.prog += dt / strokeDuration;

          if (s.prog >= 1) {
            if (s.idx < s.total - 1) {
              s.idx += 1;
              s.prog = 0;
              s.pauseGap = 0.16 / s.speed;
            } else {
              // Finished final stroke -> hold briefly and loop or stop cleanly
              s.prog = 1;
              s.playing = false;
              setIsPlaying(false);
            }
          }

          setActiveStrokeIdx(s.idx);
          setStrokeProgress(s.prog);

          const el = pathRefs.current[s.idx];
          if (el && s.prog > 0 && s.prog < 1) {
            try {
              const pt = el.getPointAtLength(curLen * s.prog);
              setBrushTip({ x: pt.x, y: pt.y });
            } catch {
              setBrushTip(null);
            }
          } else {
            setBrushTip(null);
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    lastTimeRef.current = null;
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [vg]);

  const handleReplay = useCallback(() => {
    stateRef.current.idx = 0;
    stateRef.current.prog = 0;
    stateRef.current.pauseGap = 0;
    stateRef.current.playing = true;
    setActiveStrokeIdx(0);
    setStrokeProgress(0);
    setBrushTip(null);
    setIsPlaying(true);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const s = stateRef.current;
    if (!s.playing && s.idx >= s.total - 1 && s.prog >= 1) {
      handleReplay();
      return;
    }
    const next = !s.playing;
    s.playing = next;
    setIsPlaying(next);
  }, [handleReplay]);

  const handleStep = useCallback((delta: number) => {
    const s = stateRef.current;
    if (s.total === 0) return;
    const nextIdx = Math.max(0, Math.min(s.total - 1, s.idx + delta));
    s.idx = nextIdx;
    s.prog = 1;
    s.pauseGap = 0;
    s.playing = false;
    setIsPlaying(false);
    setActiveStrokeIdx(nextIdx);
    setStrokeProgress(1);
    setBrushTip(null);
  }, []);

  const totalStrokes = vg?.strokeCount ?? 0;
  const overallPct =
    totalStrokes > 0
      ? Math.min(100, Math.round(((activeStrokeIdx + strokeProgress) / totalStrokes) * 100))
      : 0;

  const boxSize = compact ? 132 : 156;

  return (
    <div className="w-full rounded-2xl border border-rose-200/80 bg-gradient-to-b from-white/95 to-rose-50/40 p-3.5 shadow-sm">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
            <Video className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-zinc-900">
              Video hướng dẫn viết 「{character}」
            </p>
            {vg && (
              <p className="text-[10px] font-semibold text-zinc-500">
                Nét {Math.min(activeStrokeIdx + 1, totalStrokes)} / {totalStrokes} • Theo chuẩn KanjiVG
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            title="Đổi tốc độ phát"
            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-extrabold text-zinc-700 hover:border-rose-300 hover:text-rose-600"
          >
            {SPEEDS[speedIdx].label}
          </button>
          <button
            type="button"
            onClick={() => setShowNumbers((v) => !v)}
            title="Ẩn/hiện số thứ tự nét"
            className={`rounded-lg border px-1.5 py-1 text-[10px] font-bold transition-colors ${
              showNumbers
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-zinc-200 bg-white text-zinc-500"
            }`}
          >
            <Hash className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Mini Video Stage */}
      <div className="flex flex-col items-center gap-2.5">
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-2xl border-2 border-zinc-800/15 bg-[#FFFDF8] shadow-inner"
          style={{ width: boxSize, height: boxSize }}
        >
          {/* Genkouyoushi crosshair */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/2 top-0 h-full w-px border-l border-dashed border-rose-200/90" />
            <div className="absolute left-0 top-1/2 h-px w-full border-t border-dashed border-rose-200/90" />
          </div>

          {loading ? (
            <div className="flex flex-col items-center gap-1.5 text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin text-rose-500" />
              <span className="text-[10px] font-bold">Đang tải nét viết...</span>
            </div>
          ) : error || !vg ? (
            <div className="flex flex-col items-center gap-1 px-3 text-center">
              <span className="font-handwriting text-5xl text-zinc-700">{character}</span>
              <span className="text-[10px] font-semibold text-zinc-400">
                Không tải được dữ liệu nét (kiểm tra mạng)
              </span>
            </div>
          ) : (
            <svg
              viewBox="0 0 109 109"
              className="relative z-10 h-full w-full p-2"
              aria-label={`Hoạt ảnh hướng dẫn viết chữ ${character}`}
            >
              {/* Faint background template strokes */}
              <g fill="none" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
                {vg.strokes.map((st) => (
                  <path key={`bg-${st.index}`} d={st.d} />
                ))}
              </g>

              {/* Animated ink strokes */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {vg.strokes.map((st, idx) => {
                  const len = lengthsRef.current[idx] ?? 120;
                  let dashOffset = len;
                  let strokeColor = "#1E293B";
                  let strokeWidth = 4.6;

                  if (idx < activeStrokeIdx) {
                    dashOffset = 0;
                  } else if (idx === activeStrokeIdx) {
                    dashOffset = len * (1 - strokeProgress);
                    strokeColor = "#E11D48";
                    strokeWidth = 5.4;
                  }

                  return (
                    <path
                      key={`fg-${st.index}`}
                      ref={(el) => {
                        pathRefs.current[idx] = el;
                      }}
                      d={st.d}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeDasharray={len}
                      strokeDashoffset={dashOffset}
                      style={{
                        opacity: idx <= activeStrokeIdx ? 1 : 0,
                      }}
                    />
                  );
                })}
              </g>

              {/* Glowing red brush tip following active stroke */}
              {brushTip && (
                <g>
                  <circle cx={brushTip.x} cy={brushTip.y} r="5.2" fill="rgba(225, 29, 72, 0.25)" />
                  <circle cx={brushTip.x} cy={brushTip.y} r="2.7" fill="#E11D48" />
                </g>
              )}

              {/* Stroke order numbers */}
              {showNumbers &&
                vg.strokes.map((st, idx) => {
                  if (st.numX === undefined || st.numY === undefined) return null;
                  const isActive = idx === activeStrokeIdx;
                  const isDone = idx < activeStrokeIdx;
                  return (
                    <text
                      key={`num-${st.index}`}
                      x={st.numX}
                      y={st.numY}
                      fontSize={isActive ? "8.5" : "6.8"}
                      fontWeight={isActive ? "900" : "700"}
                      fill={isActive ? "#E11D48" : isDone ? "#64748B" : "#CBD5E1"}
                      style={{ userSelect: "none" }}
                    >
                      {st.index}
                    </text>
                  );
                })}
            </svg>
          )}
        </div>

        {/* Video Progress Bar */}
        {vg && (
          <div className="w-full space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-75"
                style={{ width: `${overallPct}%` }}
              />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={activeStrokeIdx === 0 && strokeProgress === 0}
                title="Lùi 1 nét"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-bold text-white shadow-sm hover:bg-zinc-800"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Phát
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={activeStrokeIdx >= totalStrokes - 1 && strokeProgress >= 1}
                title="Tới 1 nét"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleReplay}
                title="Xem lại từ đầu"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
