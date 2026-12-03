"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Volume2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Shuffle,
} from "lucide-react";
import { KanjiItem, SrsRating } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface KanjiFlashcard3DProps {
  items: KanjiItem[];
  bookSlug: string;
  lessonNumber: number;
  onCompleteDeck?: () => void;
}

export function KanjiFlashcard3D({
  items,
  bookSlug,
  lessonNumber,
  onCompleteDeck,
}: KanjiFlashcard3DProps) {
  const { speechRate, rateSrsCard } = useApp();
  const [deck, setDeck] = useState<KanjiItem[]>(items);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setDeck(items);
    setIndex(0);
    setFlipped(false);
  }, [items]);

  const safeIndex = deck.length ? index % deck.length : 0;
  const item = deck[safeIndex];

  const handleFlip = useCallback(() => {
    playSfx("pop");
    setFlipped((f) => !f);
  }, []);

  const handlePrev = useCallback(() => {
    if (!deck.length) return;
    playSfx("pop");
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const handleNext = useCallback(
    (rating?: SrsRating) => {
      if (!deck.length || !item) return;
      if (rating) {
        rateSrsCard(`${bookSlug}-${lessonNumber}-${item.id}`, rating);
        playSfx(rating === "again" ? "wrong" : "correct");
      } else {
        playSfx("pop");
      }
      setFlipped(false);
      if (safeIndex + 1 >= deck.length) {
        onCompleteDeck?.();
        setIndex(0);
      } else {
        setIndex((i) => i + 1);
      }
    },
    [deck.length, item, rateSrsCard, bookSlug, lessonNumber, safeIndex, onCompleteDeck]
  );

  const handleSpeakCurrent = useCallback(() => {
    if (!item) return;
    const textToSpeak =
      item.compounds[0]?.reading || item.kunyomi[0]?.replace(/[()]/g, "") || item.onyomi[0] || item.char;
    speakJapanese(textToSpeak, { rate: speechRate });
  }, [item, speechRate]);

  const handleShuffle = () => {
    playSfx("pop");
    const copy = [...deck];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeck(copy);
    setIndex(0);
    setFlipped(false);
  };

  // Keyboard shortcuts: ← / → navigate, Space / ↑ / ↓ flip, S speak, 1-4 rate SRS
  useEffect(() => {
    if (!deck.length) return;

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
  }, [deck.length, flipped, handlePrev, handleNext, handleFlip, handleSpeakCurrent]);

  if (!deck.length || !item) return null;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5">
      {/* Progress & Shuffle Header */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-500">
        <span>
          Kanji {safeIndex + 1} / {deck.length}
        </span>
        <div className="mx-2 h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FF5A4E] to-[#FFC800] transition-all duration-300"
            style={{ width: `${((safeIndex + 1) / deck.length) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
              showHint
                ? "bg-rose-500 text-white"
                : "bg-white/90 text-slate-600 hover:bg-rose-50"
            }`}
          >
            {showHint ? "Đang hiện gợi ý" : "Gợi ý Hán Việt"}
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-sky-50"
          >
            <Shuffle className="h-3 w-3" /> Trộn thẻ
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div
        onClick={handleFlip}
        className="perspective-1200 w-full cursor-pointer select-none"
      >
        <div
          className={`preserve-3d relative h-[325px] w-full transition-transform duration-500 ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front Face */}
          <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-rose-200/80 bg-white/95 p-8 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
            <span className="mb-3 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
              {item.strokes} nét
            </span>
            <p className="font-jp text-center text-8xl font-black text-slate-900">
              {item.char}
            </p>
            {showHint && (
              <p className="mt-3 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                Hán Việt: {item.hanViet}
              </p>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSpeakCurrent();
                }}
                className="btn-3d-sky px-4 py-2 text-xs"
              >
                <Volume2 className="h-4 w-4" />
                Nghe ví dụ (S)
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                <RotateCw className="h-3.5 w-3.5" /> Nhấn hoặc Space để lật
              </span>
            </div>
          </div>

          {/* Back Face */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-3xl border border-emerald-200/80 bg-white/95 p-6 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <span className="font-jp text-3xl font-black text-slate-900">{item.char}</span>
                <span className="rounded-full bg-rose-100 px-3 py-0.5 text-xs font-black text-rose-700">
                  {item.hanViet}
                </span>
              </div>
              <p className="mt-1 text-xl font-extrabold text-emerald-700">{item.meaning}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-sky-50 px-3 py-2">
                <p className="text-[10px] font-black uppercase text-sky-700">Âm On</p>
                <p className="font-jp text-sm font-bold text-slate-800">
                  {item.onyomi.join("・") || "—"}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3 py-2">
                <p className="text-[10px] font-black uppercase text-emerald-700">Âm Kun</p>
                <p className="font-jp text-sm font-bold text-slate-800">
                  {item.kunyomi.join("・") || "—"}
                </p>
              </div>
            </div>

            <p className="rounded-xl bg-amber-50/90 px-3 py-2 text-xs font-semibold text-amber-900">
              💡 {item.mnemonic}
            </p>

            {item.compounds.length > 0 && (
              <div className="space-y-1.5">
                {item.compounds.slice(0, 2).map((c) => (
                  <div
                    key={c.word}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <span className="truncate">
                      <strong className="font-jp text-sm text-slate-900">{c.word}</strong>{" "}
                      <span className="font-jp text-sky-600">({c.reading})</span> —{" "}
                      <span className="font-semibold text-slate-600">{c.meaning}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakJapanese(c.reading, { rate: speechRate });
                      }}
                      className="ml-2 shrink-0 rounded-lg bg-sky-100 p-1.5 text-sky-700 hover:bg-sky-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation + SRS Rating */}
      {flipped ? (
        <div className="w-full space-y-2.5">
          <div className="grid w-full grid-cols-4 gap-2">
            <button onClick={() => handleNext("again")} className="btn-3d-torii px-2 py-2.5 text-xs">
              [1] Quên
            </button>
            <button onClick={() => handleNext("hard")} className="btn-3d-sun px-2 py-2.5 text-xs">
              [2] Khó
            </button>
            <button onClick={() => handleNext("good")} className="btn-3d-sky px-2 py-2.5 text-xs">
              [3] Tốt (+5 XP)
            </button>
            <button onClick={() => handleNext("easy")} className="btn-3d-meadow px-2 py-2.5 text-xs">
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
            className="btn-3d-meadow px-6 py-2 text-sm"
          >
            Lật xem Hán Việt & Nghĩa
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
      <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-zinc-200/70 bg-white/70 px-3.5 py-1.5 text-[11px] font-medium text-zinc-600 backdrop-blur-sm">
        <span className="inline-flex items-center gap-1 font-semibold text-zinc-800">
          <Keyboard className="h-3.5 w-3.5" /> Phím tắt:
        </span>
        <span>
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px]">←</kbd>{" "}
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px]">→</kbd> Chuyển thẻ
        </span>
        <span>
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd> Lật thẻ
        </span>
        <span>
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px]">S</kbd> Nghe ví dụ
        </span>
        <span>
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px]">1–4</kbd> Chấm SRS
        </span>
      </div>
    </div>
  );
}
