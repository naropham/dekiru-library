"use client";

import React from "react";
import { CheckCircle2, ShieldAlert, Volume2, XCircle } from "lucide-react";
import type { KanjiItem } from "@/types/dekiru";
import type { StructuredExplanation } from "@/lib/quizExplanation";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface QuizExplanationCardProps {
  isCorrect: boolean;
  xpEarned: number;
  isTricky?: boolean;
  trapNote?: string;
  detail?: StructuredExplanation;
  fallbackExplanation: string;
  pickedIndex: number;
  lessonKanji?: KanjiItem[];
  actionButton: React.ReactNode;
}

/**
 * Thẻ giải thích chuẩn sư phạm sau mỗi câu hỏi trắc nghiệm:
 * 1. Câu tiếng Nhật hoàn chỉnh + Cách đọc + Dịch nghĩa tiếng Việt
 * 2. Lý do chọn đáp án đúng
 * 3. Đối chiếu chi tiết cả 4 phương án (1–4): vì sao đúng & vì sao loại 3 phương án còn lại
 */
export function QuizExplanationCard({
  isCorrect,
  xpEarned,
  isTricky,
  trapNote,
  detail,
  fallbackExplanation,
  pickedIndex,
  lessonKanji,
  actionButton,
}: QuizExplanationCardProps) {
  const { speechRate } = useApp();

  return (
    <div
      className={`space-y-3 rounded-2xl border p-4 text-xs ${
        isCorrect
          ? "border-emerald-200 bg-emerald-50/75 text-emerald-950"
          : "border-rose-200 bg-rose-50/75 text-rose-950"
      }`}
    >
      {/* Top Status + Action Button */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p
            className={`flex flex-wrap items-center gap-1.5 text-sm font-black ${
              isCorrect ? "text-emerald-800" : "text-rose-800"
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> Chính xác! +{xpEarned}{" "}
                XP
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 shrink-0 text-rose-600" /> Chưa chính xác (Đã lưu vào
                Sổ lỗi sai)
              </>
            )}
            {isTricky && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-black text-amber-900">
                <ShieldAlert className="h-3 w-3 text-amber-600" /> Bẫy JLPT
              </span>
            )}
          </p>
          {trapNote && (
            <p className="text-[11.5px] font-bold text-amber-900">⚡ Điểm bẫy: {trapNote}</p>
          )}
        </div>
        <div className="shrink-0">{actionButton}</div>
      </div>

      {/* Section 1: Full Japanese Sentence + Reading + Meaning */}
      {detail && (detail.fullSentenceJp || detail.readingGuide || detail.sentenceMeaningVi) && (
        <div className="rounded-xl border border-zinc-200/80 bg-white/95 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              {detail.fullSentenceJp && (
                <p className="font-jp text-sm font-black leading-relaxed text-zinc-950">
                  <KanjiTextWithHover text={detail.fullSentenceJp} lessonKanji={lessonKanji} />
                </p>
              )}
              {detail.readingGuide && (
                <p className="font-jp text-[11.5px] font-bold text-sky-700">
                  Cách đọc: {detail.readingGuide}
                </p>
              )}
              {detail.sentenceMeaningVi && (
                <p className="text-[11.5px] font-semibold text-zinc-700">
                  Nghĩa câu: {detail.sentenceMeaningVi}
                </p>
              )}
            </div>
            {detail.fullSentenceJp && (
              <button
                type="button"
                onClick={() => speakJapanese(detail.fullSentenceJp!, { rate: speechRate })}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-sky-700 hover:border-sky-400 hover:bg-sky-50"
                title="Nghe câu hoàn chỉnh"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Section 2: Core Reason */}
      <div className="rounded-xl border border-zinc-200/70 bg-white/80 px-3 py-2.5">
        <p className="text-[10.5px] font-black uppercase tracking-wide text-zinc-500">
          Lý do chọn đáp án đúng
        </p>
        <p className="font-jp mt-0.5 text-xs font-semibold leading-relaxed text-zinc-800">
          <KanjiTextWithHover
            text={detail?.coreReason ?? fallbackExplanation}
            lessonKanji={lessonKanji}
          />
        </p>
      </div>

      {/* Section 3: Detailed 4-Option Breakdown (Why Right / Why Eliminated) */}
      {detail && detail.optionAnalyses.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10.5px] font-black uppercase tracking-wide text-zinc-500">
            Phân tích từng đáp án (1–{detail.optionAnalyses.length})
          </p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {detail.optionAnalyses.map((item, idx) => {
              const isUserWrongPick = !item.isCorrect && idx === pickedIndex;
              return (
                <div
                  key={`${idx}-${item.option}`}
                  className={`rounded-xl border px-2.5 py-2 ${
                    item.isCorrect
                      ? "border-emerald-300 bg-emerald-50/90"
                      : isUserWrongPick
                        ? "border-rose-300 bg-rose-50/90"
                        : "border-zinc-200/80 bg-white/90"
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-black ${
                        item.isCorrect
                          ? "bg-emerald-600 text-white"
                          : isUserWrongPick
                            ? "bg-rose-500 text-white"
                            : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-jp font-black leading-snug text-zinc-950">
                        <span className={item.isCorrect ? "text-emerald-800" : "text-zinc-800"}>
                          {item.isCorrect ? "✓ " : "✕ "}
                        </span>
                        <KanjiTextWithHover text={item.option} lessonKanji={lessonKanji} />
                        {item.reading && item.reading !== item.option && (
                          <span className="ml-1 font-semibold text-sky-700">({item.reading})</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium leading-snug text-zinc-600">
                        <KanjiTextWithHover text={item.reason} lessonKanji={lessonKanji} />
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
