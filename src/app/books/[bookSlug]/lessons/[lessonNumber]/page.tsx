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
  NotebookPen,
  Sparkles,
  XCircle,
  Trophy,
  Headphones,
} from "lucide-react";
import { LessonData } from "@/types/dekiru";
import {
  getBookMetaBySlug,
  getCachedLesson,
  loadLessonBySlug,
} from "@/data/booksLoader";
import { speakJapanese, stopJapaneseSpeech, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { SeraDocTabs } from "@/components/ui/SeraDocTabs";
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
const DialoguePlayer = dynamic(
  () => import("@/components/study/DialoguePlayer").then((m) => m.DialoguePlayer),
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

type LessonTab = "vocab" | "kanji" | "grammar" | "dialogue" | "dokkai" | "practice" | "test";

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

  // Practice state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [practiceCorrect, setPracticeCorrect] = useState(0);
  const [practiceFinished, setPracticeFinished] = useState(false);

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

  const handlePracticeSelect = (optIdx: number) => {
    if (selectedOpt !== null) return;
    const q = lesson.practice[practiceIdx];
    setSelectedOpt(optIdx);

    if (optIdx === q.correctIndex) {
      playSfx("correct");
      setPracticeCorrect((c) => c + 1);
    } else {
      playSfx("wrong");
      addMistake({
        bookSlug: book.slug,
        lessonNumber: lesson.lessonNumber,
        prompt: q.prompt,
        correctAnswer: q.options[q.correctIndex],
        userAnswer: q.options[optIdx],
        explanation: q.explanation,
      });
    }
  };

  const handlePracticeNext = () => {
    if (practiceIdx + 1 >= lesson.practice.length) {
      setPracticeFinished(true);
      markSectionDone(book.slug, lesson.lessonNumber, "practice", 35);
      playSfx("celebrate");
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
    } else {
      setPracticeIdx((i) => i + 1);
      setSelectedOpt(null);
    }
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

  return (
    <div className="space-y-3.5">
      {/* Slim Compact Lesson Header Bar */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 print:hidden">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href={`/books/${book.slug}`}
            title={`Quay lại ${book.title}`}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/80 px-2 py-1 text-[11px] font-bold text-zinc-600 transition-colors hover:border-sky-300 hover:text-sky-700"
          >
            <ArrowLeft className="h-3 w-3" /> {book.title.replace("Dekiru Nihongo ", "")}
          </Link>
          <span className="rounded-lg bg-[#58CC02] px-2 py-0.5 text-[11px] font-black text-white">
            Bài {lesson.lessonNumber}
          </span>
          <h1 className="font-jp truncate text-sm font-black text-zinc-900 sm:text-base">
            {lesson.titleJp} — {lesson.titleVi}
          </h1>
        </div>

        {/* Slim Speech Speed Control */}
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/80 px-2 py-1">
          <Volume2 className="h-3.5 w-3.5 text-sky-600" />
          {[0.75, 0.95, 1.2].map((r) => (
            <button
              key={r}
              onClick={() => setSpeechRate(r)}
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold transition-colors ${
                speechRate === r
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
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
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-600">
            <Sparkles className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-800">
            Bài {lesson.lessonNumber} đã sẵn sàng chờ nạp dữ liệu sách Dekiru!
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm font-semibold text-slate-600">
            Hãy đặt 3 file quyển <strong>{book.title}</strong> (Giáo trình, Từ vựng tổng hợp,
            Kanji theo bài) vào thư mục{" "}
            <code className="rounded bg-slate-100 px-2 py-0.5 text-rose-600">
              data_sources/01-so-cap/
            </code>{" "}
            để hệ thống tự động nạp đầy đủ Từ vựng, Kanji, Ngữ pháp, Luyện tập và Đề PDF cho
            Bài {lesson.lessonNumber}.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/books/so-cap/lessons/1" className="btn-3d-meadow text-sm">
              Trải nghiệm ngay Bài 1 (Đã có mẫu đủ 5 phần)
            </Link>
            <Link href={`/books/${book.slug}`} className="btn-3d-white text-sm">
              Quay lại danh sách bài
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* 5/6-Pillar Sera UI DocTabs */}
          <div className="print:hidden">
            <SeraDocTabs<LessonTab>
              layoutId="lesson-doc-tabs"
              value={tab}
              onChange={setTab}
              items={[
                {
                  id: "vocab",
                  label: "1. Từ vựng",
                  count: lesson.vocab.length,
                  icon: <Volume2 className="h-3.5 w-3.5" />,
                  done: prog.vocabDone,
                },
                {
                  id: "kanji",
                  label: "2. Kanji",
                  count: lesson.kanji.length,
                  icon: <PenTool className="h-3.5 w-3.5" />,
                  done: prog.kanjiDone,
                },
                {
                  id: "grammar",
                  label: "3. Ngữ pháp",
                  count: lesson.grammar.length,
                  icon: <Layers className="h-3.5 w-3.5" />,
                  done: prog.grammarDone,
                },
                ...(book.slug === "so-trung-cap"
                  ? [
                      {
                        id: "dialogue" as LessonTab,
                        label: "4. Nghe hội thoại",
                        icon: <Headphones className="h-3.5 w-3.5" />,
                      },
                    ]
                  : []),
                {
                  id: "dokkai",
                  label: book.slug === "so-trung-cap" ? "5. Đọc hiểu JLPT" : "4. Đọc hiểu JLPT",
                  icon: <FileText className="h-3.5 w-3.5" />,
                },
                {
                  id: "practice",
                  label: book.slug === "so-trung-cap" ? "6. Luyện tập" : "5. Luyện tập",
                  icon: <BookOpen className="h-3.5 w-3.5" />,
                  done: prog.practiceDone,
                },
                {
                  id: "test",
                  label:
                    book.slug === "so-trung-cap" ? "7. Kiểm tra & PDF" : "6. Kiểm tra & PDF",
                  icon: <ClipboardCheck className="h-3.5 w-3.5" />,
                  done: prog.testScore !== undefined,
                },
              ]}
            />
          </div>

          {/* TAB 1: VOCABULARY */}
          {tab === "vocab" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setVocabView("list")}
                    className={vocabView === "list" ? "btn-3d-sky text-xs" : "btn-3d-white text-xs"}
                  >
                    Danh sách từ vựng
                  </button>
                  <button
                    onClick={() => setVocabView("flashcard")}
                    className={
                      vocabView === "flashcard" ? "btn-3d-lavender text-xs" : "btn-3d-white text-xs"
                    }
                  >
                    Flashcard 3D + SRS
                  </button>
                  <button
                    onClick={() => setVocabView("quiz")}
                    className={
                      vocabView === "quiz" ? "btn-3d-torii text-xs" : "btn-3d-white text-xs"
                    }
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" /> Trắc nghiệm (200 câu JLPT)
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleToggleAutoPlay}
                    className={isAutoPlaying ? "btn-3d-torii text-xs" : "btn-3d-sun text-xs"}
                  >
                    {isAutoPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5" /> Dừng đọc tự động
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Nghe thụ động cả bài
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      markSectionDone(book.slug, lesson.lessonNumber, "vocab", 25);
                      playSfx("correct");
                    }}
                    className="btn-3d-meadow text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Hoàn thành Từ vựng (+25 XP)
                  </button>
                </div>
              </div>

              {vocabView === "list" ? (
                <div className="space-y-4">
                  {/* Small Topic Filter + Quick Search */}
                  <div className="card-3d flex flex-wrap items-center justify-between gap-3 p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {["all", ...Array.from(new Set(lesson.vocab.map((v) => v.pos)))].map(
                        (topic) => (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => setVocabTopic(topic)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                              vocabTopic === topic
                                ? "bg-zinc-900 text-white"
                                : "bg-white/80 text-zinc-600 hover:bg-white"
                            }`}
                          >
                            {topic === "all" ? `Tất cả (${lesson.vocab.length})` : topic}
                          </button>
                        )
                      )}
                    </div>
                    <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                      <span className="text-[11px] font-medium text-zinc-400">
                        Di chuột vào từ Kanji để xem cấu tạo & cách nhớ
                      </span>
                      <input
                        type="text"
                        value={vocabSearch}
                        onChange={(e) => setVocabSearch(e.target.value)}
                        placeholder="Tìm từ vựng, kana hoặc nghĩa..."
                        className="w-full rounded-xl border border-zinc-200 bg-white/90 px-3 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-zinc-900 sm:w-64"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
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
                      .map((v) => (
                        <div
                          key={v.id}
                          className="card-3d flex flex-col justify-between gap-2.5 p-4 hover:border-sky-300"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <KanjiAnatomyHover
                                  word={v.kanji}
                                  reading={v.kana}
                                  meaning={v.meaning}
                                  lessonKanji={lesson.kanji}
                                  className="font-jp text-xl font-bold text-zinc-900"
                                />
                                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                                  {v.pos}
                                </span>
                              </div>
                              {showFurigana && v.kana !== v.kanji && (
                                <p className="font-jp text-xs font-medium text-sky-700">
                                  {v.kana}
                                </p>
                              )}
                              <p className="mt-1 text-sm font-semibold text-emerald-700">
                                {v.meaning}
                              </p>
                            </div>

                            <button
                              onClick={() =>
                                speakJapanese(v.kana, { rate: speechRate, audioUrl: v.audioUrl })
                              }
                              title="Đọc từ vựng"
                              className="btn-3d-sky shrink-0 px-2.5 py-2"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>

                          {v.exampleJp && (
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/70 p-2.5">
                              <div className="text-xs">
                                <p className="font-jp font-semibold text-zinc-800">
                                  <KanjiTextWithHover
                                    text={v.exampleJp}
                                    lessonKanji={lesson.kanji}
                                  />
                                </p>
                                {showFurigana && v.exampleKana && (
                                  <p className="font-jp text-zinc-500">{v.exampleKana}</p>
                                )}
                                <p className="mt-0.5 font-medium text-zinc-600">{v.exampleVi}</p>
                              </div>
                              <button
                                onClick={() => speakJapanese(v.exampleJp, { rate: speechRate })}
                                className="shrink-0 rounded-lg bg-white p-1.5 text-sky-600 shadow-sm hover:bg-sky-50"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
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
              {/* Sub-mode switcher: Detail / Flashcard 3D / Quiz */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setKanjiView("detail")}
                    className={kanjiView === "detail" ? "btn-3d-sky text-xs" : "btn-3d-white text-xs"}
                  >
                    Chi tiết & Tập viết
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanjiView("flashcard")}
                    className={
                      kanjiView === "flashcard" ? "btn-3d-lavender text-xs" : "btn-3d-white text-xs"
                    }
                  >
                    Flashcard Kanji 3D ({lesson.kanji.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanjiView("quiz")}
                    className={kanjiView === "quiz" ? "btn-3d-torii text-xs" : "btn-3d-white text-xs"}
                  >
                    Trắc nghiệm Kanji (200 câu JLPT)
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanjiView("writing-exam")}
                    className={
                      kanjiView === "writing-exam" ? "btn-3d-sun text-xs" : "btn-3d-white text-xs"
                    }
                  >
                    <PenTool className="h-3.5 w-3.5" /> Kiểm tra viết tự luận
                  </button>
                  <button
                    type="button"
                    onClick={() => setKanjiView("notebook")}
                    className={
                      kanjiView === "notebook" ? "btn-3d-sky text-xs" : "btn-3d-white text-xs"
                    }
                  >
                    <NotebookPen className="h-3.5 w-3.5" /> Notebook (10 trang)
                  </button>
                </div>

                <button
                  onClick={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "kanji", 25);
                    playSfx("correct");
                  }}
                  className="btn-3d-meadow text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Hoàn thành Kanji (+25 XP)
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
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setGrammarView("theory")}
                    className={grammarView === "theory" ? "btn-3d-lavender text-xs" : "btn-3d-white text-xs"}
                  >
                    Lý thuyết & Ví dụ ({lesson.grammar.length} mẫu)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrammarView("check")}
                    className={grammarView === "check" ? "btn-3d-torii text-xs" : "btn-3d-white text-xs"}
                  >
                    Kiểm tra 200 câu JLPT & Tự luận
                  </button>
                </div>

                <button
                  onClick={() => {
                    markSectionDone(book.slug, lesson.lessonNumber, "grammar", 25);
                    playSfx("correct");
                  }}
                  className="btn-3d-meadow text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Hoàn thành Ngữ pháp (+25 XP)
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

          {/* TAB DIALOGUE (SO TRUNG CAP ONLY): SLIDE AUDIO & DIALOGUE SHADOWING */}
          {tab === "dialogue" && book.slug === "so-trung-cap" && (
            <DialoguePlayer
              lessonNumber={lesson.lessonNumber}
              lessonTitle={`${lesson.titleJp} — ${lesson.titleVi}`}
              dialogues={lesson.dialogues ?? []}
              grammar={lesson.grammar}
              onCompleteListening={() =>
                addXp(25, {
                  bookSlug: book.slug,
                  lessonNumber: lesson.lessonNumber,
                  section: "dialogue",
                })
              }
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

          {/* TAB INTERACTIVE PRACTICE */}
          {tab === "practice" && (
            <div className="card-3d mx-auto max-w-2xl p-6 sm:p-8">
              {practiceFinished ? (
                <div className="space-y-4 py-6 text-center">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 text-amber-500">
                    <Trophy className="h-11 w-11" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-800">
                    Xuất sắc! Hoàn thành phần Luyện tập!
                  </h2>
                  <p className="text-base font-bold text-emerald-600">
                    Bạn làm đúng {practiceCorrect} / {lesson.practice.length} câu (+35 XP)
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        setPracticeIdx(0);
                        setSelectedOpt(null);
                        setPracticeCorrect(0);
                        setPracticeFinished(false);
                      }}
                      className="btn-3d-white text-sm"
                    >
                      Luyện lại
                    </button>
                    <button
                      onClick={() => setTab("test")}
                      className="btn-3d-meadow text-sm"
                    >
                      Chuyển sang Kiểm tra & PDF →
                    </button>
                  </div>
                </div>
              ) : (
                (() => {
                  const q = lesson.practice[practiceIdx];
                  if (!q) return null;
                  return (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between text-xs font-black text-slate-500">
                        <span>
                          Câu {practiceIdx + 1} / {lesson.practice.length}
                        </span>
                        <span className="rounded-full bg-sky-100 px-3 py-1 uppercase text-sky-700">
                          {q.type}
                        </span>
                      </div>

                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#58CC02] transition-all"
                          style={{
                            width: `${((practiceIdx + 1) / lesson.practice.length) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="rounded-2xl bg-sky-50/70 p-5">
                        <p className="font-jp text-xl font-black text-slate-800">{q.prompt}</p>
                        {showFurigana && q.promptKana && (
                          <p className="font-jp mt-1 text-xs font-semibold text-slate-500">
                            {q.promptKana}
                          </p>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {q.options.map((opt, idx) => {
                          let style = "border-slate-200 bg-white text-slate-800 hover:border-sky-400";
                          if (selectedOpt !== null) {
                            if (idx === q.correctIndex) {
                              style = "border-emerald-500 bg-emerald-50 text-emerald-800";
                            } else if (idx === selectedOpt) {
                              style = "border-rose-500 bg-rose-50 text-rose-800";
                            }
                          }
                          return (
                            <button
                              key={idx}
                              onClick={() => handlePracticeSelect(idx)}
                              className={`rounded-2xl border-2 p-4 text-left font-jp text-base font-black transition-all ${style}`}
                            >
                              {String.fromCharCode(65 + idx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {selectedOpt !== null && (
                        <div className="space-y-3 rounded-2xl border-2 border-slate-100 bg-slate-50 p-4">
                          <div className="flex items-center gap-2 font-black">
                            {selectedOpt === q.correctIndex ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-600">
                                <CheckCircle2 className="h-5 w-5" /> Chính xác!
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-rose-600">
                                <XCircle className="h-5 w-5" /> Chưa chính xác (Đã lưu vào Sổ lỗi sai)
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-600">{q.explanation}</p>
                          <button
                            onClick={handlePracticeNext}
                            className="btn-3d-meadow w-full text-sm"
                          >
                            {practiceIdx + 1 >= lesson.practice.length
                              ? "Hoàn thành bài luyện tập"
                              : "Câu tiếp theo →"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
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
        </>
      )}
    </div>
  );
}
