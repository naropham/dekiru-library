"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  History,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { BookSlug, KanjiItem, LessonData } from "@/types/dekiru";
import {
  ALL_KANJI_QUESTION_TYPES,
  KANJI_QUESTION_TYPE_META,
  KanjiBankQuestion,
  KanjiQuestionType,
  drawBalancedKanjiPack,
  getKanjiQuestionBank,
} from "@/lib/kanjiQuizBank";
import type { QuizDifficultyFilter } from "@/lib/vocabQuizBank";
import {
  LessonQuizAttemptRecord,
  clearLessonQuizCategoryHistory,
  deleteLessonQuizAttempt,
  loadLessonQuizHistory,
  saveLessonQuizAttempt,
} from "@/lib/lessonQuizHistory";
import { LessonQuizHistoryPanel } from "@/components/study/LessonQuizHistoryPanel";
import { KanjiAnatomyHover, KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";
import { getBookWordKanjiAnatomy } from "@/data/kanjiAnatomy";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface KanjiQuizProps {
  items: KanjiItem[];
  lesson: LessonData;
  bookSlug: BookSlug;
  lessonNumber: number;
  onCompleteQuiz?: (scorePct: number) => void;
}

const PACK_SIZES = [10, 15, 20, 30, 50] as const;

interface AnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
}

