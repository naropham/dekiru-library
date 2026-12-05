"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import type { N3ReadingType } from "@/data/jlpt/types";
import { N3_READING_PASSAGES, N3_READING_TIPS } from "@/data/jlpt/n3ReadingData";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface N3ReadingModuleProps {
  showKana: boolean;
}

export function N3ReadingModule({ showKana }: N3ReadingModuleProps) {
  const { addXp, speechRate } = useApp();

  const [tab, setTab] = useState<"tips" | "practice">("tips");
  const [typeFilter, setTypeFilter] = useState<"all" | N3ReadingType>("all");
  const [selectedPassageId, setSelectedPassageId] = useState<string>(N3_READING_PASSAGES[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showTranslation, setShowTranslation] = useState<Record<string, boolean>>({});

  const filteredPassages = useMemo(() => {
    if (typeFilter === "all") return N3_READING_PASSAGES;
    return N3_READING_PASSAGES.filter((p) => p.type === typeFilter);
  }, [typeFilter]);

  const activePassage = useMemo(
    () =>
      filteredPassages.find((p) => p.id === selectedPassageId) ??
      filteredPassages[0] ??
      N3_READING_PASSAGES[0],
    [filteredPassages, selectedPassageId]
  );

  const handleSelectFilter = (nextType: "all" | N3ReadingType) => {
    setTypeFilter(nextType);
    const list =
      nextType === "all"
        ? N3_READING_PASSAGES
        : N3_READING_PASSAGES.filter((p) => p.type === nextType);
    if (list[0]) setSelectedPassageId(list[0].id);
  };

  const passageAnsweredAll = activePassage.questions.every(
    (q) => answers[q.id] !== undefined
  );
  const passageCorrectCount = activePassage.questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <span className="sera-aurora-text font-mono text-xs font-extrabold">03</span>
          <h2 className="sera-aurora-text text-sm font-black sm:text-base">
            Đọc hiểu N3 (読解) — Chiến thuật & 7 Bài Chuẩn Đề JLPT
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100/80 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab("tips")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "tips"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            6 Chiến thuật ăn điểm
          </button>
          <button
            type="button"
            onClick={() => setTab("practice")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "practice"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Luyện 7 bài chuẩn JLPT (14 câu)
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 6 CHIẾN THUẬT VÀNG ĐỌC HIỂU N3                             */}
      {/* ================================================================= */}
      {tab === "tips" && (
        <div className="space-y-4">
          <div className="grid gap-3.5 md:grid-cols-2">
            {N3_READING_TIPS.map((tip) => (
              <div key={tip.id} className="card-3d space-y-2.5 rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2 py-0.5 font-mono text-xs font-black text-amber-300">
                    {tip.step}
                  </span>
                  <h3 className="text-sm font-black text-zinc-950">{tip.title}</h3>
                </div>
                <p className="text-xs leading-relaxed text-zinc-700">{tip.summary}</p>
                {tip.keywords && (
                  <div className="flex flex-wrap gap-1.5">
                    {tip.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="font-jp rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-900 ring-1 ring-sky-200"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
                <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11.5px] font-semibold text-amber-950">
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-amber-700" />
                  {tip.trapWarning}
                </p>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setTab("practice")}
              className="btn-3d-meadow px-6 py-2.5 text-xs font-black sm:text-sm"
            >
              <Sparkles className="h-4 w-4" /> Áp dụng ngay vào 7 bài Đọc hiểu chuẩn JLPT N3
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: LUYỆN 7 BÀI ĐỌC HIỂU 4 DẠNG JLPT N3                        */}
      {/* ================================================================= */}
      {tab === "practice" && activePassage && (
        <div className="space-y-4">
          {/* Type filter + Passage selector */}
          <div className="card-3d space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Tất cả 4 dạng (7 bài)" },
                  { id: "short", label: "Đoạn ngắn 短文 (2)" },
                  { id: "medium", label: "Đoạn trung 中文 (2)" },
                  { id: "long", label: "Đoạn dài 長文 (1)" },
                  { id: "info", label: "Tìm thông tin 情報検索 (2)" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectFilter(t.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    typeFilter === t.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {filteredPassages.map((p, idx) => {
                const active = p.id === activePassage.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPassageId(p.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? "border-sky-600 bg-sky-600 text-white"
                        : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-900"
                    }`}
                  >
                    Bài {idx + 1}: {p.typeLabel} — {p.titleVi}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reading Paper + Questions */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left: Passage */}
            <div className="card-3d space-y-4 rounded-2xl p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
                <div>
                  <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10.5px] font-black text-sky-900">
                    {activePassage.mondaiLabel}
                  </span>
                  <h3 className="font-jp mt-1 text-base font-black text-zinc-950">
                    {activePassage.titleJp}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(activePassage.paragraphsHira.join(" "), { rate: speechRate })
                    }
                    className="btn-3d-sky px-2.5 py-1 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe bài
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setShowTranslation((prev) => ({
                        ...prev,
                        [activePassage.id]: !prev[activePassage.id],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
                  >
                    {showTranslation[activePassage.id] ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    {showTranslation[activePassage.id] ? "Ẩn dịch" : "Xem bản dịch"}
                  </button>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-4">
                {activePassage.paragraphs.map((para, idx) => (
                  <div key={idx} className="space-y-1">
                    <p className="font-jp text-[15px] font-bold leading-loose text-zinc-900">
                      {para}
                    </p>
                    {showKana && activePassage.paragraphsHira[idx] && (
                      <p className="font-jp text-xs leading-relaxed text-sky-800">
                        {activePassage.paragraphsHira[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Information Retrieval Table if present */}
              {activePassage.infoTable && (
                <div className="space-y-2.5">
                  <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                    <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-900 text-white">
                          {activePassage.infoTable.headers.map((h) => (
                            <th key={h} className="px-3 py-2 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {activePassage.infoTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-zinc-50">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`font-jp px-3 py-2.5 ${
                                  cIdx === 0 ? "font-black text-zinc-950" : "font-medium text-zinc-700"
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {activePassage.infoTable.notes && (
                    <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs font-semibold text-amber-950">
                      {activePassage.infoTable.notes.map((n, i) => (
                        <p key={i} className="font-jp leading-relaxed">
                          {n}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {showTranslation[activePassage.id] && (
                <div className="whitespace-pre-line rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-sky-950">
                  <p className="mb-1 font-black">Bản dịch tiếng Việt:</p>
                  {activePassage.translationVi}
                </div>
              )}
            </div>

            {/* Right: Questions */}
            <div className="space-y-3 lg:col-span-5">
              {passageAnsweredAll && (
                <div className="card-3d flex items-center justify-between gap-2 rounded-2xl border-emerald-200 bg-emerald-50/75 p-3.5 text-xs">
                  <span className="font-black text-emerald-950">
                    Kết quả bài này: {passageCorrectCount} / {activePassage.questions.length} câu đúng
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        for (const q of activePassage.questions) delete copy[q.id];
                        return copy;
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <RotateCcw className="h-3 w-3" /> Làm lại
                  </button>
                </div>
              )}

              {activePassage.questions.map((q, qIdx) => {
                const selected = answers[q.id];
                const answered = selected !== undefined;
                return (
                  <div key={q.id} className="card-3d space-y-3 rounded-2xl p-4">
                    <div>
                      <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10.5px] font-black text-white">
                        Câu hỏi {qIdx + 1}
                      </span>
                      <p className="font-jp mt-1.5 text-sm font-black leading-relaxed text-zinc-950">
                        {q.questionJp}
                      </p>
                      {showTranslation[activePassage.id] && (
                        <p className="mt-0.5 text-[11.5px] font-medium text-zinc-500">
                          {q.questionVi}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isRight = optIdx === q.correctIndex;
                        const isSel = selected === optIdx;
                        let cls =
                          "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-900 cursor-pointer";
                        if (answered) {
                          if (isRight)
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-300";
                          else if (isSel)
                            cls = "border-rose-500 bg-rose-50 text-rose-950 ring-1 ring-rose-300";
                          else cls = "border-zinc-200 bg-white/60 text-zinc-400";
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                              if (isRight) {
                                playSfx("correct");
                                addXp(20);
                              } else {
                                playSfx("wrong");
                              }
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition-all ${cls}`}
                          >
                            <span className="font-jp leading-relaxed">
                              {optIdx + 1}. {opt}
                            </span>
                            {answered && isRight && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                            {answered && isSel && !isRight && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[11.5px]">
                        <p className="font-bold text-zinc-900">
                          📌 Câu chứng cứ trong bài:{" "}
                          <span className="font-jp rounded bg-amber-100 px-1 text-amber-950">
                            {q.evidenceJp}
                          </span>
                        </p>
                        <p className="leading-relaxed text-zinc-600">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
