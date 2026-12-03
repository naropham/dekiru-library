"use client";

import React, { useState, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  Volume2,
  Sparkles,
} from "lucide-react";
import { BookSlug, KanjiItem } from "@/types/dekiru";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

type KanjiQuizMode = "mixed" | "kanji-to-meaning" | "meaning-to-kanji" | "reading";

interface GeneratedKanjiQuestion {
  kanji: KanjiItem;
  kind: "kanji-to-meaning" | "meaning-to-kanji" | "reading";
  promptLabel: string;
  promptMain: string;
  promptSub?: string;
  options: string[];
  correctIndex: number;
  speakText?: string;
}

interface KanjiQuizProps {
  items: KanjiItem[];
  bookSlug: BookSlug;
  lessonNumber: number;
  onCompleteQuiz?: (scorePct: number) => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(
  targetItems: KanjiItem[],
  poolItems: KanjiItem[],
  mode: KanjiQuizMode
): GeneratedKanjiQuestion[] {
  const ordered = shuffleArray(targetItems);

  return ordered.map((kanji, idx) => {
    let kind: "kanji-to-meaning" | "meaning-to-kanji" | "reading";
    if (mode === "mixed") {
      const cycle: ("kanji-to-meaning" | "meaning-to-kanji" | "reading")[] = [
        "kanji-to-meaning",
        "meaning-to-kanji",
        "reading",
      ];
      kind = cycle[idx % 3];
    } else {
      kind = mode;
    }

    // Fallback if kanji has no compound word for reading mode
    if (kind === "reading" && (!kanji.compounds || kanji.compounds.length === 0)) {
      kind = "kanji-to-meaning";
    }

    const distractorsPool = shuffleArray(poolItems.filter((k) => k.id !== kanji.id));

    if (kind === "kanji-to-meaning") {
      const correctStr = `${kanji.hanViet} — ${kanji.meaning}`;
      const distractors = distractorsPool
        .map((d) => `${d.hanViet} — ${d.meaning}`)
        .filter((s, i, a) => s !== correctStr && a.indexOf(s) === i)
        .slice(0, 3);
      const options = shuffleArray([correctStr, ...distractors]);
      return {
        kanji,
        kind,
        promptLabel: "Chọn Hán Việt & Nghĩa đúng của chữ Kanji sau:",
        promptMain: kanji.char,
        promptSub: `${kanji.strokes} nét`,
        options,
        correctIndex: options.indexOf(correctStr),
        speakText: kanji.compounds[0]?.reading || kanji.kunyomi[0]?.replace(/[()]/g, ""),
      };
    }

    if (kind === "meaning-to-kanji") {
      const correctStr = kanji.char;
      const distractors = distractorsPool
        .map((d) => d.char)
        .filter((s, i, a) => s !== correctStr && a.indexOf(s) === i)
        .slice(0, 3);
      const options = shuffleArray([correctStr, ...distractors]);
      return {
        kanji,
        kind,
        promptLabel: "Chọn chữ Kanji tương ứng với Hán Việt & Nghĩa sau:",
        promptMain: kanji.hanViet,
        promptSub: kanji.meaning,
        options,
        correctIndex: options.indexOf(correctStr),
        speakText: kanji.compounds[0]?.reading || kanji.kunyomi[0]?.replace(/[()]/g, ""),
      };
    }

    // reading mode (compound reading)
    const comp = kanji.compounds[0];
    const correctStr = comp.reading;
    const distractorReadings: string[] = [];
    for (const d of distractorsPool) {
      const r = d.compounds[0]?.reading || d.kunyomi[0]?.replace(/[()]/g, "") || d.onyomi[0];
      if (r && r !== correctStr && !distractorReadings.includes(r)) {
        distractorReadings.push(r);
      }
      if (distractorReadings.length >= 3) break;
    }
    const options = shuffleArray([correctStr, ...distractorReadings]);
    return {
      kanji,
      kind: "reading",
      promptLabel: "Chọn cách đọc Hiragana đúng của từ ghép sau:",
      promptMain: comp.word,
      promptSub: `Nghĩa: ${comp.meaning}`,
      options,
      correctIndex: options.indexOf(correctStr),
      speakText: comp.reading,
    };
  });
}

export function KanjiQuiz({
  items,
  bookSlug,
  lessonNumber,
  onCompleteQuiz,
}: KanjiQuizProps) {
  const { speechRate, addMistake } = useApp();
  const [mode, setMode] = useState<KanjiQuizMode>("mixed");
  const [questions, setQuestions] = useState<GeneratedKanjiQuestion[]>(() =>
    buildQuestions(items, items, "mixed")
  );
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongKanji, setWrongKanji] = useState<KanjiItem[]>([]);
  const [finished, setFinished] = useState(false);

