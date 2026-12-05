"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  History,
  RotateCcw,
  Trash2,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { FORM_GUIDES, JlptLevel, VerbFormKey } from "@/data/conjugation";
import {
  ConjugationQuizHistoryEntry,
  formatDurationVi,
  formatHistoryTimestamp,
} from "@/lib/conjugationHistory";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface ConjugationHistoryPanelProps {
  entries: ConjugationQuizHistoryEntry[];
  shortLabels: Record<VerbFormKey, string>;
  onBackToSetup: () => void;
  onRetryWrongIds: (questionIds: string[]) => void;
  onDeleteEntry: (entryId: string) => void;
  onClearAll: () => void;
}

const JLPT_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2"];

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (lv === "N4") return "border-sky-200 bg-sky-100 text-sky-800";
  if (lv === "N3") return "border-violet-200 bg-violet-100 text-violet-800";
  return "border-rose-200 bg-rose-100 text-rose-800";
}

export function ConjugationHistoryPanel({
  entries,
  shortLabels,
  onBackToSetup,
  onRetryWrongIds,
  onDeleteEntry,
  onClearAll,
}: ConjugationHistoryPanelProps) {
  const { speechRate } = useApp();
  const [filterLevel, setFilterLevel] = useState<"ALL" | JlptLevel>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(entries[0]?.id ?? null);
  const [onlyWrongMap, setOnlyWrongMap] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredEntries = useMemo(() => {
    if (filterLevel === "ALL") return entries;
    return entries.filter((e) => e.levels.includes(filterLevel));
  }, [entries, filterLevel]);

  const stats = useMemo(() => {
    if (entries.length === 0) {
      return { sessions: 0, avgScore: 0, bestScore: 0, totalQuestions: 0 };
    }
    const totalQuestions = entries.reduce((sum, e) => sum + e.totalQuestions, 0);
    const totalPct = entries.reduce((sum, e) => sum + e.scorePct, 0);
    const bestScore = Math.max(...entries.map((e) => e.scorePct));
    return {
      sessions: entries.length,
      avgScore: Math.round(totalPct / entries.length),
      bestScore,
      totalQuestions,
    };
  }, [entries]);

  return (
    <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
            <History className="h-4 w-4" />
          </div>
          <div>
            <h2 className="sera-aurora-text text-sm font-black sm:text-base">
              Lịch sử làm bài chia động từ
            </h2>
            <p className="text-[11.5px] font-medium text-zinc-500">
              Lưu riêng theo tài khoản của bạn (tối đa 50 lần gần nhất) • Xem lại & ôn lại câu sai bất cứ lúc nào
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {entries.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                <span>Xóa toàn bộ?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-rose-600 px-2 py-0.5 text-white hover:bg-rose-700"
                >
                  Xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded bg-white px-2 py-0.5 text-zinc-700 hover:bg-zinc-100"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử
              </button>
            )
          )}

          <button
            type="button"
            onClick={onBackToSetup}
            className="btn-3d-sky px-3.5 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại chọn đề
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-200/80 bg-white/85 p-3">
          <p className="text-[11px] font-bold text-zinc-400">Số lần làm bài</p>
          <p className="mt-0.5 text-xl font-black text-zinc-950">{stats.sessions} lần</p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white/85 p-3">
          <p className="text-[11px] font-bold text-zinc-400">Điểm trung bình</p>
          <p className="mt-0.5 text-xl font-black text-sky-700">{stats.avgScore}%</p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white/85 p-3">
          <p className="text-[11px] font-bold text-zinc-400">Điểm cao nhất</p>
          <p className="mt-0.5 text-xl font-black text-emerald-700">{stats.bestScore}%</p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white/85 p-3">
          <p className="text-[11px] font-bold text-zinc-400">Tổng câu đã luyện</p>
          <p className="mt-0.5 text-xl font-black text-violet-700">{stats.totalQuestions} câu</p>
        </div>
      </div>

      {/* Level Filter Bar */}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold text-zinc-500">Lọc theo cấp độ:</span>
          <button
            type="button"
            onClick={() => setFilterLevel("ALL")}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
              filterLevel === "ALL"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            Tất cả ({entries.length})
          </button>
          {JLPT_LEVELS.map((lv) => {
            const cnt = entries.filter((e) => e.levels.includes(lv)).length;
            return (
              <button
                key={lv}
                type="button"
                onClick={() => setFilterLevel(lv)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  filterLevel === lv
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {lv} ({cnt})
              </button>
            );
          })}
        </div>
      )}

      {/* History List */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 py-12 text-center">
          <History className="mx-auto h-8 w-8 text-zinc-300" />
          <p className="mt-2 text-sm font-bold text-zinc-700">
            {entries.length === 0
              ? "Chưa có lịch sử làm bài nào."
              : `Chưa có bài luyện nào chứa cấp độ ${filterLevel}.`}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-400">
            Hoàn thành một bộ câu hỏi chia động từ, hệ thống sẽ tự động lưu kết quả chi tiết tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const isOpen = expandedId === entry.id;
            const wrongItems = entry.items.filter((i) => !i.isCorrect);
            const showOnlyWrong = Boolean(onlyWrongMap[entry.id]);
            const visibleItems = showOnlyWrong ? wrongItems : entry.items;

            const scoreBadgeClass =
              entry.scorePct >= 80
                ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                : entry.scorePct >= 50
                  ? "border-amber-200 bg-amber-100 text-amber-800"
                  : "border-rose-200 bg-rose-100 text-rose-800";

            return (
              <div
                key={entry.id}
                className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 shadow-sm"
              >
                {/* Summary Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : entry.id)}
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 text-left"
                  >
                    <span
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black ${scoreBadgeClass}`}
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      {entry.scorePct}% ({entry.correctCount}/{entry.totalQuestions})
                    </span>

                    <div className="flex flex-wrap items-center gap-1">
                      {entry.levels.map((lv) => (
                        <span
                          key={lv}
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(lv)}`}
                        >
                          {lv}
                        </span>
                      ))}
                      {entry.isRetryWrongMode && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Ôn câu sai
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-zinc-400" />
                        {formatHistoryTimestamp(entry.completedAt)} ({formatDurationVi(entry.durationSeconds)})
                      </span>
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <Flame className="h-3.5 w-3.5" /> Chuỗi max: {entry.maxStreak}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {wrongItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onRetryWrongIds(wrongItems.map((w) => w.id))}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3 w-3" /> Làm lại {wrongItems.length} câu sai
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      title="Xóa bản ghi này"
                      className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-400 hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : entry.id)}
                      className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:border-zinc-900"
                    >
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Forms strip */}
                <div className="flex flex-wrap items-center gap-1 border-t border-zinc-100 bg-zinc-50/60 px-4 py-2">
                  <span className="mr-1 text-[10.5px] font-bold text-zinc-400">Các thể:</span>
                  {entry.forms.map((fk) => (
                    <span
                      key={fk}
                      className="rounded bg-white px-2 py-0.5 text-[10.5px] font-bold text-zinc-700 ring-1 ring-zinc-200/80"
                    >
                      {shortLabels[fk]}
                    </span>
                  ))}
                </div>

                {/* Expanded Detail View */}
                {isOpen && (
                  <div className="space-y-4 border-t border-zinc-200/80 bg-zinc-50/40 p-4">
                    {/* Per-form breakdown */}
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {entry.formBreakdown.map((fb) => {
                        const pct = fb.total > 0 ? Math.round((fb.correct / fb.total) * 100) : 0;
                        return (
                          <div
                            key={fb.form}
                            className="rounded-xl border border-zinc-200/80 bg-white p-2.5"
                          >
                            <div className="flex items-center justify-between text-[11.5px] font-bold">
                              <span className="text-zinc-800">{FORM_GUIDES[fb.form].label}</span>
                              <span
                                className={
                                  pct >= 80
                                    ? "text-emerald-700"
                                    : pct >= 50
                                      ? "text-amber-700"
                                      : "text-rose-600"
                                }
                              >
                                {fb.correct}/{fb.total} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 80
                                    ? "bg-emerald-500"
                                    : pct >= 50
                                      ? "bg-amber-400"
                                      : "bg-rose-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Filter All vs Wrong Only */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black uppercase tracking-wide text-zinc-500">
                        Chi tiết từng câu ({visibleItems.length}/{entry.items.length})
                      </p>
                      {wrongItems.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOnlyWrongMap((prev) => ({ ...prev, [entry.id]: false }))
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                              !showOnlyWrong
                                ? "border-zinc-900 bg-zinc-900 text-white"
                                : "border-zinc-200 bg-white text-zinc-600"
                            }`}
                          >
                            Tất cả ({entry.items.length})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOnlyWrongMap((prev) => ({ ...prev, [entry.id]: true }))
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                              showOnlyWrong
                                ? "border-rose-600 bg-rose-600 text-white"
                                : "border-zinc-200 bg-white text-rose-600"
                            }`}
                          >
                            Chỉ câu sai ({wrongItems.length})
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Questions Grid */}
                    <div className="grid gap-2.5 md:grid-cols-2">
                      {visibleItems.map((item, idx) => (
                        <div
                          key={`${entry.id}-${item.id}-${idx}`}
                          className={`space-y-1.5 rounded-xl border p-3 ${
                            item.isCorrect
                              ? "border-emerald-200 bg-emerald-50/50"
                              : "border-rose-200 bg-rose-50/55"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1">
                              {item.isCorrect ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(item.level)}`}
                              >
                                {item.level}
                              </span>
                              <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {shortLabels[item.form]}
                              </span>
                              <span className="font-jp rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                                {item.pattern}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => speakJapanese(item.fullHira, { rate: speechRate })}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                              title="Nghe phát âm"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="font-jp text-sm font-black text-zinc-900">
                            {item.beforeJp}
                            <span className="mx-0.5 rounded bg-emerald-100 px-1 text-emerald-800">
                              {item.answerJp}
                            </span>
                            {item.afterJp}
                          </p>
                          <p className="text-xs font-semibold text-zinc-700">
                            {item.translationVi}
                          </p>
                          {!item.isCorrect && (
                            <p className="text-[11px] font-bold text-rose-700">
                              Bạn chọn:{" "}
                              <span className="font-jp line-through">
                                {item.selectedJp ?? "(Chưa chọn)"}
                              </span>{" "}
                              → Đúng:{" "}
                              <span className="font-jp text-emerald-700">
                                {item.answerJp} ({item.answerHira})
                              </span>
                            </p>
                          )}
                          <p className="text-[11px] leading-relaxed text-zinc-600">
                            {item.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
