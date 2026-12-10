"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import confetti from "canvas-confetti";
import { ClipboardCheck, FileDown } from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import { playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { SeraTabs } from "@/components/ui/SeraTabs";

const SubTabLoader = () => (
  <div className="card-3d flex items-center justify-center py-12 text-xs font-semibold text-stone-500">
    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#1C1917]" />
    Đang tải trình xuất đề PDF...
  </div>
);

const PdfExamStudio = dynamic(
  () => import("@/components/pdf/PdfExamStudio").then((m) => m.PdfExamStudio),
  { ssr: false, loading: SubTabLoader }
);

interface LessonTestSectionProps {
  lesson: LessonData;
  bookSlug: BookSlug;
}

export function LessonTestSection({ lesson, bookSlug }: LessonTestSectionProps) {
  const { recordTestScore, addMistake } = useApp();
  const [testMode, setTestMode] = useState<"mcq" | "pdf">("mcq");
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  const handleSubmitMcq = () => {
    if (!lesson.practice.length) return;
    let correct = 0;
    lesson.practice.forEach((q) => {
      if (mcqAnswers[q.id] === q.correctIndex) {
        correct += 1;
      } else {
        addMistake({
          bookSlug,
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
    recordTestScore(bookSlug, lesson.lessonNumber, scorePct);
    playSfx(scorePct >= 70 ? "celebrate" : "wrong");
    if (scorePct >= 70) {
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
    }
  };

  return (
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
        <div className="card-3d space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] pb-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Bài Kiểm Tra Trắc Nghiệm — Bài {lesson.lessonNumber}
              </h2>
              <p className="text-xs text-stone-500">
                Chọn đáp án cho tất cả các câu rồi nhấn Nộp bài để chấm điểm và nhận sao.
              </p>
            </div>
            {mcqSubmitted && (
              <span className="rounded-lg border border-[#CFE3D7] bg-[#F4FAF6] px-3.5 py-1.5 text-sm font-bold text-[#23533C]">
                Điểm:{" "}
                {Math.round(
                  (lesson.practice.filter((q) => mcqAnswers[q.id] === q.correctIndex).length /
                    Math.max(1, lesson.practice.length)) *
                    100
                )}
                %
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            {lesson.practice.map((q, qIdx) => (
              <div
                key={q.id}
                className="space-y-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-4"
              >
                <p className="font-jp text-sm font-bold text-stone-900 sm:text-base">
                  <span className="mr-1.5 font-mono text-xs text-[#B83B3E]">
                    {String(qIdx + 1).padStart(2, "0")}
                  </span>
                  {q.prompt}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const picked = mcqAnswers[q.id] === oIdx;
                    let cls = picked
                      ? "border-[#1C1917] bg-[#1C1917] text-white"
                      : "border-[#E5DFD3] bg-white text-stone-800 hover:border-stone-500";
                    if (mcqSubmitted) {
                      if (oIdx === q.correctIndex) {
                        cls = "border-[#2F6B4F] bg-[#F4FAF6] text-[#1D4632]";
                      } else if (picked) {
                        cls = "border-[#B83B3E] bg-[#FDF5F5] text-[#8E2629]";
                      } else {
                        cls = "border-[#EFEAE0] bg-white/60 text-stone-400 opacity-75";
                      }
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={mcqSubmitted}
                        onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className={`rounded-lg border px-3.5 py-2.5 text-left font-jp text-sm font-semibold transition-colors ${cls}`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {mcqSubmitted && (
                  <p className="rounded-lg border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-stone-600">
                    <strong className="font-semibold text-stone-800">Giải thích:</strong>{" "}
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            {!mcqSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitMcq}
                className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
              >
                Nộp bài &amp; Chấm điểm
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMcqAnswers({});
                  setMcqSubmitted(false);
                }}
                className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
              >
                Làm lại bài kiểm tra
              </button>
            )}
          </div>
        </div>
      ) : (
        <PdfExamStudio
          defaultBookSlug={bookSlug}
          defaultLessonNumbers={[lesson.lessonNumber]}
          compact
        />
      )}
    </div>
  );
}