  const startRound = useCallback(
    (targetList: KanjiItem[], nextMode: KanjiQuizMode) => {
      setQuestions(buildQuestions(targetList, items, nextMode));
      setQIdx(0);
      setSelectedOpt(null);
      setCorrectCount(0);
      setWrongKanji([]);
      setFinished(false);
    },
    [items]
  );

  useEffect(() => {
    startRound(items, mode);
  }, [items, mode, startRound]);

  const currentQ = questions[qIdx];

  const handleSelect = useCallback(
    (optIdx: number) => {
      if (selectedOpt !== null || !currentQ) return;
      setSelectedOpt(optIdx);

      if (optIdx === currentQ.correctIndex) {
        playSfx("correct");
        setCorrectCount((c) => c + 1);
      } else {
        playSfx("wrong");
        setWrongKanji((prev) =>
          prev.some((k) => k.id === currentQ.kanji.id) ? prev : [...prev, currentQ.kanji]
        );
        addMistake({
          bookSlug,
          lessonNumber,
          prompt: `Kanji ${currentQ.kanji.char}: ${currentQ.promptLabel} (${currentQ.promptMain})`,
          correctAnswer: currentQ.options[currentQ.correctIndex],
          userAnswer: currentQ.options[optIdx],
          explanation: `${currentQ.kanji.char} (${currentQ.kanji.hanViet} — ${currentQ.kanji.meaning}). On: ${currentQ.kanji.onyomi.join("・") || "—"} | Kun: ${currentQ.kanji.kunyomi.join("・") || "—"}`,
        });
      }
    },
    [selectedOpt, currentQ, addMistake, bookSlug, lessonNumber]
  );

  const handleNext = useCallback(() => {
    if (qIdx + 1 >= questions.length) {
      const scorePct = Math.round((correctCount / Math.max(1, questions.length)) * 100);
      setFinished(true);
      onCompleteQuiz?.(scorePct);
      playSfx(scorePct >= 70 ? "celebrate" : "wrong");
      if (scorePct >= 70) {
        confetti({ particleCount: 75, spread: 75, origin: { y: 0.65 } });
      }
    } else {
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
    }
  }, [qIdx, questions.length, correctCount, onCompleteQuiz]);

