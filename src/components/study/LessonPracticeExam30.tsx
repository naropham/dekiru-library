"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import {
  ALL_PRACTICE_EXAM_SECTIONS,
  PRACTICE_EXAM_SECTION_META,
  type PracticeExamQuestion,
  getLessonPracticeExam30,
} from "@/lib/lessonPracticeExam30";
import {
  type LessonQuizAttemptRecord,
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

interface LessonPracticeExam30Props {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompletePractice?: (scorePct: number) => void;
  onGoToTest?: () => void;
}

type ExamMode = "instant" | "exam";

const EXAM_DURATION_SECONDS = 25 * 60; // 25 phút chuẩn 30 câu JLPT

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LessonPracticeExam30({
  lesson,
  bookSlug,
  onCompletePractice,
  onGoToTest,
}: LessonPracticeExam30Props) {
  const { speechRate, addXp, addMistake } = useApp();
  const { data: session, status: authStatus } = useSession();
  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const fullExam = useMemo(() => getLessonPracticeExam30(lesson), [lesson]);

  const [viewMode, setViewMode] = useState<"exam" | "history">("exam");
  const [studyMode, setStudyMode] = useState<ExamMode>("instant");
  const [questions, setQuestions] = useState<PracticeExamQuestion[]>(fullExam);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(EXAM_DURATION_SECONDS);
  const [history, setHistory] = useState<LessonQuizAttemptRecord[]>([]);

  const startedAtRef = useRef<number>(Date.now());
  const savedAttemptRef = useRef<boolean>(false);
  const answersRef = useRef<Record<number, number>>(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Sync when lesson changes
  useEffect(() => {
    setQuestions(fullExam);
    setQIdx(0);
    setAnswers({});
    setSubmitted(false);
    setShowSummary(false);
    setIsRetryWrongMode(false);
    setRemainingSec(EXAM_DURATION_SECONDS);
    startedAtRef.current = Date.now();
    savedAttemptRef.current = false;
  }, [fullExam]);

  // Load history
  useEffect(() => {
    setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "practice"));
  }, [userScope, bookSlug, lesson.lessonNumber]);

  const totalQuestions = questions.length;
  const currentQ = questions[qIdx];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () =>
      questions.reduce((acc, q, idx) => {
        return answers[idx] === q.correctIndex ? acc + 1 : acc;
      }, 0),
    [questions, answers]
  );

  // Save attempt & trigger celebration once finished
  const finalizeAttempt = useCallback(
    (finalAnswers: Record<number, number>) => {
      if (savedAttemptRef.current || questions.length === 0) return;
      savedAttemptRef.current = true;

      let right = 0;
      let trickyTotal = 0;
      let trickyCorrect = 0;
      const wrongItems: LessonQuizAttemptRecord["wrongItems"] = [];

      questions.forEach((q, idx) => {
        const picked = finalAnswers[idx];
        const ok = picked === q.correctIndex;
        if (q.isTricky) trickyTotal += 1;
        if (ok) {
          right += 1;
          if (q.isTricky) trickyCorrect += 1;
        } else {
          const userAnsText = picked !== undefined ? q.options[picked] : "(Bỏ trống)";
          const correctAnsText = q.options[q.correctIndex];
          const promptSnapshot = q.sentenceBefore !== undefined
            ? `${q.sentenceBefore}${q.isBlank ? "（　）" : q.isStarOrder ? "＿＿★＿＿" : q.sentenceTarget ?? ""}${q.sentenceAfter ?? ""}`
            : q.heroMain
            ? `${q.prompt} ${q.heroMain}`
            : q.prompt;

          wrongItems.push({
            prompt: promptSnapshot,
            userAnswer: userAnsText,
            correctAnswer: correctAnsText,
            explanation: q.explanation,
            isTricky: q.isTricky,
            badge: q.badge,
          });

          // In "exam" mode, mistakes haven't been logged per-click yet -> log them now
          if (studyMode === "exam") {
            addMistake({
              bookSlug,
              lessonNumber: lesson.lessonNumber,
              prompt: promptSnapshot,
              correctAnswer: correctAnsText,
              userAnswer: userAnsText,
              explanation: q.explanation,
            });
          }
        }
      });

      const scorePct = Math.round((right / questions.length) * 100);
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));

      saveLessonQuizAttempt(userScope, {
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        category: "practice",
        durationSeconds,
        totalQuestions: questions.length,
        correctCount: right,
        scorePct,
        trickyTotal,
        trickyCorrect,
        modeLabel: isRetryWrongMode
          ? `Ôn lỗi sai (${questions.length} câu)`
          : studyMode === "exam"
          ? `Thi thử bấm giờ JLPT (${questions.length} câu)`
          : `Đề tổng hợp JLPT (${questions.length} câu)`,
        wrongItems,
      });
      setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "practice"));

      if (studyMode === "exam" && right > 0) {
        addXp(right * 3, {
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          section: "practice",
        });
      }

      if (scorePct >= 70) {
        playSfx("celebrate");
        confetti({ particleCount: 80, spread: 75, origin: { y: 0.62 } });
      } else {
        playSfx("correct");
      }
      onCompletePractice?.(scorePct);
    },
    [
      questions,
      studyMode,
      addXp,
      addMistake,
      bookSlug,
      lesson.lessonNumber,
      userScope,
      isRetryWrongMode,
      onCompletePractice,
    ]
  );

  // Countdown timer in "exam" mode (pure tick without side-effects inside updater)
  useEffect(() => {
    if (viewMode !== "exam" || studyMode !== "exam" || submitted || showSummary) return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [viewMode, studyMode, submitted, showSummary]);

  // Auto-submit cleanly when countdown reaches 0
  useEffect(() => {
    if (
      viewMode === "exam" &&
      studyMode === "exam" &&
      !submitted &&
      !showSummary &&
      remainingSec === 0
    ) {
      setSubmitted(true);
      setShowSummary(true);
      finalizeAttempt(answersRef.current);
    }
  }, [viewMode, studyMode, submitted, showSummary, remainingSec, finalizeAttempt]);

  const handleRestart = (nextMode: ExamMode = studyMode, customQuestions?: PracticeExamQuestion[], retryWrong = false) => {
    setStudyMode(nextMode);
    setQuestions(customQuestions ?? fullExam);
    setQIdx(0);
    setAnswers({});
    setSubmitted(false);
    setShowSummary(false);
    setIsRetryWrongMode(retryWrong);
    setRemainingSec(EXAM_DURATION_SECONDS);
    startedAtRef.current = Date.now();
    savedAttemptRef.current = false;
  };

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!currentQ) return;
      if (studyMode === "instant") {
        if (answers[qIdx] !== undefined) return;
        const ok = optIdx === currentQ.correctIndex;
        const nextAnswers = { ...answers, [qIdx]: optIdx };
        setAnswers(nextAnswers);

        if (ok) {
          playSfx("correct");
          addXp(3, {
            bookSlug,
            lessonNumber: lesson.lessonNumber,
            section: "practice",
          });
        } else {
          playSfx("wrong");
          const promptSnapshot =
            currentQ.sentenceBefore !== undefined
              ? `${currentQ.sentenceBefore}${currentQ.isBlank ? "（　）" : currentQ.isStarOrder ? "＿＿★＿＿" : currentQ.sentenceTarget ?? ""}${currentQ.sentenceAfter ?? ""}`
              : currentQ.heroMain
              ? `${currentQ.prompt} ${currentQ.heroMain}`
              : currentQ.prompt;

          addMistake({
            bookSlug,
            lessonNumber: lesson.lessonNumber,
            prompt: promptSnapshot,
            correctAnswer: currentQ.options[currentQ.correctIndex],
            userAnswer: currentQ.options[optIdx],
            explanation: currentQ.explanation,
          });
        }
      } else {
        if (submitted) return;
        setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
      }
    },
    [currentQ, studyMode, answers, qIdx, submitted, addXp, bookSlug, lesson.lessonNumber, addMistake]
  );

  const handleNext = useCallback(() => {
    if (qIdx + 1 < totalQuestions) {
      setQIdx((i) => i + 1);
    } else if (studyMode === "instant") {
      setSubmitted(true);
      setShowSummary(true);
      finalizeAttempt(answers);
    }
  }, [qIdx, totalQuestions, studyMode, finalizeAttempt, answers]);

  const handleSubmitFullExam = () => {
    setSubmitted(true);
    setShowSummary(true);
    finalizeAttempt(answers);
  };

  // Keyboard shortcuts: 1-4 to pick, Enter/ArrowRight for next, ArrowLeft for prev
  useEffect(() => {
    if (viewMode !== "exam" || showSummary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= "1" && e.key <= "4") {
        const idx = Number(e.key) - 1;
        if (currentQ && idx < currentQ.options.length) {
          handleSelectOption(idx);
        }
      } else if (e.key === "ArrowRight" || (e.key === "Enter" && answers[qIdx] !== undefined)) {
        if (qIdx + 1 < totalQuestions) {
          setQIdx((i) => i + 1);
        } else if (studyMode === "instant" && answers[qIdx] !== undefined) {
          setSubmitted(true);
          setShowSummary(true);
          finalizeAttempt(answers);
        }
      } else if (e.key === "ArrowLeft" && qIdx > 0) {
        setQIdx((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, showSummary, currentQ, handleSelectOption, answers, qIdx, totalQuestions, studyMode, finalizeAttempt]);

  // Section summary counts
  const sectionBreakdown = useMemo(() => {
    return ALL_PRACTICE_EXAM_SECTIONS.map((sec) => {
      const indices: number[] = [];
      questions.forEach((q, idx) => {
        if (q.section === sec) indices.push(idx);
      });
      const right = indices.filter((idx) => answers[idx] === questions[idx].correctIndex).length;
      return {
        section: sec,
        meta: PRACTICE_EXAM_SECTION_META[sec],
        total: indices.length,
        correct: right,
        firstIdx: indices[0] ?? -1,
      };
    }).filter((item) => item.total > 0);
  }, [questions, answers]);

  const wrongQuestions = useMemo(
    () => questions.filter((q, idx) => answers[idx] !== q.correctIndex),
    [questions, answers]
  );

  const revealAnswer = studyMode === "instant" ? answers[qIdx] !== undefined : submitted;
  const pickedIdx = answers[qIdx];

  const focusAnatomy = useMemo(() => {
    if (!revealAnswer || !currentQ?.focusKanjiWord) return [];
    return getBookWordKanjiAnatomy(currentQ.focusKanjiWord, undefined, lesson.kanji);
  }, [revealAnswer, currentQ, lesson.kanji]);

  return (
    <div className="space-y-4">
      {/* Top Control Header */}
      <div className="card-3d space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-black text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Đề tổng hợp chuẩn JLPT • Bài {lesson.lessonNumber} ({totalQuestions} câu)
            </span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
              100% đề mới theo bài • Đủ 7 dạng thi
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch Study Mode vs Timed Exam Mode */}
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setViewMode("exam");
                  if (studyMode !== "instant") handleRestart("instant");
                }}
                className={`rounded-lg px-2.5 py-1 transition-all ${
                  viewMode === "exam" && studyMode === "instant"
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Luyện từng câu
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("exam");
                  if (studyMode !== "exam") handleRestart("exam");
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-all ${
                  viewMode === "exam" && studyMode === "exam"
                    ? "bg-white text-rose-700 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <Clock className="h-3 w-3" /> Thi thử 25 phút
              </button>
            </div>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === "exam" ? "history" : "exam")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === "history"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode("exam");
                handleRestart(studyMode);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:border-sky-300 hover:text-sky-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Làm lại
            </button>
          </div>
        </div>

        {/* 7-Part JLPT Section Bar */}
        {viewMode === "exam" && !showSummary && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2.5">
            {sectionBreakdown.map((sec) => {
              const isActive = currentQ?.section === sec.section;
              return (
                <button
                  key={sec.section}
                  type="button"
                  onClick={() => {
                    if (sec.firstIdx >= 0) setQIdx(sec.firstIdx);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-all ${
                    isActive
                      ? `${sec.meta.color} ring-2 ring-zinc-900/15`
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  <span>{sec.meta.mondaiCode}</span>
                  <span className="hidden sm:inline">{sec.meta.shortTitle}</span>
                  <span className="rounded bg-white/80 px-1 text-[10px] font-black text-zinc-700">
                    {sec.total}
                  </span>
                </button>
              );
            })}

            <div className="ml-auto flex items-center gap-2">
              {studyMode === "exam" && (
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black ${
                    remainingSec <= 180
                      ? "bg-rose-100 text-rose-700"
                      : "bg-zinc-100 text-zinc-800"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {formatCountdown(remainingSec)}
                </span>
              )}
              <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-800">
                Đã làm: {answeredCount}/{totalQuestions}
              </span>
              {studyMode === "exam" && !submitted && (
                <button
                  type="button"
                  onClick={handleSubmitFullExam}
                  className="btn-3d-meadow px-3 py-1 text-xs"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" /> Nộp đề ({answeredCount}/{totalQuestions})
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* VIEW: HISTORY */}
      {viewMode === "history" ? (
        <LessonQuizHistoryPanel
          title={`Đề tổng hợp 30 câu JLPT — Bài ${lesson.lessonNumber}`}
          history={history}
          lessonKanji={lesson.kanji}
          onDeleteAttempt={(id) => {
            deleteLessonQuizAttempt(userScope, id);
            setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "practice"));
          }}
          onClearAll={() => {
            clearLessonQuizCategoryHistory(userScope, bookSlug, lesson.lessonNumber, "practice");
            setHistory([]);
          }}
        />
      ) : showSummary ? (
        /* VIEW: SUMMARY BREAKDOWN BY 7 JLPT SECTIONS */
        <div className="card-3d mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-500">
              <Trophy className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-black text-zinc-900">
              Hoàn thành Đề tổng hợp JLPT — Bài {lesson.lessonNumber}
            </h2>
            <p className="text-base font-black text-emerald-600">
              Kết quả: {correctCount} / {totalQuestions} câu đúng (
              {Math.round((correctCount / Math.max(1, totalQuestions)) * 100)}%)
            </p>
            <p className="text-xs font-medium text-zinc-500">
              Toàn bộ kết quả & danh sách câu sai đã tự động lưu vào tab Lịch sử và Sổ lỗi sai.
            </p>
          </div>

          {/* 7-Section Score Grid */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {sectionBreakdown.map((sec) => {
              const pct = Math.round((sec.correct / Math.max(1, sec.total)) * 100);
              return (
                <div
                  key={sec.section}
                  className="flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-black ${sec.meta.color}`}
                    >
                      {sec.meta.mondaiCode}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-bold text-zinc-800">
                      {sec.meta.title}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-black ${
                        pct >= 80
                          ? "text-emerald-600"
                          : pct >= 50
                          ? "text-amber-600"
                          : "text-rose-600"
                      }`}
                    >
                      {sec.correct}/{sec.total}
                    </p>
                    <p className="text-[10px] font-semibold text-zinc-400">{pct}%</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowSummary(false);
                setQIdx(0);
              }}
              className="btn-3d-white text-xs sm:text-sm"
            >
              Xem lại lời giải {totalQuestions} câu
            </button>
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => handleRestart("instant", wrongQuestions, true)}
                className="btn-3d-torii text-xs sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" /> Ôn lại {wrongQuestions.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => handleRestart(studyMode)}
              className="btn-3d-sky text-xs sm:text-sm"
            >
              Làm lại đề 30 câu
            </button>
            {onGoToTest && (
              <button
                type="button"
                onClick={onGoToTest}
                className="btn-3d-meadow text-xs sm:text-sm"
              >
                Sang Kiểm tra & PDF →
              </button>
            )}
          </div>
        </div>
      ) : currentQ ? (
        /* VIEW: ACTIVE QUESTION CARD */
        <div className="card-3d space-y-5 p-4 sm:p-6">
          {/* Interactive 1..30 Palette */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-zinc-500">
              <span>
                Câu {qIdx + 1} / {totalQuestions} • Phím 1–4 chọn đáp án, ← / → chuyển câu
              </span>
              {revealAnswer && (
                <span className="font-black text-emerald-700">
                  Đúng hiện tại: {correctCount}/{totalQuestions}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              {questions.map((q, idx) => {
                const picked = answers[idx];
                const isCurrent = idx === qIdx;
                const isRevealed = studyMode === "instant" ? picked !== undefined : submitted;
                let cls =
                  "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400";
                if (isRevealed && picked !== undefined) {
                  cls =
                    picked === q.correctIndex
                      ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                      : "border-rose-400 bg-rose-50 text-rose-800";
                } else if (picked !== undefined) {
                  cls = "border-sky-400 bg-sky-50 text-sky-800";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQIdx(idx)}
                    title={`Câu ${idx + 1}: ${PRACTICE_EXAM_SECTION_META[q.section].title}`}
                    className={`relative flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-black transition-all ${cls} ${
                      isCurrent ? "ring-2 ring-zinc-900 ring-offset-1" : ""
                    }`}
                  >
                    {idx + 1}
                    {q.isTricky && (
                      <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Metadata Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-black text-white">
                Câu {qIdx + 1} / {totalQuestions}
              </span>
              <span
                className={`rounded-lg border px-2.5 py-1 text-xs font-black ${
                  PRACTICE_EXAM_SECTION_META[currentQ.section].color
                }`}
              >
                {currentQ.badge}
              </span>
              {currentQ.isTricky && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-black text-amber-900">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Bẫy JLPT
                </span>
              )}
            </div>

            {currentQ.speakText && revealAnswer && (
              <button
                type="button"
                onClick={() => speakJapanese(currentQ.speakText!, { rate: speechRate })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100"
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe câu chuẩn
              </button>
            )}
          </div>

          {/* Question Stem Box (ZERO INLINE HINTS!) */}
          <div className="space-y-3 rounded-2xl border border-zinc-200/90 bg-gradient-to-b from-zinc-50/90 to-white p-5">
            <p className="font-jp text-sm font-black leading-relaxed text-rose-900 sm:text-base">{currentQ.prompt}</p>

            {/* Type A: Sentence with Underline / Blank / Star Reordering */}
            {(currentQ.sentenceBefore !== undefined || currentQ.sentenceAfter !== undefined) && (
              <div className="rounded-xl border border-zinc-200/80 bg-white px-4 py-4 font-jp text-lg font-black leading-loose text-zinc-900 sm:text-xl">
                <span>{currentQ.sentenceBefore}</span>

                {currentQ.isStarOrder ? (
                  <span className="mx-1 inline-flex flex-wrap items-center gap-1.5 align-middle">
                    {[0, 1, 2, 3].map((slot) => (
                      <span
                        key={slot}
                        className={`inline-flex min-w-[3.2rem] items-center justify-center rounded-lg border-b-2 px-2 py-0.5 text-sm font-black ${
                          slot === currentQ.starSlot
                            ? "border-amber-500 bg-amber-50 text-amber-700"
                            : "border-zinc-400 bg-zinc-50 text-zinc-400"
                        }`}
                      >
                        {slot === currentQ.starSlot ? "★" : "＿＿"}
                      </span>
                    ))}
                  </span>
                ) : currentQ.isBlank ? (
                  <span className="mx-1.5 inline-flex min-w-[4.5rem] items-center justify-center rounded-xl border-2 border-dashed border-sky-400 bg-sky-50/70 px-3 py-0.5 text-base font-black text-sky-700">
                    {revealAnswer ? currentQ.options[currentQ.correctIndex] : "　？　"}
                  </span>
                ) : (
                  <span className="mx-0.5 rounded-md bg-amber-100/90 px-1.5 py-0.5 text-zinc-950 underline decoration-rose-500 decoration-2 underline-offset-4">
                    {currentQ.sentenceTarget}
                  </span>
                )}

                <span>{currentQ.sentenceAfter}</span>
              </div>
            )}

            {/* Type B: Bare Word / Reading Hero (NO spoiler subtitle!) */}
            {currentQ.heroMain &&
              currentQ.sentenceBefore === undefined &&
              currentQ.sentenceAfter === undefined && (
                <div className="flex items-center justify-center rounded-xl border border-zinc-200/80 bg-white py-6">
                  <span className="font-jp text-4xl font-black tracking-wide text-zinc-950">
                    {currentQ.heroMain}
                  </span>
                </div>
              )}
          </div>

          {/* 4 Options Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const isPicked = pickedIdx === idx;
              const isCorrectOpt = idx === currentQ.correctIndex;
              let cardStyle =
                "border-zinc-200 bg-white text-zinc-900 hover:border-sky-400 hover:bg-sky-50/40";
              let numStyle = "bg-zinc-100 text-zinc-700";

              if (revealAnswer) {
                if (isCorrectOpt) {
                  cardStyle = "border-emerald-500 bg-emerald-50/90 text-emerald-950";
                  numStyle = "bg-emerald-600 text-white";
                } else if (isPicked) {
                  cardStyle = "border-rose-500 bg-rose-50/90 text-rose-950";
                  numStyle = "bg-rose-600 text-white";
                } else {
                  cardStyle = "border-zinc-200/70 bg-zinc-50/50 text-zinc-400";
                }
              } else if (isPicked) {
                cardStyle = "border-sky-500 bg-sky-50 text-sky-950";
                numStyle = "bg-sky-600 text-white";
              }

              return (
                <button
                  key={`${currentQ.id}-opt-${idx}`}
                  type="button"
                  disabled={studyMode === "instant" ? pickedIdx !== undefined : submitted}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all ${cardStyle}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${numStyle}`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-jp flex-1 text-base font-black leading-snug">
                    {revealAnswer ? (
                      <KanjiTextWithHover text={opt} lessonKanji={lesson.kanji} />
                    ) : (
                      opt
                    )}
                  </span>
                  {revealAnswer && isCorrectOpt && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}
                  {revealAnswer && isPicked && !isCorrectOpt && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* 3-Layer Structured Explanation (ONLY AFTER ANSWERING / SUBMITTING) */}
          {revealAnswer && (
            <div className="space-y-3">
              <QuizExplanationCard
                isCorrect={pickedIdx === currentQ.correctIndex}
                xpEarned={3}
                isTricky={currentQ.isTricky}
                trapNote={currentQ.trapNote}
                detail={currentQ.explanationDetail}
                fallbackExplanation={currentQ.explanation}
                pickedIndex={pickedIdx ?? -1}
                lessonKanji={lesson.kanji}
                actionButton={
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-3d-meadow inline-flex items-center gap-1.5 text-xs"
                  >
                    {qIdx + 1 >= totalQuestions ? (
                      <>
                        Xem tổng kết {totalQuestions} câu <Trophy className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Câu tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                }
              />

              {/* Kanji Breakdown Chips (revealed ONLY post-answer) */}
              {focusAnatomy.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-2.5 text-xs">
                  <span className="font-black text-amber-900">Chiết tự Kanji:</span>
                  {focusAnatomy.map((item) => (
                    <span
                      key={item.char}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2 py-1 font-bold text-zinc-800"
                    >
                      <KanjiAnatomyHover word={item.char} lessonKanji={lesson.kanji} />
                      <span className="text-[11px] font-black text-amber-900">{item.hanViet}</span>
                      {item.meaning && (
                        <span className="text-[11px] text-zinc-500">({item.meaning})</span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bottom Navigation Bar for Timed Exam Mode */}
          {studyMode === "exam" && (
            <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
              <button
                type="button"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                className="btn-3d-white text-xs disabled:opacity-40"
              >
                ← Câu trước
              </button>

              {!submitted ? (
                <div className="flex items-center gap-2">
                  {qIdx + 1 < totalQuestions ? (
                    <button
                      type="button"
                      onClick={() => setQIdx((i) => i + 1)}
                      className="btn-3d-sky text-xs"
                    >
                      Câu tiếp theo →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmitFullExam}
                      className="btn-3d-meadow text-xs"
                    >
                      Nộp đề & Chấm điểm {totalQuestions} câu
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSummary(true)}
                  className="btn-3d-meadow text-xs"
                >
                  Quay lại bảng tổng kết 7 phần
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
