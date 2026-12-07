"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  ShieldAlert,
  Trash2,
  Trophy,
  XCircle,
} from "lucide-react";
import type { KanjiItem } from "@/types/dekiru";
import type { LessonQuizAttemptRecord } from "@/lib/lessonQuizHistory";
import { formatDurationVi, formatHistoryTimestamp } from "@/lib/conjugationHistory";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";

interface LessonQuizHistoryPanelProps {
  title: string;
  history: LessonQuizAttemptRecord[];
  lessonKanji?: KanjiItem[];
  onDeleteAttempt: (id: string) => void;
  onClearAll: () => void;
}

export function LessonQuizHistoryPanel({
  title,
  history,
  lessonKanji,
  onDeleteAttempt,
  onClearAll,
}: LessonQuizHistoryPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-8 text-center">
        <History className="mx-auto h-8 w-8 text-zinc-400" />
        <p className="mt-2 text-sm font-black text-zinc-700">Chưa có lịch sử làm bài ({title})</p>
        <p className="mt-1 text-xs font-medium text-zinc-500">
          Mỗi lần bạn hoàn thành một gói câu hỏi, điểm số, tỷ lệ vượt câu Bẫy JLPT và danh sách câu
          sai sẽ tự động được lưu tại đây.
        </p>
      </div>
    );
  }

  const bestScore = Math.max(...history.map((h) => h.scorePct));
  const avgScore = Math.round(
    history.reduce((sum, h) => sum + h.scorePct, 0) / Math.max(1, history.length)
  );
  const totalTricky = history.reduce((sum, h) => sum + h.trickyTotal, 0);
  const rightTricky = history.reduce((sum, h) => sum + h.trickyCorrect, 0);
  const trickyPct = totalTricky > 0 ? Math.round((rightTricky / totalTricky) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Top Stats Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase text-zinc-400">Số lần làm</p>
            <p className="text-base font-black text-zinc-900">{history.length}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-700">Cao nhất</p>
            <p className="text-base font-black text-emerald-900">{bestScore}%</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-center">
            <p className="text-[10px] font-bold uppercase text-sky-700">Trung bình</p>
            <p className="text-base font-black text-sky-900">{avgScore}%</p>
          </div>
          {totalTricky > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-center">
              <p className="text-[10px] font-bold uppercase text-amber-800">Vượt Bẫy JLPT</p>
              <p className="text-base font-black text-amber-950">
                {trickyPct}%{" "}
                <span className="text-[11px] font-bold text-amber-700">
                  ({rightTricky}/{totalTricky})
                </span>
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:border-rose-400 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử bài này
        </button>
      </div>

      {/* Attempt Cards */}
      <div className="space-y-2.5">
        {history.map((rec) => {
          const isOpen = expandedId === rec.id;
          const passed = rec.scorePct >= 70;
          return (
            <div
              key={rec.id}
              className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-black ${
                      passed
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-rose-100 text-rose-900"
                    }`}
                  >
                    <span>{rec.scorePct}%</span>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-black text-zinc-950">
                        Đúng {rec.correctCount}/{rec.totalQuestions} câu
                      </span>
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10.5px] font-bold text-zinc-700">
                        {rec.modeLabel}
                      </span>
                      {rec.trickyTotal > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-black text-amber-900">
                          <ShieldAlert className="h-3 w-3" /> Bẫy: {rec.trickyCorrect}/
                          {rec.trickyTotal}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-zinc-500">
                      <span>{formatHistoryTimestamp(rec.completedAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatDurationVi(rec.durationSeconds)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {rec.wrongItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : rec.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900"
                    >
                      <XCircle className="h-3.5 w-3.5 text-rose-500" />
                      Xem {rec.wrongItems.length} câu sai
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  {rec.wrongItems.length === 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      <Trophy className="h-3.5 w-3.5" /> Tuyệt đối!
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteAttempt(rec.id)}
                    title="Xóa bản ghi này"
                    className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-400 hover:border-rose-300 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isOpen && rec.wrongItems.length > 0 && (
                <div className="space-y-2 border-t border-zinc-100 bg-rose-50/40 p-3.5">
                  {rec.wrongItems.map((w, idx) => (
                    <div
                      key={`${rec.id}-w-${idx}`}
                      className="rounded-xl border border-rose-200/70 bg-white p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-zinc-400">#{idx + 1}</span>
                        {w.badge && (
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700">
                            {w.badge}
                          </span>
                        )}
                        {w.isTricky && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                            ⚡ Bẫy JLPT
                          </span>
                        )}
                      </div>
                      <p className="font-jp mt-1 font-bold text-zinc-900">
                        <KanjiTextWithHover text={w.prompt} lessonKanji={lessonKanji} />
                      </p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                        <span className="font-jp font-semibold text-rose-700 line-through">
                          Bạn chọn: <KanjiTextWithHover text={w.userAnswer} lessonKanji={lessonKanji} />
                        </span>
                        <span className="font-jp font-bold text-emerald-700">
                          Đúng: <KanjiTextWithHover text={w.correctAnswer} lessonKanji={lessonKanji} />
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-zinc-600">
                        <KanjiTextWithHover text={w.explanation} lessonKanji={lessonKanji} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
