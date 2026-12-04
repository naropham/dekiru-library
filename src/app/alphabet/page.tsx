"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Volume2, Gamepad2, Sparkles, CheckCircle2, XCircle, Shuffle } from "lucide-react";
import { HIRAGANA_LIST, KATAKANA_LIST } from "@/data/kana";
import { KanaChar } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { WritingCanvas } from "@/components/study/WritingCanvas";
import { useApp } from "@/context/AppContext";
import { SeraCard } from "@/components/ui/SeraCard";
import { SeraTabs } from "@/components/ui/SeraTabs";
import { SeraButton } from "@/components/ui/SeraButton";
import { SeraModal } from "@/components/ui/SeraModal";

interface QuizQuestion {
  target: KanaChar;
  options: KanaChar[];
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRandomQuizQuestion(pool: KanaChar[], prevChar?: string): QuizQuestion {
  const candidates =
    pool.length > 1 && prevChar ? pool.filter((c) => c.char !== prevChar) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];

  // Pick 3 completely random distractors with distinct characters & romaji
  const distractorCandidates = shuffleArray(
    pool.filter((c) => c.char !== target.char && c.romaji !== target.romaji)
  );
  const distractors: KanaChar[] = [];
  const usedRomaji = new Set<string>([target.romaji]);
  for (const item of distractorCandidates) {
    if (!usedRomaji.has(item.romaji)) {
      distractors.push(item);
      usedRomaji.add(item.romaji);
      if (distractors.length === 3) break;
    }
  }

  // Shuffle all 4 choices so the correct answer changes position every single question
  const options = shuffleArray([target, ...distractors]);
  return { target, options };
}

