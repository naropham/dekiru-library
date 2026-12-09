"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  Volume2,
  Eye,
  EyeOff,
  Shuffle,
  RotateCcw,
  ArrowRight,
  Trophy,
  ClipboardCheck,
  Sparkles,
  BookOpen,
  SlidersHorizontal,
  Check,
  Languages,
  HelpCircle,
  History,
} from "lucide-react";
import { FORM_GUIDES, FORM_KEYS, JlptLevel, VerbFormKey } from "@/data/conjugation";
import {
  GeneratedSentenceQuestion,
  SENTENCE_QUIZ_BANK,
  SENTENCE_QUIZ_BY_LEVEL,
  generateSentenceQuiz,
  getFormsForLevel,
  getPatternCountByFormForLevel,
  getPatternsForQuizSelection,
  getQuizBankForLevels,
  getSentenceCountByForm,
  hydrateQuestionsByIds,
} from "@/data/conjugationSentenceQuiz";
import {
  ConjugationQuizHistoryEntry,
  clearConjugationHistory,
  deleteConjugationHistoryEntry,
  loadConjugationHistory,
  saveConjugationHistoryEntry,
} from "@/lib/conjugationHistory";
import { ConjugationHistoryPanel } from "@/components/study/ConjugationHistoryPanel";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface ConjugationSentenceQuizProps {
  groupFilter: "ALL" | "I" | "II" | "III";
}

type QuizPhase = "setup" | "quiz" | "summary" | "history";

interface AnsweredRecord {
  selectedIndex: number;
  isCorrect: boolean;
  awardedXp: boolean;
}

const SHORT_LABELS: Record<VerbFormKey, string> = {
  dict: "Từ điển",
  masu: "ます",
  nai: "ない",
  ta: "た",
  te: "て",
  potential: "Khả năng",
  volitional: "Ý chí",
  imperative: "Mệnh lệnh",
  prohibitive: "Cấm chỉ",
  conditional: "Điều kiện",
  passive: "Bị động",
  causative: "Sai khiến",
  causativePassive: "SK–Bị động",
};

const ALL_JLPT_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2"];

const LEVEL_TIERS: Array<{
  id: JlptLevel;
  label: string;
  desc: string;
  checkBgClass: string;
}> = [
  {
    id: "N5",
    label: "N5",
    desc: "Chỉ 5 thể cơ bản N5",
    checkBgClass: "border-emerald-400 bg-emerald-400 text-zinc-950",
  },
  {
    id: "N4",
    label: "N4",
    desc: "Đủ 13 thể cấp N4",
    checkBgClass: "border-sky-400 bg-sky-400 text-zinc-950",
  },
  {
    id: "N3",
    label: "N3",
    desc: "Mẫu trung cấp N3",
    checkBgClass: "border-violet-400 bg-violet-400 text-zinc-950",
  },
  {
    id: "N2",
    label: "N2",
    desc: "Mẫu nâng cao N2",
    checkBgClass: "border-rose-400 bg-rose-400 text-zinc-950",
  },
];

const N5_CORE_FORMS: VerbFormKey[] = ["dict", "masu", "nai", "ta", "te"];
const N4_ADVANCED_FORMS: VerbFormKey[] = [
  "potential",
  "volitional",
  "conditional",
  "passive",
  "causative",
  "causativePassive",
];

const COUNT_PRESETS = [15, 20, 25, 30];
const OPTION_LETTERS = ["A", "B", "C", "D"];

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (lv === "N4") return "border-sky-200 bg-sky-100 text-sky-800";
  if (lv === "N3") return "border-violet-200 bg-violet-100 text-violet-800";
  return "border-rose-200 bg-rose-100 text-rose-800";
}

