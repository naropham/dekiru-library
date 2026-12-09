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
      <div className="card-3d flex items-center justify-center rounded-xl py-12 text-xs font-semibold text-stone-500">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
        Đang tải kho mẫu câu trắc nghiệm...
      </div>
    ),
  }
);

type PracticeMode = "drill" | "sentence-quiz";
type GroupFilter = "ALL" | "I" | "II" | "III";

const SHORT_FORM_LABELS: Record<VerbFormKey, string> = {
  dict: "Thể Từ điển",
  masu: "Thể ます",
  nai: "Thể ない",
  ta: "Thể た",
  te: "Thể て",
  potential: "Thể Khả năng",
  volitional: "Thể Ý chí",
  imperative: "Thể Mệnh lệnh",
  prohibitive: "Thể Cấm chỉ",
  conditional: "Thể Điều kiện",
  passive: "Thể Bị động",
  causative: "Thể Sai khiến",
  causativePassive: "Sai khiến–Bị động",
};

const FORM_RAIL_GLYPHS: Record<VerbFormKey, string> = {
  dict: "辞",
  masu: "ま",
  nai: "な",
  ta: "た",
  te: "て",
  potential: "可",
  volitional: "意",
  imperative: "命",
  prohibitive: "禁",
  conditional: "条",
  passive: "受",
  causative: "使",
  causativePassive: "使受",
};

