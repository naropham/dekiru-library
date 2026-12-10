"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
import { QuizExplanationCard } from "@/components/study/QuizExplanationCard";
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
      <div className="card-3d p-8 text-center text-sm font-medium text-stone-500">
        Bài học này chưa có dữ liệu Kanji để tạo ngân hàng câu hỏi.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Control Bar */}
      <div className="card-3d space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1917] px-2.5 py-1 text-xs font-semibold text-white">
              Kanji Bài {lessonNumber} · {fullBank.length} câu
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-1 text-[11px] font-semibold text-stone-700">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B07A28]" />
              {bankTrickyCount} câu nâng cao
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#F4EFE5] p-0.5">
              <span className="px-2 text-[11px] font-medium text-stone-500">Số câu:</span>
              {PACK_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPackSize(sz)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    packSize === sz && !isRetryWrongMode && viewMode === "quiz"
                      ? "bg-white text-stone-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startRound(packSize, filterType, difficulty)}
              className="btn-3d-torii px-3 py-1.5 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn đề mới
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "history" ? "quiz" : "history"))}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "history"
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#DDD6C8] bg-white text-stone-700 hover:border-stone-500"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
            </button>
          </div>
        </div>

        {/* Difficulty + JLPT Format Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "balanced", label: "Cân bằng (Chuẩn + Nâng cao)" },
                { id: "tricky", label: `Nâng cao (${bankTrickyCount})` },
                { id: "standard", label: `Cơ bản (${fullBank.length - bankTrickyCount})` },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  difficulty === d.id
                    ? "border-[#1C1917] bg-[#1C1917] text-white"
                    : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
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
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                filterType === "all"
                  ? "border-[#1F4B73] bg-[#1F4B73] text-white"
                  : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
              }`}
            >
              Tất cả ({fullBank.length})
            </button>
            {ALL_KANJI_QUESTION_TYPES.map((t) => {
              const countInBank = fullBank.filter((q) => q.type === t).length;
              if (countInBank === 0) return null;
              const meta = KANJI_QUESTION_TYPE_META[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    filterType === t
                      ? "border-[#1F4B73] bg-[#1F4B73] text-white"
                      : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                  }`}
                >
                  {meta.shortLabel} ({countInBank})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* HISTORY VIEW */}
      {viewMode === "history" ? (
        <div className="card-3d p-5 sm:p-6">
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
        <div className="card-3d p-5 sm:p-6">
          {/* Question Number Navigator */}
          <div className="mb-5 space-y-2.5 border-b border-[#EFEAE0] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-stone-500">
                {isRetryWrongMode
                  ? `Đang ôn lại ${questions.length} câu sai`
                  : `Gói ${questions.length} câu (${packTrickyStats.total} câu nâng cao) · Phím 1–4 chọn, Enter tiếp`}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-stone-700">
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
                    className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-stone-700 hover:border-stone-500 hover:text-stone-950"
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
                  "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900";
                if (rec?.isCorrect) cls = "border-[#2F6B4F] bg-[#2F6B4F] text-white";
                else if (rec && !rec.isCorrect) cls = "border-[#B83B3E] bg-[#B83B3E] text-white";
                if (isActive) cls += " ring-2 ring-[#1C1917] ring-offset-1";
                return (
                  <button
                    key={`${q.id}-${idx}`}
                    type="button"
                    title={`Câu ${idx + 1} (${q.badge})`}
                    onClick={() => {
                      setQIdx(idx);
                      setShowSummary(false);
                    }}
                    className={`relative flex h-7 w-7 items-center justify-center rounded-md border text-xs font-semibold transition-all ${cls}`}
                  >
                    {idx + 1}
                    {q.isTricky && !rec && (
                      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#B07A28]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {showSummary ? (
            /* Summary & Wrong Review */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1C1917] text-amber-300">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Hoàn thành Kiểm tra Kanji Bài {lessonNumber}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold text-stone-900">
                      {correctCount} / {questions.length} câu đúng ({scorePct}%)
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#6B5437]">
                      Vượt câu nâng cao: {packTrickyStats.right}/{packTrickyStats.total} câu · Đã lưu
                      vào Lịch sử
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {wrongQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startRound(packSize, filterType, difficulty, wrongQuestions)}
                      className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
                    >
                      <RotateCcw className="h-4 w-4" /> Ôn lại {wrongQuestions.length} câu sai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startRound(packSize, filterType, difficulty)}
                    className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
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
                      className={`rounded-lg border p-3.5 text-xs ${
                        isRight
                          ? "border-[#CFE3D7] bg-[#F4FAF6]"
                          : isWrong
                            ? "border-[#ECD0D1] bg-[#FDF5F5]"
                            : "border-[#E5DFD3] bg-[#FFFEFB]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-semibold text-stone-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isRight ? (
                          <CheckCircle2 className="h-4 w-4 text-[#2F6B4F]" />
                        ) : isWrong ? (
                          <XCircle className="h-4 w-4 text-[#B83B3E]" />
                        ) : null}
                        <span className="rounded border border-[#E5DFD3] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                          {q.badge}
                        </span>
                        {q.isTricky && (
                          <span className="rounded border border-[#E6DAC4] bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B5437]">
                            Bẫy JLPT
                          </span>
                        )}
                      </div>
                      <p className="font-jp mt-1.5 font-bold text-stone-900">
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
                        <p className="font-jp mt-1 font-medium text-[#9E2E31] line-through">
                          Bạn chọn:{" "}
                          <KanjiAnatomyHover word={q.options[rec.selectedIndex]} lessonKanji={items} />
                        </p>
                      )}
                      <p className="font-jp mt-1 font-semibold text-[#23533C]">
                        Đáp án:{" "}
                        <KanjiAnatomyHover word={q.options[q.correctIndex]} lessonKanji={items} />
                      </p>
                      <p className="mt-1 text-stone-600">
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
                  <span className="rounded-md bg-[#1C1917] px-2.5 py-1 text-xs font-semibold text-white">
                    Câu {qIdx + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-xs font-semibold text-stone-700">
                    {currentQ.badge}
                  </span>
                  {currentQ.isTricky && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#E6DAC4] bg-[#FBF6EC] px-2.5 py-1 text-xs font-semibold text-[#6B5437]">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#B07A28]" /> Câu nâng cao
                    </span>
                  )}
                </div>

                {currentQ.speakText && currentRec && (
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentQ.speakText!, { rate: speechRate })}
                    className="btn-3d-white px-3 py-1.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
                  </button>
                )}
              </div>

              {/* JLPT Question Box */}
              <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5 sm:p-6">
                <p className="font-jp text-sm font-bold leading-relaxed text-stone-800">{currentQ.prompt}</p>

                {currentQ.sentenceTarget ? (
                  <p className="font-jp mt-3 rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] px-4 py-4 text-lg font-bold leading-relaxed text-stone-900 sm:text-xl">
                    {currentQ.sentenceBefore}
                    {currentQ.sentenceTarget === "（　　　）" ? (
                      currentRec ? (
                        <span className="mx-1 inline-block rounded-md border border-[#2F6B4F] bg-[#EEF6F1] px-2.5 py-0.5 text-[#23533C]">
                          {currentQ.options[currentQ.correctIndex]}
                        </span>
                      ) : (
                        <span className="mx-1 inline-block rounded-md border border-dashed border-stone-400 bg-[#FAF7F0] px-3 py-0.5 text-stone-500">
                          （　？　）
                        </span>
                      )
                    ) : (
                      <span className="mx-0.5 rounded bg-[#FBF6EC] px-1.5 py-0.5 underline decoration-[#B83B3E] decoration-2 underline-offset-4">
                        {currentQ.sentenceTarget}
                      </span>
                    )}
                    {currentQ.sentenceAfter}
                  </p>
                ) : currentQ.heroMain ? (
                  <div className="mt-3 text-center">
                    <p
                      className={`font-jp font-bold text-stone-900 ${
                        currentQ.heroMain.length <= 2
                          ? "text-6xl sm:text-7xl"
                          : "text-3xl text-[#B83B3E]"
                      }`}
                    >
                      {currentQ.heroMain}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* 4 Options */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const answered = Boolean(currentRec);
                  const isCorrect = idx === currentQ.correctIndex;
                  const isPicked = currentRec?.selectedIndex === idx;

                  let cls =
                    "border-[#E5DFD3] bg-[#FFFEFB] text-stone-900 hover:border-stone-700 hover:bg-white cursor-pointer";
                  if (answered) {
                    if (isCorrect)
                      cls = "border-[#2F6B4F] bg-[#F4FAF6] text-[#1D4632]";
                    else if (isPicked)
                      cls = "border-[#B83B3E] bg-[#FDF5F5] text-[#8E2629]";
                    else cls = "border-[#EFEAE0] bg-[#FAF7F0]/60 text-stone-400 opacity-75";
                  }

                  return (
                    <button
                      key={`${currentQ.id}-kopt-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelect(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3.5 text-left transition-colors ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                            answered && isCorrect
                              ? "bg-[#2F6B4F] text-white"
                              : answered && isPicked
                                ? "bg-[#B83B3E] text-white"
                                : "bg-[#F3EEE4] text-stone-700"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`font-jp font-bold ${
                            opt.length <= 2 ? "text-2xl" : "text-base sm:text-lg"
                          }`}
                        >
                          {opt}
                        </span>
                      </div>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2F6B4F]" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-[#B83B3E]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Feedback + Detailed 4-Option Explanation + Inline Kanji Anatomy Breakdown */}
              {currentRec && (
                <div className="space-y-3">
                  <QuizExplanationCard
                    isCorrect={currentRec.isCorrect}
                    xpEarned={currentQ.isTricky ? 15 : 10}
                    isTricky={currentQ.isTricky}
                    trapNote={currentQ.trapNote}
                    detail={currentQ.explanationDetail}
                    fallbackExplanation={currentQ.explanation}
                    pickedIndex={currentRec.selectedIndex}
                    lessonKanji={items}
                    actionButton={
                      <button
                        type="button"
                        onClick={handleNext}
                        className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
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
                    }
                  />

                  {/* Anatomy Breakdown Strip right below feedback */}
                  {currentAnatomyBreakdown.length > 0 && (
                    <div className="grid gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-3 sm:grid-cols-2">
                      {currentAnatomyBreakdown.map((part) => (
                        <div
                          key={part.char}
                          className="flex items-start gap-2 rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] p-2.5 text-xs"
                        >
                          <span className="font-jp flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#1C1917] text-base font-bold text-white">
                            {part.char}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-stone-900">
                              {part.hanViet}{" "}
                              <span className="font-jp font-medium text-[#1F4B73]">
                                · {part.components}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-stone-600">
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
