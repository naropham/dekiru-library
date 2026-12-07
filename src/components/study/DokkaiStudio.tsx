"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  Volume2,
  Bookmark,
  BookmarkCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ChevronDown,
  Check,
  Play,
  Square,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
  Search,
  Highlighter,
} from "lucide-react";
import { BookSlug, LessonData } from "@/types/dekiru";
import { DokkaiGlossItem, getLessonDokkaiList } from "@/data/dokkai";
import { convertToHiragana } from "@/lib/japaneseToHiragana";
import { speakJapanese, stopJapaneseSpeech, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { LessonGrammarBreakdown } from "./LessonGrammarBreakdown";

type TranslationMode = "none" | "hiragana" | "vi" | "both";

interface DokkaiStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteDokkai?: (scorePct: number) => void;
}

interface SavedLookupWord extends DokkaiGlossItem {
  bookSlug: BookSlug;
  lessonNumber: number;
  savedAt: string;
}

const SAVED_WORDS_KEY = "dekiru-dokkai-saved-words-v1";

function cleanLookupSurface(raw: string): string {
  return raw
    .replace(/［[^］]*］/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/（な）/g, "")
    .replace(/\(な\)/g, "")
    .replace(/・する/g, "する")
    .replace(/・します/g, "します")
    .replace(/[（）()]/g, "")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function DokkaiStudio({
  lesson,
  bookSlug,
  onCompleteDokkai,
}: DokkaiStudioProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const passages = useMemo(
    () => getLessonDokkaiList(bookSlug, lesson.lessonNumber),
    [bookSlug, lesson.lessonNumber]
  );
  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [completedPassageIds, setCompletedPassageIds] = useState<Record<string, number>>({});

  useEffect(() => {
    setActivePassageIdx(0);
  }, [bookSlug, lesson.lessonNumber]);

  const passage = passages[activePassageIdx] ?? passages[0];

  // Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [activeEvidenceQuote, setActiveEvidenceQuote] = useState<string | null>(null);
  const [translationMode, setTranslationMode] = useState<TranslationMode>("none");
  const [translateMenuOpen, setTranslateMenuOpen] = useState(false);
  const translateMenuRef = useRef<HTMLDivElement>(null);
  const [showLookupUnderline, setShowLookupUnderline] = useState(true);

  // Click-to-Lookup Pop-up & Saved Notebook State
  const [activeWord, setActiveWord] = useState<DokkaiGlossItem | null>(null);
  const [savedWords, setSavedWords] = useState<SavedLookupWord[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Optional JLPT Timer & Full Passage Audio Reader
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    (passage?.recommendedMinutes ?? 5) * 60
  );
  const [isReadingAll, setIsReadingAll] = useState(false);
  const stopReadRef = useRef(false);

  // Reset state when switching lessons
  useEffect(() => {
    setSelectedAnswers({});
    setSubmitted(false);
    setActiveEvidenceQuote(null);
    setTranslationMode("none");
    setTranslateMenuOpen(false);
    setActiveWord(null);
    setTimerRunning(false);
    setSecondsLeft((passage?.recommendedMinutes ?? 5) * 60);
    stopReadRef.current = true;
    stopJapaneseSpeech();
    setIsReadingAll(false);
  }, [passage]);

  // Close translation dropdown when clicking outside
  useEffect(() => {
    if (!translateMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        translateMenuRef.current &&
        !translateMenuRef.current.contains(e.target as Node)
      ) {
        setTranslateMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [translateMenuOpen]);

  // Load saved notebook words from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_WORDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedWords(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Countdown timer effect
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Build unified lookup dictionary: passage glossary + lesson vocab + lesson kanji compounds + single kanji
  const { lookupMap, tokenRegex } = useMemo(() => {
    const map = new Map<string, DokkaiGlossItem>();

    // 1. Single Kanji fallback (lowest priority)
    for (const k of lesson.kanji) {
      if (k.char && !map.has(k.char)) {
        const readings = [...k.onyomi, ...k.kunyomi].filter(Boolean).join("・");
        map.set(k.char, {
          surface: k.char,
          reading: readings || k.hanViet,
          meaning: `${k.hanViet} — ${k.meaning}`,
          pos: `Kanji (${k.strokes} nét)`,
        });
      }
      for (const c of k.compounds) {
        if (c.word && c.word.length >= 2) {
          map.set(c.word, {
            surface: c.word,
            reading: c.reading,
            meaning: c.meaning,
            pos: "Từ ghép Kanji",
          });
        }
      }
    }

    // 2. Lesson vocabulary
    for (const v of lesson.vocab) {
      const surf = cleanLookupSurface(v.kanji);
      if (surf && surf.length >= 2) {
        map.set(surf, {
          surface: surf,
          reading: v.kana,
          meaning: v.meaning,
          pos: v.pos,
        });
      }
    }

    // 3. Passage-specific glossary (highest priority!)
    if (passage) {
      for (const g of passage.glossary) {
        if (g.surface) {
          map.set(g.surface, g);
        }
      }
    }

    const keys = Array.from(map.keys())
      .filter((k) => k.length >= 1)
      .sort((a, b) => b.length - a.length);

    const regex =
      keys.length > 0 ? new RegExp(`(${keys.map(escapeRegExp).join("|")})`, "g") : null;

    return { lookupMap: map, tokenRegex: regex };
  }, [lesson.kanji, lesson.vocab, passage]);

  const persistSavedWords = (next: SavedLookupWord[]) => {
    setSavedWords(next);
    try {
      localStorage.setItem(SAVED_WORDS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const isWordSaved = (surface: string) =>
    savedWords.some((w) => w.surface === surface);

  const handleToggleSaveWord = (item: DokkaiGlossItem) => {
    if (isWordSaved(item.surface)) {
      persistSavedWords(savedWords.filter((w) => w.surface !== item.surface));
    } else {
      const nextItem: SavedLookupWord = {
        ...item,
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        savedAt: new Date().toISOString(),
      };
      persistSavedWords([nextItem, ...savedWords]);
      playSfx("correct");
    }
  };

  const handleToggleReadAll = () => {
    if (!passage) return;
    if (isReadingAll) {
      stopReadRef.current = true;
      stopJapaneseSpeech();
      setIsReadingAll(false);
      return;
    }
    stopReadRef.current = false;
    setIsReadingAll(true);

    const chunks = [...passage.paragraphs];
    const speakAt = (idx: number) => {
      if (stopReadRef.current || idx >= chunks.length) {
        setIsReadingAll(false);
        return;
      }
      speakJapanese(chunks[idx], {
        rate: speechRate,
        onEnd: () => {
          if (!stopReadRef.current) {
            setTimeout(() => speakAt(idx + 1), 450);
          }
        },
      });
    };
    speakAt(0);
  };

  const renderInteractiveJapaneseText = (text: string) => {
    // Highlight evidence quote first if active
    const renderTokenizedSpan = (segment: string, keyPrefix: string) => {
      if (!tokenRegex) return segment;
      const parts = segment.split(tokenRegex);
      return parts.map((part, idx) => {
        const entry = lookupMap.get(part);
        if (!entry) return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
        const isSelected = activeWord?.surface === entry.surface;
        return (
          <button
            key={`${keyPrefix}-${idx}`}
            type="button"
            onClick={() => {
              setActiveWord(entry);
              speakJapanese(entry.reading || entry.surface, { rate: speechRate });
            }}
            title={`Bấm tra từ: ${entry.surface} (${entry.reading})`}
            className={`inline cursor-pointer rounded px-0.5 transition-colors ${
              isSelected
                ? "bg-sky-200/90 text-sky-950 ring-1 ring-sky-400"
                : showLookupUnderline
                  ? "underline decoration-zinc-300 decoration-dotted underline-offset-4 hover:bg-amber-100/80 hover:decoration-amber-500"
                  : "hover:bg-amber-100/70"
            }`}
          >
            {part}
          </button>
        );
      });
    };

    if (activeEvidenceQuote && text.includes(activeEvidenceQuote)) {
      const idx = text.indexOf(activeEvidenceQuote);
      const before = text.slice(0, idx);
      const match = text.slice(idx, idx + activeEvidenceQuote.length);
      const after = text.slice(idx + activeEvidenceQuote.length);
      return (
        <>
          {renderTokenizedSpan(before, "b")}
          <mark className="rounded bg-amber-200/85 px-1 py-0.5 text-zinc-950 ring-1 ring-amber-300">
            {renderTokenizedSpan(match, "m")}
          </mark>
          {renderTokenizedSpan(after, "a")}
        </>
      );
    }

    return renderTokenizedSpan(text, "p");
  };

  if (!passage) {
    return (
      <div className="card-3d p-8 text-center text-sm font-semibold text-zinc-500">
        Bài đọc hiểu JLPT cho bài học này đang được cập nhật.
      </div>
    );
  }

  const totalQuestions = passage.questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = passage.questions.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length;
  const scorePct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const handleSubmitExam = () => {
    setSubmitted(true);
    setTimerRunning(false);

    passage.questions.forEach((q) => {
      const picked = selectedAnswers[q.id];
      if (picked !== q.correctIndex) {
        addMistake({
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          prompt: `[Đọc hiểu ${passage.jlptLevel}] ${q.promptJp}`,
          correctAnswer: q.options[q.correctIndex],
          userAnswer: picked !== undefined ? q.options[picked] : "(Bỏ trống)",
          explanation: q.explanationVi,
        });
      }
    });

    if (correctCount > 0) {
      addXp(correctCount * 12);
    }
    setCompletedPassageIds((prev) => ({
      ...prev,
      [passage.id]: Math.max(prev[passage.id] ?? 0, scorePct),
    }));
    onCompleteDokkai?.(scorePct);

    if (scorePct >= 70) {
      playSfx("celebrate");
      if (scorePct === 100) {
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.65 } });
      }
    } else {
      playSfx("wrong");
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setActiveEvidenceQuote(null);
    setSecondsLeft(passage.recommendedMinutes * 60);
    setTimerRunning(false);
  };

  const showHiragana = translationMode === "hiragana" || translationMode === "both";
  const showViTranslation = translationMode === "vi" || translationMode === "both";

  const translateBtnLabel =
    translationMode === "hiragana"
      ? "Hiragana"
      : translationMode === "vi"
        ? "Tiếng Việt"
        : translationMode === "both"
          ? "Song ngữ"
          : "Xem dịch";

  return (
    <div className="space-y-4">
      {/* Multi-passage Switcher: Bài đọc 1 & Bài đọc 2 chuẩn JLPT của bài học */}
      {passages.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/90 bg-white/90 p-2 shadow-sm">
          <span className="px-2 text-[11px] font-black uppercase tracking-wider text-zinc-500">
            Chọn bài đọc ({passages.length}):
          </span>
          {passages.map((p, idx) => {
            const isActive = idx === activePassageIdx;
            const bestPct = completedPassageIds[p.id];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePassageIdx(idx)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-sky-400 hover:text-sky-700"
                }`}
              >
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                    isActive ? "bg-white/20 text-white" : "bg-sky-100 text-sky-800"
                  }`}
                >
                  Bài đọc {idx + 1}
                </span>
                <span className="max-w-[240px] truncate">{p.titleVi}</span>
                {bestPct !== undefined && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                    <Check className="h-2.5 w-2.5" /> {bestPct}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Slim Single-Row JLPT Dokkai Control Bar (overflow-visible so dropdown never clips) */}
      <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 overflow-visible rounded-2xl border border-white/90 bg-white/95 px-3.5 py-2.5 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.12)] lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="shrink-0 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-black text-white">
            JLPT {passage.jlptLevel}
          </span>
          <span className="truncate rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800">
            {passage.formatLabel}
          </span>
          <span className="hidden truncate text-xs font-medium text-zinc-500 2xl:inline">
            Bấm vào từ trong bài để tra nghĩa & lưu ôn tập
          </span>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:flex-nowrap">
          {/* JLPT Timer Pill */}
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            title="Bấm để chạy / tạm dừng đồng hồ bấm giờ JLPT"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              timerRunning
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono">{formatTimer(secondsLeft)}</span>
          </button>

          {/* Read Full Passage Audio */}
          <button
            type="button"
            onClick={handleToggleReadAll}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              isReadingAll
                ? "border-rose-500 bg-rose-600 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-sky-400 hover:text-sky-700"
            }`}
          >
            {isReadingAll ? (
              <>
                <Square className="h-3.5 w-3.5" /> Dừng đọc
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Nghe bài đọc
              </>
            )}
          </button>

          {/* Lookup Underline Toggle */}
          <button
            type="button"
            onClick={() => setShowLookupUnderline((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              showLookupUnderline
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            <Search className="h-3.5 w-3.5" /> Tra từ
          </button>

          {/* Translation Mode Dropdown (Ẩn / Hiragana / Tiếng Việt / Cả hai) */}
          <div ref={translateMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setTranslateMenuOpen((o) => !o)}
              className={`inline-flex min-w-[114px] items-center justify-between gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                translationMode !== "none"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {translationMode === "none" ? (
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{translateBtnLabel}</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  translateMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {translateMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-xl border border-zinc-200/90 bg-white p-1 shadow-lg">
                {(
                  [
                    {
                      id: "none",
                      label: "Ẩn dịch (Chuẩn thi JLPT)",
                      sub: "Chỉ hiện chữ gốc",
                    },
                    {
                      id: "hiragana",
                      label: "Dịch sang Hiragana (あ)",
                      sub: "Phiên âm đọc trơn toàn bài",
                    },
                    {
                      id: "vi",
                      label: "Dịch sang tiếng Việt",
                      sub: "Nghĩa tiếng Việt theo từng đoạn",
                    },
                    {
                      id: "both",
                      label: "Cả Hiragana + Tiếng Việt",
                      sub: "Đối chiếu song song cả hai",
                    },
                  ] as const
                ).map((opt) => {
                  const active = translationMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTranslationMode(opt.id);
                        setTranslateMenuOpen(false);
                      }}
                      className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        active
                          ? "bg-zinc-900 text-white"
                          : "text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-tight">{opt.label}</p>
                        <p
                          className={`mt-0.5 text-[10px] font-medium ${
                            active ? "text-zinc-300" : "text-zinc-400"
                          }`}
                        >
                          {opt.sub}
                        </p>
                      </div>
                      {active && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved Words Notebook Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowSavedDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              showSavedDrawer
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Sổ từ ({savedWords.length})
          </button>
        </div>
      </div>

      {/* Collapsible Saved Vocabulary Notebook Drawer */}
      {showSavedDrawer && (
        <div className="card-3d rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-black text-zinc-900">
                Sổ từ vựng đã lưu từ bài đọc ({savedWords.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSavedDrawer(false)}
              className="rounded-lg border border-zinc-200 bg-white p-1 text-zinc-500 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {savedWords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 p-4 text-center text-xs font-medium text-zinc-500">
              Chưa có từ nào được lưu. Hãy bấm vào bất kỳ từ Kanji hoặc từ vựng nào trong bài đọc
              bên dưới rồi chọn <strong>+ Lưu vào sổ ôn tập</strong>.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {savedWords.map((w) => (
                <div
                  key={`${w.surface}-${w.savedAt}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/90 bg-white p-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-jp text-sm font-black text-zinc-900">
                        {w.surface}
                      </span>
                      <span className="font-jp text-[11px] font-semibold text-sky-700">
                        ({w.reading})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-700">{w.meaning}</p>
                    <p className="text-[10px] font-medium text-zinc-400">
                      {w.bookSlug === "so-cap" ? "Sơ cấp" : "Sơ trung cấp"} • Bài {w.lessonNumber}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakJapanese(w.reading || w.surface, { rate: speechRate })}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-sky-700 hover:bg-sky-50"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistSavedWords(savedWords.filter((x) => x.surface !== w.surface))
                      }
                      className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-rose-500 hover:bg-rose-50"
                      title="Xóa khỏi sổ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split Reading Studio: Passage Left (7 cols) + JLPT Questions Right (5 cols) */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* LEFT: Authentic JLPT Reading Paper + Instant Click-to-Lookup Pop-up */}
        <div className="card-3d space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-7">
          {/* Title Header */}
          <div className="border-b border-zinc-200/80 pb-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Bài đọc hiểu chuẩn JLPT — Bài {lesson.lessonNumber}</span>
            </div>
            <h2 className="font-jp mt-1 text-xl font-black text-zinc-950 sm:text-2xl">
              {passage.titleJp}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-zinc-500">{passage.titleVi}</p>
          </div>

          {/* Instant Click-to-Lookup Pop-up Card */}
          {activeWord && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-sky-300 bg-sky-50/90 px-4 py-3 shadow-sm">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-jp text-lg font-black text-zinc-950">
                    {activeWord.surface}
                  </span>
                  <span className="font-jp rounded-md bg-white px-2 py-0.5 text-xs font-bold text-sky-800">
                    {activeWord.reading}
                  </span>
                  {activeWord.pos && (
                    <span className="rounded-md bg-zinc-900/10 px-2 py-0.5 text-[10px] font-bold text-zinc-700">
                      {activeWord.pos}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-emerald-800">{activeWord.meaning}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    speakJapanese(activeWord.reading || activeWord.surface, { rate: speechRate })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Phát âm
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSaveWord(activeWord)}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    isWordSaved(activeWord.surface)
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-zinc-900 text-white hover:bg-zinc-800"
                  }`}
                >
                  {isWordSaved(activeWord.surface) ? (
                    <>
                      <BookmarkCheck className="h-3.5 w-3.5" /> Đã lưu vào sổ
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" /> + Lưu vào sổ ôn tập
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWord(null)}
                  className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 hover:text-zinc-900"
                  title="Đóng tra từ"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Email Metadata Frame (when format === "email") */}
          {passage.headerMeta && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 text-xs font-medium text-zinc-700">
              <div className="grid gap-1 sm:grid-cols-2">
                {passage.headerMeta.from && (
                  <p className="font-jp">
                    <span className="font-bold text-zinc-500">差出人 (Từ): </span>
                    {passage.headerMeta.from}
                  </p>
                )}
                {passage.headerMeta.to && (
                  <p className="font-jp">
                    <span className="font-bold text-zinc-500">宛先 (Đến): </span>
                    {passage.headerMeta.to}
                  </p>
                )}
                {passage.headerMeta.subject && (
                  <p className="font-jp sm:col-span-2">
                    <span className="font-bold text-zinc-500">件名 (Chủ đề): </span>
                    <strong className="text-zinc-900">{passage.headerMeta.subject}</strong>
                  </p>
                )}
                {passage.headerMeta.date && (
                  <p className="font-jp">
                    <span className="font-bold text-zinc-500">日時 (Ngày): </span>
                    {passage.headerMeta.date}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Authentic Japanese Passage Body */}
          <article className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-5">
            {passage.paragraphs.map((para, pIdx) => (
              <div key={pIdx} className="space-y-1.5">
                <p className="font-jp text-[16px] font-medium leading-[2] tracking-[0.02em] text-zinc-900 sm:text-[17px]">
                  {renderInteractiveJapaneseText(para)}
                </p>
                {showHiragana && (
                  <p className="font-jp rounded-lg border-l-2 border-sky-400 bg-sky-50/70 px-3 py-2 text-xs font-medium leading-relaxed text-sky-900 sm:text-[13px]">
                    <span className="mr-1.5 font-sans text-[10px] font-bold uppercase tracking-wide text-sky-600">
                      Hiragana
                    </span>
                    {convertToHiragana(para, lookupMap)}
                  </p>
                )}
                {showViTranslation && passage.translationVi[pIdx] && (
                  <p className="rounded-lg border-l-2 border-emerald-400 bg-emerald-50/60 px-3 py-2 text-xs font-medium leading-relaxed text-emerald-900">
                    {passage.translationVi[pIdx]}
                  </p>
                )}
              </div>
            ))}

            {/* Optional JLPT Information Table (Notice / Flyer / Schedule / Recruitment) */}
            {passage.infoBox && (
              <div className="mt-4 overflow-hidden rounded-xl border border-zinc-300 bg-zinc-50/50">
                <div className="font-jp border-b border-zinc-300 bg-zinc-100 px-4 py-2 text-center text-sm font-black text-zinc-900">
                  {passage.infoBox.title}
                </div>
                <div className="divide-y divide-zinc-200">
                  {passage.infoBox.rows.map(([col1, col2], rIdx) => (
                    <div key={rIdx} className="grid text-xs sm:grid-cols-12 sm:text-sm">
                      <div className="font-jp bg-zinc-50 px-3.5 py-2.5 font-bold text-zinc-800 sm:col-span-4 sm:border-r sm:border-zinc-200">
                        <div>{renderInteractiveJapaneseText(col1)}</div>
                        {showHiragana && /[\u4e00-\u9faf]/.test(col1) && (
                          <div className="mt-0.5 text-[11px] font-medium text-sky-700">
                            {convertToHiragana(col1, lookupMap)}
                          </div>
                        )}
                      </div>
                      <div className="font-jp bg-white px-3.5 py-2.5 font-medium text-zinc-900 sm:col-span-8">
                        <div>{renderInteractiveJapaneseText(col2)}</div>
                        {showHiragana && /[\u4e00-\u9faf]/.test(col2) && (
                          <div className="mt-0.5 text-[11px] font-medium text-sky-700">
                            {convertToHiragana(col2, lookupMap)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Quick Glossary Chips Footer */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
              Từ khóa nổi bật trong bài (bấm để xem & nghe)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {passage.glossary.map((g) => (
                <button
                  key={g.surface}
                  type="button"
                  onClick={() => {
                    setActiveWord(g);
                    speakJapanese(g.reading || g.surface, { rate: speechRate });
                  }}
                  className={`font-jp rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    activeWord?.surface === g.surface
                      ? "border-sky-500 bg-sky-100 text-sky-900"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                  }`}
                >
                  {g.surface}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Authentic JLPT Questions Panel */}
        <div className="card-3d space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div>
              <h3 className="text-base font-black text-zinc-950">
                Câu hỏi Đọc hiểu ({totalQuestions} câu)
              </h3>
              <p className="text-xs font-medium text-zinc-500">
                Chọn đáp án 1–4 chuẩn định dạng đề thi JLPT {passage.jlptLevel}
              </p>
            </div>
            {submitted && (
              <span
                className={`rounded-xl px-3 py-1.5 text-sm font-black ${
                  scorePct >= 70
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {correctCount}/{totalQuestions} ({scorePct}%)
              </span>
            )}
          </div>

          <div className="space-y-4">
            {passage.questions.map((q, qIdx) => {
              const picked = selectedAnswers[q.id];
              const isRight = submitted && picked === q.correctIndex;
              const isEvidenceActive = activeEvidenceQuote === q.evidenceQuote;

              return (
                <div
                  key={q.id}
                  className="space-y-2.5 rounded-xl border border-zinc-200/90 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      問 {qIdx + 1}
                    </span>
                    <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                      {q.jlptType}
                    </span>
                  </div>

                  <div>
                    <p className="font-jp text-sm font-bold leading-relaxed text-zinc-950">
                      {q.promptJp}
                    </p>
                    {showHiragana && (
                      <p className="font-jp mt-0.5 text-[11px] font-medium text-sky-700">
                        {convertToHiragana(q.promptJp, lookupMap)}
                      </p>
                    )}
                    {(showViTranslation || submitted) && (
                      <p className="mt-0.5 text-xs font-medium text-zinc-500">{q.promptVi}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isPicked = picked === oIdx;
                      const isCorrectOpt = oIdx === q.correctIndex;

                      let cls = isPicked
                        ? "border-zinc-900 bg-zinc-900/5 text-zinc-950"
                        : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400";

                      if (submitted) {
                        if (isCorrectOpt) {
                          cls = "border-emerald-500 bg-emerald-50 text-emerald-950";
                        } else if (isPicked) {
                          cls = "border-rose-400 bg-rose-50 text-rose-800";
                        } else {
                          cls = "border-zinc-200/70 bg-zinc-50/60 text-zinc-400";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`flex w-full items-start gap-2.5 rounded-lg border-2 px-3 py-2 text-left transition-colors ${cls}`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-black ${
                              submitted && isCorrectOpt
                                ? "bg-emerald-600 text-white"
                                : submitted && isPicked
                                  ? "bg-rose-500 text-white"
                                  : isPicked
                                    ? "bg-zinc-900 text-white"
                                    : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {oIdx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-jp text-xs font-bold leading-snug sm:text-[13px]">
                              {opt}
                            </p>
                            {showHiragana && /[\u4e00-\u9faf]/.test(opt) && (
                              <p className="font-jp mt-0.5 text-[11px] font-medium text-sky-700">
                                {convertToHiragana(opt, lookupMap)}
                              </p>
                            )}
                            {(showViTranslation || submitted) && q.optionsVi[oIdx] && (
                              <p className="mt-0.5 text-[11px] font-medium opacity-80">
                                {q.optionsVi[oIdx]}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div
                      className={`space-y-1.5 rounded-lg border p-3 text-xs ${
                        isRight
                          ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
                          : "border-rose-200 bg-rose-50/80 text-rose-900"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-black">
                          {isRight ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Chính xác!
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5 text-rose-600" /> Sai (Đáp án:{" "}
                              {q.correctIndex + 1})
                            </>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveEvidenceQuote(isEvidenceActive ? null : q.evidenceQuote)
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                            isEvidenceActive
                              ? "border-amber-500 bg-amber-200 text-amber-950"
                              : "border-zinc-300 bg-white text-zinc-700 hover:border-amber-500"
                          }`}
                        >
                          <Highlighter className="h-3 w-3" />
                          {isEvidenceActive ? "Bỏ tô dẫn chứng" : "Tô dẫn chứng"}
                        </button>
                      </div>
                      <p className="font-medium leading-relaxed">{q.explanationVi}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit / Retry Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {!submitted ? (
              <button
                type="button"
                disabled={answeredCount < totalQuestions}
                onClick={handleSubmitExam}
                className="btn-3d-meadow w-full py-2.5 text-sm disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                Nộp bài đọc hiểu ({answeredCount}/{totalQuestions} câu)
              </button>
            ) : (
              <div className="flex w-full flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTranslationMode("both")}
                  className="btn-3d-sky flex-1 py-2 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> Hiện Hiragana + Dịch Việt
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-3d-white flex-1 py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Làm lại bài đọc
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grammar Structures Explanation Used in This Reading Passage */}
      <LessonGrammarBreakdown
        grammar={lesson.grammar}
        title={`Giải thích các cấu trúc ngữ pháp sử dụng trong Bài ${lesson.lessonNumber}`}
        subtitle="Bấm mở từng mẫu câu xuất hiện trong bài đọc để xem công thức, cách dùng và nghe ví dụ"
      />
    </div>
  );
}
