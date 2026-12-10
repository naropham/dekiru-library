"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, PenTool, Volume2 } from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { SeraModal } from "@/components/ui/SeraModal";
import { SeraButton } from "@/components/ui/SeraButton";

const SubTabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-stone-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
    Đang tải không gian học Kanji...
  </div>
);

const KanjiFlashcard3D = dynamic(
  () => import("@/components/study/KanjiFlashcard3D").then((m) => m.KanjiFlashcard3D),
  { ssr: false, loading: SubTabLoader }
);
const KanjiQuiz = dynamic(
  () => import("@/components/study/KanjiQuiz").then((m) => m.KanjiQuiz),
  { ssr: false, loading: SubTabLoader }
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
  { ssr: false, loading: SubTabLoader }
);
const KanjiNotebook = dynamic(
  () => import("@/components/study/KanjiNotebook").then((m) => m.KanjiNotebook),
  { ssr: false, loading: SubTabLoader }
);
const WritingCanvas = dynamic(
  () => import("@/components/study/WritingCanvas").then((m) => m.WritingCanvas),
  { ssr: false }
);

interface LessonKanjiSectionProps {
  lesson: LessonData;
  bookSlug: BookSlug;
}

export function LessonKanjiSection({ lesson, bookSlug }: LessonKanjiSectionProps) {
  const { speechRate, markSectionDone } = useApp();
  const [selectedKanjiIdx, setSelectedKanjiIdx] = useState(0);
  const [kanjiView, setKanjiView] = useState<
    "detail" | "flashcard" | "quiz" | "writing-exam" | "notebook"
  >("detail");
  const [kanjiWriteModalOpen, setKanjiWriteModalOpen] = useState(false);

  const selectedKanji = lesson.kanji[selectedKanjiIdx] ?? lesson.kanji[0];

  return (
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
            markSectionDone(bookSlug, lesson.lessonNumber, "kanji", 25);
            playSfx("correct");
          }}
          className="btn-3d-torii text-xs"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
        </button>
      </div>

      {kanjiView === "flashcard" && (
        <KanjiFlashcard3D
          items={lesson.kanji}
          bookSlug={bookSlug}
          lessonNumber={lesson.lessonNumber}
          onCompleteDeck={() => {
            markSectionDone(bookSlug, lesson.lessonNumber, "kanji", 30);
            playSfx("celebrate");
          }}
        />
      )}

      {kanjiView === "quiz" && (
        <KanjiQuiz
          items={lesson.kanji}
          lesson={lesson}
          bookSlug={bookSlug}
          lessonNumber={lesson.lessonNumber}
          onCompleteQuiz={(scorePct) => {
            if (scorePct >= 70) {
              markSectionDone(bookSlug, lesson.lessonNumber, "kanji", 35);
            }
          }}
        />
      )}

      {kanjiView === "writing-exam" && (
        <KanjiWritingExam
          kanjiItems={lesson.kanji}
          vocabItems={lesson.vocab}
          bookSlug={bookSlug}
          lessonNumber={lesson.lessonNumber}
          onCompleteExam={(scorePct) => {
            if (scorePct >= 70) {
              markSectionDone(bookSlug, lesson.lessonNumber, "kanji", 40);
            }
          }}
        />
      )}

      {kanjiView === "notebook" && (
        <KanjiNotebook
          kanjiItems={lesson.kanji}
          bookSlug={bookSlug}
          lessonNumber={lesson.lessonNumber}
        />
      )}

      {kanjiView === "detail" && (
        <>
          <div className="flex flex-wrap gap-2">
            {lesson.kanji.map((k, idx) => {
              const active = selectedKanjiIdx === idx;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKanjiIdx(idx)}
                  className={`flex flex-col items-center rounded-xl border px-3.5 py-2 transition-colors ${
                    active
                      ? "border-[#1C1917] bg-[#1C1917] text-white"
                      : "border-[#E5DFD3] bg-[#FFFEFB] text-stone-900 hover:border-[#B83B3E] hover:bg-white"
                  }`}
                >
                  <span className="font-jp text-2xl font-bold leading-tight">{k.char}</span>
                  <span
                    className={`mt-0.5 text-[10.5px] font-semibold ${
                      active ? "text-stone-300" : "text-[#B83B3E]"
                    }`}
                  >
                    {k.hanViet}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedKanji && (
            <>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="card-3d space-y-4 p-5 sm:p-6 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#ECD0D1] bg-[#FDF5F5] font-jp text-5xl font-bold text-stone-900">
                      {selectedKanji.char}
                    </div>
                    <div>
                      <span className="inline-block rounded border border-[#ECD0D1] bg-[#FDF5F5] px-2.5 py-0.5 text-xs font-semibold text-[#9E2E31]">
                        Hán Việt: {selectedKanji.hanViet} · {selectedKanji.strokes} nét
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-stone-900 sm:text-2xl">
                        {selectedKanji.meaning}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-stone-500">
                        Bộ thủ: {selectedKanji.radicals}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1F4B73]">
                        Âm On (Onyomi)
                      </p>
                      <p className="font-jp mt-1 text-lg font-bold text-stone-900">
                        {selectedKanji.onyomi.join(" ・ ") || "—"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#CFE3D7] bg-[#F4FAF6] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#23533C]">
                        Âm Kun (Kunyomi)
                      </p>
                      <p className="font-jp mt-1 text-lg font-bold text-stone-900">
                        {selectedKanji.kunyomi.join(" ・ ") || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5437]">
                      Câu chuyện ghi nhớ (Mnemonic)
                    </p>
                    <p className="mt-1 text-sm font-medium text-stone-800">
                      {selectedKanji.mnemonic}
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      Từ ghép quan trọng (nhấn loa để nghe)
                    </p>
                    <div className="divide-y divide-[#F0EBE1] overflow-hidden rounded-lg border border-[#E5DFD3] bg-white">
                      {selectedKanji.compounds.map((c) => (
                        <div
                          key={c.word}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-[#FAF7F0]"
                        >
                          <div className="min-w-0">
                            <span className="font-jp text-base font-bold text-stone-900">
                              {c.word}
                            </span>{" "}
                            <span className="font-jp text-xs font-medium text-[#1F4B73]">
                              ({c.reading})
                            </span>
                            <span className="ml-2 text-xs font-medium text-stone-600">
                              — {c.meaning}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakJapanese(c.reading, { rate: speechRate })}
                            title="Nghe từ ghép"
                            className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card-3d flex flex-col items-center justify-start gap-4 p-5 lg:col-span-5">
                  <KanjiStrokeGuide character={selectedKanji.char} compact />

                  <div className="flex w-full flex-col items-center gap-2.5 border-t border-[#EFEAE0] pt-3">
                    <h3 className="text-sm font-bold text-stone-900">
                      Luyện viết chữ 「<span className="font-jp">{selectedKanji.char}</span>」
                    </h3>
                    <p className="text-center text-xs text-stone-500">
                      Tô trực tiếp bên dưới hoặc mở bảng lớn để luyện viết thoải mái hơn.
                    </p>
                    <WritingCanvas character={selectedKanji.char} size={225} />
                    <SeraButton
                      variant="outline"
                      size="sm"
                      onClick={() => setKanjiWriteModalOpen(true)}
                    >
                      <PenTool className="h-3.5 w-3.5" /> Mở khung tập viết lớn
                    </SeraButton>
                  </div>
                </div>

                <SeraModal
                  isOpen={kanjiWriteModalOpen}
                  onClose={() => setKanjiWriteModalOpen(false)}
                  title={`Tập viết Kanji: ${selectedKanji.char} (${selectedKanji.hanViet})`}
                  description={`${selectedKanji.meaning} · ${selectedKanji.strokes} nét · ${selectedKanji.radicals}`}
                  size="lg"
                  footer={
                    <SeraButton size="sm" onClick={() => setKanjiWriteModalOpen(false)}>
                      Hoàn tất
                    </SeraButton>
                  }
                >
                  <div className="flex flex-col items-center gap-4">
                    <div className="grid w-full items-center gap-5 sm:grid-cols-2">
                      <KanjiStrokeGuide character={selectedKanji.char} />
                      <div className="flex justify-center">
                        <WritingCanvas character={selectedKanji.char} size={270} />
                      </div>
                    </div>
                    <p className="text-center text-xs text-stone-500">{selectedKanji.mnemonic}</p>
                  </div>
                </SeraModal>
              </div>

              <KanjiLookAndLearnCard char={selectedKanji.char} />
            </>
          )}
        </>
      )}
    </div>
  );
}