export default function AlphabetPage() {
  const { addXp, speechRate } = useApp();
  const [script, setScript] = useState<"hiragana" | "katakana">("hiragana");
  const [mode, setMode] = useState<"chart" | "quiz">("chart");
  const [showDakuon, setShowDakuon] = useState(false);
  const [modalChar, setModalChar] = useState<KanaChar | null>(null);

  const list = useMemo(() => {
    const base = script === "hiragana" ? HIRAGANA_LIST : KATAKANA_LIST;
    return showDakuon ? base : base.filter((c) => c.group === "seion");
  }, [script, showDakuon]);

  // Quiz state (deterministic initial value for SSR, randomized immediately on client)
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuizQuestion>(() => ({
    target: HIRAGANA_LIST[0],
    options: HIRAGANA_LIST.slice(0, 4),
  }));

  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  const loadNextQuestion = useCallback(
    (pool: KanaChar[], prevChar?: string) => {
      clearPendingTimer();
      setQuizFeedback(null);
      setSelectedChar(null);
      setQuestion(buildRandomQuizQuestion(pool, prevChar));
    },
    [clearPendingTimer]
  );

  // Randomize fresh question whenever pool changes or when entering Quiz mode
  useEffect(() => {
    loadNextQuestion(list);
    return clearPendingTimer;
  }, [list, mode, loadNextQuestion, clearPendingTimer]);

  const currentQuizChar = question.target;
  const quizOptions = question.options;

  const handleOpenChar = (c: KanaChar) => {
    setModalChar(c);
    speakJapanese(c.char, { rate: speechRate });
  };

  const handleQuizAnswer = (opt: KanaChar) => {
    if (quizFeedback) return;
    setSelectedChar(opt.char);

    if (opt.char === currentQuizChar.char) {
      playSfx("correct");
      setQuizFeedback("correct");
      setQuizScore((s) => s + 1);
      addXp(10);
    } else {
      playSfx("wrong");
      setQuizFeedback("wrong");
    }

    clearPendingTimer();
    nextTimerRef.current = setTimeout(() => {
      setQuizIndex((i) => i + 1);
      loadNextQuestion(list, currentQuizChar.char);
    }, 850);
  };

  return (
    <div className="space-y-3.5">
      {/* Slim Compact Header */}
      <SeraCard className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2">
        <h1 className="text-sm font-black tracking-tight text-zinc-900 sm:text-base">
          Bảng Chữ Cái Hiragana & Katakana
        </h1>

        <div className="flex flex-wrap items-center gap-1.5">
          <SeraTabs
            layoutId="kana-script"
            value={script}
            onChange={(val) => {
              setScript(val);
              setShowDakuon(false);
            }}
            items={[
              { id: "hiragana", label: "あ Hiragana" },
              { id: "katakana", label: "ア Katakana" },
            ]}
          />
          <SeraTabs
            layoutId="kana-mode"
            value={mode}
            onChange={setMode}
            items={[
              { id: "chart", label: "Bảng chữ", icon: <Sparkles className="h-3.5 w-3.5" /> },
              { id: "quiz", label: "Phản xạ", icon: <Gamepad2 className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </SeraCard>

      {/* Mode 1: Clean Compact Chart */}
      {mode === "chart" && (
        <SeraCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-500">
              Hiển thị {list.length} ký tự • Nhấn để nghe & tập viết
            </p>
            {script === "hiragana" && (
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => setShowDakuon((v) => !v)}
              >
                {showDakuon ? "Ẩn âm đục (Dakuon)" : "+ Hiện thêm Âm đục (が・ぱ)"}
              </SeraButton>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
            {list.map((c) => (
              <button
                key={`${c.char}-${c.romaji}`}
                onClick={() => handleOpenChar(c)}
                className="group flex flex-col items-center justify-center rounded-xl border border-zinc-200/80 bg-white/90 py-3 transition-all hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-sm"
              >
                <span className="font-jp text-2xl font-bold text-zinc-900 group-hover:text-rose-600">
                  {c.char}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-zinc-500">
                  {c.romaji}
                </span>
              </button>
            ))}
          </div>
        </SeraCard>
      )}

      {/* Mode 2: Reaction Mini-game (Centered & Fully Randomized) */}
      {mode === "quiz" && (
        <SeraCard className="mx-auto w-full max-w-2xl p-6 text-center sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-zinc-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-700">Câu số {quizIndex + 1}</span>
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                Kho {list.length} chữ
              </span>
            </div>

            <div className="flex items-center gap-2">
              {script === "hiragana" && (
                <button
                  type="button"
                  onClick={() => setShowDakuon((v) => !v)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    showDakuon
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {showDakuon ? "✓ Kèm âm đục" : "+ Thêm âm đục"}
                </button>
              )}
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                Điểm: {quizScore} (+10 XP/câu)
              </span>
            </div>
          </div>

          <p className="text-xs font-medium text-zinc-500">Chữ tiếng Nhật này đọc là gì?</p>

          <div className="my-5 flex flex-col items-center gap-3">
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 font-jp text-7xl font-bold text-zinc-900 shadow-inner">
              {currentQuizChar.char}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => speakJapanese(currentQuizChar.char, { rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
              </SeraButton>
              <SeraButton
                variant="ghost"
                size="sm"
                onClick={() => loadNextQuestion(list, currentQuizChar.char)}
              >
                <Shuffle className="h-3.5 w-3.5" /> Đổi chữ khác
              </SeraButton>
            </div>
          </div>

          {/* Symmetrical Centered 2x2 Option Grid */}
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
            {quizOptions.map((opt, idx) => {
              const isSelected = selectedChar === opt.char;
              const isRightChoice = opt.char === currentQuizChar.char;
              let optionStyle =
                "border-zinc-200/90 bg-white/95 text-zinc-900 hover:-translate-y-0.5 hover:border-zinc-900 hover:bg-white hover:shadow-md";

              if (quizFeedback) {
                if (isRightChoice) {
                  optionStyle = "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm";
                } else if (isSelected) {
                  optionStyle = "border-rose-400 bg-rose-50 text-rose-700";
                } else {
                  optionStyle = "border-zinc-200/70 bg-zinc-50/70 text-zinc-400 opacity-70";
                }
              }

              return (
                <button
                  key={`${opt.char}-${idx}`}
                  type="button"
                  disabled={Boolean(quizFeedback)}
                  onClick={() => handleQuizAnswer(opt)}
                  className={`flex w-full items-center justify-center rounded-xl border-2 px-4 py-3.5 text-lg font-bold uppercase tracking-wider shadow-sm transition-all duration-150 active:scale-[0.98] ${optionStyle}`}
                >
                  {opt.romaji}
                </button>
              );
            })}
          </div>

          <div className="mx-auto mt-4 min-h-[42px] max-w-md">
            {quizFeedback && (
              <div
                className={`flex items-center justify-center gap-2 rounded-xl p-2.5 text-xs font-semibold ${
                  quizFeedback === "correct"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {quizFeedback === "correct" ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Chính xác! +10 XP
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" /> Đáp án đúng:{" "}
                    <span className="uppercase">{currentQuizChar.romaji}</span>
                  </>
                )}
              </div>
            )}
          </div>
        </SeraCard>
      )}

      {/* Sera UI Modal: Character Detail + Interactive Writing Canvas */}
      <SeraModal
        isOpen={Boolean(modalChar)}
        onClose={() => setModalChar(null)}
        title={
          modalChar
            ? `Chữ ${modalChar.char} (${modalChar.romaji.toUpperCase()})`
            : undefined
        }
        description={
          modalChar
            ? `${modalChar.strokes} nét viết • Đọc gần giống "${modalChar.viHint}"`
            : undefined
        }
        size="lg"
        footer={
          modalChar && (
            <>
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe lại
              </SeraButton>
              <SeraButton size="sm" onClick={() => setModalChar(null)}>
                Đóng
              </SeraButton>
            </>
          )
        }
      >
        {modalChar && (
          <div className="grid items-center gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 font-jp text-5xl font-bold text-zinc-900">
                  {modalChar.char}
                </div>
                <div>
                  <p className="text-2xl font-bold uppercase tracking-wider text-zinc-900">
                    {modalChar.romaji}
                  </p>
                  <SeraButton
                    variant="secondary"
                    size="sm"
                    className="mt-1.5"
                    onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Đọc âm
                  </SeraButton>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Mẹo ghi nhớ
                </p>
                <p className="mt-1 text-sm text-zinc-800">{modalChar.mnemonic}</p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white p-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Từ ví dụ
                  </p>
                  <p className="font-jp mt-0.5 text-base font-bold text-zinc-900">
                    {modalChar.exampleWord}{" "}
                    <span className="font-sans text-xs font-normal text-zinc-500">
                      ({modalChar.exampleReading})
                    </span>
                  </p>
                  <p className="text-xs font-medium text-emerald-700">
                    {modalChar.exampleMeaning}
                  </p>
                </div>
                <SeraButton
                  variant="outline"
                  size="sm"
                  onClick={() => speakJapanese(modalChar.exampleWord, { rate: speechRate })}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </SeraButton>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-2 text-xs font-medium text-zinc-500">
                Tập viết trực tiếp trên ô ly
              </p>
              <WritingCanvas character={modalChar.char} size={230} />
            </div>
          </div>
        )}
      </SeraModal>
    </div>
  );
}