  // Keyboard shortcuts: 1-4 pick option, Enter / ArrowRight go next
  useEffect(() => {
    if (finished || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (selectedOpt === null) {
        const num = Number(e.key);
        if (num >= 1 && num <= currentQ.options.length) {
          e.preventDefault();
          handleSelect(num - 1);
        }
      } else if (e.key === "Enter" || e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, currentQ, selectedOpt, handleSelect, handleNext]);

  if (!items.length) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Quiz Mode Selector */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2 p-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Sparkles className="h-3.5 w-3.5 text-rose-500" /> Dạng kiểm tra ({items.length} chữ Kanji):
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "mixed" as KanjiQuizMode, label: "Hỗn hợp" },
            { id: "kanji-to-meaning" as KanjiQuizMode, label: "Kanji → Nghĩa" },
            { id: "meaning-to-kanji" as KanjiQuizMode, label: "Nghĩa → Kanji" },
            { id: "reading" as KanjiQuizMode, label: "Cách đọc từ ghép" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === m.id
                  ? "bg-zinc-900 text-white"
                  : "bg-white/80 text-zinc-600 hover:bg-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quiz Card */}
      <div className="card-3d p-6 sm:p-7">
        {finished ? (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 text-amber-500">
              <Trophy className="h-11 w-11" />
            </div>
            <h2 className="text-2xl font-black text-slate-800">
              Hoàn thành Kiểm tra Kanji Bài {lessonNumber}!
            </h2>
            <p className="text-lg font-extrabold text-emerald-600">
              Đúng {correctCount} / {questions.length} chữ (
              {Math.round((correctCount / Math.max(1, questions.length)) * 100)}%)
            </p>

            {wrongKanji.length > 0 && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-left">
                <p className="text-xs font-black uppercase text-rose-700">
                  Các chữ Kanji cần ôn lại ({wrongKanji.length} chữ):
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {wrongKanji.map((wk) => (
                    <span
                      key={wk.id}
                      className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                    >
                      <strong className="font-jp text-base text-rose-600">{wk.char}</strong>{" "}
                      ({wk.hanViet} — {wk.meaning})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {wrongKanji.length > 0 && (
                <button
                  type="button"
                  onClick={() => startRound(wrongKanji, mode)}
                  className="btn-3d-torii text-sm"
                >
                  <RotateCcw className="h-4 w-4" /> Chỉ ôn lại {wrongKanji.length} chữ sai
                </button>
              )}
              <button
                type="button"
                onClick={() => startRound(items, mode)}
                className="btn-3d-meadow text-sm"
              >
                <RotateCcw className="h-4 w-4" /> Làm lại tất cả {items.length} chữ
              </button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="space-y-5">
            {/* Progress */}
            <div className="flex items-center justify-between text-xs font-black text-slate-500">
              <span>
                Câu {qIdx + 1} / {questions.length}
              </span>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
                Đúng: {correctCount}
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF5A4E] to-[#FFC800] transition-all"
                style={{ width: `${((qIdx + 1) / questions.length) * 100}%` }}
              />
            </div>

            {/* Prompt Box */}
            <div className="rounded-2xl bg-rose-50/70 p-6 text-center">
              <p className="text-xs font-bold text-rose-700">{currentQ.promptLabel}</p>
              <p
                className={`mt-2 font-black text-slate-900 ${
                  currentQ.kind === "kanji-to-meaning"
                    ? "font-jp text-7xl"
                    : currentQ.kind === "reading"
                    ? "font-jp text-4xl"
                    : "text-3xl text-rose-600"
                }`}
              >
                {currentQ.promptMain}
              </p>
              {currentQ.promptSub && (
                <p className="mt-1.5 text-sm font-bold text-slate-600">{currentQ.promptSub}</p>
              )}
            </div>

            {/* Options Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt, idx) => {
                let style = "border-slate-200 bg-white text-slate-800 hover:border-rose-400";
                if (selectedOpt !== null) {
                  if (idx === currentQ.correctIndex) {
                    style = "border-emerald-500 bg-emerald-50 text-emerald-900";
                  } else if (idx === selectedOpt) {
                    style = "border-rose-500 bg-rose-50 text-rose-900";
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelect(idx)}
                    className={`rounded-2xl border-2 p-4 text-left transition-all ${style} ${
                      currentQ.kind === "meaning-to-kanji"
                        ? "text-center font-jp text-4xl font-black"
                        : "font-jp text-base font-bold"
                    }`}
                  >
                    <span className="mr-2 inline-block text-xs font-black opacity-60">
                      [{idx + 1}]
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Kanji Card Breakdown */}
            {selectedOpt !== null && (
              <div className="space-y-3 rounded-2xl border-2 border-slate-100 bg-slate-50/90 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {selectedOpt === currentQ.correctIndex ? (
                    <span className="inline-flex items-center gap-1.5 font-black text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" /> Chính xác!
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-black text-rose-600">
                      <XCircle className="h-5 w-5" /> Chưa chính xác (Đã lưu vào Sổ lỗi sai)
                    </span>
                  )}

                  {currentQ.speakText && (
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentQ.speakText!, { rate: speechRate })}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700 hover:bg-sky-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe từ ghép
                    </button>
                  )}
                </div>

                <div className="text-xs font-semibold text-slate-600">
                  <span className="font-jp text-base font-black text-slate-900">
                    {currentQ.kanji.char}
                  </span>{" "}
                  <span className="text-rose-600">({currentQ.kanji.hanViet})</span> —{" "}
                  {currentQ.kanji.meaning} • On:{" "}
                  <span className="font-jp">{currentQ.kanji.onyomi.join("・") || "—"}</span> • Kun:{" "}
                  <span className="font-jp">{currentQ.kanji.kunyomi.join("・") || "—"}</span>
                  <p className="mt-1 text-amber-800">💡 {currentQ.kanji.mnemonic}</p>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-3d-meadow w-full text-sm"
                >
                  {qIdx + 1 >= questions.length
                    ? "Xem kết quả kiểm tra Kanji"
                    : "Câu tiếp theo (Enter / →)"}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
