"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileText,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Volume2,
} from "lucide-react";
import type { BookMeta } from "@/data/booksMeta";
import type { LessonData } from "@/types/dekiru";
import { useApp } from "@/context/AppContext";
import { LessonVocabSection } from "@/components/study/lesson/LessonVocabSection";

const TabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-stone-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
    Đang tải không gian học...
  </div>
);

const LessonKanjiSection = dynamic(
  () =>
    import("@/components/study/lesson/LessonKanjiSection").then(
      (m) => m.LessonKanjiSection
    ),
  { ssr: false, loading: TabLoader }
);

const LessonGrammarSection = dynamic(
  () =>
    import("@/components/study/lesson/LessonGrammarSection").then(
      (m) => m.LessonGrammarSection
    ),
  { ssr: false, loading: TabLoader }
);

const LessonTestSection = dynamic(
  () =>
    import("@/components/study/lesson/LessonTestSection").then(
      (m) => m.LessonTestSection
    ),
  { ssr: false, loading: TabLoader }
);

const ListeningStudio = dynamic(
  () => import("@/components/study/ListeningStudio").then((m) => m.ListeningStudio),
  { ssr: false, loading: TabLoader }
);

const DokkaiStudio = dynamic(
  () => import("@/components/study/DokkaiStudio").then((m) => m.DokkaiStudio),
  { ssr: false, loading: TabLoader }
);

const SpeakingStudio = dynamic(
  () => import("@/components/study/SpeakingStudio").then((m) => m.SpeakingStudio),
  { ssr: false, loading: TabLoader }
);

const LessonPracticeExam30 = dynamic(
  () =>
    import("@/components/study/LessonPracticeExam30").then(
      (m) => m.LessonPracticeExam30
    ),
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

interface LessonWorkspaceClientProps {
  book: BookMeta;
  lesson: LessonData;
}

export function LessonWorkspaceClient({ book, lesson }: LessonWorkspaceClientProps) {
  const { speechRate, setSpeechRate, addXp, markSectionDone, getLessonProgress } = useApp();
  const [tab, setTab] = useState<LessonTab>("vocab");

  const prog = getLessonProgress(book.slug, lesson.lessonNumber);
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
      icon: ReactNode;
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-3.5 print:hidden">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-2">
          <div className="min-w-0 shrink-0 space-y-0.5">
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

          {lesson.canDo && (
            <div className="min-w-0 flex-1 border-[#E5DFD3] lg:border-l lg:pl-5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Mục tiêu bài học
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-stone-600">
                {lesson.canDo}
              </p>
            </div>
          )}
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

      {/* Main Grid: Sticky Collapsible Left Icon Rail + Active Study Section */}
      <div className="grid gap-4 lg:grid-cols-[54px_minmax(0,1fr)] lg:items-start">
        {/* Desktop Sticky Collapsible Icon Rail (54px → 224px on hover, zero layout shift) */}
        <aside className="relative z-30 hidden overflow-visible lg:sticky lg:top-16 lg:block print:hidden">
          <nav
            aria-label="Mục lục phần học"
            className="group/rail relative w-[54px] overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-2 transition-[width,box-shadow] duration-200 ease-out hover:w-[224px] hover:shadow-lg focus-within:w-[224px] focus-within:shadow-lg"
          >
            <div className="space-y-2.5">
              {navGroups.map((group, groupIdx) => (
                <div
                  key={group.heading}
                  className={groupIdx > 0 ? "border-t border-[#EFEAE0] pt-2.5" : ""}
                >
                  <p className="max-h-0 overflow-hidden whitespace-nowrap px-2.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400 opacity-0 transition-all duration-200 group-hover/rail:mb-1.5 group-hover/rail:max-h-5 group-hover/rail:opacity-100 group-focus-within/rail:mb-1.5 group-focus-within/rail:max-h-5 group-focus-within/rail:opacity-100">
                    {group.heading}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const isActive = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label}
                          onClick={() => setTab(item.id)}
                          className={`relative flex h-9 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] transition-colors ${
                            isActive
                              ? "bg-[#1C1917] font-semibold text-white"
                              : "font-medium text-stone-600 hover:bg-[#F4EFE5] hover:text-stone-950"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`relative flex h-4 w-4 shrink-0 items-center justify-center ${
                                isActive ? "text-stone-200" : "text-stone-500"
                              }`}
                            >
                              {item.icon}
                              {item.done && (
                                <span
                                  className={`absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full transition-opacity duration-150 group-hover/rail:opacity-0 group-focus-within/rail:opacity-0 ${
                                    isActive ? "bg-emerald-400" : "bg-[#2F6B4F]"
                                  }`}
                                />
                              )}
                            </span>
                            <span className="truncate whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100">
                              {item.label}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100">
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
                  <span
                    className={`text-[10px] ${isActive ? "text-stone-300" : "text-stone-400"}`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Study Content Area */}
        <div className="min-w-0 space-y-5">
          {tab === "vocab" && <LessonVocabSection lesson={lesson} bookSlug={book.slug} />}

          {tab === "kanji" && <LessonKanjiSection lesson={lesson} bookSlug={book.slug} />}

          {tab === "grammar" && <LessonGrammarSection lesson={lesson} bookSlug={book.slug} />}

          {tab === "dialogue" && hasListeningBook && (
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

          {tab === "test" && <LessonTestSection lesson={lesson} bookSlug={book.slug} />}
        </div>
      </div>
    </div>
  );
}
