"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  Volume2,
  CheckCircle2,
  XCircle,
  Shuffle,
  Trophy,
  RotateCcw,
  ArrowRight,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";
import { BookSlug, LessonData } from "@/types/dekiru";
import {
  ALL_VOCAB_QUESTION_TYPES,
  VOCAB_QUESTION_TYPE_META,
  VocabQuestionType,
  VocabQuizQuestion,
  drawBalancedVocabPack,
  getVocabQuestionBank,
} from "@/lib/vocabQuizBank";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";

interface VocabQuizStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteQuiz?: (scorePct: number) => void;
}

const PACK_SIZES = [10, 15, 20, 25, 30] as const;

interface AnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
}

function renderPassageWithBlank(text: string) {
  const parts = text.split("（　　　）");
  if (parts.length === 1) return text;
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <span className="mx-1 inline-block rounded-md border-2 border-dashed border-sky-400 bg-sky-50 px-3 py-0.5 font-sans text-sm font-black text-sky-700">
          （　？　）
        </span>
      )}
    </React.Fragment>
  ));
}

export function VocabQuizStudio({
  lesson,
  bookSlug,
  onCompleteQuiz,
}: VocabQuizStudioProps) {
  const { speechRate, addXp, addMistake } = useApp();

  const fullBank = useMemo(() => getVocabQuestionBank(lesson), [lesson]);

  const [packSize, setPackSize] = useState<number>(15);
  const [filterType, setFilterType] = useState<VocabQuestionType | "all">("all");
  const [questions, setQuestions] = useState<VocabQuizQuestion[]>(() =>
    fullBank.slice(0, Math.min(15, fullBank.length))
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState(false);

  const startNewPack = useCallback(
    (size: number, type: VocabQuestionType | "all", customQuestions?: VocabQuizQuestion[]) => {
      const drawn = customQuestions ?? drawBalancedVocabPack(fullBank, size, type);
      setQuestions(drawn);
      setCurrentIdx(0);
      setAnswers({});
      setShowSummary(false);
      setIsRetryWrongMode(Boolean(customQuestions));
    },
    [fullBank]
  );

  // Randomize pack on client mount and when lesson / packSize / filterType changes
  useEffect(() => {
    startNewPack(packSize, filterType);
  }, [packSize, filterType, startNewPack]);

  const currentQ = questions[currentIdx];

  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => Object.values(answers).filter((a) => a.isCorrect).length,
    [answers]
  );
  const allAnswered = questions.length > 0 && answeredCount >= questions.length;
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  // Count how many questions of each category are inside the current drawn pack
  const packDistribution = useMemo(() => {
    const counts: Record<VocabQuestionType, number> = {
      sentence_meaning: 0,
      same_category: 0,
      passage_cloze: 0,
      vocab_match: 0,
    };
    for (const q of questions) {
      counts[q.type] += 1;
    }
    return counts;
  }, [questions]);

  // Per-category accuracy for summary dashboard
  const categoryBreakdown = useMemo(() => {
    return ALL_VOCAB_QUESTION_TYPES.map((t) => {
      let total = 0;
      let right = 0;
      questions.forEach((q, idx) => {
        if (q.type === t) {
          total += 1;
          if (answers[idx]?.isCorrect) right += 1;
        }
      });
      return { type: t, total, right };
    }).filter((item) => item.total > 0);
  }, [questions, answers]);

  const wrongQuestions = useMemo(
    () => questions.filter((_, idx) => answers[idx] && !answers[idx].isCorrect),
    [questions, answers]
  );

  const finishAndShowSummary = useCallback(
    (latestAnswers: Record<number, AnswerRecord>) => {
      const totalRight = Object.values(latestAnswers).filter((a) => a.isCorrect).length;
      const pct = questions.length > 0 ? Math.round((totalRight / questions.length) * 100) : 0;
      setShowSummary(true);
      onCompleteQuiz?.(pct);
      if (pct >= 80) {
        playSfx("celebrate");
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.65 } });
      }
    },
    [onCompleteQuiz, questions.length]
  );

  const handlePickOption = (optIdx: number) => {
    if (!currentQ || answers[currentIdx]) return;
    const isCorrect = optIdx === currentQ.correctIndex;
    const nextAnswers: Record<number, AnswerRecord> = {
      ...answers,
      [currentIdx]: { selectedIndex: optIdx, isCorrect },
    };
    setAnswers(nextAnswers);

    if (isCorrect) {
      playSfx("correct");
      addXp(10);
    } else {
      playSfx("wrong");
      addMistake({
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        prompt: currentQ.passageJp
          ? `${currentQ.prompt} ${currentQ.passageJp.replace(/\n/g, " ")}`
          : currentQ.prompt,
        correctAnswer: currentQ.options[currentQ.correctIndex],
        userAnswer: currentQ.options[optIdx],
        explanation: currentQ.explanation,
      });
    }
  };

  const handleNext = () => {
    const nextUnanswered = questions.findIndex((_, i) => i > currentIdx && !answers[i]);
    if (nextUnanswered !== -1) {
      setCurrentIdx(nextUnanswered);
      return;
    }
    const firstUnanswered = questions.findIndex((_, i) => !answers[i]);
    if (firstUnanswered !== -1) {
      setCurrentIdx(firstUnanswered);
      return;
    }
    finishAndShowSummary(answers);
  };

  if (!fullBank.length) {
    return (
      <div className="card-3d p-8 text-center text-sm font-semibold text-zinc-500">
        Bài học này chưa có đủ từ vựng để tạo ngân hàng câu hỏi trắc nghiệm.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Configuration Bar: Bank Info + Pack Size (10..30) + Type Filter */}
      <div className="card-3d space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Ngân hàng đề {fullBank.length} câu
            </span>
            <span className="text-xs font-semibold text-zinc-500">
              {isRetryWrongMode
                ? `Đang ôn lại ${questions.length} câu sai`
                : `Rút ngẫu nhiên ${questions.length} / ${fullBank.length} câu phân bổ đều`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Pack Size Selector: 10 to 30 questions */}
            <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-0.5">
              <span className="px-2 text-[11px] font-bold text-zinc-400">Gói câu:</span>
              {PACK_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPackSize(sz)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    packSize === sz && !isRetryWrongMode
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startNewPack(packSize, filterType)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-sky-700"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn đề mới
            </button>
          </div>
        </div>

        {/* Category Filter & Distribution Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                filterType === "all"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              Phân bổ đều cả 4 dạng ({questions.length})
            </button>
            {ALL_VOCAB_QUESTION_TYPES.map((t) => {
              const meta = VOCAB_QUESTION_TYPE_META[t];
              const countInBank = fullBank.filter((q) => q.type === t).length;
              const countInPack = packDistribution[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    filterType === t
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {meta.shortLabel}{" "}
                  <span className="opacity-75">
                    ({filterType === "all" ? `${countInPack} câu` : `${countInBank} kho`})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">
              Đúng: {correctCount}/{questions.length}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSummary((s) => !s)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900 hover:text-zinc-950"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {showSummary ? "Quay lại bài" : "Xem tổng kết"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Quiz Area or Summary */}
      <div className="card-3d rounded-2xl p-5 sm:p-6">
        {/* Clickable Question Number Pills */}
        <div className="mb-5 flex flex-wrap items-center gap-1.5 border-b border-zinc-200/80 pb-4">
          {questions.map((q, idx) => {
            const rec = answers[idx];
            const isActive = !showSummary && idx === currentIdx;
            let cls =
              "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900";
            if (rec?.isCorrect) {
              cls = "border-emerald-600 bg-emerald-600 text-white";
            } else if (rec && !rec.isCorrect) {
              cls = "border-rose-500 bg-rose-500 text-white";
            }
            if (isActive) {
              cls += " ring-2 ring-zinc-900 ring-offset-1";
            }
            return (
              <button
                key={`${q.id}-${idx}`}
                type="button"
                title={`Câu ${idx + 1} (${q.badge})`}
                onClick={() => {
                  setCurrentIdx(idx);
                  setShowSummary(false);
                }}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold transition-all ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {showSummary ? (
          /* End-of-Pack Summary Dashboard */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                  <Trophy className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    Kết quả gói {questions.length} câu — Bài {lesson.lessonNumber}
                  </p>
                  <p className="mt-0.5 text-2xl font-black text-zinc-950">
                    {correctCount} / {questions.length} câu đúng ({scorePct}%)
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-zinc-500">
                    {scorePct >= 80
                      ? "Tuyệt vời! Bạn đã nắm chắc từ vựng, ngữ cảnh và phân loại từ của bài này."
                      : "Hãy ôn lại các câu sai hoặc trộn một gói câu hỏi ngẫu nhiên mới để củng cố thêm."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {wrongQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startNewPack(packSize, filterType, wrongQuestions)}
                    className="btn-3d-white px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <RotateCcw className="h-4 w-4" /> Làm lại {wrongQuestions.length} câu sai
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startNewPack(packSize, filterType)}
                  className="btn-3d-meadow px-5 py-2.5 text-xs sm:text-sm"
                >
                  <Shuffle className="h-4 w-4" /> Rút gói {packSize} câu ngẫu nhiên mới
                </button>
              </div>
            </div>

            {/* Per-Category Breakdown */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categoryBreakdown.map(({ type, total, right }) => {
                const meta = VOCAB_QUESTION_TYPE_META[type];
                const pct = Math.round((right / total) * 100);
                return (
                  <div
                    key={type}
                    className="rounded-xl border border-zinc-200/80 bg-white p-3.5"
                  >
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${meta.color}`}
                    >
                      {meta.label}
                    </span>
                    <p className="mt-2 text-lg font-black text-zinc-900">
                      {right} / {total}{" "}
                      <span className="text-xs font-semibold text-zinc-500">({pct}%)</span>
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Review Grid */}
            <div className="grid gap-3 md:grid-cols-2">
              {questions.map((q, idx) => {
                const rec = answers[idx];
                const isRight = rec?.isCorrect;
                const isWrong = Boolean(rec && !rec.isCorrect);
                return (
                  <div
                    key={`${q.id}-rev-${idx}`}
                    className={`rounded-xl border p-3.5 text-xs ${
                      isRight
                        ? "border-emerald-200 bg-emerald-50/50"
                        : isWrong
                          ? "border-rose-200 bg-rose-50/50"
                          : "border-zinc-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-zinc-400">#{idx + 1}</span>
                        {isRight ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : isWrong ? (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        ) : null}
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                            VOCAB_QUESTION_TYPE_META[q.type].color
                          }`}
                        >
                          {q.badge}
                        </span>
                      </div>
                      {q.audioText && (
                        <button
                          type="button"
                          onClick={() => speakJapanese(q.audioText!, { rate: speechRate })}
                          className="rounded-md border border-zinc-200 bg-white p-1 text-zinc-600 hover:border-zinc-900"
                          title="Nghe phát âm"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="font-jp mt-1.5 font-bold text-zinc-900">
                      <KanjiTextWithHover
                        text={q.passageJp ? q.passageJp.replace(/\n/g, " ") : q.prompt}
                        lessonKanji={lesson.kanji}
                      />
                    </p>
                    {isWrong && rec && (
                      <p className="font-jp mt-1 font-semibold text-rose-700 line-through">
                        Bạn chọn:{" "}
                        <KanjiTextWithHover
                          text={q.options[rec.selectedIndex]}
                          lessonKanji={lesson.kanji}
                        />
                      </p>
                    )}
                    <p className="font-jp mt-1 font-bold text-emerald-800">
                      Đáp án:{" "}
                      <KanjiTextWithHover
                        text={q.options[q.correctIndex]}
                        lessonKanji={lesson.kanji}
                      />
                    </p>
                    <p className="mt-1 font-medium text-zinc-600">
                      <KanjiTextWithHover text={q.explanation} lessonKanji={lesson.kanji} />
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          currentQ && (
            /* Active Question View */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
                    Câu {currentIdx + 1} / {questions.length}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      VOCAB_QUESTION_TYPE_META[currentQ.type].color
                    }`}
                  >
                    {currentQ.typeLabel} • {currentQ.badge}
                  </span>
                </div>

                {currentQ.audioText && (
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentQ.audioText!, { rate: speechRate })}
                    className="btn-3d-sky px-3 py-1.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe câu / từ
                  </button>
                )}
              </div>

              {/* Question Prompt & Optional Japanese Passage Box */}
              <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5">
                <p className="font-jp text-base font-bold text-zinc-900 sm:text-lg">
                  {currentQ.prompt}
                </p>

                {currentQ.passageJp && (
                  <div className="font-jp whitespace-pre-line rounded-xl border border-zinc-200 bg-white px-4 py-3.5 text-base font-bold leading-relaxed text-zinc-900 sm:text-lg">
                    {renderPassageWithBlank(currentQ.passageJp)}
                  </div>
                )}

                {currentQ.passageHint && (
                  <p className="text-xs font-semibold text-sky-800">
                    💡 {currentQ.passageHint}
                  </p>
                )}
              </div>

              {/* Symmetrical 2x2 Option Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const rec = answers[currentIdx];
                  const isAnswered = Boolean(rec);
                  const isCorrectOpt = idx === currentQ.correctIndex;
                  const isPickedOpt = rec?.selectedIndex === idx;

                  let optCls =
                    "border-zinc-200/90 bg-white text-zinc-900 hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-md";
                  if (isAnswered) {
                    if (isCorrectOpt) {
                      optCls = "border-emerald-500 bg-emerald-50 text-emerald-900";
                    } else if (isPickedOpt) {
                      optCls = "border-rose-400 bg-rose-50 text-rose-800";
                    } else {
                      optCls = "border-zinc-200/70 bg-zinc-50/70 text-zinc-400 opacity-75";
                    }
                  }

                  return (
                    <button
                      key={`${currentQ.id}-opt-${idx}`}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handlePickOption(idx)}
                      className={`font-jp flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-bold transition-all sm:text-base ${optCls}`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                          isAnswered && isCorrectOpt
                            ? "bg-emerald-600 text-white"
                            : isAnswered && isPickedOpt
                              ? "bg-rose-500 text-white"
                              : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Feedback & Next Bar */}
              {answers[currentIdx] && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    answers[currentIdx].isCorrect
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-900"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="flex items-center gap-1.5 text-sm font-black">
                      {answers[currentIdx].isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> Chính xác!
                          +10 XP
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" /> Chưa chính xác (Đã
                          lưu vào Sổ lỗi sai)
                        </>
                      )}
                    </p>
                    <p className="font-jp text-xs font-semibold opacity-90 sm:text-[13px]">
                      <KanjiTextWithHover text={currentQ.explanation} lessonKanji={lesson.kanji} />
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-3d-meadow shrink-0 px-5 py-2.5 text-xs sm:text-sm"
                  >
                    {allAnswered ? (
                      <>
                        <Trophy className="h-4 w-4" /> Xem kết quả {questions.length} câu
                      </>
                    ) : (
                      <>
                        Câu tiếp theo <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
