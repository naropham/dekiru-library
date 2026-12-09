"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  Volume2,
  Play,
  Square,
  BookOpen,
  PenTool,
  Layers,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  FileText,
  Sparkles,
  Headphones,
  Mic,
} from "lucide-react";
import { LessonData } from "@/types/dekiru";
import {
  getBookMetaBySlug,
  getCachedLesson,
  loadLessonBySlug,
} from "@/data/booksLoader";
import { speakJapanese, stopJapaneseSpeech, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { SeraTabs } from "@/components/ui/SeraTabs";
import { SeraModal } from "@/components/ui/SeraModal";
import { SeraButton } from "@/components/ui/SeraButton";
import { KanjiAnatomyHover, KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";

const TabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-zinc-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
    Đang tải không gian học...
  </div>
);

const Flashcard3D = dynamic(
  () => import("@/components/study/Flashcard3D").then((m) => m.Flashcard3D),
  { ssr: false, loading: TabLoader }
);
const KanjiFlashcard3D = dynamic(
  () => import("@/components/study/KanjiFlashcard3D").then((m) => m.KanjiFlashcard3D),
  { ssr: false, loading: TabLoader }
);
const KanjiQuiz = dynamic(
  () => import("@/components/study/KanjiQuiz").then((m) => m.KanjiQuiz),
  { ssr: false, loading: TabLoader }
);
const KanjiLookAndLearnCard = dynamic(
  () => import("@/components/study/KanjiLookAndLearnCard").then((m) => m.KanjiLookAndLearnCard),
  { ssr: false }
);
const KanjiStrokeGuide = dynamic(
  () => import("@/components/study/KanjiStrokeGuide").then((m) => m.KanjiStrokeGuide),
  { ssr: false }
);
const KanjiWritingExam = dynamic(
  () => import("@/components/study/KanjiWritingExam").then((m) => m.KanjiWritingExam),
  { ssr: false, loading: TabLoader }
);
const GrammarCheckStudio = dynamic(
  () => import("@/components/study/GrammarCheckStudio").then((m) => m.GrammarCheckStudio),
  { ssr: false, loading: TabLoader }
);
const WritingCanvas = dynamic(
  () => import("@/components/study/WritingCanvas").then((m) => m.WritingCanvas),
  { ssr: false }
);
const ListeningStudio = dynamic(
  () => import("@/components/study/ListeningStudio").then((m) => m.ListeningStudio),
  { ssr: false, loading: TabLoader }
);
const PdfExamStudio = dynamic(
  () => import("@/components/pdf/PdfExamStudio").then((m) => m.PdfExamStudio),
  { ssr: false, loading: TabLoader }
);
const VocabQuizStudio = dynamic(
  () => import("@/components/study/VocabQuizStudio").then((m) => m.VocabQuizStudio),
  { ssr: false, loading: TabLoader }
);
const DokkaiStudio = dynamic(
  () => import("@/components/study/DokkaiStudio").then((m) => m.DokkaiStudio),
  { ssr: false, loading: TabLoader }
);
const KanjiNotebook = dynamic(
  () => import("@/components/study/KanjiNotebook").then((m) => m.KanjiNotebook),
  { ssr: false, loading: TabLoader }
);
const LessonPracticeExam30 = dynamic(
  () => import("@/components/study/LessonPracticeExam30").then((m) => m.LessonPracticeExam30),
  { ssr: false, loading: TabLoader }
);
const SpeakingStudio = dynamic(
  () => import("@/components/study/SpeakingStudio").then((m) => m.SpeakingStudio),
  { ssr: false, loading: TabLoader }
);

type LessonTab =
  | "vocab"
  | "kanji"
  | "grammar"
  | "dialogue"
  | "dokkai"
  | "speaking"
  | "practice"
  | "test";

export default function LessonStudioPage() {
  const params = useParams<{ bookSlug: string; lessonNumber: string }>();
  const lessonNum = Number(params.lessonNumber);
  const book = getBookMetaBySlug(params.bookSlug);
  const [lesson, setLesson] = useState<LessonData | undefined>(() =>
    getCachedLesson(params.bookSlug, lessonNum)
  );
  const [lessonLoading, setLessonLoading] = useState<boolean>(
    () => Boolean(book) && !getCachedLesson(params.bookSlug, lessonNum)
  );

  useEffect(() => {
    if (!book) return;
    const cached = getCachedLesson(book.slug, lessonNum);
    if (cached) {
      setLesson(cached);
      setLessonLoading(false);
      return;
    }

    let cancelled = false;
    setLessonLoading(true);
    loadLessonBySlug(book.slug, lessonNum)
      .then((loaded) => {
        if (!cancelled) {
          setLesson(loaded);
          setLessonLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLessonLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book, lessonNum]);

  const {
    showFurigana,
    speechRate,
    setSpeechRate,
    addXp,
    markSectionDone,
    recordTestScore,
    addMistake,
    getLessonProgress,
  } = useApp();

  const [tab, setTab] = useState<LessonTab>("vocab");
  const [vocabView, setVocabView] = useState<"list" | "flashcard" | "quiz">("list");
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabTopic, setVocabTopic] = useState<string>("all");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayStopRef = useRef(false);

  const [selectedKanjiIdx, setSelectedKanjiIdx] = useState(0);
  const [kanjiView, setKanjiView] = useState<
    "detail" | "flashcard" | "quiz" | "writing-exam" | "notebook"
  >("detail");
  const [kanjiWriteModalOpen, setKanjiWriteModalOpen] = useState(false);
  const [grammarView, setGrammarView] = useState<"theory" | "check">("theory");

  // Test mode state
  const [testMode, setTestMode] = useState<"mcq" | "pdf">("mcq");
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  if (lessonLoading) {
    return (
      <div className="card-3d flex items-center justify-center gap-2.5 py-16 text-sm font-bold text-zinc-600">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
        Đang tải nhanh nội dung Bài {lessonNum}...
      </div>
    );
  }

  if (!book || !lesson) {
    return (
      <div className="card-3d p-10 text-center">
        <p className="text-xl font-black text-slate-800">Không tìm thấy bài học.</p>
        <Link href="/books" className="btn-3d-sky mt-4">
          Quay lại 3 quyển sách
        </Link>
      </div>
    );
  }

  const prog = getLessonProgress(book.slug, lesson.lessonNumber);

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      autoPlayStopRef.current = true;
      stopJapaneseSpeech();
      setIsAutoPlaying(false);
      return;
    }
    if (!lesson.vocab.length) return;
    autoPlayStopRef.current = false;
    setIsAutoPlaying(true);

    const playAt = (idx: number) => {
      if (autoPlayStopRef.current || idx >= lesson.vocab.length) {
        setIsAutoPlaying(false);
        return;
      }
      const v = lesson.vocab[idx];
      speakJapanese(v.kana, {
        rate: speechRate,
        audioUrl: v.audioUrl,
        onEnd: () => {
          setTimeout(() => playAt(idx + 1), 700);
        },
      });
    };
    playAt(0);
  };

  const handleSubmitMcq = () => {
    if (!lesson.practice.length) return;
    let correct = 0;
    lesson.practice.forEach((q) => {
      if (mcqAnswers[q.id] === q.correctIndex) {
        correct += 1;
      } else {
        addMistake({
          bookSlug: book.slug,
          lessonNumber: lesson.lessonNumber,
          prompt: q.prompt,
          correctAnswer: q.options[q.correctIndex],
          userAnswer:
            mcqAnswers[q.id] !== undefined ? q.options[mcqAnswers[q.id]] : "(Bỏ trống)",
          explanation: q.explanation,
        });
      }
    });
    const scorePct = Math.round((correct / lesson.practice.length) * 100);
    setMcqSubmitted(true);
    recordTestScore(book.slug, lesson.lessonNumber, scorePct);
    playSfx(scorePct >= 70 ? "celebrate" : "wrong");
    if (scorePct >= 70) {
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
    }
  };

  const bookAccent =
    book.slug === "so-cap"
      ? "#B83B3E"
      : book.slug === "so-trung-cap"
        ? "#1F4B73"
        : "#2E5D4B";

  const hasListeningBook = book.slug === "so-cap" || book.slug === "so-trung-cap";

  const navGroups: Array<{
    heading: string;
    items: Array<{
      id: LessonTab;
      label: string;
      count?: number;
      icon: React.ReactNode;
      done?: boolean;
    }>;
  }> = [
    {
      heading: "Kiến thức nền",
      items: [
        {
          id: "vocab",
          label: "Từ vựng",
          count: lesson.vocab.length,
          icon: <Volume2 className="h-3.5 w-3.5" />,
          done: prog.vocabDone,
        },
        {
          id: "kanji",
          label: "Kanji",
          count: lesson.kanji.length,
          icon: <PenTool className="h-3.5 w-3.5" />,
          done: prog.kanjiDone,
        },
        {
          id: "grammar",
          label: "Ngữ pháp",
          count: lesson.grammar.length,
          icon: <Layers className="h-3.5 w-3.5" />,
          done: prog.grammarDone,
        },
      ],
    },
    {
      heading: "Kỹ năng giao tiếp",
      items: [
        ...(hasListeningBook
          ? [
              {
                id: "dialogue" as LessonTab,
                label: "Nghe & Hội thoại",
                count: 5,
                icon: <Headphones className="h-3.5 w-3.5" />,
              },
            ]
          : []),
        {
          id: "dokkai",
          label: "Đọc hiểu JLPT",
          count: hasListeningBook ? 2 : undefined,
          icon: <FileText className="h-3.5 w-3.5" />,
        },
        {
          id: "speaking",
          label: "Luyện nói AI",
          count: 20,
          icon: <Mic className="h-3.5 w-3.5" />,
        },
      ],
    },
    {
      heading: "Luyện đề & Đánh giá",
      items: [
        {
          id: "practice",
          label: "Luyện tập JLPT",
          count: 30,
          icon: <BookOpen className="h-3.5 w-3.5" />,
          done: prog.practiceDone,
        },
        {
          id: "test",
          label: "Kiểm tra & PDF",
          icon: <ClipboardCheck className="h-3.5 w-3.5" />,
          done: prog.testScore !== undefined,
        },
      ],
    },
  ];
  const flatNavItems = navGroups.flatMap((g) => g.items);

  return (
    <div className="space-y-5">
      {/* Editorial Lesson Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5DFD3] pb-3.5 print:hidden">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <Link
              href={`/books/${book.slug}`}
              title={`Quay lại ${book.title}`}
              className="inline-flex items-center gap-1 font-medium text-stone-500 transition-colors hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {book.title.replace("Dekiru Nihongo ", "")}
            </Link>
            <span className="text-stone-300">/</span>
            <span className="font-jp font-semibold" style={{ color: bookAccent }}>
              第{lesson.lessonNumber}課
            </span>
          </div>
          <h1 className="font-jp text-lg font-bold tracking-tight text-stone-900 sm:text-xl">
            {lesson.titleJp}{" "}
            <span className="font-sans font-medium text-stone-500">— {lesson.titleVi}</span>
          </h1>
        </div>

        {/* Clean Speech Speed Control */}
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] px-2 py-1">
          <Volume2 className="h-3.5 w-3.5 text-stone-400" />
          {[0.75, 0.95, 1.2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSpeechRate(r)}
              className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition-colors ${
                speechRate === r
                  ? "bg-[#1C1917] text-white"
                  : "text-stone-500 hover:bg-[#F3EEE4] hover:text-stone-900"
              }`}
            >
              {r === 0.95 ? "1x" : `${r}x`}
            </button>
          ))}
        </div>
      </div>

      {/* Empty placeholder state if lesson not imported yet */}
      {!lesson.isImported ? (
        <div className="card-3d p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] text-stone-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            Bài {lesson.lessonNumber} chưa được nạp dữ liệu
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-stone-600">
            Đặt tài liệu quyển <strong>{book.title}</strong> vào thư mục{" "}
            <code className="rounded bg-[#F3EEE4] px-1.5 py-0.5 text-xs text-stone-800">
              data_sources/
            </code>{" "}
            để hệ thống ánh xạ Từ vựng, Kanji, Ngữ pháp và Luyện tập cho Bài {lesson.lessonNumber}.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/books/so-cap/lessons/1" className="btn-3d-torii text-xs">
              Mở Bài 1 Sơ cấp
            </Link>
            <Link href={`/books/${book.slug}`} className="btn-3d-white text-xs">
              Quay lại mục lục
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[216px_minmax(0,1fr)] lg:items-start">
          {/* Desktop Sticky Textbook Index Sidebar */}
          <aside className="hidden space-y-5 lg:sticky lg:top-16 lg:block print:hidden">
            <nav className="rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-3">
              <div className="space-y-4">
                {navGroups.map((group) => (
                  <div key={group.heading}>
                    <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      {group.heading}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const isActive = tab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setTab(item.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${
                              isActive
                                ? "bg-[#1C1917] font-semibold text-white"
                                : "font-medium text-stone-600 hover:bg-[#F4EFE5] hover:text-stone-950"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={
                                  isActive ? "text-stone-300" : "text-stone-400"
                                }
                              >
                                {item.icon}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              {item.done && (
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isActive ? "bg-emerald-400" : "bg-[#2F6B4F]"
                                  }`}
                                  title="Đã hoàn thành"
                                />
                              )}
                              {item.count !== undefined && (
                                <span
                                  className={`text-[11px] tabular-nums ${
                                    isActive ? "text-stone-300" : "text-stone-400"
                                  }`}
                                >
                                  {item.count}
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </nav>

            {lesson.canDo && (
              <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Mục tiêu bài học
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">{lesson.canDo}</p>
              </div>
            )}
          </aside>

          {/* Mobile / Tablet Compact Horizontal Section Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-1.5 lg:hidden print:hidden">
            {flatNavItems.map((item) => {
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    isActive
                      ? "bg-[#1C1917] font-semibold text-white"
                      : "font-medium text-stone-600 hover:bg-[#F4EFE5]"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className={`text-[10px] ${isActive ? "text-stone-300" : "text-stone-400"}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Main Study Content Area */}
          <div className="min-w-0 space-y-5">

          {/* TAB 1: VOCABULARY */}
          {tab === "vocab" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Clean Segmented Sub-Mode Switcher */}
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
                  {(
                    [
                      { id: "list", label: "Danh sách từ vựng" },
                      { id: "flashcard", label: "Flashcard 3D" },
                      { id: "quiz", label: "Trắc nghiệm JLPT" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setVocabView(mode.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        vocabView === mode.id
                          ? "bg-white text-stone-900 shadow-sm"
                          : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleAutoPlay}
                    className={isAutoPlaying ? "btn-3d-torii text-xs" : "btn-3d-white text-xs"}
                  >
                    {isAutoPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5" /> Dừng đọc
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Nghe cả bài
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markSectionDone(book.slug, lesson.lessonNumber, "vocab", 25);
                      playSfx("correct");
                    }}
                    className="btn-3d-meadow text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
                  </button>
                </div>
              </div>

              {vocabView === "list" ? (
                <div className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]">
                  {/* Integrated Filter & Search Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {["all", ...Array.from(new Set(lesson.vocab.map((v) => v.pos)))].map(
                        (topic) => (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => setVocabTopic(topic)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                              vocabTopic === topic
                                ? "bg-[#1C1917] text-white"
                                : "border border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                            }`}
                          >
                            {topic === "all" ? `Tất cả (${lesson.vocab.length})` : topic}
                          </button>
                        )
                      )}
                    </div>
                    <input
                      type="text"
                      value={vocabSearch}
                      onChange={(e) => setVocabSearch(e.target.value)}
                      placeholder="Tìm Kanji, kana hoặc nghĩa..."
                      className="w-full rounded-lg border border-[#DDD6C8] bg-white px-3 py-1.5 text-xs text-stone-800 outline-none transition-colors focus:border-stone-700 sm:w-60"
                    />
                  </div>

                  {/* Clean Textbook Ruled Vocabulary Table */}
                  <div className="divide-y divide-[#F0EBE1]">
                    {lesson.vocab
                      .filter((v) => {
                        const matchTopic = vocabTopic === "all" || v.pos === vocabTopic;
                        const q = vocabSearch.trim().toLowerCase();
                        const matchQuery =
                          !q ||
                          v.kanji.toLowerCase().includes(q) ||
                          v.kana.toLowerCase().includes(q) ||
                          v.meaning.toLowerCase().includes(q);
                        return matchTopic && matchQuery;
                      })
                      .map((v, rowIdx) => (
                        <div
                          key={v.id}
                          className="group grid items-start gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAF7F0] sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto]"
                        >
                          {/* Column 1: Word & Furigana */}
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="w-5 shrink-0 text-[11px] tabular-nums text-stone-300">
                                {String(rowIdx + 1).padStart(2, "0")}
                              </span>
                              <div className="min-w-0">
                                <KanjiAnatomyHover
                                  word={v.kanji}
                                  reading={v.kana}
                                  meaning={v.meaning}
                                  lessonKanji={lesson.kanji}
                                  className="font-jp text-lg font-bold text-stone-900"
                                />
                                {showFurigana && v.kana !== v.kanji && (
                                  <p className="font-jp text-xs text-stone-500">{v.kana}</p>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Column 2: Meaning + Example */}
                          <div className="min-w-0 space-y-1.5 pl-7 sm:pl-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-stone-800">{v.meaning}</p>
                              <span className="rounded bg-[#F3EEE4] px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                                {v.pos}
                              </span>
                            </div>

                            {v.exampleJp && (
                              <div className="flex items-start justify-between gap-2 border-l-2 border-[#E5DFD3] pl-2.5 text-xs">
                                <div className="min-w-0">
                                  <p className="font-jp font-medium text-stone-800">
                                    <KanjiTextWithHover
                                      text={v.exampleJp}
                                      lessonKanji={lesson.kanji}
                                    />
                                  </p>
                                  {showFurigana && v.exampleKana && (
                                    <p className="font-jp text-[11px] text-stone-400">
                                      {v.exampleKana}
                                    </p>
                                  )}
                                  <p className="text-stone-500">{v.exampleVi}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => speakJapanese(v.exampleJp, { rate: speechRate })}
                                  title="Nghe câu ví dụ"
                                  className="shrink-0 rounded p-1 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-800"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Column 3: Quiet Audio Button */}
                          <div className="flex justify-end pl-7 sm:pl-0">
                            <button
                              type="button"
                              onClick={() =>
                                speakJapanese(v.kana, { rate: speechRate, audioUrl: v.audioUrl })
                              }
                              title="Đọc từ vựng"
                              className="rounded-lg border border-[#E5DFD3] bg-white p-2 text-stone-600 transition-colors hover:border-stone-400 hover:bg-[#F3EEE4] hover:text-stone-950"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ) : vocabView === "flashcard" ? (
                <Flashcard3D
                  items={lesson.vocab}
                  lessonKanji={lesson.kanji}
                  bookSlug={book.slug}
                  lessonNumber={lesson.lessonNumber}
                  onCompleteDeck={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "vocab", 30);
                    playSfx("celebrate");
                  }}
                />
              ) : (
                <VocabQuizStudio
                  lesson={lesson}
                  bookSlug={book.slug}
                  onCompleteQuiz={(scorePct) => {
                    if (scorePct >= 70) {
                      markSectionDone(book.slug, lesson.lessonNumber, "vocab", 35);
                    }
                  }}
                />
              )}
            </div>
          )}

          {/* TAB 2: KANJI */}
          {tab === "kanji" && (
            <div className="space-y-5">
              {/* Sub-mode switcher: Clean Editorial Segmented Control */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
                  {(
                    [
                      { id: "detail", label: "Chi tiết & Tập viết" },
                      { id: "flashcard", label: `Flashcard (${lesson.kanji.length})` },
                      { id: "quiz", label: "Trắc nghiệm JLPT" },
                      { id: "writing-exam", label: "Viết tự luận" },
                      { id: "notebook", label: "Sổ tay Kanji" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setKanjiView(mode.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        kanjiView === mode.id
                          ? "bg-white text-stone-900 shadow-sm"
                          : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "kanji", 25);
                    playSfx("correct");
                  }}
                  className="btn-3d-meadow text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
                </button>
              </div>

              {kanjiView === "flashcard" && (
                <KanjiFlashcard3D
                  items={lesson.kanji}
                  bookSlug={book.slug}
                  lessonNumber={lesson.lessonNumber}
                  onCompleteDeck={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "kanji", 30);
                    playSfx("celebrate");
                  }}
                />
              )}

              {kanjiView === "quiz" && (
                <KanjiQuiz
                  items={lesson.kanji}
                  lesson={lesson}
                  bookSlug={book.slug}
                  lessonNumber={lesson.lessonNumber}
                  onCompleteQuiz={(scorePct) => {
                    if (scorePct >= 70) {
                      markSectionDone(book.slug, lesson.lessonNumber, "kanji", 35);
                    }
                  }}
                />
              )}

              {kanjiView === "writing-exam" && (
                <KanjiWritingExam
                  kanjiItems={lesson.kanji}
                  vocabItems={lesson.vocab}
                  bookSlug={book.slug}
                  lessonNumber={lesson.lessonNumber}
                  onCompleteExam={(scorePct) => {
                    if (scorePct >= 70) {
                      markSectionDone(book.slug, lesson.lessonNumber, "kanji", 40);
                    }
                  }}
                />
              )}

              {kanjiView === "notebook" && (
                <KanjiNotebook
                  kanjiItems={lesson.kanji}
                  bookSlug={book.slug}
                  lessonNumber={lesson.lessonNumber}
                />
              )}

              {kanjiView === "detail" && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {lesson.kanji.map((k, idx) => (
                      <button
                        key={k.id}
                        onClick={() => setSelectedKanjiIdx(idx)}
                        className={`flex flex-col items-center rounded-2xl border-2 px-4 py-2 transition-all ${
                          selectedKanjiIdx === idx
                            ? "border-[#FF5A4E] bg-rose-50 shadow-sm"
                            : "border-slate-200 bg-white hover:border-sky-300"
                        }`}
                      >
                        <span className="font-jp text-2xl font-black text-slate-800">{k.char}</span>
                        <span className="text-[11px] font-extrabold text-rose-600">
                          {k.hanViet}
                        </span>
                      </button>
                    ))}
                  </div>

                  {lesson.kanji[selectedKanjiIdx] && (() => {
                const k = lesson.kanji[selectedKanjiIdx];
                return (
                  <>
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="card-3d space-y-4 p-6 lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-rose-200 bg-rose-50 font-jp text-6xl font-black text-slate-800">
                          {k.char}
                        </div>
                        <div>
                          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700">
                            Hán Việt: {k.hanViet} • {k.strokes} nét
                          </span>
                          <h2 className="mt-1.5 text-2xl font-black text-slate-800">
                            {k.meaning}
                          </h2>
                          <p className="mt-1 text-xs font-bold text-slate-500">
                            Bộ thủ: {k.radicals}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-sky-50 p-3.5">
                          <p className="text-xs font-black uppercase text-sky-700">
                            Âm On (Onyomi)
                          </p>
                          <p className="font-jp mt-1 text-lg font-black text-slate-800">
                            {k.onyomi.join(" ・ ") || "—"}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-emerald-50 p-3.5">
                          <p className="text-xs font-black uppercase text-emerald-700">
                            Âm Kun (Kunyomi)
                          </p>
                          <p className="font-jp mt-1 text-lg font-black text-slate-800">
                            {k.kunyomi.join(" ・ ") || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-amber-50 p-4">
                        <p className="text-xs font-black uppercase text-amber-700">
                          Câu chuyện ghi nhớ (Mnemonic)
                        </p>
                        <p className="mt-1 text-sm font-bold text-slate-700">{k.mnemonic}</p>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-black uppercase text-slate-500">
                          Từ ghép quan trọng (nhấn loa để nghe)
                        </p>
                        <div className="space-y-2">
                          {k.compounds.map((c) => (
                            <div
                              key={c.word}
                              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-2.5"
                            >
                              <div>
                                <span className="font-jp text-lg font-black text-slate-800">
                                  {c.word}
                                </span>{" "}
                                <span className="font-jp text-xs font-bold text-sky-600">
                                  ({c.reading})
                                </span>
                                <span className="ml-2 text-sm font-bold text-slate-600">
                                  — {c.meaning}
                                </span>
                              </div>
                              <button
                                onClick={() => speakJapanese(c.reading, { rate: speechRate })}
                                className="rounded-xl bg-sky-100 p-2 text-sky-700 hover:bg-sky-200"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="card-3d flex flex-col items-center justify-start gap-4 p-5 lg:col-span-5">
                      {/* Animated Stroke-Order Video Guide right above Writing Canvas */}
                      <KanjiStrokeGuide character={k.char} compact />

                      <div className="w-full border-t border-zinc-200/70 pt-3 flex flex-col items-center gap-2.5">
                        <h3 className="text-base font-bold text-zinc-900">
                          Luyện viết chữ 「{k.char}」
                        </h3>
                        <p className="text-center text-xs text-zinc-500">
                          Tô trực tiếp bên dưới hoặc mở bảng lớn để luyện viết thoải mái hơn.
                        </p>
                        <WritingCanvas character={k.char} size={225} />
                        <SeraButton
                          variant="outline"
                          size="sm"
                          onClick={() => setKanjiWriteModalOpen(true)}
                        >
                          <PenTool className="h-3.5 w-3.5" /> Mở khung tập viết lớn (Modal)
                        </SeraButton>
                      </div>
                    </div>

                    <SeraModal
                      isOpen={kanjiWriteModalOpen}
                      onClose={() => setKanjiWriteModalOpen(false)}
                      title={`Tập viết Kanji: ${k.char} (${k.hanViet})`}
                      description={`${k.meaning} • ${k.strokes} nét • ${k.radicals}`}
                      size="lg"
                      footer={
                        <SeraButton size="sm" onClick={() => setKanjiWriteModalOpen(false)}>
                          Hoàn tất
                        </SeraButton>
                      }
                    >
                      <div className="flex flex-col items-center gap-4">
                        <div className="grid w-full items-center gap-5 sm:grid-cols-2">
                          <KanjiStrokeGuide character={k.char} />
                          <div className="flex justify-center">
                            <WritingCanvas character={k.char} size={270} />
                          </div>
                        </div>
                        <p className="text-center text-xs text-zinc-500">{k.mnemonic}</p>
                      </div>
                    </SeraModal>
                  </div>

                  {/* Expanded Kanji Look and Learn illustration card right underneath */}
                  <KanjiLookAndLearnCard char={k.char} />
                  </>
                );
              })()}
                </>
              )}
            </div>
          )}

          {/* TAB 3: GRAMMAR */}
          {tab === "grammar" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
                  <button
                    type="button"
                    onClick={() => setGrammarView("theory")}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      grammarView === "theory"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    Lý thuyết & Ví dụ ({lesson.grammar.length} mẫu)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrammarView("check")}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      grammarView === "check"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    Luyện tập JLPT & Tự luận
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "grammar", 25);
                    playSfx("correct");
                  }}
                  className="btn-3d-meadow text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
                </button>
              </div>

              {grammarView === "check" ? (
                <GrammarCheckStudio
                  lesson={lesson}
                  bookSlug={book.slug}
                  onCompleteCheck={(scorePct) => {
                    if (scorePct >= 70) {
                      markSectionDone(book.slug, lesson.lessonNumber, "grammar", 35);
                    }
                  }}
                />
              ) : (
                <>
              {lesson.grammar.map((g, idx) => (
                <div key={g.id} className="card-3d space-y-4 p-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-xl bg-[#A56EFF] px-3 py-1 text-xs font-black text-white">
                      Mẫu {idx + 1}
                    </span>
                    <h3 className="font-jp text-2xl font-black text-slate-800">{g.pattern}</h3>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                      {g.meaning}
                    </span>
                  </div>

                  <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-4">
                    <p className="text-xs font-black uppercase text-purple-700">Cấu trúc</p>
                    <p className="font-jp mt-1 text-sm font-black text-slate-800">
                      {g.formation}
                    </p>
                  </div>

                  <p className="text-sm font-semibold leading-relaxed text-slate-700">
                    {g.explanation}
                  </p>

                  {g.note && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
                      💡 Lưu ý: {g.note}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <p className="text-xs font-black uppercase text-slate-500">
                      Ví dụ giao tiếp
                    </p>
                    {g.examples.map((ex, eIdx) => (
                      <div
                        key={eIdx}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4"
                      >
                        <div>
                          <p className="font-jp text-base font-black text-slate-800">{ex.jp}</p>
                          {showFurigana && (
                            <p className="font-jp text-xs font-semibold text-slate-400">
                              {ex.kana}
                            </p>
                          )}
                          <p className="mt-0.5 text-sm font-bold text-emerald-700">{ex.vi}</p>
                        </div>
                        <button
                          onClick={() => speakJapanese(ex.jp, { rate: speechRate })}
                          className="btn-3d-sky shrink-0 px-3 py-2"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
                </>
              )}
            </div>
          )}

          {/* TAB LISTENING & KAIWA (ALL 30 LESSONS): 2 KAIWA + 3 JLPT CHOUKAI + MP3/CD */}
          {tab === "dialogue" && (book.slug === "so-cap" || book.slug === "so-trung-cap") && (
            <ListeningStudio
              lesson={lesson}
              bookSlug={book.slug}
              onCompleteListening={(scorePct) => {
                if (scorePct === undefined || scorePct >= 66) {
                  addXp(25, {
                    bookSlug: book.slug,
                    lessonNumber: lesson.lessonNumber,
                    section: "dialogue",
                  });
                }
              }}
            />
          )}

          {/* TAB DOKKAI: JLPT READING COMPREHENSION + CLICK-TO-LOOKUP */}
          {tab === "dokkai" && (
            <DokkaiStudio
              lesson={lesson}
              bookSlug={book.slug}
              onCompleteDokkai={(scorePct) => {
                if (scorePct >= 70) {
                  addXp(25, {
                    bookSlug: book.slug,
                    lessonNumber: lesson.lessonNumber,
                    section: "dokkai",
                  });
                }
              }}
            />
          )}

          {/* TAB AI SPEAKING STUDIO: 20-ITEM BANK PER LESSON, DRAW 5 RANDOM */}
          {tab === "speaking" && (
            <SpeakingStudio
              lesson={lesson}
              bookSlug={book.slug}
              onCompleteSpeaking={(avgScore) => {
                if (avgScore >= 65) {
                  addXp(25, {
                    bookSlug: book.slug,
                    lessonNumber: lesson.lessonNumber,
                    section: "speaking",
                  });
                }
              }}
            />
          )}

          {/* TAB INTERACTIVE PRACTICE — ĐỀ TỔNG HỢP 30 CÂU CHUẨN JLPT (HOÀN TOÀN MỚI) */}
          {tab === "practice" && (
            <LessonPracticeExam30
              lesson={lesson}
              bookSlug={book.slug}
              onCompletePractice={(scorePct) => {
                if (scorePct >= 60) {
                  markSectionDone(book.slug, lesson.lessonNumber, "practice", 35);
                }
              }}
              onGoToTest={() => setTab("test")}
            />
          )}

          {/* TAB 5: TEST (MCQ ONLINE OR FULL ESSAY PDF) */}
          {tab === "test" && (
            <div className="space-y-5">
              <div className="print:hidden">
                <SeraTabs<"mcq" | "pdf">
                  layoutId="lesson-test-mode"
                  value={testMode}
                  onChange={setTestMode}
                  items={[
                    {
                      id: "mcq",
                      label: "Trắc nghiệm Online",
                      icon: <ClipboardCheck className="h-3.5 w-3.5" />,
                    },
                    {
                      id: "pdf",
                      label: "Xuất PDF Full Tự luận (chọn độ khó)",
                      icon: <FileDown className="h-3.5 w-3.5" />,
                    },
                  ]}
                />
              </div>

              {testMode === "mcq" ? (
                <div className="card-3d space-y-6 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-black text-slate-800">
                        Bài Kiểm Tra Trắc Nghiệm — Bài {lesson.lessonNumber}
                      </h2>
                      <p className="text-xs font-semibold text-slate-500">
                        Chọn đáp án cho tất cả các câu rồi nhấn Nộp bài để chấm điểm & nhận sao.
                      </p>
                    </div>
                    {mcqSubmitted && (
                      <span className="rounded-2xl bg-emerald-100 px-4 py-2 text-base font-black text-emerald-700">
                        Điểm:{" "}
                        {Math.round(
                          (lesson.practice.filter((q) => mcqAnswers[q.id] === q.correctIndex)
                            .length /
                            Math.max(1, lesson.practice.length)) *
                            100
                        )}
                        %
                      </span>
                    )}
                  </div>

                  {lesson.practice.map((q, qIdx) => (
                    <div key={q.id} className="space-y-2.5 rounded-2xl bg-slate-50/80 p-4">
                      <p className="font-jp font-black text-slate-800">
                        Câu {qIdx + 1}: {q.prompt}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => {
                          const picked = mcqAnswers[q.id] === oIdx;
                          let cls = picked
                            ? "border-sky-500 bg-sky-50 text-sky-900"
                            : "border-slate-200 bg-white text-slate-700";
                          if (mcqSubmitted) {
                            if (oIdx === q.correctIndex) {
                              cls = "border-emerald-500 bg-emerald-50 text-emerald-900";
                            } else if (picked) {
                              cls = "border-rose-500 bg-rose-50 text-rose-900";
                            }
                          }
                          return (
                            <button
                              key={oIdx}
                              disabled={mcqSubmitted}
                              onClick={() =>
                                setMcqAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className={`rounded-xl border-2 px-4 py-2.5 text-left font-jp text-sm font-bold ${cls}`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>
                      {mcqSubmitted && (
                        <p className="text-xs font-bold text-slate-600">
                          👉 Giải thích: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="flex gap-3">
                    {!mcqSubmitted ? (
                      <button onClick={handleSubmitMcq} className="btn-3d-meadow text-sm">
                        Nộp bài & Chấm điểm
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setMcqAnswers({});
                          setMcqSubmitted(false);
                        }}
                        className="btn-3d-sky text-sm"
                      >
                        Làm lại bài kiểm tra
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <PdfExamStudio
                  defaultBookSlug={book.slug}
                  defaultLessonNumbers={[lesson.lessonNumber]}
                  compact
                />
              )}
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
}
