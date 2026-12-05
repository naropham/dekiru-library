"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  History,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { JlptLevel } from "@/data/conjugation";
import { kanaToRomaji } from "@/data/conjugationSentenceQuiz";
import type { TopicId, TopicQuizItem } from "@/data/topics/types";
import { formatDurationVi, formatHistoryTimestamp } from "@/lib/conjugationHistory";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface TopicQuizRunnerProps {
  topicId: TopicId;
  topicLabel: string;
  supportedLevels: JlptLevel[];
  bank: TopicQuizItem[];
}

interface HydratedTopicQuestion extends TopicQuizItem {
  fullHira: string;
  fullRomaji: string;
  options: Array<{ jp: string; hira: string; romaji: string; note?: string }>;
  correctIndex: number;
}

interface TopicHistoryEntry {
  id: string;
  completedAt: string;
  levels: JlptLevel[];
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  durationSeconds: number;
  wrongIds: string[];
}

const ALL_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2"];
const OPTION_LETTERS = ["A", "B", "C", "D"];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (lv === "N4") return "border-sky-200 bg-sky-100 text-sky-800";
  if (lv === "N3") return "border-violet-200 bg-violet-100 text-violet-800";
  return "border-rose-200 bg-rose-100 text-rose-800";
}

function getLevelCheckClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-400 bg-emerald-400 text-zinc-950";
  if (lv === "N4") return "border-sky-400 bg-sky-400 text-zinc-950";
  if (lv === "N3") return "border-violet-400 bg-violet-400 text-zinc-950";
  return "border-rose-400 bg-rose-400 text-zinc-950";
}

function hydrateItem(item: TopicQuizItem): HydratedTopicQuestion {
  const answerOpt = {
    jp: item.answerJp,
    hira: item.answerHira,
    romaji: kanaToRomaji(item.answerHira),
    note: "Đáp án đúng",
  };
  const distractors = item.distractors.slice(0, 3).map((d) => ({
    jp: d.jp,
    hira: d.hira,
    romaji: kanaToRomaji(d.hira),
    note: d.note,
  }));
  const options = shuffleArray([answerOpt, ...distractors]);
  const correctIndex = options.findIndex(
    (o) => o.jp === answerOpt.jp && o.hira === answerOpt.hira
  );
  const fullHira = `${item.beforeHira}${item.answerHira}${item.afterHira}`
    .replace(/\s+/g, " ")
    .trim();

  return {
    ...item,
    fullHira,
    fullRomaji: kanaToRomaji(fullHira),
    options,
    correctIndex,
  };
}

function getHistoryKey(userScope: string, topicId: TopicId): string {
  return `dekiru-3d-topic-history-v1:${userScope}:${topicId}`;
}