export function KanjiQuiz({
  items,
  lesson,
  bookSlug,
  lessonNumber,
  onCompleteQuiz,
}: KanjiQuizProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const { data: session, status: authStatus } = useSession();
  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const fullBank = useMemo(() => getKanjiQuestionBank(lesson), [lesson]);
  const bankTrickyCount = useMemo(() => fullBank.filter((q) => q.isTricky).length, [fullBank]);

  const [viewMode, setViewMode] = useState<"quiz" | "history">("quiz");
  const [packSize, setPackSize] = useState<number>(20);
  const [filterType, setFilterType] = useState<KanjiQuestionType | "all">("all");
  const [difficulty, setDifficulty] = useState<QuizDifficultyFilter>("balanced");
  const [questions, setQuestions] = useState<KanjiBankQuestion[]>(() =>
    fullBank.slice(0, Math.min(20, fullBank.length))
  );
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState(false);
  const [history, setHistory] = useState<LessonQuizAttemptRecord[]>([]);

  const startedAtRef = useRef<number>(Date.now());
  const savedPackRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistory(loadLessonQuizHistory(userScope, bookSlug, lessonNumber, "kanji"));
  }, [authStatus, userScope, bookSlug, lessonNumber]);

  const startRound = useCallback(
    (
      size: number,
      type: KanjiQuestionType | "all",
      diff: QuizDifficultyFilter,
      customQuestions?: KanjiBankQuestion[]
    ) => {
      const drawn = customQuestions ?? drawBalancedKanjiPack(fullBank, size, type, diff);
      setQuestions(drawn);
      setQIdx(0);
      setAnswers({});
      setShowSummary(false);
      setIsRetryWrongMode(Boolean(customQuestions));
      setViewMode("quiz");
      startedAtRef.current = Date.now();
      savedPackRef.current = false;
    },
    [fullBank]
  );

  useEffect(() => {
    startRound(packSize, filterType, difficulty);
  }, [packSize, filterType, difficulty, startRound]);

  const currentQ = questions[qIdx];
  const currentRec = answers[qIdx];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => Object.values(answers).filter((a) => a.isCorrect).length,
    [answers]
  );
  const allAnswered = questions.length > 0 && answeredCount >= questions.length;
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const packTrickyStats = useMemo(() => {
    let total = 0;
    let right = 0;
    questions.forEach((q, idx) => {
      if (q.isTricky) {
        total += 1;
        if (answers[idx]?.isCorrect) right += 1;
      }
    });
    return { total, right };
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

      if (!savedPackRef.current && questions.length > 0) {
        savedPackRef.current = true;
        let trickyTotal = 0;
        let trickyCorrect = 0;
        const wrongItems = questions
          .map((q, idx) => ({ q, rec: latestAnswers[idx] }))
          .filter(({ q, rec }) => {
            if (q.isTricky) {
              trickyTotal += 1;
              if (rec?.isCorrect) trickyCorrect += 1;
            }
            return Boolean(rec && !rec.isCorrect);
          })
          .map(({ q, rec }) => ({
            prompt: q.sentenceTarget
              ? `${q.sentenceBefore ?? ""}【${q.sentenceTarget}】${q.sentenceAfter ?? ""}`
              : q.heroMain
                ? `${q.prompt} (${q.heroMain})`
                : q.prompt,
            userAnswer: q.options[rec!.selectedIndex],
            correctAnswer: q.options[q.correctIndex],
            explanation: q.explanation,
            isTricky: q.isTricky,
            badge: q.badge,
          }));

        const modeLabel = isRetryWrongMode
          ? "Ôn lại câu sai"
          : `${
              filterType === "all" ? "Đủ 4 dạng Kanji JLPT" : KANJI_QUESTION_TYPE_META[filterType].shortLabel
            } • ${
              difficulty === "tricky"
                ? "100% Bẫy cực lừa"
                : difficulty === "standard"
                  ? "Chuẩn JLPT"
                  : "50/50 Bẫy"
            }`;

        const saved = saveLessonQuizAttempt(userScope, {
          bookSlug,
          lessonNumber,
          category: "kanji",
          durationSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
          totalQuestions: questions.length,
          correctCount: totalRight,
          scorePct: pct,
          trickyTotal,
          trickyCorrect,
          modeLabel,
          wrongItems,
        });
        setHistory((prev) => [saved, ...prev]);
      }

      playSfx(pct >= 70 ? "celebrate" : "wrong");
      if (pct >= 70) {
        confetti({ particleCount: 75, spread: 75, origin: { y: 0.65 } });
      }
    },
    [
      onCompleteQuiz,
      questions,
      isRetryWrongMode,
      filterType,
      difficulty,
      userScope,
      bookSlug,
      lessonNumber,
    ]
  );

  const handleSelect = useCallback(
    (optIdx: number) => {
      if (answers[qIdx] || !currentQ) return;
      const isCorrect = optIdx === currentQ.correctIndex;
      setAnswers((prev) => ({
        ...prev,
        [qIdx]: { selectedIndex: optIdx, isCorrect },
      }));

      if (isCorrect) {
        playSfx("correct");
        addXp(currentQ.isTricky ? 15 : 10);
      } else {
        playSfx("wrong");
        addMistake({
          bookSlug,
          lessonNumber,
          prompt: currentQ.sentenceTarget
            ? `Kanji: ${currentQ.sentenceBefore ?? ""}【${currentQ.sentenceTarget}】${currentQ.sentenceAfter ?? ""}`
            : `Kanji ${currentQ.focusKanjiWord}: ${currentQ.prompt}`,
          correctAnswer: currentQ.options[currentQ.correctIndex],
          userAnswer: currentQ.options[optIdx],
          explanation: currentQ.explanation,
        });
      }
    },
    [answers, qIdx, currentQ, addXp, addMistake, bookSlug, lessonNumber]
  );

  const handleNext = useCallback(() => {
    const nextUnanswered = questions.findIndex((_, i) => i > qIdx && !answers[i]);
    if (nextUnanswered !== -1) {
      setQIdx(nextUnanswered);
      return;
    }
    const firstUnanswered = questions.findIndex((_, i) => !answers[i]);
    if (firstUnanswered !== -1) {
      setQIdx(firstUnanswered);
      return;
    }
    finishAndShowSummary(answers);
  }, [qIdx, questions, answers, finishAndShowSummary]);

  // Keyboard shortcuts: 1-4 pick option, Enter / ArrowRight go next
  useEffect(() => {
    if (viewMode !== "quiz" || showSummary || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (!currentRec) {
        const num = Number(e.key);
        if (num >= 1 && num <= currentQ.options.length) {
          e.preventDefault();
          handleSelect(num - 1);
        }
      } else if (e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, showSummary, currentQ, currentRec, handleSelect, handleNext]);

  const currentAnatomyBreakdown = useMemo(() => {
    if (!currentQ || !currentRec) return [];
    return getBookWordKanjiAnatomy(currentQ.focusKanjiWord, undefined, items);
  }, [currentQ, currentRec, items]);

  if (!fullBank.length) {
    return (
      <div className="card-3d p-8 text-center text-sm font-semibold text-zinc-500">
        Bài học này chưa có dữ liệu Kanji để tạo ngân hàng câu hỏi.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Control Bar: 200-Q JLPT Kanji Bank + Difficulty + Pack Size + History */}
      <div className="card-3d space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              Ngân hàng Kanji {fullBank.length} câu
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-black text-amber-900">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              {bankTrickyCount} câu Bẫy cực lừa
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-0.5">
              <span className="px-2 text-[11px] font-bold text-zinc-400">Gói:</span>
              {PACK_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPackSize(sz)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    packSize === sz && !isRetryWrongMode && viewMode === "quiz"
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
              onClick={() => startRound(packSize, filterType, difficulty)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-rose-700"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn đề mới
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "history" ? "quiz" : "history"))}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === "history"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
            </button>
          </div>
        </div>

        {/* Difficulty + JLPT Format Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "balanced", label: "50% Chuẩn + 50% Bẫy" },
                { id: "tricky", label: "⚡ Chỉ Bẫy cực lừa (100)" },
                { id: "standard", label: "Chỉ Chuẩn JLPT (100)" },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-black transition-colors ${
                  difficulty === d.id
                    ? d.id === "tricky"
                      ? "border-amber-500 bg-amber-500 text-white"
                      : "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                filterType === "all"
                  ? "border-rose-700 bg-rose-700 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              Đủ 4 dạng JLPT ({questions.length})
            </button>
            {ALL_KANJI_QUESTION_TYPES.map((t) => {
              const meta = KANJI_QUESTION_TYPE_META[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    filterType === t
                      ? "border-rose-700 bg-rose-700 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* HISTORY VIEW */}
      {viewMode === "history" ? (
        <div className="card-3d rounded-2xl p-5 sm:p-6">
          <LessonQuizHistoryPanel
            title={`Kanji Bài ${lessonNumber}`}
            history={history}
            lessonKanji={items}
            onDeleteAttempt={(id) => {
              deleteLessonQuizAttempt(userScope, id);
              setHistory((prev) => prev.filter((r) => r.id !== id));
            }}
            onClearAll={() => {
              clearLessonQuizCategoryHistory(userScope, bookSlug, lessonNumber, "kanji");
              setHistory([]);
            }}
          />
        </div>
      ) : (
        <div className="card-3d rounded-2xl p-5 sm:p-6">
          {/* Question Number Navigator */}
          <div className="mb-5 space-y-2.5 border-b border-zinc-200/80 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-zinc-500">
                {isRetryWrongMode
                  ? `Đang ôn lại ${questions.length} câu sai`
                  : `Gói ${questions.length} câu (${packTrickyStats.total} câu Bẫy cực lừa) • Phím 1–4 chọn, Enter tiếp`}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">
                  Đúng: {correctCount}/{questions.length}
                </span>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!showSummary && allAnswered) {
                        finishAndShowSummary(answers);
                      } else {
                        setShowSummary((s) => !s);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    {showSummary ? "Quay lại bài" : "Xem tổng kết"}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((q, idx) => {
                const rec = answers[idx];
                const isActive = !showSummary && idx === qIdx;
                let cls =
                  "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900";
                if (rec?.isCorrect) cls = "border-emerald-600 bg-emerald-600 text-white";
                else if (rec && !rec.isCorrect) cls = "border-rose-500 bg-rose-500 text-white";
                if (isActive) cls += " ring-2 ring-zinc-900 ring-offset-1";
                return (
                  <button
                    key={`${q.id}-${idx}`}
                    type="button"
                    title={`Câu ${idx + 1} (${q.badge})`}
                    onClick={() => {
                      setQIdx(idx);
                      setShowSummary(false);
                    }}
                    className={`relative flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold transition-all ${cls}`}
                  >
                    {idx + 1}
                    {q.isTricky && !rec && (
                      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {showSummary ? (
            /* Summary & Wrong Review */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                    <Trophy className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Hoàn thành Kiểm tra Kanji Bài {lessonNumber}
                    </p>
                    <p className="mt-0.5 text-2xl font-black text-zinc-950">
                      {correctCount} / {questions.length} câu đúng ({scorePct}%)
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-amber-800">
                      Vượt Bẫy Kanji: {packTrickyStats.right}/{packTrickyStats.total} câu • Đã lưu
                      vào Lịch sử!
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {wrongQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startRound(packSize, filterType, difficulty, wrongQuestions)}
                      className="btn-3d-torii px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <RotateCcw className="h-4 w-4" /> Ôn lại {wrongQuestions.length} câu sai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startRound(packSize, filterType, difficulty)}
                    className="btn-3d-meadow px-5 py-2.5 text-xs sm:text-sm"
                  >
                    <Shuffle className="h-4 w-4" /> Rút gói {packSize} câu mới
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {questions.map((q, idx) => {
                  const rec = answers[idx];
                  const isRight = rec?.isCorrect;
                  const isWrong = Boolean(rec && !rec.isCorrect);
                  return (
                    <div
                      key={`${q.id}-krev-${idx}`}
                      className={`rounded-xl border p-3.5 text-xs ${
                        isRight
                          ? "border-emerald-200 bg-emerald-50/50"
                          : isWrong
                            ? "border-rose-200 bg-rose-50/50"
                            : "border-zinc-200 bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-zinc-400">#{idx + 1}</span>
                        {isRight ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : isWrong ? (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        ) : null}
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                            KANJI_QUESTION_TYPE_META[q.type].color
                          }`}
                        >
                          {q.badge}
                        </span>
                        {q.isTricky && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                            ⚡ Bẫy JLPT
                          </span>
                        )}
                      </div>
                      <p className="font-jp mt-1.5 font-bold text-zinc-900">
                        <KanjiTextWithHover
                          text={
                            q.sentenceTarget
                              ? `${q.sentenceBefore ?? ""}【${q.sentenceTarget}】${q.sentenceAfter ?? ""}`
                              : q.heroMain
                                ? `${q.prompt} — ${q.heroMain}`
                                : q.prompt
                          }
                          lessonKanji={items}
                        />
                      </p>
                      {isWrong && rec && (
                        <p className="font-jp mt-1 font-semibold text-rose-700 line-through">
                          Bạn chọn:{" "}
                          <KanjiAnatomyHover word={q.options[rec.selectedIndex]} lessonKanji={items} />
                        </p>
                      )}
                      <p className="font-jp mt-1 font-bold text-emerald-800">
                        Đáp án:{" "}
                        <KanjiAnatomyHover word={q.options[q.correctIndex]} lessonKanji={items} />
                      </p>
                      <p className="mt-1 font-medium text-zinc-600">
                        <KanjiTextWithHover text={q.explanation} lessonKanji={items} />
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : currentQ ? (
            /* Active Kanji Question */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
                    Câu {qIdx + 1} / {questions.length}
                  </span>
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                      KANJI_QUESTION_TYPE_META[currentQ.type].color
                    }`}
                  >
                    {currentQ.badge}
                  </span>
                  {currentQ.isTricky && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-950">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Bẫy cực lừa
                    </span>
                  )}
                </div>

                {currentQ.speakText && currentRec && (
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentQ.speakText!, { rate: speechRate })}
                    className="btn-3d-sky px-3 py-1.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
                  </button>
                )}
              </div>

              {/* JLPT Question Box */}
              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/50 p-5 sm:p-6">
                <p className="text-xs font-bold text-rose-800">{currentQ.prompt}</p>

                {currentQ.sentenceTarget ? (
                  <p className="font-jp mt-3 rounded-xl border border-rose-200/80 bg-white px-4 py-4 text-lg font-black leading-relaxed text-zinc-950 sm:text-xl">
                    {currentQ.sentenceBefore}
                    <span className="mx-0.5 rounded bg-amber-100 px-1.5 py-0.5 underline decoration-rose-500 decoration-2 underline-offset-4">
                      {currentQ.sentenceTarget}
                    </span>
                    {currentQ.sentenceAfter}
                  </p>
                ) : currentQ.heroMain ? (
                  <div className="mt-3 text-center">
                    <p
                      className={`font-black text-zinc-950 ${
                        currentQ.heroMain.length <= 2
                          ? "font-jp text-6xl sm:text-7xl"
                          : "text-3xl text-rose-700"
                      }`}
                    >
                      {currentQ.heroMain}
                    </p>
                    {currentQ.heroSub && (
                      <p className="mt-1.5 text-xs font-bold text-zinc-600">{currentQ.heroSub}</p>
                    )}
                  </div>
                ) : null}
              </div>

              {/* 4 Options */}
              <div className="grid gap-3 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const answered = Boolean(currentRec);
                  const isCorrect = idx === currentQ.correctIndex;
                  const isPicked = currentRec?.selectedIndex === idx;

                  let cls =
                    "border-zinc-200/90 bg-white text-zinc-900 hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-md";
                  if (answered) {
                    if (isCorrect)
                      cls = "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200";
                    else if (isPicked)
                      cls = "border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-200";
                    else cls = "border-zinc-200/70 bg-zinc-50/70 text-zinc-400 opacity-75";
                  }

                  return (
                    <button
                      key={`${currentQ.id}-kopt-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelect(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3.5 text-left transition-all ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                            answered && isCorrect
                              ? "bg-emerald-600 text-white"
                              : answered && isPicked
                                ? "bg-rose-500 text-white"
                                : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`font-jp font-black ${
                            opt.length <= 2 ? "text-2xl" : "text-base sm:text-lg"
                          }`}
                        >
                          {opt}
                        </span>
                      </div>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Feedback + Inline Kanji Anatomy Breakdown */}
              {currentRec && (
                <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`flex items-center gap-1.5 text-sm font-black ${
                          currentRec.isCorrect ? "text-emerald-800" : "text-rose-800"
                        }`}
                      >
                        {currentRec.isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Chính xác! +
                            {currentQ.isTricky ? 15 : 10} XP
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-rose-600" /> Dính bẫy rồi! (Đã lưu vào
                            Sổ lỗi sai)
                          </>
                        )}
                      </p>
                      {currentQ.trapNote && (
                        <p className="font-bold text-amber-900">
                          ⚡ Phân tích bẫy: {currentQ.trapNote}
                        </p>
                      )}
                      <p className="font-jp leading-relaxed text-zinc-700">
                        <KanjiTextWithHover text={currentQ.explanation} lessonKanji={items} />
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="btn-3d-meadow shrink-0 px-5 py-2.5 text-xs sm:text-sm"
                    >
                      {allAnswered ? (
                        <>
                          <Trophy className="h-4 w-4" /> Tổng kết & Lưu lịch sử
                        </>
                      ) : (
                        <>
                          Câu tiếp theo <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* Anatomy Breakdown Strip right below feedback */}
                  {currentAnatomyBreakdown.length > 0 && (
                    <div className="grid gap-2 border-t border-zinc-200/80 pt-3 sm:grid-cols-2">
                      {currentAnatomyBreakdown.map((part) => (
                        <div
                          key={part.char}
                          className="flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-white p-2.5"
                        >
                          <span className="font-jp flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-base font-black text-white">
                            {part.char}
                          </span>
                          <div className="min-w-0">
                            <p className="font-black text-zinc-900">
                              {part.hanViet}{" "}
                              <span className="font-jp font-semibold text-sky-800">
                                • {part.components}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-zinc-600">
                              {part.mnemonic}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