const FORM_RAIL_GROUPS: Array<{ heading: string; forms: VerbFormKey[] }> = [
  { heading: "Cơ bản", forms: ["dict", "masu", "nai", "ta", "te"] },
  { heading: "Sơ trung cấp", forms: ["potential", "volitional", "imperative", "prohibitive", "conditional"] },
  { heading: "Nâng cao", forms: ["passive", "causative", "causativePassive"] },
];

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
        subtitle: "Đầy đủ cấu trúc JLPT kèm giải thích, Hiragana & phát âm",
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
    <div className="w-full space-y-5">
      {/* Editorial Top Header (Matches Dekiru Lesson Studio) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-3.5">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-2">
            <h1 className="font-handwriting text-xl font-semibold tracking-[0.12em] text-stone-900 sm:text-2xl">
              動詞活用
            </h1>
            <span
              title="13 thể động từ tiếng Nhật"
              className="font-handwriting inline-flex select-none items-center justify-center rounded-[2px] border-[1.5px] border-[#B83B3E] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#B83B3E]"
            >
              十三形
            </span>
          </div>

          {/* Clean Segmented Mode Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
            <button
              type="button"
              onClick={() => setPracticeMode("drill")}
              className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                practiceMode === "drill"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Chia động từ (10 từ)
            </button>
            <button
              type="button"
              onClick={() => setPracticeMode("sentence-quiz")}
              className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                practiceMode === "sentence-quiz"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Mẫu câu trắc nghiệm
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Group Filter Segmented Control */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-0.5">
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
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  groupFilter === g.id
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {practiceMode === "drill" && (
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex min-w-[116px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-500 hover:text-stone-950"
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

      {practiceMode === "sentence-quiz" && (
        <ConjugationSentenceQuiz groupFilter={groupFilter} />
      )}

      {practiceMode === "drill" && (
        <div className="grid gap-4 lg:grid-cols-[54px_minmax(0,1fr)] lg:items-start">
          {/* Desktop Sticky Collapsible 13-Form Icon Rail (54px → 228px on hover, zero layout shift) */}
          <aside className="relative z-30 hidden overflow-visible lg:sticky lg:top-16 lg:block">
            <nav
              aria-label="Chọn 13 thể động từ"
              className="group/rail relative w-[54px] overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-2 transition-[width,box-shadow] duration-200 ease-out hover:w-[228px] hover:shadow-lg focus-within:w-[228px] focus-within:shadow-lg"
            >
              <div className="space-y-2">
                {FORM_RAIL_GROUPS.map((group, groupIdx) => (
                  <div
                    key={group.heading}
                    className={groupIdx > 0 ? "border-t border-[#EFEAE0] pt-2" : ""}
                  >
                    <p className="max-h-0 overflow-hidden whitespace-nowrap px-2 text-[10px] font-semibold uppercase tracking-wider text-stone-400 opacity-0 transition-all duration-200 group-hover/rail:mb-1 group-hover/rail:max-h-5 group-hover/rail:opacity-100 group-focus-within/rail:mb-1 group-focus-within/rail:max-h-5 group-focus-within/rail:opacity-100">
                      {group.heading}
                    </p>
                    <div className="space-y-0.5">
                      {group.forms.map((fk) => {
                        const active = targetForm === fk;
                        const info = FORM_GUIDES[fk];
                        const glyph = FORM_RAIL_GLYPHS[fk];
                        return (
                          <button
                            key={fk}
                            type="button"
                            title={`${info.order}. ${info.label} — ${info.jpName}`}
                            onClick={() => setTargetForm(fk)}
                            className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg px-1.5 text-left text-[12.5px] transition-colors ${
                              active
                                ? "bg-[#1C1917] font-semibold text-white"
                                : "font-medium text-stone-600 hover:bg-[#F4EFE5] hover:text-stone-950"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`font-jp flex h-6 w-6 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                                  active
                                    ? "bg-white/15 text-white"
                                    : "bg-[#F3EEE4] text-stone-700"
                                }`}
                              >
                                {glyph}
                              </span>
                              <span className="truncate whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100">
                                {SHORT_FORM_LABELS[fk]}
                              </span>
                            </span>
                            <span
                              className={`shrink-0 font-mono text-[10px] opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100 ${
                                active ? "text-stone-300" : "text-stone-400"
                              }`}
                            >
                              {String(info.order).padStart(2, "0")}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </nav>
          </aside>

          {/* Mobile / Tablet Compact Horizontal 13-Form Strip */}
          <nav
            aria-label="Chọn thể động từ"
            className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-1.5 lg:hidden"
          >
            {FORM_KEYS.map((fk) => {
              const active = targetForm === fk;
              const info = FORM_GUIDES[fk];
              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setTargetForm(fk)}
                  className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    active
                      ? "bg-[#1C1917] font-semibold text-white"
                      : "font-medium text-stone-600 hover:bg-[#F4EFE5]"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-60">{info.order}</span>
                  <span className="font-jp whitespace-nowrap">{SHORT_FORM_LABELS[fk]}</span>
                </button>
              );
            })}
          </nav>

          {/* Main Drill Workspace */}
          <div className="min-w-0 space-y-5">

      {/* Editorial Guide Accordion */}
      <AnimatePresence initial={false}>
        {showGuide && (
          <motion.section
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="w-full overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]"
          >
            {/* Accordion Top Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] bg-[#FAF7F0] px-5 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="h-4 w-4 text-stone-500" />
                  <h2 className="text-sm font-bold tracking-tight text-stone-900">
                    Hướng dẫn chia {guide.label}
                  </h2>
                  <span className="font-jp rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-xs font-semibold text-stone-700">
                    {guide.jpName}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-500">{guide.usage}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllSections}
                  className="rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition-colors hover:border-stone-500 hover:text-stone-900"
                >
                  {allSectionsOpen ? "Thu gọn mục" : "Mở tất cả"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition-colors hover:border-stone-500 hover:text-stone-950"
                >
                  <EyeOff className="h-3 w-3" /> Ẩn bảng
                </button>
              </div>
            </div>

            {/* Minimalist Ruled Accordion Rows */}
            <div className="divide-y divide-[#EFEAE0]">
              {accordionSections.map((sec, idx) => {
                const isOpen = openSectionIds.includes(sec.id);
                const isLast = idx === accordionSections.length - 1;
                return (
                  <div
                    key={sec.id}
                    className={`transition-colors ${
                      isLast ? "rounded-b-xl" : ""
                    } ${isOpen ? "bg-[#FFFEFB]" : "hover:bg-[#FAF7F0]"}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleSection(sec.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-mono text-[11px] font-bold text-[#B83B3E]">
                          {sec.num}
                        </span>
                        <span className="text-xs font-bold text-stone-900 sm:text-[13.5px]">
                          {sec.title}
                        </span>
                        <span className="hidden text-xs text-stone-500 sm:inline">
                          — {sec.subtitle}
                        </span>
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isOpen
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#DDD6C8] bg-[#FAF7F0] text-stone-500"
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
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-[#F0EBE1] bg-[#FAF7F0]/60 px-5 pb-4 pt-3 sm:pl-12">
                            {sec.id === "rules" && (
                              <div className="grid gap-3 md:grid-cols-3">
                                <div className="rounded-lg border border-[#E5DFD3] bg-white p-3.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                                    Nhóm 1 (Động từ nhóm I)
                                  </p>
                                  <ul className="mt-2 space-y-1 text-xs leading-relaxed text-stone-700">
                                    {guide.rules.group1.map((line, lIdx) => (
                                      <li key={lIdx} className="font-jp flex items-start gap-2">
                                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stone-400" />
                                        <span>{line}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="rounded-lg border border-[#E5DFD3] bg-white p-3.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                                    Nhóm 2 (Động từ nhóm II)
                                  </p>
                                  <p className="font-jp mt-2 text-xs leading-relaxed text-stone-700">
                                    {guide.rules.group2}
                                  </p>
                                </div>

                                <div className="rounded-lg border border-[#E5DFD3] bg-white p-3.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                                    Nhóm 3 (Bất quy tắc)
                                  </p>
                                  <p className="font-jp mt-2 text-xs leading-relaxed text-stone-700">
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
                                        className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                          patternLevelFilter === "ALL"
                                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                                            : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400"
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
                                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                              patternLevelFilter === lv
                                                ? "border-[#1F4B73] bg-[#1F4B73] text-white"
                                                : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400"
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
                                      className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:border-stone-500"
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

                                  {/* Compact Ruled Editorial Pattern Table */}
                                  <div className="divide-y divide-[#F0EBE1] overflow-hidden rounded-lg border border-[#E5DFD3] bg-white">
                                    {visiblePatterns.map((item, pIdx) => (
                                      <div
                                        key={`${targetForm}-${item.pattern}-${pIdx}`}
                                        className="grid items-start gap-x-4 gap-y-2 px-3.5 py-3 transition-colors hover:bg-[#FAF7F0] md:grid-cols-[minmax(190px,0.9fr)_minmax(240px,1.25fr)]"
                                      >
                                        {/* Left: Pattern + Meaning + Note */}
                                        <div className="min-w-0 space-y-1">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="font-mono text-[10px] text-stone-400">
                                              {String(pIdx + 1).padStart(2, "0")}
                                            </span>
                                            <span className="font-jp rounded bg-[#1C1917] px-2 py-0.5 text-xs font-semibold text-white">
                                              {item.pattern}
                                            </span>
                                            {item.level && (
                                              <span className="rounded border border-[#E5DFD3] bg-[#FAF7F0] px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                                                {item.level}
                                              </span>
                                            )}
                                          </div>
                                          <p className="text-xs font-semibold text-stone-900">
                                            {item.meaning}
                                          </p>
                                          {item.explanation && (
                                            <p className="text-[11.5px] leading-relaxed text-stone-500">
                                              {item.explanation}
                                            </p>
                                          )}
                                        </div>

                                        {/* Right: Side-by-side Example + Audio */}
                                        <div className="flex items-start justify-between gap-2 md:border-l md:border-[#EFEAE0] md:pl-4">
                                          <div className="min-w-0 text-xs">
                                            <p className="font-jp font-semibold text-stone-900">
                                              {item.exampleJp}
                                            </p>
                                            {showPatternKana && item.exampleKana && (
                                              <p className="font-jp mt-0.5 text-[11px] text-stone-400">
                                                {item.exampleKana}
                                              </p>
                                            )}
                                            <p className="mt-0.5 text-[11.5px] text-stone-600">
                                              {item.exampleVi}
                                            </p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              speakJapanese(item.exampleKana ?? item.exampleJp, {
                                                rate: speechRate,
                                              })
                                            }
                                            title="Nghe ví dụ"
                                            className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                                          >
                                            <Volume2 className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}

                            {sec.id === "history" && (
                              <div className="space-y-2.5 text-xs leading-relaxed text-stone-700 sm:text-[13px]">
                                <p className="font-jp">{guide.history}</p>
                                <p className="rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-[11.5px] text-stone-500">
                                  <strong className="font-semibold text-stone-700">
                                    Bối cảnh Quốc ngữ học (国文法):
                                  </strong>{" "}
                                  {CONJUGATION_HISTORY_INTRO}
                                </p>
                              </div>
                            )}

                            {sec.id === "note" && guide.note && (
                              <p className="font-jp text-xs leading-relaxed text-stone-700 sm:text-[13px]">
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

      {/* Editorial 10-Verb Practice Studio */}
      <div className="card-3d w-full p-5 sm:p-6">
        {/* Session Progress & 10-Question Strip */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#1C1917] px-2.5 py-1 text-xs font-semibold text-white">
              {isRetryWrongMode
                ? `Ôn lại câu sai (${sessionVerbs.length})`
                : `Luyện ${sessionVerbs.length} động từ · ${guide.label}`}
            </span>
            <span className="text-xs text-stone-500">
              Rút ngẫu nhiên từ {filteredVerbs.length} động từ
            </span>
          </div>

          {/* 10 Question Number Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {sessionVerbs.map((sv, idx) => {
              const res = results[idx];
              const isActive = !showSummary && idx === currentIdx;
              let pillClass =
                "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900";
              if (res?.status === "correct") {
                pillClass = "border-[#2F6B4F] bg-[#2F6B4F] text-white";
              } else if (res?.status === "wrong") {
                pillClass = "border-[#B83B3E] bg-[#B83B3E] text-white";
              }
              if (isActive) {
                pillClass += " ring-2 ring-[#1C1917] ring-offset-1";
              }
              return (
                <button
                  key={`${sv.id}-${idx}`}
                  type="button"
                  onClick={() => jumpToQuestion(idx)}
                  title={`Câu ${idx + 1}: ${sv.dict} (${sv.meaning})`}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs font-semibold transition-all ${pillClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Session Actions */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-stone-700">
              Đúng: {correctCount}/{sessionVerbs.length}
            </span>
            <span className="rounded-md border border-[#E5DFD3] bg-white px-2.5 py-1 text-stone-600">
              Chuỗi: {streakCount}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSummary((s) => !s)}
                className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-stone-700 transition-colors hover:border-stone-500 hover:text-stone-950"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {showSummary ? "Quay lại" : "Tổng kết"}
              </button>
            )}
            <button
              type="button"
              onClick={() => startFreshSession(filteredVerbs, false)}
              className="btn-3d-torii px-3 py-1 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" /> Rút 10 từ mới
            </button>
          </div>
        </div>

        {showSummary ? (
          /* 10-Verb Session Completion Summary */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1C1917] text-amber-300">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Hoàn thành lượt chia {guide.label}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold text-stone-900">
                    {correctCount} / {sessionVerbs.length} câu đúng ({sessionScorePct}%)
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {sessionScorePct >= 80
                      ? "Tốt lắm! Bạn đã nắm chắc quy tắc chia thể này."
                      : "Bạn có thể ôn lại các câu sai hoặc rút bộ 10 động từ mới."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {wrongVerbs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startFreshSession(wrongVerbs, true)}
                    className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
                  >
                    <RotateCcw className="h-4 w-4" /> Làm lại {wrongVerbs.length} câu sai
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startFreshSession(filteredVerbs, false)}
                  className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
                >
                  <Shuffle className="h-4 w-4" /> Rút 10 động từ mới
                </button>
              </div>
            </div>

            {/* 10-Verb Review Grid */}
            <div className="grid gap-2.5 md:grid-cols-2">
              {sessionVerbs.map((sv, idx) => {
                const res = results[idx];
                const svAns = sv.forms[targetForm];
                const svPrompt = isDictPractice ? sv.forms.masu.kanji : sv.dict;
                const isRight = res?.status === "correct";
                const isWrong = res?.status === "wrong";
                return (
                  <div
                    key={`${sv.id}-summary-${idx}`}
                    className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                      isRight
                        ? "border-[#CFE3D7] bg-[#F4FAF6]"
                        : isWrong
                          ? "border-[#ECD0D1] bg-[#FDF5F5]"
                          : "border-[#E5DFD3] bg-white"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-stone-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isRight ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F6B4F]" />
                        ) : isWrong ? (
                          <XCircle className="h-4 w-4 shrink-0 text-[#B83B3E]" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-stone-300" />
                        )}
                        <span className="font-jp text-sm font-bold text-stone-900">
                          {svPrompt}
                        </span>
                        <span className="text-xs text-stone-500">— {sv.meaning}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pl-6 text-xs">
                        {isWrong && res?.userAnswer && (
                          <span className="font-jp rounded bg-[#F6E4E4] px-1.5 py-0.5 font-semibold text-[#9E2E31] line-through">
                            {res.userAnswer}
                          </span>
                        )}
                        <span className="font-jp font-semibold text-[#23533C]">
                          → {svAns.kanji}
                          {svAns.kanji !== svAns.kana ? ` (${svAns.kana})` : ""}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => speakJapanese(svAns.kana, { rate: speechRate })}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E5DFD3] bg-white text-stone-500 transition-colors hover:border-stone-500 hover:text-stone-900"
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
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] px-6 py-7 text-center lg:col-span-5">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold">
                <span className="rounded bg-[#1C1917] px-2 py-0.5 text-white">
                  Câu {currentIdx + 1} / {sessionVerbs.length}
                </span>
                <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-stone-600">
                  Nhóm {verb.group}
                </span>
                {verb.endingHint && (
                  <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-stone-500">
                    {verb.endingHint}
                  </span>
                )}
              </div>

              <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                {isDictPractice ? "Từ Thể ます → Thể Từ điển" : "Thể Từ điển (辞書形)"}
              </p>

              <p className="font-jp mt-2 text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
                {promptKanji}
              </p>

              <p className="font-jp mt-2 text-base font-medium text-stone-600 sm:text-lg">
                {promptKana}{" "}
                <span className="font-sans text-stone-500">— {verb.meaning}</span>
              </p>

              <button
                type="button"
                onClick={() => speakJapanese(promptKana, { rate: speechRate })}
                className="btn-3d-white mt-4 px-4 py-1.5 text-xs"
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
              </button>
            </div>

            {/* Right Panel: Interactive Input, Controls & Feedback */}
            <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Chuyển sang thể
                </p>
                <p className="mt-0.5 text-lg font-bold text-stone-900">
                  {guide.label}{" "}
                  <span className="font-jp text-sm font-medium text-stone-500">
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
                  className="font-jp w-full rounded-xl border border-[#DDD6C8] bg-white px-4 py-3.5 text-lg font-semibold text-stone-900 outline-none transition-colors focus:border-[#1C1917] sm:text-xl"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button type="submit" className="btn-3d-torii px-5 py-2.5 text-xs sm:text-sm">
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
                    className="btn-3d-white px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <Shuffle className="h-4 w-4" /> Rút 10 động từ mới
                  </button>
                </div>
              </form>

              {status !== "idle" ? (
                <div
                  className={`rounded-xl border p-4 text-sm font-semibold ${
                    status === "correct"
                      ? "border-[#CFE3D7] bg-[#F4FAF6] text-[#23533C]"
                      : "border-[#ECD0D1] bg-[#FDF5F5] text-[#9E2E31]"
                  }`}
                >
                  {status === "correct" ? (
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      Chính xác! <span className="font-jp text-lg">{answerObj.kanji}</span>
                      {answerObj.kanji !== answerObj.kana && (
                        <span className="font-jp text-sm font-medium">
                          ({answerObj.kana})
                        </span>
                      )}{" "}
                      (+15 XP)
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="flex flex-wrap items-center gap-2 font-bold">
                        <XCircle className="h-5 w-5 shrink-0" /> Đáp án đúng:
                        <span className="font-jp text-lg">{answerObj.kanji}</span>
                        {answerObj.kanji !== answerObj.kana && (
                          <span className="font-jp text-sm font-medium">({answerObj.kana})</span>
                        )}
                      </p>
                      {targetForm === "causativePassive" &&
                        verb.group === "I" &&
                        !verb.kana.endsWith("す") && (
                          <p className="text-xs font-medium text-[#9E2E31]">
                            (Cũng chấp nhận dạng đầy đủ: {verb.forms.causative.kana.slice(0, -1)}
                            られる)
                          </p>
                        )}
                      <button
                        type="button"
                        onClick={() => speakJapanese(answerObj.kana, { rate: speechRate })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 underline hover:text-stone-950"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Nghe cách đọc đáp án
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-stone-400">
                  Chấp nhận cả <strong>Hiragana</strong> lẫn <strong>Kanji</strong>. Nhấn{" "}
                  <kbd className="rounded border border-[#DDD6C8] bg-[#FAF7F0] px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                    Enter
                  </kbd>{" "}
                  để chấm và nhấn thêm lần nữa để sang câu tiếp theo.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
          </div>
        </div>
      )}
    </div>
  );
}