function loadHistory(userScope: string, topicId: TopicId): TopicHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getHistoryKey(userScope, topicId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TopicHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function TopicQuizRunner({
  topicId,
  topicLabel,
  supportedLevels,
  bank,
}: TopicQuizRunnerProps) {
  const { addXp, speechRate } = useApp();
  const { data: session, status: authStatus } = useSession();

  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const [selectedLevels, setSelectedLevels] = useState<JlptLevel[]>([...supportedLevels]);
  const [questionLimit, setQuestionLimit] = useState<number>(15);
  const [phase, setPhase] = useState<"setup" | "quiz" | "summary" | "history">("setup");
  const [showHiragana, setShowHiragana] = useState(true);
  const [showRomaji, setShowRomaji] = useState(false);

  const [questions, setQuestions] = useState<HydratedTopicQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, { selectedIndex: number; isCorrect: boolean }>>({});
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<TopicHistoryEntry[]>([]);

  const startedAtRef = useRef<number>(Date.now());
  const savedRunRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistory(loadHistory(userScope, topicId));
  }, [authStatus, userScope, topicId]);

  const countByLevel = useMemo(() => {
    const map: Record<JlptLevel, number> = { N5: 0, N4: 0, N3: 0, N2: 0 };
    for (const q of bank) {
      map[q.level] += 1;
    }
    return map;
  }, [bank]);

  const filteredBank = useMemo(
    () => bank.filter((item) => selectedLevels.includes(item.level)),
    [bank, selectedLevels]
  );

  const isAllSelected = selectedLevels.length === supportedLevels.length;

  const toggleLevel = (lv: JlptLevel) => {
    if (!supportedLevels.includes(lv)) return;
    const exists = selectedLevels.includes(lv);
    if (exists && selectedLevels.length === 1) return;
    const next = exists
      ? selectedLevels.filter((x) => x !== lv)
      : [...selectedLevels, lv].sort((a, b) => ALL_LEVELS.indexOf(a) - ALL_LEVELS.indexOf(b));
    setSelectedLevels(next);
  };

  const toggleAllLevels = () => {
    if (isAllSelected) {
      setSelectedLevels([supportedLevels[0]]);
    } else {
      setSelectedLevels([...supportedLevels]);
    }
  };

  const effectiveQuestionCount = useMemo(() => {
    if (filteredBank.length === 0) return 0;
    if (questionLimit <= 0) return filteredBank.length;
    return Math.min(questionLimit, filteredBank.length);
  }, [filteredBank.length, questionLimit]);

  const startQuiz = useCallback(
    (customItems?: TopicQuizItem[]) => {
      const source = customItems ?? filteredBank;
      if (source.length === 0) return;
      const shuffled = shuffleArray(source);
      const sliced =
        customItems || questionLimit <= 0 ? shuffled : shuffled.slice(0, questionLimit);
      const hydrated = sliced.map(hydrateItem);
      setQuestions(hydrated);
      setCurrentIdx(0);
      setAnswers({});
      setStreak(0);
      startedAtRef.current = Date.now();
      savedRunRef.current = false;
      setPhase("quiz");
    },
    [filteredBank, questionLimit]
  );

  const currentQ = questions[currentIdx];
  const currentRec = answers[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => Object.values(answers).filter((a) => a.isCorrect).length,
    [answers]
  );
  const wrongItems = useMemo(
    () => questions.filter((_, idx) => answers[idx] && !answers[idx].isCorrect),
    [answers, questions]
  );
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const openSummary = useCallback(() => {
    const right = Object.values(answers).filter((a) => a.isCorrect).length;
    if (!savedRunRef.current && questions.length > 0 && Object.keys(answers).length > 0) {
      savedRunRef.current = true;
      const levelsSet = new Set<JlptLevel>(questions.map((q) => q.level));
      const entry: TopicHistoryEntry = {
        id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        completedAt: new Date().toISOString(),
        levels: ALL_LEVELS.filter((lv) => levelsSet.has(lv)),
        totalQuestions: questions.length,
        correctCount: right,
        scorePct: Math.round((right / questions.length) * 100),
        durationSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
        wrongIds: questions
          .filter((_, idx) => !answers[idx]?.isCorrect)
          .map((q) => q.id),
      };
      const next = [entry, ...loadHistory(userScope, topicId)].slice(0, 30);
      try {
        localStorage.setItem(getHistoryKey(userScope, topicId), JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      setHistory(next);
    }

    setPhase("summary");
    if (questions.length > 0 && right / questions.length >= 0.8) {
      confetti({ particleCount: 65, spread: 64, origin: { y: 0.65 } });
    }
  }, [answers, questions, topicId, userScope]);

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!currentQ || currentRec) return;
      const isCorrect = optIdx === currentQ.correctIndex;
      if (isCorrect) {
        playSfx("correct");
        setStreak((s) => s + 1);
        addXp(15);
      } else {
        playSfx("wrong");
        setStreak(0);
      }
      setAnswers((prev) => ({ ...prev, [currentIdx]: { selectedIndex: optIdx, isCorrect } }));
    },
    [addXp, currentIdx, currentQ, currentRec]
  );

  const goNext = useCallback(() => {
    const nextIdx = questions.findIndex((_, idx) => idx > currentIdx && !answers[idx]);
    if (nextIdx !== -1) {
      setCurrentIdx(nextIdx);
      return;
    }
    const firstUnanswered = questions.findIndex((_, idx) => !answers[idx]);
    if (firstUnanswered !== -1) {
      setCurrentIdx(firstUnanswered);
      return;
    }
    openSummary();
  }, [answers, currentIdx, openSummary, questions]);

  useEffect(() => {
    if (phase !== "quiz" || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.toLowerCase();
      if (!currentRec) {
        if (key === "1" || key === "a") handleSelectOption(0);
        else if (key === "2" || key === "b") handleSelectOption(1);
        else if (key === "3" || key === "c") handleSelectOption(2);
        else if (key === "4" || key === "d") handleSelectOption(3);
      } else if (key === "enter" || key === "arrowright") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQ, currentRec, goNext, handleSelectOption, phase]);

  // =========================================================
  // HISTORY VIEW
  // =========================================================
  if (phase === "history") {
    return (
      <div className="card-3d space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-violet-600" />
            <h2 className="sera-aurora-text text-sm font-black">
              Lịch sử luyện tập — {topicLabel} ({history.length} lần)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(getHistoryKey(userScope, topicId));
                  } catch {
                    // ignore
                  }
                  setHistory([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="btn-3d-sky px-3 py-1.5 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="py-10 text-center text-xs font-semibold text-zinc-500">
            Chưa có lịch sử luyện tập nào cho chuyên đề {topicLabel}.
          </p>
        ) : (
          <div className="space-y-2.5">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white/95 p-3.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-xs font-black ${
                      entry.scorePct >= 80
                        ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                        : entry.scorePct >= 50
                          ? "border-amber-200 bg-amber-100 text-amber-800"
                          : "border-rose-200 bg-rose-100 text-rose-800"
                    }`}
                  >
                    {entry.scorePct}% ({entry.correctCount}/{entry.totalQuestions})
                  </span>
                  {entry.levels.map((lv) => (
                    <span
                      key={lv}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(lv)}`}
                    >
                      {lv}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-zinc-500">
                    <Clock className="h-3 w-3" />
                    {formatHistoryTimestamp(entry.completedAt)} ({formatDurationVi(entry.durationSeconds)})
                  </span>
                </div>

                {entry.wrongIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const set = new Set(entry.wrongIds);
                      startQuiz(bank.filter((b) => set.has(b.id)));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <RotateCcw className="h-3 w-3" /> Làm lại {entry.wrongIds.length} câu sai
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // =========================================================
  // SETUP VIEW (Multi-select JLPT levels)
  // =========================================================
  if (phase === "setup") {
    return (
      <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
            <h2 className="sera-aurora-text text-sm font-black">
              Chọn cấp độ luyện trắc nghiệm — {topicLabel} (bấm nhiều cấp • bấm lại để bỏ)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setPhase("history")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
          >
            <History className="h-3.5 w-3.5 text-violet-600" />
            Lịch sử ({history.length})
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ALL_LEVELS.map((lv) => {
            const supported = supportedLevels.includes(lv);
            const checked = supported && selectedLevels.includes(lv);
            return (
              <button
                key={lv}
                type="button"
                disabled={!supported}
                onClick={() => toggleLevel(lv)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                  !supported
                    ? "cursor-not-allowed border-dashed border-zinc-200 bg-zinc-50/70 text-zinc-400 opacity-50"
                    : checked
                      ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                      : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-sm font-black">{lv}</span>
                  {supported ? (
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        checked ? getLevelCheckClass(lv) : "border-zinc-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold">Từ N4+</span>
                  )}
                </div>
                <p
                  className={`mt-1 font-mono text-[10.5px] font-bold ${
                    checked ? "text-zinc-300" : "text-zinc-400"
                  }`}
                >
                  {supported ? `${countByLevel[lv]} câu` : "Không áp dụng"}
                </p>
              </button>
            );
          })}

          <button
            type="button"
            onClick={toggleAllLevels}
            className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
              isAllSelected
                ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400"
            }`}
          >
            <div className="flex w-full items-center justify-between gap-1">
              <span className="text-sm font-black">Tất cả</span>
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  isAllSelected
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "border-zinc-300 bg-white"
                }`}
              >
                {isAllSelected && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
            </div>
            <p
              className={`mt-1 font-mono text-[10.5px] font-bold ${
                isAllSelected ? "text-zinc-300" : "text-zinc-400"
              }`}
            >
              {bank.length} câu
            </p>
          </button>
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-4">
          {filteredBank.length > 10 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200/70 pb-3">
              <span className="mr-1 text-xs font-bold text-zinc-500">Số câu mỗi lượt:</span>
              {[10, 15, 20, 30, 0].map((limit) => {
                if (limit > 0 && limit >= filteredBank.length) return null;
                const active =
                  limit === 0
                    ? questionLimit === 0 || questionLimit >= filteredBank.length
                    : questionLimit === limit;
                return (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => setQuestionLimit(limit)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                      active
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                    }`}
                  >
                    {limit === 0 ? `Tất cả (${filteredBank.length} câu)` : `${limit} câu`}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-zinc-700">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showHiragana}
                  onChange={(e) => setShowHiragana(e.target.checked)}
                  className="h-4 w-4 accent-zinc-900"
                />
                Hiện Hiragana
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showRomaji}
                  onChange={(e) => setShowRomaji(e.target.checked)}
                  className="h-4 w-4 accent-zinc-900"
                />
                Hiện Romaji
              </label>
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Ngân hàng đang chọn:{" "}
                <strong className="text-zinc-900">{selectedLevels.join(" + ")}</strong> (
                {filteredBank.length} câu)
              </span>
            </div>

            <button
              type="button"
              disabled={effectiveQuestionCount === 0}
              onClick={() => startQuiz()}
              className="btn-3d-meadow px-5 py-2.5 text-xs font-black sm:text-sm disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4" />
              Bắt đầu làm bài ({effectiveQuestionCount} câu)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // SUMMARY VIEW
  // =========================================================
  if (phase === "summary") {
    return (
      <div className="card-3d space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                Tổng kết — {topicLabel}
              </p>
              <p className="text-2xl font-black text-zinc-950">
                {correctCount}/{questions.length} câu đúng ({scorePct}%)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {wrongItems.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(wrongItems)}
                className="btn-3d-white px-3.5 py-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Làm lại {wrongItems.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => startQuiz()}
              className="btn-3d-meadow px-3.5 py-2 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn đề mới
            </button>
            <button
              type="button"
              onClick={() => setPhase("history")}
              className="btn-3d-white px-3.5 py-2 text-xs"
            >
              <History className="h-3.5 w-3.5 text-violet-600" /> Lịch sử ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="btn-3d-sky px-3.5 py-2 text-xs"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Chọn lại cấp độ
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {questions.map((q, idx) => {
            const rec = answers[idx];
            const isRight = rec?.isCorrect;
            const userOpt = rec ? q.options[rec.selectedIndex] : null;
            return (
              <div
                key={`${q.id}-${idx}`}
                className={`space-y-1.5 rounded-xl border p-3.5 ${
                  isRight
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-rose-200 bg-rose-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isRight ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(q.level)}`}
                    >
                      {q.level}
                    </span>
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                      {q.tag}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(q.fullHira, { rate: speechRate })}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="font-jp text-sm font-black text-zinc-900">
                  {q.beforeJp}
                  <span className="mx-0.5 rounded bg-emerald-100 px-1 text-emerald-800">
                    {q.answerJp}
                  </span>
                  {q.afterJp}
                </p>
                <p className="text-xs font-semibold text-zinc-700">{q.translationVi}</p>
                {!isRight && userOpt && (
                  <p className="text-[11px] font-bold text-rose-700">
                    Bạn chọn: <span className="font-jp line-through">{userOpt.jp}</span> → Đúng:{" "}
                    <span className="font-jp text-emerald-700">{q.answerJp}</span>
                  </p>
                )}
                <p className="text-[11.5px] leading-relaxed text-zinc-600">{q.explanation}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================
  // ACTIVE QUIZ VIEW
  // =========================================================
  if (!currentQ) return null;

  return (
    <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
            Câu {currentIdx + 1} / {questions.length}
          </span>
          <span
            className={`rounded-lg border px-2 py-1 text-xs font-black ${getLevelBadgeClass(currentQ.level)}`}
          >
            {currentQ.level}
          </span>
          <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700">
            Đúng: {correctCount}/{questions.length}
          </span>
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
            Chuỗi: {streak} 🔥
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setShowHiragana((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
              showHiragana
                ? "border-sky-300 bg-sky-50 text-sky-800"
                : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            {showHiragana ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Hiragana
          </button>
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Đổi bộ đề
          </button>
        </div>
      </div>

      {/* Prompt Card */}
      <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
            {currentQ.tag}
          </span>
          {currentRec && (
            <button
              type="button"
              onClick={() => speakJapanese(currentQ.fullHira, { rate: speechRate })}
              className="btn-3d-sky px-3 py-1 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5" /> Nghe cả câu
            </button>
          )}
        </div>

        <p className="font-jp text-xl font-black leading-relaxed text-zinc-950 sm:text-2xl">
          {currentQ.beforeJp}
          {currentRec ? (
            <span className="mx-1 inline-block rounded-xl border-2 border-emerald-500 bg-emerald-100 px-3 py-0.5 text-emerald-900">
              {currentQ.answerJp}
            </span>
          ) : (
            <span className="mx-1 inline-block min-w-[76px] rounded-xl border-2 border-dashed border-sky-400 bg-white px-3 py-0.5 text-center text-sky-500">
              （　）
            </span>
          )}
          {currentQ.afterJp}
        </p>

        {showHiragana && (
          <p className="font-jp mt-2 text-sm font-semibold text-sky-800">
            {currentQ.beforeHira}
            {currentRec ? (
              <span className="mx-1 rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">
                {currentQ.answerHira}
              </span>
            ) : (
              <span className="mx-1 rounded bg-sky-100/80 px-2 py-0.5 text-sky-600">（ ＿＿ ）</span>
            )}
            {currentQ.afterHira}
          </p>
        )}
      </div>

      {/* Options */}
      <div className="grid gap-3 sm:grid-cols-2">
        {currentQ.options.map((opt, idx) => {
          const isSelected = currentRec?.selectedIndex === idx;
          const isCorrectOpt = idx === currentQ.correctIndex;
          let cls = "border-zinc-200/90 bg-white text-zinc-900 hover:border-zinc-900 cursor-pointer";
          if (currentRec) {
            if (isCorrectOpt) {
              cls = "border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-200";
            } else if (isSelected) {
              cls = "border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-200";
            } else {
              cls = "border-zinc-200/70 bg-white/60 text-zinc-500 opacity-75";
            }
          }
          return (
            <button
              key={`${currentQ.id}-opt-${idx}`}
              type="button"
              disabled={Boolean(currentRec)}
              onClick={() => handleSelectOption(idx)}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${cls}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-xs font-black text-zinc-700">
                  {OPTION_LETTERS[idx]}
                </span>
                <div>
                  <p className="font-jp text-lg font-black">{opt.jp}</p>
                  {showHiragana && opt.hira !== opt.jp && (
                    <p className="font-jp text-xs font-semibold text-sky-700">{opt.hira}</p>
                  )}
                  {showRomaji && (
                    <p className="text-[11px] italic text-zinc-500">{opt.romaji}</p>
                  )}
                  {currentRec && opt.note && (
                    <p className="mt-0.5 text-[11px] font-semibold text-zinc-500">{opt.note}</p>
                  )}
                </div>
              </div>
              {currentRec && isCorrectOpt && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              )}
              {currentRec && isSelected && !isCorrectOpt && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback */}
      {currentRec && (
        <div
          className={`space-y-3 rounded-2xl border-2 p-4 ${
            currentRec.isCorrect
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-rose-200 bg-rose-50/70"
          }`}
        >
          <p className="text-sm font-black text-zinc-900">
            {currentRec.isCorrect
              ? "Chính xác! (+15 XP)"
              : `Chưa đúng — Đáp án đúng: ${currentQ.answerJp}`}
          </p>
          <p className="text-xs font-bold text-zinc-800">{currentQ.translationVi}</p>
          <p className="text-xs leading-relaxed text-zinc-700">{currentQ.explanation}</p>
          <div className="flex justify-end">
            <button type="button" onClick={goNext} className="btn-3d-meadow px-5 py-2 text-xs">
              {answeredCount >= questions.length ? (
                <>
                  <Trophy className="h-4 w-4" /> Xem bảng tổng kết
                </>
              ) : (
                <>
                  Câu tiếp theo <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
