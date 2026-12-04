"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Volume2,
  CheckCircle2,
  XCircle,
  BookOpen,
  Eye,
  EyeOff,
  Shuffle,
  Plus,
  Minus,
  RotateCcw,
  ArrowRight,
  Trophy,
  ClipboardCheck,
  ListChecks,
  PenLine,
} from "lucide-react";
import {
  CONJUGATION_HISTORY_INTRO,
  CONJUGATION_VERBS,
  FORM_GUIDES,
  FORM_KEYS,
  JlptLevel,
  VerbEntry,
  VerbFormKey,
} from "@/data/conjugation";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

const ConjugationSentenceQuiz = dynamic(
  () =>
    import("@/components/study/ConjugationSentenceQuiz").then(
      (m) => m.ConjugationSentenceQuiz
    ),
  {
    ssr: false,
    loading: () => (
      <div className="card-3d flex items-center justify-center rounded-2xl py-12 text-xs font-semibold text-zinc-500">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
        Đang tải kho mẫu câu trắc nghiệm...
      </div>
    ),
  }
);

type PracticeMode = "drill" | "sentence-quiz";
type GroupFilter = "ALL" | "I" | "II" | "III";

const SHORT_FORM_LABELS: Record<VerbFormKey, string> = {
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

const SESSION_SIZE = 10;

type GuideSectionId = "rules" | "patterns" | "history" | "note";

interface AccordionSectionMeta {
  id: GuideSectionId;
  num: string;
  title: string;
  subtitle: string;
}

interface QuestionResult {
  status: "correct" | "wrong";
  userAnswer: string;
  awardedXp: boolean;
}

function drawRandomVerbs(pool: VerbEntry[], count: number): VerbEntry[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export default function ConjugationPage() {
  const { addXp, speechRate } = useApp();
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("drill");
  const [targetForm, setTargetForm] = useState<VerbFormKey>("te");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("ALL");
  const [showGuide, setShowGuide] = useState(true);
  const [openSectionIds, setOpenSectionIds] = useState<GuideSectionId[]>([
    "rules",
    "patterns",
  ]);
  const [patternLevelFilter, setPatternLevelFilter] = useState<"ALL" | JlptLevel>("ALL");
  const [showPatternKana, setShowPatternKana] = useState(true);

  // 10-verb random session state (initialized deterministically for SSR, shuffled on client mount)
  const [sessionVerbs, setSessionVerbs] = useState<VerbEntry[]>(() =>
    CONJUGATION_VERBS.slice(0, SESSION_SIZE)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [results, setResults] = useState<Record<number, QuestionResult>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState(false);

  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [streakCount, setStreakCount] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const filteredVerbs = useMemo<VerbEntry[]>(() => {
    if (groupFilter === "ALL") return CONJUGATION_VERBS;
    return CONJUGATION_VERBS.filter((v) => v.group === groupFilter);
  }, [groupFilter]);

  const groupCounts = useMemo(() => {
    let g1 = 0;
    let g2 = 0;
    let g3 = 0;
    for (const v of CONJUGATION_VERBS) {
      if (v.group === "I") g1 += 1;
      else if (v.group === "II") g2 += 1;
      else g3 += 1;
    }
    return { all: CONJUGATION_VERBS.length, g1, g2, g3 };
  }, []);

  const startFreshSession = useCallback(
    (pool: VerbEntry[], retryMode = false) => {
      const drawn = retryMode ? pool : drawRandomVerbs(pool, SESSION_SIZE);
      setSessionVerbs(drawn);
      setCurrentIdx(0);
      setResults({});
      setShowSummary(false);
      setIsRetryWrongMode(retryMode);
      setInput("");
      setStatus("idle");
    },
    []
  );

  // Shuffle 10 random verbs on client mount & whenever groupFilter or targetForm changes
  useEffect(() => {
    startFreshSession(filteredVerbs, false);
    setPatternLevelFilter("ALL");
  }, [filteredVerbs, targetForm, startFreshSession]);

  const verb = sessionVerbs[currentIdx] ?? filteredVerbs[0] ?? CONJUGATION_VERBS[0];
  const guide = FORM_GUIDES[targetForm];
  const answerObj = verb.forms[targetForm];

  // Build sleek Sera UI Accordion-Last sections for the selected verb form
  const accordionSections = useMemo<AccordionSectionMeta[]>(() => {
    const list: AccordionSectionMeta[] = [
      {
        id: "rules",
        num: "01",
        title: "Quy tắc chia 3 nhóm động từ",
        subtitle: "Nhóm 1 (hàng う) • Nhóm 2 (～る) • Nhóm 3 (する / 来る)",
      },
      {
        id: "patterns",
        num: "02",
        title: `Tổng hợp mẫu câu & giải thích ngữ pháp (${guide.patterns.length})`,
        subtitle: "Đầy đủ cấu trúc JLPT N5–N2 kèm giải thích, Hiragana & phát âm",
      },
      {
        id: "history",
        num: "03",
        title: "Lịch sử hình thành (国文法)",
        subtitle: "Nguồn gốc từ 6 gốc biến hình cổ đại & biến đổi ngữ âm",
      },
    ];
    if (guide.note) {
      list.push({
        id: "note",
        num: "04",
        title: "Lưu ý thực tế & Sắc thái",
        subtitle: "Ngoại lệ, cách phân biệt & lỗi hay gặp",
      });
    }
    return list;
  }, [guide]);

  const allSectionsOpen = accordionSections.every((sec) => openSectionIds.includes(sec.id));

  // For practicing Dictionary Form (辞書形), prompt shows the ます form so learner converts back!
  const isDictPractice = targetForm === "dict";
  const promptKanji = isDictPractice ? verb.forms.masu.kanji : verb.dict;
  const promptKana = isDictPractice ? verb.forms.masu.kana : verb.kana;

  const acceptedList = useMemo(() => {
    const base = [answerObj.kana, answerObj.kanji, ...(answerObj.accepted ?? [])];
    return Array.from(new Set(base.map((s) => s.trim())));
  }, [answerObj]);

  const answeredCount = Object.keys(results).length;
  const correctCount = useMemo(
    () => Object.values(results).filter((r) => r.status === "correct").length,
    [results]
  );
  const wrongVerbs = useMemo(
    () => sessionVerbs.filter((_, idx) => results[idx]?.status === "wrong"),
    [sessionVerbs, results]
  );
  const allAnswered = sessionVerbs.length > 0 && answeredCount >= sessionVerbs.length;

  const openSummary = useCallback(
    (finalResults: Record<number, QuestionResult>) => {
      setShowSummary(true);
      const totalRight = Object.values(finalResults).filter((r) => r.status === "correct").length;
      if (sessionVerbs.length > 0 && totalRight / sessionVerbs.length >= 0.8) {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.65 },
        });
      }
    },
    [sessionVerbs.length]
  );

  const jumpToQuestion = (idx: number) => {
    setCurrentIdx(idx);
    const existing = results[idx];
    setInput(existing?.userAnswer ?? "");
    setStatus(existing?.status ?? "idle");
    setShowSummary(false);
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const goNextQuestion = useCallback(
    (latestResults?: Record<number, QuestionResult>) => {
      const map = latestResults ?? results;
      // Find next unanswered question, or advance sequentially, or show summary when done
      const nextUnanswered = sessionVerbs.findIndex((_, i) => i > currentIdx && !map[i]);
      if (nextUnanswered !== -1) {
        setCurrentIdx(nextUnanswered);
        setInput("");
        setStatus("idle");
        setTimeout(() => inputRef.current?.focus(), 30);
        return;
      }

      const firstUnanswered = sessionVerbs.findIndex((_, i) => !map[i]);
      if (firstUnanswered !== -1) {
        setCurrentIdx(firstUnanswered);
        setInput("");
        setStatus("idle");
        setTimeout(() => inputRef.current?.focus(), 30);
        return;
      }

      // All 10 verbs answered -> open summary
      openSummary(map);
    },
    [currentIdx, openSummary, results, sessionVerbs]
  );

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();

    // If user already checked this question, pressing Enter moves directly to the next verb / summary
    if (status === "correct" || status === "wrong") {
      goNextQuestion();
      return;
    }

    const cleaned = input.replace(/\s+/g, "").trim();
    if (!cleaned) return;

    const prev = results[currentIdx];

    if (acceptedList.includes(cleaned)) {
      playSfx("correct");
      setStatus("correct");
      setStreakCount((s) => s + 1);
      const shouldAwardXp = !prev?.awardedXp;
      if (shouldAwardXp) {
        addXp(15);
      }
      setResults((r) => ({
        ...r,
        [currentIdx]: {
          status: "correct",
          userAnswer: cleaned,
          awardedXp: true,
        },
      }));
      speakJapanese(answerObj.kana, { rate: speechRate });
    } else {
      playSfx("wrong");
      setStatus("wrong");
      setStreakCount(0);
      setResults((r) => ({
        ...r,
        [currentIdx]: {
          status: "wrong",
          userAnswer: cleaned,
          awardedXp: prev?.awardedXp ?? false,
        },
      }));
    }
  };

  const toggleSection = (id: GuideSectionId) => {
    setOpenSectionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllSections = () => {
    if (allSectionsOpen) {
      setOpenSectionIds([]);
    } else {
      setOpenSectionIds(accordionSections.map((s) => s.id));
    }
  };

  const sessionScorePct =
    sessionVerbs.length > 0 ? Math.round((correctCount / sessionVerbs.length) * 100) : 0;

  return (
    <div className="w-full space-y-3.5">
      {/* Pinned Top Control Dock (Header + 13-Form Bar stay fixed without jumping!) */}
      <div className="sticky top-[58px] z-30 space-y-2 pb-0.5">
        {/* Slim Single-Row Header Bar */}
        <div className="card-3d flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5 shadow-sm xl:flex-nowrap">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 xl:flex-nowrap">
            <h1 className="whitespace-nowrap text-sm font-black text-zinc-900">
              Phòng Tập Chia 11 Thể Động Từ
            </h1>
            <span className="whitespace-nowrap rounded-full bg-zinc-900 px-2 py-0.5 text-[10.5px] font-bold text-white">
              Kho {groupCounts.all} động từ • 13 dạng
            </span>

            {/* Mode Switcher: 10-Verb Typing Drill vs 15-30 Sentence MCQ */}
            <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-zinc-200/90 bg-white/90 p-0.5">
              <button
                type="button"
                onClick={() => setPracticeMode("drill")}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                  practiceMode === "drill"
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                }`}
              >
                <PenLine className="h-3 w-3" />
                Chia động từ (10 từ)
              </button>
              <button
                type="button"
                onClick={() => setPracticeMode("sentence-quiz")}
                className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                  practiceMode === "sentence-quiz"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-zinc-600 hover:bg-sky-50 hover:text-sky-800"
                }`}
              >
                <ListChecks className="h-3 w-3" />
                Mẫu câu trắc nghiệm (15–30)
              </button>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5 xl:flex-nowrap">
            {/* Group Filter Pills */}
            <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-zinc-200/80 bg-white/80 p-0.5">
              {(
                [
                  { id: "ALL", label: `Tất cả (${groupCounts.all})` },
                  { id: "I", label: `Nhóm 1 (${groupCounts.g1})` },
                  { id: "II", label: `Nhóm 2 (${groupCounts.g2})` },
                  { id: "III", label: `Nhóm 3 (${groupCounts.g3})` },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                    groupFilter === g.id
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Master Show/Hide Guide Button (fixed min-width prevents row wrap jump!) */}
            {practiceMode === "drill" && (
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="inline-flex min-w-[116px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-950"
              >
                {showGuide ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 shrink-0" /> Ẩn hướng dẫn
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 shrink-0" /> Hiện hướng dẫn
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Sleek Single-Row 13-Form Navigation Dock (Pinned right beneath header) */}
        {practiceMode === "drill" && (
          <nav
            aria-label="Chọn thể động từ"
            className="flex w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-zinc-200/85 bg-white/95 p-1 shadow-sm backdrop-blur-md"
          >
            {FORM_KEYS.map((fk) => {
              const active = targetForm === fk;
              const info = FORM_GUIDES[fk];
              return (
                <button
                  key={fk}
                  type="button"
                  title={`${info.order}. ${info.label} — ${info.jpName}`}
                  onClick={() => setTargetForm(fk)}
                  className={`relative flex min-w-max flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                    active
                      ? "text-white"
                      : "text-zinc-600 hover:bg-zinc-100/90 hover:text-zinc-950"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="conjugation-form-pill"
                      transition={{ type: "spring", stiffness: 480, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-zinc-900 shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 font-mono text-[10px] font-bold ${
                      active ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {info.order}
                  </span>
                  <span className="font-jp relative z-10 whitespace-nowrap">
                    {SHORT_FORM_LABELS[fk]}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {practiceMode === "sentence-quiz" && (
        <ConjugationSentenceQuiz groupFilter={groupFilter} />
      )}

      {practiceMode === "drill" && (
      <>

      {/* Sera UI Accordion-Last Style Minimal Guide */}
      <AnimatePresence initial={false}>
        {showGuide && (
          <motion.section
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/90 shadow-sm backdrop-blur-md"
          >
            {/* Accordion Top Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="h-4 w-4 text-zinc-700" />
                  <h2 className="text-sm font-bold tracking-tight text-zinc-950">
                    Hướng dẫn chia {guide.label}
                  </h2>
                  <span className="font-jp rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-xs font-semibold text-zinc-700">
                    {guide.jpName}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-zinc-500">{guide.usage}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllSections}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-zinc-400 hover:text-zinc-900"
                >
                  {allSectionsOpen ? "Thu gọn mục" : "Mở tất cả"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                >
                  <EyeOff className="h-3 w-3" /> Ẩn bảng
                </button>
              </div>
            </div>

            {/* Minimalist Sera Accordion-Last Rows */}
            <div className="divide-y divide-zinc-200/80">
              {accordionSections.map((sec, idx) => {
                const isOpen = openSectionIds.includes(sec.id);
                const isLast = idx === accordionSections.length - 1;
                return (
                  <div
                    key={sec.id}
                    className={`transition-colors ${
                      isLast ? "rounded-b-2xl" : ""
                    } ${isOpen ? "bg-white" : "hover:bg-zinc-50/70"}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleSection(sec.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="sera-aurora-text font-mono text-[11px] font-extrabold">
                          {sec.num}
                        </span>
                        <span className="sera-aurora-text text-xs font-extrabold sm:text-[13.5px]">
                          {sec.title}
                        </span>
                        <span className="hidden text-xs font-medium text-zinc-500 sm:inline">
                          — {sec.subtitle}
                        </span>
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isOpen
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-zinc-50 text-zinc-500"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-zinc-100 bg-zinc-50/40 px-5 pb-4 pl-5 pt-3 sm:pl-12">
                            {sec.id === "rules" && (
                              <div className="grid gap-3 md:grid-cols-3">
                                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                                    Nhóm 1 (Động từ nhóm I)
                                  </p>
                                  <ul className="mt-1.5 space-y-1 text-xs font-medium leading-relaxed text-zinc-700">
                                    {guide.rules.group1.map((line, lIdx) => (
                                      <li key={lIdx} className="font-jp flex items-start gap-1.5">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                                        <span>{line}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                                    Nhóm 2 (Động từ nhóm II)
                                  </p>
                                  <p className="font-jp mt-1.5 text-xs font-medium leading-relaxed text-zinc-700">
                                    {guide.rules.group2}
                                  </p>
                                </div>

                                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                                    Nhóm 3 (Bất quy tắc)
                                  </p>
                                  <p className="font-jp mt-1.5 text-xs font-medium leading-relaxed text-zinc-700">
                                    {guide.rules.group3}
                                  </p>
                                </div>
                              </div>
                            )}

                            {sec.id === "patterns" && (() => {
                              const levels: JlptLevel[] = ["N5", "N4", "N3", "N2"];
                              const visiblePatterns =
                                patternLevelFilter === "ALL"
                                  ? guide.patterns
                                  : guide.patterns.filter((p) => p.level === patternLevelFilter);

                              return (
                                <div className="space-y-3">
                                  {/* Filter by JLPT Level (N5 -> N2) + Hiragana Toggle */}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setPatternLevelFilter("ALL")}
                                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                                          patternLevelFilter === "ALL"
                                            ? "border-zinc-900 bg-zinc-900 text-white"
                                            : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                                        }`}
                                      >
                                        Tất cả ({guide.patterns.length})
                                      </button>
                                      {levels.map((lv) => {
                                        const count = guide.patterns.filter(
                                          (p) => p.level === lv
                                        ).length;
                                        return (
                                          <button
                                            key={lv}
                                            type="button"
                                            disabled={count === 0}
                                            onClick={() => setPatternLevelFilter(lv)}
                                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                              patternLevelFilter === lv
                                                ? lv === "N5"
                                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                                  : lv === "N4"
                                                    ? "border-sky-600 bg-sky-600 text-white"
                                                    : lv === "N3"
                                                      ? "border-violet-600 bg-violet-600 text-white"
                                                      : "border-rose-600 bg-rose-600 text-white"
                                                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                                            }`}
                                          >
                                            {lv} ({count})
                                          </button>
                                        );
                                      })}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => setShowPatternKana((v) => !v)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 transition-colors hover:border-zinc-900"
                                    >
                                      {showPatternKana ? (
                                        <>
                                          <EyeOff className="h-3 w-3" /> Ẩn Hiragana
                                        </>
                                      ) : (
                                        <>
                                          <Eye className="h-3 w-3" /> Hiện Hiragana
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Comprehensive Pattern Cards Grid */}
                                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {visiblePatterns.map((item, pIdx) => {
                                      const levelBadgeClass =
                                        item.level === "N5"
                                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                          : item.level === "N4"
                                            ? "bg-sky-100 text-sky-800 border-sky-200"
                                            : item.level === "N3"
                                              ? "bg-violet-100 text-violet-800 border-violet-200"
                                              : "bg-rose-100 text-rose-800 border-rose-200";
                                      return (
                                        <div
                                          key={`${targetForm}-${item.pattern}-${pIdx}`}
                                          className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-200/80 bg-white p-3.5 shadow-sm"
                                        >
                                          <div className="space-y-2">
                                            {/* Header: Index + Formula + JLPT Badge */}
                                            <div className="flex flex-wrap items-start justify-between gap-1.5">
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-mono text-[10.5px] font-bold text-zinc-400">
                                                  {String(pIdx + 1).padStart(2, "0")}
                                                </span>
                                                <span className="font-jp rounded-md bg-zinc-900 px-2 py-0.5 text-xs font-bold text-white">
                                                  {item.pattern}
                                                </span>
                                              </div>
                                              {item.level && (
                                                <span
                                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${levelBadgeClass}`}
                                                >
                                                  {item.level}
                                                </span>
                                              )}
                                            </div>

                                            {/* Concise Meaning */}
                                            <p className="text-xs font-extrabold text-zinc-900">
                                              {item.meaning}
                                            </p>

                                            {/* Grammar Explanation */}
                                            {item.explanation && (
                                              <p className="rounded-lg border border-amber-200/70 bg-amber-50/55 px-2.5 py-2 text-[11.5px] font-medium leading-relaxed text-zinc-700">
                                                {item.explanation}
                                              </p>
                                            )}

                                            {/* Example Sentence + Optional Hiragana + Translation */}
                                            <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 px-2.5 py-2">
                                              <p className="font-jp text-[13px] font-bold text-zinc-900">
                                                {item.exampleJp}
                                              </p>
                                              {showPatternKana && item.exampleKana && (
                                                <p className="font-jp mt-0.5 text-[11px] font-semibold text-sky-700">
                                                  {item.exampleKana}
                                                </p>
                                              )}
                                              <p className="mt-1 text-xs font-medium text-zinc-600">
                                                {item.exampleVi}
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex justify-end">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                speakJapanese(item.exampleKana ?? item.exampleJp, {
                                                  rate: speechRate,
                                                })
                                              }
                                              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition-colors hover:border-zinc-900 hover:bg-white hover:text-zinc-950"
                                            >
                                              <Volume2 className="h-3 w-3 text-sky-600" /> Nghe ví dụ
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })()}

                            {sec.id === "history" && (
                              <div className="space-y-2.5 text-xs leading-relaxed text-zinc-700 sm:text-[13px]">
                                <p className="font-jp font-medium">{guide.history}</p>
                                <p className="rounded-lg border border-zinc-200/70 bg-white px-3 py-2 text-[11.5px] font-medium text-zinc-500">
                                  <strong className="text-zinc-700">Bối cảnh Quốc ngữ học (国文法):</strong>{" "}
                                  {CONJUGATION_HISTORY_INTRO}
                                </p>
                              </div>
                            )}

                            {sec.id === "note" && guide.note && (
                              <p className="font-jp text-xs font-medium leading-relaxed text-zinc-700 sm:text-[13px]">
                                {guide.note}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Full-Width Balanced Symmetrical 10-Verb Practice Studio */}
      <div className="card-3d w-full rounded-2xl p-5 sm:p-6">
        {/* Session Progress & 10-Question Strip */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-white">
              {isRetryWrongMode
                ? `Ôn lại câu sai (${sessionVerbs.length})`
                : `Bộ ngẫu nhiên ${sessionVerbs.length} động từ`}
            </span>
            <span className="text-xs font-semibold text-zinc-500">
              Chọn ngẫu nhiên từ {filteredVerbs.length} động từ trong kho N5–N4
            </span>
          </div>

          {/* 10 Question Number Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {sessionVerbs.map((sv, idx) => {
              const res = results[idx];
              const isActive = !showSummary && idx === currentIdx;
              let pillClass =
                "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900";
              if (res?.status === "correct") {
                pillClass = "border-emerald-600 bg-emerald-600 text-white";
              } else if (res?.status === "wrong") {
                pillClass = "border-rose-500 bg-rose-500 text-white";
              }
              if (isActive) {
                pillClass += " ring-2 ring-zinc-900 ring-offset-1";
              }
              return (
                <button
                  key={`${sv.id}-${idx}`}
                  type="button"
                  onClick={() => jumpToQuestion(idx)}
                  title={`Câu ${idx + 1}: ${sv.dict} (${sv.meaning})`}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold transition-all ${pillClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Session Actions */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">
              Đúng: {correctCount}/{sessionVerbs.length}
            </span>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800">
              Chuỗi: {streakCount} 🔥
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSummary((s) => !s)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-950"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {showSummary ? "Quay lại làm bài" : "Tổng kết"}
              </button>
            )}
            <button
              type="button"
              onClick={() => startFreshSession(filteredVerbs, false)}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1 text-white transition-colors hover:bg-sky-700"
            >
              <Shuffle className="h-3.5 w-3.5" /> Rút 10 từ mới
            </button>
          </div>
        </div>

        {showSummary ? (
          /* 10-Verb Session Completion Summary */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                  <Trophy className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                    Hoàn thành lượt chia {guide.label}
                  </p>
                  <p className="mt-0.5 text-2xl font-black text-zinc-950">
                    {correctCount} / {sessionVerbs.length} câu đúng ({sessionScorePct}%)
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-zinc-500">
                    {sessionScorePct >= 80
                      ? "Xuất sắc! Bạn đã nắm rất chắc quy tắc chia thể này."
                      : "Cố lên! Bạn có thể bấm ôn lại các câu sai hoặc rút 10 động từ ngẫu nhiên mới."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {wrongVerbs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startFreshSession(wrongVerbs, true)}
                    className="btn-3d-white px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <RotateCcw className="h-4 w-4" /> Làm lại {wrongVerbs.length} câu sai
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startFreshSession(filteredVerbs, false)}
                  className="btn-3d-meadow px-5 py-2.5 text-xs sm:text-sm"
                >
                  <Shuffle className="h-4 w-4" /> Rút 10 động từ ngẫu nhiên mới
                </button>
              </div>
            </div>

            {/* 10-Verb Review Grid */}
            <div className="grid gap-3 md:grid-cols-2">
              {sessionVerbs.map((sv, idx) => {
                const res = results[idx];
                const svAns = sv.forms[targetForm];
                const svPrompt = isDictPractice ? sv.forms.masu.kanji : sv.dict;
                const isRight = res?.status === "correct";
                const isWrong = res?.status === "wrong";
                return (
                  <div
                    key={`${sv.id}-summary-${idx}`}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      isRight
                        ? "border-emerald-200 bg-emerald-50/50"
                        : isWrong
                          ? "border-rose-200 bg-rose-50/50"
                          : "border-zinc-200 bg-white"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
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
                        <span className="font-jp text-sm font-black text-zinc-900">
                          {svPrompt}
                        </span>
                        <span className="text-xs font-medium text-zinc-500">— {sv.meaning}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pl-6 text-xs">
                        {isWrong && res?.userAnswer && (
                          <span className="font-jp rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700 line-through">
                            {res.userAnswer}
                          </span>
                        )}
                        <span className="font-jp font-bold text-emerald-800">
                          → {svAns.kanji}
                          {svAns.kanji !== svAns.kana ? ` (${svAns.kana})` : ""}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => speakJapanese(svAns.kana, { rate: speechRate })}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                      title="Nghe đáp án"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Active 2-Column Symmetrical Practice View */
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Left Panel: Verb Display & Audio */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-6 py-7 text-center lg:col-span-5">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
                <span className="rounded-md bg-zinc-900 px-2.5 py-0.5 text-white">
                  Câu {currentIdx + 1} / {sessionVerbs.length}
                </span>
                <span className="rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 text-zinc-700">
                  Nhóm {verb.group}
                </span>
                {verb.endingHint && (
                  <span className="rounded-md bg-sky-100/80 px-2.5 py-0.5 text-sky-800">
                    {verb.endingHint}
                  </span>
                )}
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {isDictPractice ? "Từ Thể ます → Thể Từ điển" : "Thể Từ điển (辞書形)"}
              </p>

              <p className="font-jp mt-2 text-4xl font-black tracking-tight text-zinc-900 sm:text-5xl">
                {promptKanji}
              </p>

              <p className="font-jp mt-2 text-base font-bold text-sky-700 sm:text-lg">
                {promptKana}{" "}
                <span className="font-sans font-semibold text-zinc-500">— {verb.meaning}</span>
              </p>

              <button
                type="button"
                onClick={() => speakJapanese(promptKana, { rate: speechRate })}
                className="btn-3d-sky mt-4 px-4 py-1.5 text-xs"
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
              </button>
            </div>

            {/* Right Panel: Interactive Input, Controls & Feedback */}
            <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                  Chuyển sang thể
                </p>
                <p className="mt-0.5 text-lg font-black text-zinc-900">
                  {guide.label}{" "}
                  <span className="font-jp text-sm font-semibold text-zinc-500">
                    ({guide.jpName})
                  </span>
                </p>
              </div>

              <form onSubmit={handleCheck} className="space-y-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (status !== "idle") setStatus("idle");
                  }}
                  placeholder={`Gõ ${guide.label} bằng Hiragana hoặc Kanji...`}
                  className="font-jp w-full rounded-xl border-2 border-zinc-200 bg-white px-4 py-3.5 text-lg font-bold text-zinc-900 outline-none transition-colors focus:border-zinc-900 sm:text-xl"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button type="submit" className="btn-3d-meadow px-5 py-2.5 text-xs sm:text-sm">
                    {status === "correct" || status === "wrong" ? (
                      allAnswered ? (
                        <>
                          <Trophy className="h-4 w-4" /> Xem tổng kết {sessionVerbs.length} câu
                        </>
                      ) : (
                        <>
                          Câu tiếp theo <ArrowRight className="h-4 w-4" />
                        </>
                      )
                    ) : (
                      "Kiểm tra (+15 XP)"
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => startFreshSession(filteredVerbs, false)}
                    className="btn-3d-sky px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <Shuffle className="h-4 w-4" /> Rút 10 động từ mới
                  </button>
                </div>
              </form>

              {status !== "idle" ? (
                <div
                  className={`rounded-xl border p-4 text-sm font-bold ${
                    status === "correct"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {status === "correct" ? (
                    <p className="flex flex-wrap items-center gap-2 font-black">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      Chính xác! <span className="font-jp text-lg">{answerObj.kanji}</span>
                      {answerObj.kanji !== answerObj.kana && (
                        <span className="font-jp text-sm font-semibold text-emerald-700">
                          ({answerObj.kana})
                        </span>
                      )}{" "}
                      (+15 XP)
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="flex flex-wrap items-center gap-2 font-black">
                        <XCircle className="h-5 w-5 shrink-0" /> Đáp án đúng:
                        <span className="font-jp text-lg">{answerObj.kanji}</span>
                        {answerObj.kanji !== answerObj.kana && (
                          <span className="font-jp text-sm font-semibold">({answerObj.kana})</span>
                        )}
                      </p>
                      {targetForm === "causativePassive" &&
                        verb.group === "I" &&
                        !verb.kana.endsWith("す") && (
                          <p className="text-xs font-medium text-rose-700">
                            (Cũng chấp nhận dạng đầy đủ: {verb.forms.causative.kana.slice(0, -1)}
                            られる)
                          </p>
                        )}
                      <button
                        type="button"
                        onClick={() => speakJapanese(answerObj.kana, { rate: speechRate })}
                        className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Nghe cách đọc đáp án
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs font-medium text-zinc-400">
                  Mẹo: Chấp nhận cả chữ <strong>Hiragana</strong> lẫn <strong>Kanji</strong>. Nhấn{" "}
                  <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                    Enter
                  </kbd>{" "}
                  để chấm bài và nhấn thêm lần nữa để chuyển sang câu tiếp theo (1 → 10).
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
}
