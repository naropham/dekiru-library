"use client";

import React, { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  Send,
  RotateCcw,
  ListChecks,
  Keyboard,
  HelpCircle,
  Shuffle,
  Trophy,
} from "lucide-react";
import {
  ListeningClozeItem,
  ListeningMcqItem,
  SO_TRUNG_CAP_LISTENING_QUIZZES,
} from "@/data/so-trung-cap/listeningQuizzes";
import { playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface ListeningQuizPanelProps {
  lessonNumber: number;
  trackIndex: number;
  trackTitle: string;
}

type UnifiedListeningQuestion =
  | { kind: "mcq"; data: ListeningMcqItem }
  | { kind: "cloze"; data: ListeningClozeItem };

function normalizeAnswer(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s　。、.,!！?？「」『』（）()・〜～\-]/g, "")
    .trim();
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ListeningQuizPanel({
  lessonNumber,
  trackIndex,
  trackTitle,
}: ListeningQuizPanelProps) {
  const { addXp, addMistake } = useApp();

  // Pull exact pre-built track matrix (or lesson's primary matrix if trackIndex > available)
  const exercise = useMemo(() => {
    const lessonBucket = SO_TRUNG_CAP_LISTENING_QUIZZES[lessonNumber];
    if (!lessonBucket) return null;
    return lessonBucket[trackIndex] ?? lessonBucket[0] ?? null;
  }, [lessonNumber, trackIndex]);

  const fullMatrix = useMemo<UnifiedListeningQuestion[]>(() => {
    if (!exercise) return [];
    return [
      ...exercise.mcqs.map((data): UnifiedListeningQuestion => ({ kind: "mcq", data })),
      ...exercise.clozes.map((data): UnifiedListeningQuestion => ({ kind: "cloze", data })),
    ];
  }, [exercise]);

  // Question count selector (default 6 random questions from matrix — user can pick 5, 8, 10, or All)
  const [questionLimit, setQuestionLimit] = useState<number>(6);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [retryIds, setRetryIds] = useState<string[] | null>(null);

  const activeQuestions = useMemo<UnifiedListeningQuestion[]>(() => {
    void shuffleSeed;
    if (!exercise) return [];

    if (retryIds && retryIds.length > 0) {
      const idSet = new Set(retryIds);
      return fullMatrix.filter((q) => idSet.has(q.data.id));
    }

    const total = fullMatrix.length;
    const target = Math.min(questionLimit, total);

    // Draw a balanced random mix of MCQ + Fill-in-the-blank from the matrix
    const shuffledMcqs = shuffleArr(exercise.mcqs).map(
      (data): UnifiedListeningQuestion => ({ kind: "mcq", data })
    );
    const shuffledClozes = shuffleArr(exercise.clozes).map(
      (data): UnifiedListeningQuestion => ({ kind: "cloze", data })
    );

    const mcqQuota = Math.min(shuffledMcqs.length, Math.ceil(target / 2));
    const clozeQuota = Math.min(shuffledClozes.length, target - mcqQuota);
    const picked: UnifiedListeningQuestion[] = [
      ...shuffledMcqs.slice(0, mcqQuota),
      ...shuffledClozes.slice(0, clozeQuota),
    ];

    // Top up if one bucket had fewer items than its quota
    if (picked.length < target) {
      const pickedIds = new Set(picked.map((p) => p.data.id));
      const extras = shuffleArr(fullMatrix.filter((q) => !pickedIds.has(q.data.id)));
      picked.push(...extras.slice(0, target - picked.length));
    }

    return picked;
  }, [exercise, fullMatrix, questionLimit, shuffleSeed, retryIds]);

  const [mcqSelected, setMcqSelected] = useState<Record<string, number>>({});
  const [clozeInputs, setClozeInputs] = useState<Record<string, string>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  // Reset answers when switching track, lesson, count, or shuffling
  useEffect(() => {
    setMcqSelected({});
    setClozeInputs({});
    setHintsOpen({});
    setSubmitted(false);
  }, [lessonNumber, trackIndex, questionLimit, shuffleSeed, retryIds]);

  // Also clear retry mode when changing track/lesson
  useEffect(() => {
    setRetryIds(null);
  }, [lessonNumber, trackIndex]);

  if (!exercise || fullMatrix.length === 0) {
    return null;
  }

  const mcqsInSet = activeQuestions.filter(
    (q): q is { kind: "mcq"; data: ListeningMcqItem } => q.kind === "mcq"
  );
  const clozesInSet = activeQuestions.filter(
    (q): q is { kind: "cloze"; data: ListeningClozeItem } => q.kind === "cloze"
  );

  const isClozeCorrect = (id: string, accepted: string[]) => {
    const normUser = normalizeAnswer(clozeInputs[id] ?? "");
    if (!normUser) return false;
    return accepted.some((a) => normalizeAnswer(a) === normUser);
  };

  const totalQuestions = activeQuestions.length;
  const failedIds = submitted
    ? activeQuestions
        .filter((q) =>
          q.kind === "mcq"
            ? mcqSelected[q.data.id] !== q.data.correctIndex
            : !isClozeCorrect(q.data.id, q.data.acceptedAnswers)
        )
        .map((q) => q.data.id)
    : [];
  const correctCount = submitted ? totalQuestions - failedIds.length : 0;
  const scorePct =
    submitted && totalQuestions > 0
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;

  const answeredCount =
    mcqsInSet.filter((q) => mcqSelected[q.data.id] !== undefined).length +
    clozesInSet.filter((c) => (clozeInputs[c.data.id] ?? "").trim().length > 0).length;

  const handleSubmit = () => {
    setSubmitted(true);
    let score = 0;

    mcqsInSet.forEach(({ data: q }) => {
      if (mcqSelected[q.id] === q.correctIndex) {
        score++;
      } else {
        addMistake({
          bookSlug: "so-trung-cap",
          lessonNumber,
          prompt: `[${trackTitle}] ${q.question}`,
          correctAnswer: q.options[q.correctIndex],
          userAnswer:
            mcqSelected[q.id] !== undefined ? q.options[mcqSelected[q.id]] : "(Bỏ trống)",
          explanation: q.explanation,
        });
      }
    });

    clozesInSet.forEach(({ data: c }) => {
      if (isClozeCorrect(c.id, c.acceptedAnswers)) {
        score++;
      } else {
        addMistake({
          bookSlug: "so-trung-cap",
          lessonNumber,
          prompt: `[${trackTitle} - Điền từ nghe] ${c.sentenceBefore}（___）${c.sentenceAfter}`,
          correctAnswer: c.acceptedAnswers[0],
          userAnswer: clozeInputs[c.id]?.trim() || "(Bỏ trống)",
          explanation: c.explanation,
        });
      }
    });

    const pct = Math.round((score / Math.max(totalQuestions, 1)) * 100);
    addXp(Math.max(8, score * 3), {
      bookSlug: "so-trung-cap",
      lessonNumber,
      section: "dialogue",
      testScore: pct,
    });

    if (pct >= 80) {
      playSfx("celebrate");
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
    } else {
      playSfx("correct");
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-pink-200/80 bg-white/85 p-4 sm:p-5">
      {/* Header + Matrix Count Selector + Shuffle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 pb-3.5">
        <div>
          <h4 className="flex flex-wrap items-center gap-1.5 text-sm font-black text-zinc-900">
            <ListChecks className="h-4 w-4 text-pink-600" />
            Ôn tập nghe hiểu — {trackTitle}
            {retryIds && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                Đang làm lại câu sai
              </span>
            )}
          </h4>
          <p className="mt-0.5 text-xs font-medium text-zinc-500">
            {exercise.topicHint} • Ma trận{" "}
            <strong className="text-zinc-800">{fullMatrix.length} câu</strong> (chọn ngẫu nhiên{" "}
            <strong className="text-pink-700">{totalQuestions} câu</strong> mỗi lượt)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[5, 6, 8, 10].map((num) => {
            if (num > fullMatrix.length && num !== 5) return null;
            const active = !retryIds && questionLimit === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setRetryIds(null);
                  setQuestionLimit(num);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:border-pink-300"
                }`}
              >
                {num} câu
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setRetryIds(null);
              setQuestionLimit(fullMatrix.length);
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
              !retryIds && questionLimit >= fullMatrix.length
                ? "bg-zinc-900 text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-pink-300"
            }`}
          >
            Tất cả ({fullMatrix.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setRetryIds(null);
              setShuffleSeed((s) => s + 1);
            }}
            className="btn-3d-sky px-3 py-1 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" /> Đổi bộ câu ngẫu nhiên
          </button>
        </div>
      </div>

      {/* Score Banner After Submit */}
      {submitted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-pink-200 bg-gradient-to-r from-pink-50 via-white to-amber-50/70 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-pink-600 font-black text-white shadow-sm">
              <span className="text-lg leading-none">
                {correctCount}/{totalQuestions}
              </span>
              <span className="mt-0.5 text-[10px]">{scorePct}%</span>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-black text-zinc-900">
                <Trophy className="h-4 w-4 text-amber-500" />
                {scorePct >= 80
                  ? "Nghe rất tốt! Bạn nắm chắc nội dung hội thoại."
                  : "Hãy nghe lại đoạn âm thanh và đối chiếu các câu chưa đúng nhé!"}
              </p>
              <p className="text-xs font-medium text-zinc-600">
                Đúng {correctCount}/{totalQuestions} câu (Trắc nghiệm & Điền từ còn thiếu).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {failedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setRetryIds(failedIds)}
                className="btn-3d-torii text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Làm lại {failedIds.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setRetryIds(null);
                setShuffleSeed((s) => s + 1);
              }}
              className="btn-3d-sky text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" /> Xáo trộn bộ mới
            </button>
          </div>
        </div>
      )}

      {/* Part A: Listening MCQs */}
      {mcqsInSet.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide">
            <span className="sera-aurora-text font-mono">01</span>
            <span className="sera-aurora-text">
              Phần A • Trắc nghiệm nghe hiểu ({mcqsInSet.length} câu)
            </span>
          </p>
          {mcqsInSet.map(({ data: q }, idx) => {
            const chosen = mcqSelected[q.id];
            const ok = submitted && chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className={`space-y-2.5 rounded-xl border-2 p-3.5 ${
                  submitted
                    ? ok
                      ? "border-emerald-200 bg-emerald-50/30"
                      : "border-rose-200 bg-rose-50/30"
                    : "border-zinc-200/80 bg-zinc-50/60"
                }`}
              >
                <p className="text-xs font-extrabold text-zinc-900">
                  {idx + 1}. {q.question}
                </p>
                {q.questionJp && (
                  <p className="font-jp text-xs font-bold text-zinc-600">{q.questionJp}</p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const sel = chosen === oIdx;
                    let cls =
                      "border-zinc-200 bg-white text-zinc-700 hover:border-pink-300";
                    if (submitted) {
                      if (oIdx === q.correctIndex)
                        cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
                      else if (sel)
                        cls = "border-rose-400 bg-rose-50 text-rose-900";
                      else cls = "border-zinc-100 bg-zinc-50 text-zinc-400";
                    } else if (sel) {
                      cls = "border-pink-500 bg-pink-50 text-pink-900 shadow-sm";
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setMcqSelected((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-all ${cls}`}
                      >
                        <span className="mr-1.5 font-black">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        <span className="font-jp">{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p
                    className={`flex items-start gap-1.5 text-xs font-bold ${
                      ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{q.explanation}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Part B: Listening Fill-in-the-blank (Cloze) */}
      {clozesInSet.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide">
            <span className="sera-aurora-text font-mono">02</span>
            <Keyboard className="h-3.5 w-3.5 text-sky-600" />
            <span className="sera-aurora-text">
              Phần B • Nghe và điền từ còn thiếu trong câu ({clozesInSet.length} câu)
            </span>
          </p>
          {clozesInSet.map(({ data: c }, idx) => {
            const ok = submitted && isClozeCorrect(c.id, c.acceptedAnswers);
            const showHint = Boolean(hintsOpen[c.id]);
            return (
              <div
                key={c.id}
                className={`space-y-2 rounded-xl border-2 p-3.5 ${
                  submitted
                    ? ok
                      ? "border-emerald-200 bg-emerald-50/30"
                      : "border-rose-200 bg-rose-50/30"
                    : "border-zinc-200/80 bg-zinc-50/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-700">
                    Câu {idx + 1} • Nghĩa: {c.meaningVi}
                  </span>
                  {c.hint && (
                    <button
                      type="button"
                      onClick={() =>
                        setHintsOpen((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <HelpCircle className="h-3 w-3" /> {showHint ? "Ẩn gợi ý" : "Gợi ý"}
                    </button>
                  )}
                </div>

                <div className="font-jp flex flex-wrap items-center gap-1.5 text-sm font-black text-zinc-900">
                  {c.sentenceBefore && <span>{c.sentenceBefore}</span>}
                  <input
                    type="text"
                    disabled={submitted}
                    value={clozeInputs[c.id] ?? ""}
                    onChange={(e) =>
                      setClozeInputs((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Gõ từ nghe được..."
                    className={`font-jp w-44 rounded-lg border-2 px-2.5 py-1 text-sm font-bold outline-none ${
                      submitted
                        ? ok
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                          : "border-rose-400 bg-rose-50 text-rose-900"
                        : "border-sky-300 bg-white focus:border-pink-500"
                    }`}
                  />
                  {c.sentenceAfter && <span>{c.sentenceAfter}</span>}
                </div>

                {showHint && c.hint && (
                  <p className="text-[11px] font-semibold text-amber-800">💡 {c.hint}</p>
                )}

                {submitted && (
                  <p
                    className={`flex items-start gap-1.5 text-xs font-bold ${
                      ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      Đáp án:{" "}
                      <strong className="font-jp">{c.acceptedAnswers.join(" / ")}</strong> —{" "}
                      {c.explanation}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!submitted && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-3">
          <span className="text-xs font-bold text-zinc-500">
            Đã trả lời: <strong className="text-pink-700">{answeredCount}/{totalQuestions}</strong> câu
          </span>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-3d-meadow px-4 py-2 text-xs font-black"
          >
            <Send className="h-3.5 w-3.5" /> Nộp bài nghe {trackTitle}
          </button>
        </div>
      )}
    </div>
  );
}
