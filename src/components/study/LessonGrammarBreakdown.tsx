"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Plus, Minus, Volume2 } from "lucide-react";
import { GrammarPoint } from "@/types/dekiru";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface LessonGrammarBreakdownProps {
  grammar: GrammarPoint[];
  title?: string;
  subtitle?: string;
  defaultExpanded?: boolean;
}

/**
 * Minimalist Sera UI Accordion-Last breakdown of grammar patterns used in a
 * reading passage (Dokkai) or listening dialogue (Choukai).
 */
export function LessonGrammarBreakdown({
  grammar,
  title = "Giải thích cấu trúc ngữ pháp sử dụng trong bài",
  subtitle = "Nắm chắc các mẫu câu xuất hiện trong bài đọc / bài nghe kèm ví dụ phát âm",
  defaultExpanded = false,
}: LessonGrammarBreakdownProps) {
  const { speechRate } = useApp();
  const [sectionVisible, setSectionVisible] = useState(defaultExpanded);
  const [openIds, setOpenIds] = useState<string[]>(() =>
    grammar.length > 0 ? [grammar[0].id] : []
  );

  if (!grammar.length) return null;

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allOpen = grammar.every((g) => openIds.includes(g.id));

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/90 shadow-sm">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-zinc-50/80 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setSectionVisible((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <BookOpen className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-bold tracking-tight text-zinc-950 sm:text-sm">
                {title}
              </h3>
              <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-700">
                {grammar.length} mẫu
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] font-medium text-zinc-500">
              {subtitle}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {sectionVisible && (
            <button
              type="button"
              onClick={() =>
                setOpenIds(allOpen ? [] : grammar.map((g) => g.id))
              }
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-zinc-400 hover:text-zinc-900"
            >
              {allOpen ? "Thu gọn" : "Mở tất cả"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSectionVisible((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-950"
          >
            {sectionVisible ? (
              <>
                <Minus className="h-3 w-3" /> Ẩn ngữ pháp
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" /> Xem ngữ pháp
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Accordion-Last Rows */}
      <AnimatePresence initial={false}>
        {sectionVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="overflow-hidden border-t border-zinc-200/80"
          >
            <div className="divide-y divide-zinc-200/80">
              {grammar.map((g, idx) => {
                const isOpen = openIds.includes(g.id);
                return (
                  <div
                    key={g.id}
                    className={`transition-colors ${
                      isOpen ? "bg-white" : "hover:bg-zinc-50/70"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleItem(g.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="sera-aurora-text font-mono text-[11px] font-extrabold">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="sera-aurora-text font-jp text-xs font-extrabold sm:text-sm">
                          {g.pattern}
                        </span>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {g.meaning}
                        </span>
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isOpen
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-zinc-50 text-zinc-500"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-2.5 border-t border-zinc-100 bg-zinc-50/50 px-4 pb-4 pt-3 sm:px-5 sm:pl-12">
                            <div className="rounded-lg border border-zinc-200/80 bg-white px-3 py-2">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">
                                Cấu trúc
                              </span>
                              <p className="font-jp mt-0.5 text-xs font-bold text-zinc-900 sm:text-[13px]">
                                {g.formation}
                              </p>
                            </div>

                            <p className="text-xs font-medium leading-relaxed text-zinc-700 sm:text-[13px]">
                              {g.explanation}
                            </p>

                            {g.note && (
                              <p className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900">
                                💡 {g.note}
                              </p>
                            )}

                            {g.examples.length > 0 && (
                              <div className="space-y-1.5">
                                {g.examples.slice(0, 2).map((ex, eIdx) => (
                                  <div
                                    key={eIdx}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-white px-3 py-2"
                                  >
                                    <div className="min-w-0 text-xs">
                                      <p className="font-jp font-bold text-zinc-900">{ex.jp}</p>
                                      {ex.kana && (
                                        <p className="font-jp text-[11px] text-sky-700">
                                          {ex.kana}
                                        </p>
                                      )}
                                      <p className="mt-0.5 font-medium text-emerald-700">
                                        {ex.vi}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        speakJapanese(ex.jp, { rate: speechRate })
                                      }
                                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-sky-700 hover:bg-sky-50"
                                      title="Nghe ví dụ"
                                    >
                                      <Volume2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
