"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import type { N3KanjiEntry } from "@/data/jlpt/types";
import { getWordKanjiAnatomy } from "@/data/jlpt/n3KanjiAnatomy";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface N3KanjiQuizletDeckProps {
  tierLabel: string;
  entries: N3KanjiEntry[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function N3KanjiQuizletDeck({ tierLabel, entries }: N3KanjiQuizletDeckProps) {
  const { addXp, speechRate } = useApp();

  const [deck, setDeck] = useState<N3KanjiEntry[]>(entries);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownStts, setKnownStts] = useState<number[]>([]);
  const [reviewStts, setReviewStts] = useState<number[]>([]);
  const [showHanVietHint, setShowHanVietHint] = useState(true);
  const [reverseSide, setReverseSide] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);

  // Reset deck whenever the user switches tier (Siêu tủ / Tủ mạnh / Mở rộng / Tất cả)
  useEffect(() => {
    setDeck(entries);
    setIdx(0);
    setFlipped(false);
    setKnownStts([]);
    setReviewStts([]);
  }, [entries]);

  const current = deck[idx];
  const isFinished = deck.length > 0 && idx >= deck.length;

  const anatomyList = useMemo(() => {
    if (!current) return [];
    return getWordKanjiAnatomy(current.kanji, current.hanViet);
  }, [current]);

  const handleFlip = useCallback(() => {
    if (!current) return;
    setFlipped((prev) => {
      const next = !prev;
      if (next && autoSpeak) {
        speakJapanese(current.reading, { rate: speechRate });
      }
      return next;
    });
  }, [autoSpeak, current, speechRate]);

  const handleGrade = useCallback(
    (knewIt: boolean) => {
      if (!current) return;
      if (knewIt) {
        playSfx("correct");
        setKnownStts((prev) => (prev.includes(current.stt) ? prev : [...prev, current.stt]));
        addXp(5);
      } else {
        playSfx("wrong");
        setReviewStts((prev) => (prev.includes(current.stt) ? prev : [...prev, current.stt]));
      }
      setFlipped(false);
      setIdx((i) => i + 1);
    },
    [addXp, current]
  );

  // Keyboard shortcuts (Quizlet-style: Space = flip, 1/Left = Still learning, 2/Right = Know)
  useEffect(() => {
    if (isFinished || !current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.code === "Space") {
        e.preventDefault();
        handleFlip();
      } else if (e.key === "1" || e.key === "ArrowLeft") {
        e.preventDefault();
        handleGrade(false);
      } else if (e.key === "2" || e.key === "ArrowRight") {
        e.preventDefault();
        handleGrade(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, handleFlip, handleGrade, isFinished]);

  const startRetryUnlearned = () => {
    const reviewSet = new Set(reviewStts);
    const remaining = entries.filter((e) => reviewSet.has(e.stt));
    if (remaining.length === 0) return;
    setDeck(shuffle(remaining));
    setIdx(0);
    setFlipped(false);
    setReviewStts([]);
  };

  const resetAll = (doShuffle: boolean) => {
    setDeck(doShuffle ? shuffle(entries) : entries);
    setIdx(0);
    setFlipped(false);
    setKnownStts([]);
    setReviewStts([]);
  };

  const progressPct =
    deck.length > 0 ? Math.min(100, Math.round((idx / deck.length) * 100)) : 0;

  return (
    <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
      {/* Top Quizlet Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
            Quizlet • {tierLabel}
          </span>
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-900">
            Đã thuộc: {knownStts.length}
          </span>
          <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
            Cần học lại: {reviewStts.length}
          </span>
          <span className="text-zinc-500">
            Thẻ {Math.min(idx + 1, deck.length)} / {deck.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setShowHanVietHint((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
              showHanVietHint
                ? "border-sky-300 bg-sky-50 text-sky-900"
                : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            {showHanVietHint ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Gợi ý Hán Việt
          </button>
          <button
            type="button"
            onClick={() => {
              setReverseSide((v) => !v);
              setFlipped(false);
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
              reverseSide
                ? "border-violet-300 bg-violet-50 text-violet-900"
                : "border-zinc-200 bg-white text-zinc-600"
            }`}
            title="Đảo mặt trước/sau của thẻ"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {reverseSide ? "Đọc → Kanji" : "Kanji → Đọc"}
          </button>
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
              autoSpeak
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Tự đọc
          </button>
          <button
            type="button"
            onClick={() => resetAll(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
          >
            <Shuffle className="h-3.5 w-3.5" /> Trộn thẻ
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
        <div
          className="h-full rounded-full bg-zinc-900 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Finished Round Summary */}
      {isFinished ? (
        <div className="space-y-4 py-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-xl font-black text-zinc-950">
              Hoàn thành vòng thẻ {tierLabel}!
            </h3>
            <p className="mt-1 text-xs font-semibold text-zinc-600">
              Đã thuộc <strong className="text-emerald-700">{knownStts.length}</strong> thẻ • Cần
              ôn lại <strong className="text-amber-700">{reviewStts.length}</strong> thẻ
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {reviewStts.length > 0 && (
              <button
                type="button"
                onClick={startRetryUnlearned}
                className="btn-3d-meadow px-5 py-2 text-xs font-black"
              >
                <Sparkles className="h-4 w-4" /> Chỉ ôn lại {reviewStts.length} thẻ chưa thuộc
              </button>
            )}
            <button
              type="button"
              onClick={() => resetAll(true)}
              className="btn-3d-sky px-4 py-2 text-xs font-black"
            >
              <RotateCcw className="h-4 w-4" /> Học lại toàn bộ bộ thẻ
            </button>
          </div>
        </div>
      ) : current ? (
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Interactive Flashcard */}
          <div
            role="button"
            tabIndex={0}
            onClick={handleFlip}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleFlip();
            }}
            className={`min-h-[280px] cursor-pointer rounded-3xl border-2 p-6 shadow-sm transition-all sm:p-8 ${
              flipped
                ? "border-sky-300 bg-gradient-to-br from-white via-sky-50/40 to-amber-50/35"
                : "border-zinc-200/90 bg-white hover:border-zinc-900"
            }`}
          >
            {/* Card top metadata */}
            <div className="mb-4 flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-zinc-600">
                STT #{current.stt} • XH {current.freq} lần
              </span>
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">
                  {flipped ? "Mặt sau (Đáp án & Cấu tạo)" : "Bấm thẻ hoặc Space để lật"}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakJapanese(current.reading, { rate: speechRate });
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                  title="Nghe phát âm"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!flipped ? (
              /* FRONT SIDE */
              <div className="flex min-h-[190px] flex-col items-center justify-center space-y-3 text-center">
                {!reverseSide ? (
                  <>
                    <p className="font-jp text-5xl font-black tracking-wide text-zinc-950 sm:text-6xl">
                      {current.kanji}
                    </p>
                    {showHanVietHint && (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-900">
                        {current.hanViet}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-jp text-3xl font-black text-sky-800 sm:text-4xl">
                      {current.reading}
                    </p>
                    <p className="text-base font-bold text-zinc-800">{current.meaningVi}</p>
                    {showHanVietHint && (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase text-amber-900">
                        {current.hanViet}
                      </span>
                    )}
                  </>
                )}
              </div>
            ) : (
              /* BACK SIDE: Reading + Meaning + Full Kanji Anatomy */
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200/80 pb-3">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="font-jp text-3xl font-black text-zinc-950">
                      {current.kanji}
                    </span>
                    <span className="font-jp text-xl font-black text-sky-700">
                      {current.reading}
                    </span>
                  </div>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-black uppercase text-amber-900">
                    {current.hanViet}
                  </span>
                </div>

                <div>
                  <p className="text-base font-black text-zinc-950">{current.meaningVi}</p>
                  {current.tip && (
                    <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
                      💡 {current.tip}
                    </p>
                  )}
                </div>

                {/* Single-Kanji Anatomy Breakdown inside Back Side */}
                {anatomyList.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-zinc-200/80 bg-white/90 p-3">
                    <p className="text-[10.5px] font-black uppercase tracking-wide text-zinc-500">
                      Cấu tạo từng chữ Hán & Mẹo nhớ
                    </p>
                    <div className="space-y-2">
                      {anatomyList.map((a) => (
                        <div key={a.char} className="flex items-start gap-2.5 text-xs">
                          <span className="font-jp flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-base font-black text-white">
                            {a.char}
                          </span>
                          <div className="min-w-0">
                            <p className="font-black text-zinc-900">
                              {a.hanViet}{" "}
                              <span className="font-jp font-semibold text-sky-800">
                                • {a.components}
                              </span>
                            </p>
                            <p className="text-[11.5px] leading-relaxed text-zinc-600">
                              {a.mnemonic}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quizlet Grading Controls */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleGrade(false)}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-xs font-black text-amber-950 transition-all hover:border-amber-500 hover:bg-amber-100 sm:text-sm"
            >
              <X className="h-4 w-4 stroke-[3] text-amber-700" />
              Chưa thuộc (Phím 1 / ←)
            </button>
            <button
              type="button"
              onClick={() => handleGrade(true)}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3 text-xs font-black text-emerald-950 transition-all hover:border-emerald-600 hover:bg-emerald-100 sm:text-sm"
            >
              <Check className="h-4 w-4 stroke-[3] text-emerald-700" />
              Đã thuộc (Phím 2 / →)
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
