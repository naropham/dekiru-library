"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, Play, Square, Volume2 } from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import { playSfx, speakJapanese, stopJapaneseSpeech } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { KanjiAnatomyHover, KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";

const SubTabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-stone-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
    Đang tải không gian học...
  </div>
);

const Flashcard3D = dynamic(
  () => import("@/components/study/Flashcard3D").then((m) => m.Flashcard3D),
  { ssr: false, loading: SubTabLoader }
);

const VocabQuizStudio = dynamic(
  () => import("@/components/study/VocabQuizStudio").then((m) => m.VocabQuizStudio),
  { ssr: false, loading: SubTabLoader }
);

interface LessonVocabSectionProps {
  lesson: LessonData;
  bookSlug: BookSlug;
}

export function LessonVocabSection({ lesson, bookSlug }: LessonVocabSectionProps) {
  const { showFurigana, speechRate, markSectionDone } = useApp();
  const [vocabView, setVocabView] = useState<"list" | "flashcard" | "quiz">("list");
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabTopic, setVocabTopic] = useState<string>("all");
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayStopRef = useRef(false);

  useEffect(() => {
    return () => {
      autoPlayStopRef.current = true;
      stopJapaneseSpeech();
    };
  }, [lesson.lessonNumber, bookSlug]);

  const topics = useMemo(
    () => ["all", ...Array.from(new Set(lesson.vocab.map((v) => v.pos)))],
    [lesson.vocab]
  );

  const filteredVocab = useMemo(() => {
    const q = vocabSearch.trim().toLowerCase();
    return lesson.vocab.filter((v) => {
      const matchTopic = vocabTopic === "all" || v.pos === vocabTopic;
      const matchQuery =
        !q ||
        v.kanji.toLowerCase().includes(q) ||
        v.kana.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q);
      return matchTopic && matchQuery;
    });
  }, [lesson.vocab, vocabTopic, vocabSearch]);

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

  return (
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
              markSectionDone(bookSlug, lesson.lessonNumber, "vocab", 25);
              playSfx("correct");
            }}
            className="btn-3d-torii text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
          </button>
        </div>
      </div>

      {vocabView === "list" ? (
        <div className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]">
          {/* Topic Filter + Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-2.5">
            <div className="flex flex-wrap gap-1.5">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setVocabTopic(topic)}
                  className={`font-jp rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    vocabTopic === topic
                      ? "bg-[#1C1917] text-white"
                      : "border border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                  }`}
                >
                  {topic === "all" ? `Tất cả (${lesson.vocab.length})` : topic}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={vocabSearch}
              onChange={(e) => setVocabSearch(e.target.value)}
              placeholder="Tìm Kanji, kana hoặc nghĩa..."
              className="w-full rounded-lg border border-[#DDD6C8] bg-white px-3 py-1.5 text-xs text-stone-800 outline-none transition-colors focus:border-stone-700 sm:w-56"
            />
          </div>

          {/* Subtle Column Headers (Desktop) */}
          <div className="hidden border-b border-[#EFEAE0] bg-[#FAF7F0]/50 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400 md:grid md:grid-cols-[minmax(190px,0.95fr)_minmax(160px,0.85fr)_minmax(260px,1.5fr)] md:gap-4">
            <span className="pl-7">Từ vựng</span>
            <span>Nghĩa tiếng Việt</span>
            <span>Ví dụ ngữ cảnh</span>
          </div>

          {/* Dense 3-Column Japanese Dictionary Table */}
          <div className="divide-y divide-[#F0EBE1]">
            {filteredVocab.map((v, rowIdx) => (
              <div
                key={v.id}
                className="group grid items-center gap-x-4 gap-y-1.5 px-4 py-2.5 transition-colors hover:bg-[#FAF7F0] md:grid-cols-[minmax(190px,0.95fr)_minmax(160px,0.85fr)_minmax(260px,1.5fr)]"
              >
                {/* Column 1: Index + Word + Kana + Inline Audio */}
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="w-5 shrink-0 text-[11px] tabular-nums text-stone-300">
                      {String(rowIdx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <KanjiAnatomyHover
                        word={v.kanji}
                        reading={v.kana}
                        meaning={v.meaning}
                        lessonKanji={lesson.kanji}
                        className="font-jp text-base font-bold text-stone-900"
                      />
                      {showFurigana && v.kana !== v.kanji && (
                        <p className="font-jp text-[11px] leading-tight text-stone-500">
                          {v.kana}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(v.kana, { rate: speechRate, audioUrl: v.audioUrl })
                    }
                    title="Nghe phát âm từ"
                    className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Column 2: Clean Vietnamese Meaning */}
                <div className="min-w-0 pl-7 md:pl-0">
                  <p className="text-sm font-medium text-stone-800">{v.meaning}</p>
                </div>

                {/* Column 3: Side-by-side Example + Audio */}
                <div className="min-w-0 pl-7 md:border-l md:border-[#EFEAE0] md:pl-4">
                  {v.exampleJp ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-jp font-medium leading-snug text-stone-800">
                          <KanjiTextWithHover text={v.exampleJp} lessonKanji={lesson.kanji} />
                        </p>
                        {showFurigana && v.exampleKana && (
                          <p className="font-jp text-[11px] leading-tight text-stone-400">
                            {v.exampleKana}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] leading-snug text-stone-500">
                          {v.exampleVi}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(v.exampleJp, { rate: speechRate })}
                        title="Nghe câu ví dụ"
                        className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-stone-300">—</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : vocabView === "flashcard" ? (
        <Flashcard3D
          items={lesson.vocab}
          lessonKanji={lesson.kanji}
          bookSlug={bookSlug}
          lessonNumber={lesson.lessonNumber}
          onCompleteDeck={() => {
            markSectionDone(bookSlug, lesson.lessonNumber, "vocab", 30);
            playSfx("celebrate");
          }}
        />
      ) : (
        <VocabQuizStudio
          lesson={lesson}
          bookSlug={bookSlug}
          onCompleteQuiz={(scorePct) => {
            if (scorePct >= 70) {
              markSectionDone(bookSlug, lesson.lessonNumber, "vocab", 35);
            }
          }}
        />
      )}
    </div>
  );
}
