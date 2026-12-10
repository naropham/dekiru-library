"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, Volume2 } from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

const SubTabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-stone-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
    Đang tải bài luyện ngữ pháp...
  </div>
);

const GrammarCheckStudio = dynamic(
  () => import("@/components/study/GrammarCheckStudio").then((m) => m.GrammarCheckStudio),
  { ssr: false, loading: SubTabLoader }
);

interface LessonGrammarSectionProps {
  lesson: LessonData;
  bookSlug: BookSlug;
}

export function LessonGrammarSection({ lesson, bookSlug }: LessonGrammarSectionProps) {
  const { showFurigana, speechRate, markSectionDone } = useApp();
  const [grammarView, setGrammarView] = useState<"theory" | "check">("theory");

  return (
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
            Lý thuyết &amp; Ví dụ ({lesson.grammar.length} mẫu)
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
            Luyện tập JLPT &amp; Tự luận
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            markSectionDone(bookSlug, lesson.lessonNumber, "grammar", 25);
            playSfx("correct");
          }}
          className="btn-3d-torii text-xs"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Đánh dấu xong
        </button>
      </div>

      {grammarView === "check" ? (
        <GrammarCheckStudio
          lesson={lesson}
          bookSlug={bookSlug}
          onCompleteCheck={(scorePct) => {
            if (scorePct >= 70) {
              markSectionDone(bookSlug, lesson.lessonNumber, "grammar", 35);
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {lesson.grammar.map((g, idx) => (
            <article
              key={g.id}
              className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFEAE0] bg-[#FAF7F0] px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#B83B3E]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-jp text-lg font-bold text-stone-900 sm:text-xl">
                    {g.pattern}
                  </h3>
                </div>
                <span className="rounded border border-[#CFE3D7] bg-[#F4FAF6] px-2.5 py-0.5 text-xs font-semibold text-[#23533C]">
                  {g.meaning}
                </span>
              </div>

              <div className="space-y-4 p-5">
                <div className="rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] px-4 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#1F4B73]">
                    Cấu trúc kết hợp
                  </p>
                  <p className="font-jp mt-1 text-sm font-bold text-stone-900">{g.formation}</p>
                </div>

                <p className="text-sm leading-relaxed text-stone-700">{g.explanation}</p>

                {g.note && (
                  <div className="rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] px-3.5 py-2.5 text-xs font-medium text-[#6B5437]">
                    <strong className="font-semibold">Lưu ý:</strong> {g.note}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Ví dụ giao tiếp
                  </p>
                  <div className="divide-y divide-[#F0EBE1] overflow-hidden rounded-lg border border-[#E5DFD3] bg-white">
                    {g.examples.map((ex, eIdx) => (
                      <div
                        key={eIdx}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#FAF7F0]"
                      >
                        <div className="min-w-0">
                          <p className="font-jp text-sm font-bold text-stone-900 sm:text-base">
                            {ex.jp}
                          </p>
                          {showFurigana && (
                            <p className="font-jp mt-0.5 text-xs text-stone-400">{ex.kana}</p>
                          )}
                          <p className="mt-0.5 text-xs font-medium text-stone-600">{ex.vi}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakJapanese(ex.jp, { rate: speechRate })}
                          title="Nghe ví dụ"
                          className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
