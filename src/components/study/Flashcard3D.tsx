"use client";

import { useState, useEffect, useCallback } from "react";
import { Volume2, RotateCw, ChevronLeft, ChevronRight, Keyboard } from "lucide-react";
import { KanjiItem, SrsRating, VocabItem } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { KanjiAnatomyHover, KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";

interface Flashcard3DProps {
  items: VocabItem[];
  lessonKanji?: KanjiItem[];
  bookSlug: string;
  lessonNumber: number;
  onCompleteDeck?: () => void;
}

export function Flashcard3D({
  items,
  lessonKanji,
  bookSlug,
  lessonNumber,
  onCompleteDeck,
}: Flashcard3DProps) {
  const { showFurigana, speechRate, rateSrsCard } = useApp();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const safeIndex = items.length ? index % items.length : 0;
  const item = items[safeIndex];

  const handleFlip = useCallback(() => {
    playSfx("pop");
    setFlipped((f) => !f);
  }, []);

  const handlePrev = useCallback(() => {
    if (!items.length) return;
    playSfx("pop");
    setFlipped(false);
    setIndex((i) => (i - 1 + items.length) % items.length);
  }, [items.length]);

  const handleNext = useCallback(
    (rating?: SrsRating) => {
      if (!items.length || !item) return;
      if (rating) {
        rateSrsCard(`${bookSlug}-${lessonNumber}-${item.id}`, rating);
        playSfx(rating === "again" ? "wrong" : "correct");
      } else {
        playSfx("pop");
      }
      setFlipped(false);
      if (safeIndex + 1 >= items.length) {
        onCompleteDeck?.();
        setIndex(0);
      } else {
        setIndex((i) => i + 1);
      }
    },
    [items.length, item, rateSrsCard, bookSlug, lessonNumber, safeIndex, onCompleteDeck]
  );

  const handleSpeakCurrent = useCallback(() => {
    if (!item) return;
    speakJapanese(item.kana, { rate: speechRate, audioUrl: item.audioUrl });
  }, [item, speechRate]);

  // Keyboard shortcuts: ← / → navigate, Space / ↑ / ↓ flip, S speak, 1-4 rate SRS
  useEffect(() => {
    if (!items.length) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        handleFlip();
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        handleSpeakCurrent();
      } else if (flipped) {
        if (e.key === "1") {
          e.preventDefault();
          handleNext("again");
        } else if (e.key === "2") {
          e.preventDefault();
          handleNext("hard");
        } else if (e.key === "3") {
          e.preventDefault();
          handleNext("good");
        } else if (e.key === "4") {
          e.preventDefault();
          handleNext("easy");
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [items.length, flipped, handlePrev, handleNext, handleFlip, handleSpeakCurrent]);

  if (!items.length || !item) return null;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5">
      {/* Progress bar */}
      <div className="flex w-full items-center justify-between text-xs font-semibold text-stone-500">
        <span className="tabular-nums">
          Thẻ {safeIndex + 1} / {items.length}
        </span>
        <div className="mx-3 h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8E2D6]">
          <div
            className="h-full rounded-full bg-[#1C1917] transition-all duration-300"
            style={{ width: `${((safeIndex + 1) / items.length) * 100}%` }}
          />
        </div>
        <span>Flashcard SRS</span>
      </div>

      {/* 3D Flip Card */}
      <div
        onClick={handleFlip}
        className="perspective-1200 w-full cursor-pointer select-none"
      >
        <div
          className={`preserve-3d relative h-[290px] w-full transition-transform duration-500 ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front Face */}
          <div
            className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FFFEFB] p-8 shadow-sm ${
              flipped ? "pointer-events-none" : ""
            }`}
          >
            <p className="font-jp text-center text-5xl font-bold text-stone-900">
              <KanjiAnatomyHover
                word={item.kanji}
                reading={item.kana}
                lessonKanji={lessonKanji}
                toggleOnClick={false}
              />
            </p>
            {showFurigana && item.kanji !== item.kana && (
              <p className="font-jp mt-2.5 text-lg font-medium text-stone-500">{item.kana}</p>
            )}
            {item.romaji && (
              <p className="mt-1 text-xs font-medium text-stone-400">{item.romaji}</p>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSpeakCurrent();
                }}
                className="btn-3d-white px-4 py-2 text-xs"
              >
                <Volume2 className="h-4 w-4" />
                Nghe phát âm (S)
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400">
                <RotateCw className="h-3.5 w-3.5" /> Nhấn hoặc bấm Space
              </span>
            </div>
          </div>

          {/* Back Face */}
          <div
            className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#FFFEFB] p-8 text-center shadow-sm ${
              flipped ? "" : "pointer-events-none"
            }`}
          >
            <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Nghĩa tiếng Việt
            </span>
            <p className="text-3xl font-bold text-stone-900">{item.meaning}</p>
            <p className="mt-1">
              <KanjiAnatomyHover
                word={item.kanji}
                reading={item.kana}
                meaning={item.meaning}
                lessonKanji={lessonKanji}
                toggleOnClick={false}
                className="font-jp text-sm font-medium text-stone-500"
              />
            </p>

            {item.exampleJp && (
              <div className="mt-4 w-full rounded-xl border border-[#EFEAE0] bg-[#FAF7F0] p-4 text-left">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-jp text-base font-semibold text-stone-900">
                      <KanjiTextWithHover
                        text={item.exampleJp}
                        lessonKanji={lessonKanji}
                        toggleOnClick={false}
                      />
                    </p>
                    {showFurigana && item.exampleKana && (
                      <p className="font-jp text-xs text-stone-400">
                        {item.exampleKana}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-medium text-stone-600">
                      {item.exampleVi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakJapanese(item.exampleJp, { rate: speechRate });
                    }}
                    className="shrink-0 rounded-lg border border-[#E5DFD3] bg-white p-2 text-stone-600 hover:border-stone-400 hover:text-stone-950"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation + SRS Controls */}
      {flipped ? (
        <div className="w-full space-y-2.5">
          <div className="grid w-full grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => handleNext("again")}
              className="rounded-lg border border-[#ECD0D1] bg-[#FDF5F5] px-2 py-2.5 text-xs font-semibold text-[#9E2E31] transition-colors hover:border-[#B83B3E] hover:bg-[#B83B3E] hover:text-white"
            >
              [1] Quên
            </button>
            <button
              type="button"
              onClick={() => handleNext("hard")}
              className="rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] px-2 py-2.5 text-xs font-semibold text-[#6B5437] transition-colors hover:border-[#6B5437] hover:bg-[#6B5437] hover:text-white"
            >
              [2] Khó
            </button>
            <button
              type="button"
              onClick={() => handleNext("good")}
              className="rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] px-2 py-2.5 text-xs font-semibold text-[#1F4B73] transition-colors hover:border-[#1F4B73] hover:bg-[#1F4B73] hover:text-white"
            >
              [3] Tốt (+5 XP)
            </button>
            <button
              type="button"
              onClick={() => handleNext("easy")}
              className="rounded-lg border border-[#CFE3D7] bg-[#F4FAF6] px-2 py-2.5 text-xs font-semibold text-[#23533C] transition-colors hover:border-[#2F6B4F] hover:bg-[#2F6B4F] hover:text-white"
            >
              [4] Rất dễ
            </button>
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={handlePrev} className="btn-3d-white px-4 py-1.5 text-xs">
              <ChevronLeft className="h-3.5 w-3.5" /> Trước (←)
            </button>
            <button type="button" onClick={handleFlip} className="btn-3d-white px-4 py-1.5 text-xs">
              Lật lại (Space)
            </button>
            <button type="button" onClick={() => handleNext()} className="btn-3d-white px-4 py-1.5 text-xs">
              Sau (→) <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            className="btn-3d-white px-4 py-2 text-sm"
          >
            <ChevronLeft className="h-4 w-4" /> Trước (←)
          </button>
          <button
            type="button"
            onClick={handleFlip}
            className="btn-3d-torii px-6 py-2 text-sm"
          >
            Lật xem nghĩa (Space)
          </button>
          <button
            type="button"
            onClick={() => handleNext()}
            className="btn-3d-white px-4 py-2 text-sm"
          >
            Sau (→) <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Keyboard Shortcuts Hint */}
      <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] px-3.5 py-1.5 text-[11px] font-medium text-stone-500">
        <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
          <Keyboard className="h-3.5 w-3.5" /> Phím tắt:
        </span>
        <span>
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">←</kbd>{" "}
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">→</kbd> Chuyển thẻ
        </span>
        <span>
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">Space</kbd> /{" "}
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">↑↓</kbd> Lật thẻ
        </span>
        <span>
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">S</kbd> Nghe phát âm
        </span>
        <span>
          <kbd className="rounded border border-[#DDD6C8] bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-700">1–4</kbd> Chấm SRS
        </span>
      </div>
    </div>
  );
}