export function ConjugationSentenceQuiz({ groupFilter }: ConjugationSentenceQuizProps) {
  const { addXp, speechRate } = useApp();
  const { data: session, status: authStatus } = useSession();

  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  // Setup state: multi-select JLPT levels (click to toggle ON/OFF, starts strictly at ["N5"])
  const [selectedLevels, setSelectedLevels] = useState<JlptLevel[]>(["N5"]);
  const [selectedForms, setSelectedForms] = useState<VerbFormKey[]>([...N5_CORE_FORMS]);
  const [selectedPatterns, setSelectedPatterns] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [showHiragana, setShowHiragana] = useState<boolean>(true);
  const [showRomaji, setShowRomaji] = useState<boolean>(true);
  const [showVerbHint, setShowVerbHint] = useState<boolean>(true);

  // Active quiz state
  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [questions, setQuestions] = useState<GeneratedSentenceQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, AnsweredRecord>>({});
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState<boolean>(false);

  // Saved quiz history (user-scoped in localStorage)
  const [historyEntries, setHistoryEntries] = useState<ConjugationQuizHistoryEntry[]>([]);
  const quizStartedAtRef = useRef<number>(Date.now());
  const savedCurrentRunRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistoryEntries(loadConjugationHistory(userScope));
  }, [authStatus, userScope]);

  const isAllLevelsSelected = selectedLevels.length === ALL_JLPT_LEVELS.length;
  const selectedLevelsLabel = useMemo(() => {
    if (isAllLevelsSelected) return "Tất cả 4 cấp";
    return [...selectedLevels]
      .sort((a, b) => ALL_JLPT_LEVELS.indexOf(a) - ALL_JLPT_LEVELS.indexOf(b))
      .join(" + ");
  }, [isAllLevelsSelected, selectedLevels]);

  const countByForm = useMemo(() => getSentenceCountByForm(selectedLevels), [selectedLevels]);
  const patternCountByForm = useMemo(
    () => getPatternCountByFormForLevel(selectedLevels),
    [selectedLevels]
  );
  const availableFormsForLevel = useMemo(
    () => getFormsForLevel(selectedLevels),
    [selectedLevels]
  );

  const countByLevel = useMemo<Record<"ALL" | JlptLevel, number>>(
    () => ({
      ALL: SENTENCE_QUIZ_BANK.length,
      N5: SENTENCE_QUIZ_BY_LEVEL.N5.length,
      N4: SENTENCE_QUIZ_BY_LEVEL.N4.length,
      N3: SENTENCE_QUIZ_BY_LEVEL.N3.length,
      N2: SENTENCE_QUIZ_BY_LEVEL.N2.length,
    }),
    []
  );

  const selectedLevelBankTotal = useMemo(
    () => getQuizBankForLevels(selectedLevels).length,
    [selectedLevels]
  );

  // Multi-select toggle for JLPT levels: click again to deselect (always keeps >= 1 level active)
  const toggleLevel = (lv: JlptLevel) => {
    const exists = selectedLevels.includes(lv);
    if (exists && selectedLevels.length === 1) return; // Keep at least 1 active level

    const next = exists
      ? selectedLevels.filter((item) => item !== lv)
      : [...selectedLevels, lv].sort(
          (a, b) => ALL_JLPT_LEVELS.indexOf(a) - ALL_JLPT_LEVELS.indexOf(b)
        );

    const validForms = getFormsForLevel(next);
    const keptForms = selectedForms.filter((f) => validForms.includes(f));

    setSelectedPatterns([]);
    setSelectedLevels(next);
    setSelectedForms(keptForms.length > 0 ? keptForms : [...validForms]);
  };

  const toggleAllLevels = () => {
    setSelectedPatterns([]);
    if (isAllLevelsSelected) {
      setSelectedLevels(["N5"]);
      setSelectedForms([...N5_CORE_FORMS]);
    } else {
      setSelectedLevels([...ALL_JLPT_LEVELS]);
      setSelectedForms([...FORM_KEYS]);
    }
  };

  // Exact grammar patterns available for current (selectedLevels + selectedForms)
  const availablePatterns = useMemo(
    () => getPatternsForQuizSelection(selectedLevels, selectedForms),
    [selectedLevels, selectedForms]
  );

  // Available unique curated sentences for current strict levels + forms + optional pattern filter
  const availablePoolCount = useMemo(() => {
    const formSet = new Set(selectedForms);
    const patternSet = selectedPatterns.length > 0 ? new Set(selectedPatterns) : null;
    const levelBank = getQuizBankForLevels(selectedLevels);

    const matching = levelBank.filter((item) => {
      if (!formSet.has(item.form)) return false;
      if (
        patternSet &&
        !patternSet.has(`${item.form}::${item.level}::${item.pattern}`)
      ) {
        return false;
      }
      return true;
    });
    if (groupFilter === "ALL") return matching.length;
    const groupFiltered = matching.filter((item) => item.verbGroup === groupFilter);
    return groupFiltered.length > 0 ? groupFiltered.length : matching.length;
  }, [selectedForms, selectedPatterns, groupFilter, selectedLevels]);

  const effectiveCount = Math.min(questionCount, availablePoolCount);

  const toggleForm = (fk: VerbFormKey) => {
    if (!availableFormsForLevel.includes(fk)) return;
    setSelectedPatterns([]);
    setSelectedForms((prev) => {
      if (prev.includes(fk)) {
        if (prev.length === 1) return prev; // Keep at least 1 selected form
        return prev.filter((item) => item !== fk);
      }
      return [...prev, fk];
    });
  };

  const togglePattern = (patternKey: string) => {
    setSelectedPatterns((prev) =>
      prev.includes(patternKey)
        ? prev.filter((p) => p !== patternKey)
        : [...prev, patternKey]
    );
  };

  const startQuiz = useCallback(
    (customQuestions?: GeneratedSentenceQuestion[], retryWrong = false) => {
      const nextQuestions =
        customQuestions ??
        generateSentenceQuiz(
          selectedForms,
          questionCount,
          groupFilter,
          selectedLevels,
          selectedPatterns
        );
      if (nextQuestions.length === 0) return;
      setQuestions(nextQuestions);
      setCurrentIdx(0);
      setAnswers({});
      setStreak(0);
      setMaxStreak(0);
      setIsRetryWrongMode(retryWrong);
      quizStartedAtRef.current = Date.now();
      savedCurrentRunRef.current = false;
      setPhase("quiz");
    },
    [groupFilter, selectedLevels, questionCount, selectedForms, selectedPatterns]
  );

  const handleRetryWrongIdsFromHistory = useCallback(
    (ids: string[]) => {
      const hydrated = hydrateQuestionsByIds(ids);
      if (hydrated.length === 0) return;
      startQuiz(hydrated, true);
    },
    [startQuiz]
  );

  const currentQ = questions[currentIdx];
  const currentRecord = answers[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => Object.values(answers).filter((a) => a.isCorrect).length,
    [answers]
  );
  const wrongQuestions = useMemo(
    () => questions.filter((_, idx) => answers[idx] && !answers[idx].isCorrect),
    [answers, questions]
  );
  const allAnswered = questions.length > 0 && answeredCount >= questions.length;
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const openSummary = useCallback(
    (latestAnswers?: Record<number, AnsweredRecord>) => {
      const map = latestAnswers ?? answers;
      const right = Object.values(map).filter((a) => a.isCorrect).length;
      const totalAnswered = Object.keys(map).length;

      // Persist finished attempt once into user-scoped history
      if (!savedCurrentRunRef.current && questions.length > 0 && totalAnswered > 0) {
        savedCurrentRunRef.current = true;
        const formMap = new Map<VerbFormKey, { total: number; correct: number }>();
        const levelsInRun = new Set<JlptLevel>();
        const formsInRun = new Set<VerbFormKey>();

        const snapshotItems = questions.map((q, idx) => {
          levelsInRun.add(q.level);
          formsInRun.add(q.form);
          const rec = map[idx];
          const fb = formMap.get(q.form) ?? { total: 0, correct: 0 };
          fb.total += 1;
          if (rec?.isCorrect) fb.correct += 1;
          formMap.set(q.form, fb);

          return {
            id: q.id,
            form: q.form,
            level: q.level,
            pattern: q.pattern,
            beforeJp: q.beforeJp,
            afterJp: q.afterJp,
            answerJp: q.answerJp,
            answerHira: q.answerHira,
            fullHira: q.fullHira,
            translationVi: q.translationVi,
            explanation: q.explanation,
            selectedJp: rec ? q.options[rec.selectedIndex]?.jp ?? null : null,
            isCorrect: Boolean(rec?.isCorrect),
          };
        });

        const entry: ConjugationQuizHistoryEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          completedAt: new Date().toISOString(),
          levels: ALL_JLPT_LEVELS.filter((lv) => levelsInRun.has(lv)),
          forms: FORM_KEYS.filter((fk) => formsInRun.has(fk)),
          groupFilter,
          isRetryWrongMode,
          totalQuestions: questions.length,
          answeredCount: totalAnswered,
          correctCount: right,
          scorePct: Math.round((right / questions.length) * 100),
          maxStreak,
          durationSeconds: Math.max(
            1,
            Math.round((Date.now() - quizStartedAtRef.current) / 1000)
          ),
          formBreakdown: Array.from(formMap.entries()).map(([form, st]) => ({
            form,
            total: st.total,
            correct: st.correct,
          })),
          items: snapshotItems,
        };

        const updated = saveConjugationHistoryEntry(userScope, entry);
        setHistoryEntries(updated);
      }

      setPhase("summary");
      if (questions.length > 0 && right / questions.length >= 0.8) {
        confetti({
          particleCount: 75,
          spread: 68,
          origin: { y: 0.65 },
        });
      }
    },
    [answers, groupFilter, isRetryWrongMode, maxStreak, questions, userScope]
  );

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!currentQ || currentRecord) return;
      const isCorrect = optIdx === currentQ.correctIndex;
      if (isCorrect) {
        playSfx("correct");
        setStreak((s) => {
          const next = s + 1;
          setMaxStreak((m) => Math.max(m, next));
          return next;
        });
        addXp(15);
      } else {
        playSfx("wrong");
        setStreak(0);
      }
      setAnswers((prev) => ({
        ...prev,
        [currentIdx]: {
          selectedIndex: optIdx,
          isCorrect,
          awardedXp: isCorrect,
        },
      }));
    },
    [addXp, currentIdx, currentQ, currentRecord]
  );

  const goNext = useCallback(() => {
    const nextUnanswered = questions.findIndex((_, idx) => idx > currentIdx && !answers[idx]);
    if (nextUnanswered !== -1) {
      setCurrentIdx(nextUnanswered);
      return;
    }
    const firstUnanswered = questions.findIndex((_, idx) => !answers[idx]);
    if (firstUnanswered !== -1) {
      setCurrentIdx(firstUnanswered);
      return;
    }
    openSummary();
  }, [answers, currentIdx, openSummary, questions]);

  // Keyboard shortcuts during quiz: 1-4 / A-D to select, Enter / ArrowRight for next
  useEffect(() => {
    if (phase !== "quiz" || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      const key = e.key.toLowerCase();
      if (!currentRecord) {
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
  }, [currentQ, currentRecord, goNext, handleSelectOption, phase]);

  // Per-form summary statistics
  const formBreakdown = useMemo(() => {
    const map = new Map<VerbFormKey, { total: number; correct: number }>();
    questions.forEach((q, idx) => {
      const entry = map.get(q.form) ?? { total: 0, correct: 0 };
      entry.total += 1;
      if (answers[idx]?.isCorrect) entry.correct += 1;
      map.set(q.form, entry);
    });
    return Array.from(map.entries()).map(([form, stats]) => ({
      form,
      label: FORM_GUIDES[form].label,
      ...stats,
      pct: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }));
  }, [answers, questions]);

  // =========================================================================
  // PHASE 4: QUIZ HISTORY SCREEN
  // =========================================================================
  if (phase === "history") {
    return (
      <ConjugationHistoryPanel
        entries={historyEntries}
        shortLabels={SHORT_LABELS}
        onBackToSetup={() => setPhase("setup")}
        onRetryWrongIds={handleRetryWrongIdsFromHistory}
        onDeleteEntry={(entryId) =>
          setHistoryEntries(deleteConjugationHistoryEntry(userScope, entryId))
        }
        onClearAll={() => {
          clearConjugationHistory(userScope);
          setHistoryEntries([]);
        }}
      />
    );
  }

  // =========================================================================
  // PHASE 1: SETUP SCREEN (01 Multi-select JLPT -> 02 Forms & Patterns -> 03 Count)
  // =========================================================================
  if (phase === "setup") {
    return (
      <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
        {/* Step 01: Multi-select JLPT Level Bank Selector */}
        <div className="space-y-3 border-b border-zinc-200/80 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
              <h2 className="sera-aurora-text text-sm font-black">
                Chọn cấp độ JLPT (Bấm để chọn nhiều cấp • bấm lại để bỏ chọn)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-white">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Đang chọn: {selectedLevelsLabel} ({selectedLevelBankTotal} câu)
              </span>

              <button
                type="button"
                onClick={() => setPhase("history")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-950"
              >
                <History className="h-3.5 w-3.5 text-violet-600" />
                Lịch sử làm bài
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-black text-zinc-800">
                  {historyEntries.length}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {LEVEL_TIERS.map((tier) => {
              const checked = selectedLevels.includes(tier.id);
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => toggleLevel(tier.id)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                    checked
                      ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                      : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400 hover:bg-white"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black">{tier.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold ${
                          checked ? "bg-white/15 text-white" : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {countByLevel[tier.id]} câu
                      </span>
                    </div>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        checked ? tier.checkBgClass : "border-zinc-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-[10.5px] font-semibold ${
                      checked ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {tier.desc}
                  </p>
                </button>
              );
            })}

            {/* Select All 4 Levels Toggle Card */}
            <button
              type="button"
              onClick={toggleAllLevels}
              className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                isAllLevelsSelected
                  ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                  : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400 hover:bg-white"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black">Tất cả</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold ${
                      isAllLevelsSelected ? "bg-white/15 text-white" : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {countByLevel.ALL} câu
                  </span>
                </div>
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    isAllLevelsSelected
                      ? "border-amber-400 bg-amber-400 text-zinc-950"
                      : "border-zinc-300 bg-white"
                  }`}
                >
                  {isAllLevelsSelected && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
              </div>
              <p
                className={`mt-1 text-[10.5px] font-semibold ${
                  isAllLevelsSelected ? "text-zinc-300" : "text-zinc-400"
                }`}
              >
                Chọn cả 4 cấp độ
              </p>
            </button>
          </div>
        </div>

        {/* Step 02: Multi-select Verb Forms & Exact Patterns for Selected Levels */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="sera-aurora-text font-mono text-xs font-extrabold">02</span>
              <h2 className="sera-aurora-text text-sm font-black">
                Chọn thể động từ thuộc {selectedLevelsLabel} (
                {selectedForms.length}/{availableFormsForLevel.length} thể)
              </h2>
            </div>

            {/* Level-aware Quick Selection Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedPatterns([]);
                  setSelectedForms([...availableFormsForLevel]);
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  selectedForms.length === availableFormsForLevel.length
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950"
                }`}
              >
                Chọn đủ {availableFormsForLevel.length} thể
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedLevels(["N5"]);
                  setSelectedPatterns([]);
                  setSelectedForms([...N5_CORE_FORMS]);
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  selectedLevels.length === 1 &&
                  selectedLevels[0] === "N5" &&
                  selectedForms.length === N5_CORE_FORMS.length &&
                  N5_CORE_FORMS.every((f) => selectedForms.includes(f))
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-emerald-400 hover:text-emerald-800"
                }`}
              >
                5 thể cơ bản (Chỉ N5)
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedLevels(["N4"]);
                  setSelectedPatterns([]);
                  setSelectedForms([...N4_ADVANCED_FORMS]);
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  selectedLevels.length === 1 &&
                  selectedLevels[0] === "N4" &&
                  selectedForms.length === N4_ADVANCED_FORMS.length &&
                  N4_ADVANCED_FORMS.every((f) => selectedForms.includes(f))
                    ? "border-sky-600 bg-sky-600 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-sky-400 hover:text-sky-800"
                }`}
              >
                6 thể nâng cao (Chỉ N4)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {FORM_KEYS.map((fk) => {
              const info = FORM_GUIDES[fk];
              const bankCount = countByForm[fk] ?? 0;
              const patCount = patternCountByForm[fk] ?? 0;
              const isUnavailable = bankCount === 0;
              const checked = !isUnavailable && selectedForms.includes(fk);
              return (
                <button
                  key={fk}
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => toggleForm(fk)}
                  className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${
                    isUnavailable
                      ? "cursor-not-allowed border-dashed border-zinc-200 bg-zinc-50/70 text-zinc-400 opacity-55"
                      : checked
                        ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                        : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400 hover:bg-white"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        checked ? "text-zinc-300" : "text-zinc-400"
                      }`}
                    >
                      {info.order}
                    </span>
                    {isUnavailable ? (
                      <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[9.5px] font-bold text-zinc-500">
                        Từ N4+
                      </span>
                    ) : (
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          checked
                            ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                            : "border-zinc-300 bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-black leading-tight sm:text-[13px]">
                    {SHORT_LABELS[fk]}
                  </p>
                  <p
                    className={`font-jp mt-0.5 text-[10.5px] font-medium ${
                      checked ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {isUnavailable ? "Không có ở N5" : `${bankCount} câu • ${patCount} mẫu`}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Transparent Pattern Preview & Optional Fine-Grained Pattern Filter */}
          {availablePatterns.length > 0 && (
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11.5px] font-bold text-zinc-700">
                  Các mẫu câu thuộc{" "}
                  <span className="font-black text-zinc-950">{selectedLevelsLabel}</span>{" "}
                  trong đề ({availablePatterns.length} mẫu
                  {selectedPatterns.length > 0
                    ? ` • đang lọc ${selectedPatterns.length} mẫu`
                    : " • bấm để lọc riêng từng mẫu"}
                  ):
                </p>
                {selectedPatterns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPatterns([])}
                    className="text-[11px] font-bold text-rose-600 hover:underline"
                  >
                    Bỏ lọc mẫu (chọn lại tất cả)
                  </button>
                )}
              </div>

              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {availablePatterns.map((item) => {
                  const key = `${item.form}::${item.level}::${item.pattern}`;
                  const picked = selectedPatterns.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePattern(key)}
                      title={`${SHORT_LABELS[item.form]} (${item.level}): ${item.patternVi}`}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-all ${
                        picked
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200/90 bg-white text-zinc-700 hover:border-zinc-400"
                      }`}
                    >
                      <span
                        className={`rounded px-1 py-0.5 text-[9.5px] font-black ${
                          picked ? "bg-white/20 text-white" : getLevelBadgeClass(item.level)
                        }`}
                      >
                        {item.level}
                      </span>
                      <span className="font-jp">{item.pattern}</span>
                      <span className={picked ? "text-zinc-300" : "text-zinc-400"}>
                        ({item.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Step 03 & 04: Question Count + Display Options */}
        <div className="grid gap-4 border-t border-zinc-200/80 pt-4 lg:grid-cols-12">
          {/* Question Count */}
          <div className="space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="sera-aurora-text font-mono text-xs font-extrabold">03</span>
                <h2 className="sera-aurora-text text-sm font-black">
                  Số câu ôn tập (15 – 30 câu)
                </h2>
              </div>
              <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 font-mono text-xs font-black text-white">
                {effectiveCount} câu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    questionCount === n
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  {n} câu
                </button>
              ))}
              <div className="flex min-w-[160px] flex-1 items-center gap-2 pl-1">
                <span className="text-[11px] font-bold text-zinc-400">15</span>
                <input
                  type="range"
                  min={15}
                  max={30}
                  step={1}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="h-1.5 w-full accent-zinc-900"
                />
                <span className="text-[11px] font-bold text-zinc-400">30</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-medium text-zinc-500">
              <span>
                Kho phù hợp:{" "}
                <strong className="text-zinc-800">{availablePoolCount} câu mẫu</strong> (tự động
                chia đều giữa {selectedForms.length} thể đã chọn)
              </span>
              {groupFilter !== "ALL" && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-900">
                  Đang lọc: Nhóm {groupFilter}
                </span>
              )}
            </div>

            {questionCount > availablePoolCount && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11.5px] font-semibold text-amber-800">
                Các thể bạn chọn hiện có tối đa {availablePoolCount} câu mẫu riêng biệt. Chọn thêm
                1 thể động từ nữa để luyện đủ {questionCount} câu không trùng lặp!
              </p>
            )}
          </div>

          {/* Display Toggles */}
          <div className="flex flex-col justify-between space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 lg:col-span-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="sera-aurora-text font-mono text-xs font-extrabold">04</span>
                <h2 className="sera-aurora-text text-sm font-black">Hiển thị Hiragana & Gợi ý</h2>
              </div>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:border-zinc-400">
                  <span className="flex items-center gap-2">
                    <Languages className="h-3.5 w-3.5 text-sky-600" />
                    Hiện Hiragana tương ứng
                  </span>
                  <input
                    type="checkbox"
                    checked={showHiragana}
                    onChange={(e) => setShowHiragana(e.target.checked)}
                    className="h-4 w-4 accent-zinc-900"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:border-zinc-400">
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                    Hiện cách đọc (Romaji)
                  </span>
                  <input
                    type="checkbox"
                    checked={showRomaji}
                    onChange={(e) => setShowRomaji(e.target.checked)}
                    className="h-4 w-4 accent-zinc-900"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:border-zinc-400">
                  <span className="flex items-center gap-2">
                    <HelpCircle className="h-3.5 w-3.5 text-emerald-600" />
                    Hiện gợi ý động từ gốc
                  </span>
                  <input
                    type="checkbox"
                    checked={showVerbHint}
                    onChange={(e) => setShowVerbHint(e.target.checked)}
                    className="h-4 w-4 accent-zinc-900"
                  />
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={effectiveCount === 0}
              onClick={() => startQuiz()}
              className="btn-3d-meadow w-full py-2.5 text-sm font-black disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4" />
              Bắt đầu luyện tập ({effectiveCount} câu trắc nghiệm)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: SUMMARY SCREEN
  // =========================================================================
  if (phase === "summary") {
    return (
      <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
        {/* Top Score Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                Tổng kết bài luyện mẫu câu trắc nghiệm
              </p>
              <p className="mt-0.5 text-2xl font-black text-zinc-950">
                {correctCount} / {questions.length} câu đúng ({scorePct}%)
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-500">
                {scorePct >= 80
                  ? "Tuyệt vời! Bạn đã vận dụng rất tốt các mẫu câu chia thể động từ."
                  : "Hãy xem lại phần giải thích từng câu bên dưới hoặc bấm làm lại các câu sai nhé!"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(wrongQuestions, true)}
                className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" /> Làm lại {wrongQuestions.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => startQuiz()}
              className="btn-3d-meadow px-4 py-2 text-xs sm:text-sm"
            >
              <Shuffle className="h-4 w-4" /> Đề mới ({effectiveCount} câu)
            </button>
            <button
              type="button"
              onClick={() => setPhase("history")}
              className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
            >
              <History className="h-4 w-4 text-violet-600" /> Lịch sử ({historyEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="btn-3d-sky px-4 py-2 text-xs sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4" /> Chọn lại thể & số câu
            </button>
          </div>
        </div>

        {/* Breakdown by Verb Form */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-black uppercase tracking-wide text-zinc-500">
              Kết quả theo từng thể động từ
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHiragana((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
              >
                {showHiragana ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showHiragana ? "Ẩn Hiragana" : "Hiện Hiragana"}
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {formBreakdown.map((item) => (
              <div
                key={item.form}
                className="rounded-xl border border-zinc-200/80 bg-white/90 p-3"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-zinc-900">{item.label}</span>
                  <span
                    className={
                      item.pct >= 80
                        ? "text-emerald-700"
                        : item.pct >= 50
                          ? "text-amber-700"
                          : "text-rose-600"
                    }
                  >
                    {item.correct}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full rounded-full ${
                      item.pct >= 80
                        ? "bg-emerald-500"
                        : item.pct >= 50
                          ? "bg-amber-400"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Review List */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wide text-zinc-500">
            Xem lại toàn bộ {questions.length} mẫu câu & giải thích
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {questions.map((q, idx) => {
              const rec = answers[idx];
              const isRight = rec?.isCorrect;
              const isWrong = rec && !rec.isCorrect;
              const userOpt = rec ? q.options[rec.selectedIndex] : null;
              return (
                <div
                  key={`${q.id}-review-${idx}`}
                  className={`space-y-2 rounded-xl border p-3.5 ${
                    isRight
                      ? "border-emerald-200 bg-emerald-50/50"
                      : isWrong
                        ? "border-rose-200 bg-rose-50/50"
                        : "border-zinc-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-zinc-400">
                        #{idx + 1}
                      </span>
                      {isRight ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : isWrong ? (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                      ) : (
                        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                      )}
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {q.formLabel}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(q.level)}`}
                      >
                        {q.level}
                      </span>
                      <span className="font-jp rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                        {q.pattern}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => speakJapanese(q.fullHira, { rate: speechRate })}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900 hover:text-zinc-950"
                      title="Nghe câu hoàn chỉnh"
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

                  {showHiragana && (
                    <p className="font-jp text-xs font-medium text-sky-800">{q.fullHira}</p>
                  )}

                  {showRomaji && (
                    <p className="text-[11px] font-medium italic text-zinc-500">{q.fullRomaji}</p>
                  )}

                  <p className="text-xs font-semibold text-zinc-700">{q.translationVi}</p>

                  {isWrong && userOpt && (
                    <p className="text-[11px] font-bold text-rose-700">
                      Bạn chọn:{" "}
                      <span className="font-jp line-through">{userOpt.jp}</span> → Đúng:{" "}
                      <span className="font-jp text-emerald-700">
                        {q.answerJp} ({q.answerHira})
                      </span>
                    </p>
                  )}

                  <p className="text-[11.5px] leading-relaxed text-zinc-600">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: ACTIVE QUIZ VIEW
  // =========================================================================
  if (!currentQ) return null;

  return (
    <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-200/80 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
            {isRetryWrongMode
              ? `Ôn lại câu sai (${questions.length})`
              : `Câu ${currentIdx + 1} / ${questions.length}`}
          </span>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-black ${
              selectedLevels.length === 1
                ? getLevelBadgeClass(selectedLevels[0])
                : "border-zinc-200 bg-zinc-100 text-zinc-800"
            }`}
          >
            {selectedLevelsLabel}
          </span>
          <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700">
            Đúng: {correctCount}/{questions.length}
          </span>
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
            Chuỗi: {streak} 🔥
          </span>
        </div>

        {/* Reading & Navigation Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setShowHiragana((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors ${
              showHiragana
                ? "border-sky-300 bg-sky-50 text-sky-800"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
            title="Bật / tắt hiển thị Hiragana"
          >
            {showHiragana ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showHiragana ? "Hiragana: Hiện" : "Hiragana: Ẩn"}
          </button>

          <button
            type="button"
            onClick={() => setShowRomaji((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors ${
              showRomaji
                ? "border-violet-300 bg-violet-50 text-violet-800"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
            title="Bật / tắt cách đọc Romaji"
          >
            {showRomaji ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showRomaji ? "Romaji: Hiện" : "Romaji: Ẩn"}
          </button>

          <button
            type="button"
            onClick={() => setShowVerbHint((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors ${
              showVerbHint
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
            title="Bật / tắt gợi ý động từ gốc"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {showVerbHint ? "Động từ gốc: Hiện" : "Động từ gốc: Ẩn"}
          </button>

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => openSummary()}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
            >
              <ClipboardCheck className="h-3.5 w-3.5" /> Tổng kết
            </button>
          )}

          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Đổi bộ đề
          </button>
        </div>
      </div>

      {/* Numbered Progress Strip */}
      <div className="flex flex-wrap items-center gap-1">
        {questions.map((q, idx) => {
          const rec = answers[idx];
          const isCurrent = idx === currentIdx;
          let cls =
            "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900";
          if (rec?.isCorrect) {
            cls = "border-emerald-600 bg-emerald-600 text-white";
          } else if (rec && !rec.isCorrect) {
            cls = "border-rose-500 bg-rose-500 text-white";
          }
          if (isCurrent) {
            cls += " ring-2 ring-zinc-900 ring-offset-1";
          }
          return (
            <button
              key={`${q.id}-pill-${idx}`}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`flex h-7 min-w-[28px] items-center justify-center rounded-lg border px-1.5 text-[11px] font-bold transition-all ${cls}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Question Prompt Card */}
      <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-jp rounded-md bg-zinc-900 px-2.5 py-0.5 text-xs font-bold text-white">
              （　　　）に いれる ただしい かたちを えらんで ください。
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-black ${getLevelBadgeClass(currentQ.level)}`}
            >
              {currentQ.level}
            </span>
            {showVerbHint && (
              <span className="rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-700">
                Động từ gốc:{" "}
                <strong className="font-jp text-zinc-950">{currentQ.verbDict}</strong>
                {showHiragana && currentQ.verbDict !== currentQ.verbKana && (
                  <span className="font-jp ml-1 font-semibold text-sky-700">
                    ({currentQ.verbKana})
                  </span>
                )}{" "}
                — {currentQ.verbMeaning}{" "}
                <span className="text-zinc-400">• Nhóm {currentQ.verbGroup}</span>
              </span>
            )}
            {currentRecord && (
              <span className="rounded-md bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                {currentQ.formLabel} • {currentQ.pattern}
              </span>
            )}
          </div>

          {currentRecord && (
            <button
              type="button"
              onClick={() => speakJapanese(currentQ.fullHira, { rate: speechRate })}
              className="btn-3d-sky px-3 py-1 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5" /> Nghe cả câu
            </button>
          )}
        </div>

        {/* Japanese Sentence with Blank / Filled Answer */}
        <p className="font-jp text-xl font-black leading-relaxed text-zinc-950 sm:text-2xl">
          {currentQ.beforeJp}
          {currentRecord ? (
            <span className="mx-1 inline-block rounded-xl border-2 border-emerald-500 bg-emerald-100 px-3 py-0.5 text-emerald-900">
              {currentQ.answerJp}
            </span>
          ) : (
            <span className="mx-1 inline-block min-w-[84px] rounded-xl border-2 border-dashed border-sky-400 bg-white px-3 py-0.5 text-center text-sky-500">
              （　　）
            </span>
          )}
          {currentQ.afterJp}
        </p>

        {/* Optional Hiragana Line under Prompt */}
        {showHiragana && (
          <p className="font-jp mt-2 text-sm font-semibold text-sky-800">
            {currentQ.beforeHira}
            {currentRecord ? (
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

      {/* 2x2 Multiple Choice Options */}
      <div className="grid gap-3 sm:grid-cols-2">
        {currentQ.options.map((opt, idx) => {
          const isSelected = currentRecord?.selectedIndex === idx;
          const isCorrectOpt = idx === currentQ.correctIndex;

          let cardClass =
            "border-zinc-200/90 bg-white text-zinc-900 hover:border-zinc-900 hover:shadow-md cursor-pointer";
          if (currentRecord) {
            if (isCorrectOpt) {
              cardClass =
                "border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-200";
            } else if (isSelected && !isCorrectOpt) {
              cardClass = "border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-200";
            } else {
              cardClass = "border-zinc-200/70 bg-white/60 text-zinc-500 opacity-75";
            }
          }

          return (
            <button
              key={`${currentQ.id}-opt-${idx}`}
              type="button"
              disabled={Boolean(currentRecord)}
              onClick={() => handleSelectOption(idx)}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all ${cardClass}`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                    currentRecord && isCorrectOpt
                      ? "bg-emerald-600 text-white"
                      : currentRecord && isSelected && !isCorrectOpt
                        ? "bg-rose-600 text-white"
                        : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <div>
                  <p className="font-jp text-lg font-black leading-snug">{opt.jp}</p>
                  {(showHiragana || showRomaji) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      {showHiragana && opt.hira !== opt.jp && (
                        <span className="font-jp font-semibold text-sky-700">{opt.hira}</span>
                      )}
                      {showRomaji && (
                        <span className="font-medium italic text-zinc-500">{opt.romaji}</span>
                      )}
                    </div>
                  )}
                  {currentRecord && opt.note && (
                    <p
                      className={`mt-1 text-[11px] font-semibold ${
                        isCorrectOpt ? "text-emerald-700" : "text-zinc-500"
                      }`}
                    >
                      {opt.note}
                    </p>
                  )}
                </div>
              </div>

              {currentRecord && isCorrectOpt && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              )}
              {currentRecord && isSelected && !isCorrectOpt && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Detailed Post-Selection Feedback, Translation, Reading & Hiragana */}
      {currentRecord ? (
        <div
          className={`space-y-4 rounded-2xl border-2 p-4 sm:p-5 ${
            currentRecord.isCorrect
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-rose-200 bg-rose-50/70"
          }`}
        >
          {/* Result Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {currentRecord.isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600" />
              )}
              <span
                className={`text-sm font-black sm:text-base ${
                  currentRecord.isCorrect ? "text-emerald-900" : "text-rose-900"
                }`}
              >
                {currentRecord.isCorrect
                  ? "Chính xác! (+15 XP)"
                  : `Chưa đúng — Đáp án đúng: ${currentQ.answerJp}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHiragana((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
              >
                {showHiragana ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Ẩn Hiragana
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Hiện Hiragana
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => speakJapanese(currentQ.answerHira, { rate: speechRate })}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
              >
                <Volume2 className="h-3.5 w-3.5 text-sky-600" /> Nghe từ
              </button>
              <button
                type="button"
                onClick={() => speakJapanese(currentQ.fullHira, { rate: speechRate })}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe cả câu
              </button>
            </div>
          </div>

          {/* 3-Column Breakdown: Explanation / Meaning / Hiragana & Reading */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* Explanation & Pattern */}
            <div className="space-y-1.5 rounded-xl border border-white/90 bg-white/90 p-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10.5px] font-bold text-white">
                  {currentQ.formLabel} ({currentQ.formJpName})
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(currentQ.level)}`}
                >
                  {currentQ.level}
                </span>
                <span className="font-jp rounded bg-sky-100 px-2 py-0.5 text-[10.5px] font-bold text-sky-800">
                  {currentQ.pattern}
                </span>
              </div>
              <p className="text-xs font-bold text-zinc-800">
                Mẫu câu: <span className="text-sky-700">{currentQ.patternVi}</span>
              </p>
              <p className="text-xs leading-relaxed text-zinc-700">{currentQ.explanation}</p>
            </div>

            {/* Meaning + Reading & Hiragana */}
            <div className="space-y-2 rounded-xl border border-white/90 bg-white/90 p-3.5">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-zinc-400">
                  Nghĩa tiếng Việt
                </p>
                <p className="mt-0.5 text-sm font-bold text-zinc-900">{currentQ.translationVi}</p>
                <p className="mt-0.5 text-[11.5px] font-medium text-zinc-500">
                  Động từ gốc:{" "}
                  <span className="font-jp font-bold text-zinc-800">{currentQ.verbDict}</span> (
                  {currentQ.verbMeaning} • Nhóm {currentQ.verbGroup})
                </p>
              </div>

              <div className="border-t border-zinc-100 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-bold uppercase tracking-wide text-zinc-400">
                    Cách đọc & Hiragana tương ứng
                  </p>
                  {!showHiragana && !showRomaji && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowHiragana(true);
                        setShowRomaji(true);
                      }}
                      className="text-[11px] font-bold text-sky-700 underline"
                    >
                      Bấm để hiện
                    </button>
                  )}
                </div>

                {showHiragana || showRomaji ? (
                  <div className="mt-1 space-y-1">
                    {showHiragana && (
                      <p className="font-jp text-xs font-bold text-sky-800">
                        {currentQ.beforeHira}
                        <span className="mx-0.5 rounded bg-emerald-100 px-1 text-emerald-800">
                          {currentQ.answerHira}
                        </span>
                        {currentQ.afterHira}
                      </p>
                    )}
                    {showRomaji && (
                      <p className="text-xs font-medium italic text-zinc-600">
                        <span className="font-semibold not-italic text-zinc-800">
                          [{currentQ.answerRomaji}]
                        </span>{" "}
                        {currentQ.fullRomaji}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] italic text-zinc-400">
                    Đang ẩn Hiragana & Romaji theo tùy chọn của bạn.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Next Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-medium text-zinc-500">
              Mẹo: Nhấn{" "}
              <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-700">
                Enter
              </kbd>{" "}
              để chuyển nhanh sang câu tiếp theo.
            </span>

            <button
              type="button"
              onClick={goNext}
              className="btn-3d-meadow px-5 py-2 text-xs sm:text-sm"
            >
              {allAnswered ? (
                <>
                  <Trophy className="h-4 w-4" /> Xem bảng tổng kết ({questions.length} câu)
                </>
              ) : (
                <>
                  Câu tiếp theo <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-zinc-400">
          <span>
            Mẹo: Chọn bằng chuột hoặc nhấn phím{" "}
            <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
              1–4
            </kbd>{" "}
            /{" "}
            <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
              A–D
            </kbd>
            .
          </span>
          <button
            type="button"
            onClick={() =>
              setCurrentIdx((idx) => (idx + 1 < questions.length ? idx + 1 : 0))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1 text-xs font-bold text-zinc-600 hover:border-zinc-900 hover:text-zinc-950"
          >
            Bỏ qua <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
