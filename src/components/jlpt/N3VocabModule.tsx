"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Layers,
  ListChecks,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import {
  N3_SYNONYM_EXTRA_QUIZ,
  N3_VOCAB_ENTRIES,
  N3_VOCAB_GROUPS,
  type N3VocabEntry,
  type N3VocabGroupId,
} from "@/data/jlpt/n3VocabData";
import {
  N3_SYNONYM_DETAILS,
  type N3SynonymDetail,
} from "@/data/jlpt/n3VocabSynonymDetails";
import {
  N3_VOCAB_MONDAI3_CONTEXT,
  N3_VOCAB_MONDAI4_SYNONYM,
  N3_VOCAB_MONDAI5_USAGE,
} from "@/data/jlpt/n3FullExamVocab";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

type VocabTab = "table" | "quizlet" | "quiz";
type GroupFilter = "all" | "user" | N3VocabGroupId;
type QuizKindFilter = "synonym" | "context" | "usage" | "all";

interface UnifiedVocabQuizItem {
  id: string;
  kind: "synonym" | "context" | "usage";
  badge: string;
  before?: string;
  highlight?: string;
  highlightMode?: "underline" | "blank";
  after?: string;
  usageWord?: { word: string; reading: string };
  options: string[];
  correctIndex: number;
  translationVi?: string;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hydrateShuffledOptions(
  options: string[],
  correctIndex: number
): { options: string[]; correctIndex: number } {
  const indexed = options.map((opt, idx) => ({ opt, isRight: idx === correctIndex }));
  const mixed = shuffle(indexed);
  return {
    options: mixed.map((m) => m.opt),
    correctIndex: mixed.findIndex((m) => m.isRight),
  };
}

function buildVocabQuizPool(kind: QuizKindFilter): UnifiedVocabQuizItem[] {
  const items: UnifiedVocabQuizItem[] = [];

  if (kind === "synonym" || kind === "all") {
    for (const q of [...N3_SYNONYM_EXTRA_QUIZ, ...N3_VOCAB_MONDAI4_SYNONYM]) {
      const sh = hydrateShuffledOptions([...q.options], q.correctIndex);
      items.push({
        id: q.id,
        kind: "synonym",
        badge: "問題4 • Tìm từ đồng nghĩa",
        before: q.before,
        highlight: q.target,
        highlightMode: "underline",
        after: q.after,
        options: sh.options,
        correctIndex: sh.correctIndex,
        translationVi: q.translationVi,
        explanation: q.explanation,
      });
    }
  }

  if (kind === "context" || kind === "all") {
    for (const q of N3_VOCAB_MONDAI3_CONTEXT) {
      const sh = hydrateShuffledOptions([...q.options], q.correctIndex);
      items.push({
        id: q.id,
        kind: "context",
        badge: "問題3 • Điền từ ngữ cảnh",
        before: q.before,
        highlight: "（　）",
        highlightMode: "blank",
        after: q.after,
        options: sh.options,
        correctIndex: sh.correctIndex,
        translationVi: q.translationVi,
        explanation: q.explanation,
      });
    }
  }

  if (kind === "usage" || kind === "all") {
    for (const q of N3_VOCAB_MONDAI5_USAGE) {
      const sh = hydrateShuffledOptions([...q.options], q.correctIndex);
      items.push({
        id: q.id,
        kind: "usage",
        badge: "問題5 • Cách dùng từ trong câu",
        usageWord: { word: q.word, reading: q.reading },
        options: sh.options,
        correctIndex: sh.correctIndex,
        explanation: q.explanation,
      });
    }
  }

  return shuffle(items);
}

export function N3VocabModule() {
  const { addXp, speechRate } = useApp();

  const [tab, setTab] = useState<VocabTab>("table");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
  const [search, setSearch] = useState("");
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [hoveredSynonym, setHoveredSynonym] = useState<{
    entry: N3VocabEntry;
    detail: N3SynonymDetail;
    x: number;
    y: number;
    placeAbove: boolean;
  } | null>(null);

  // Quizlet state
  const [deck, setDeck] = useState<N3VocabEntry[]>(N3_VOCAB_ENTRIES);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [autoSpeak, setAutoSpeak] = useState(true);

  // JLPT Quiz state
  const [quizKind, setQuizKind] = useState<QuizKindFilter>("synonym");
  const [quizItems, setQuizItems] = useState<UnifiedVocabQuizItem[]>(() =>
    buildVocabQuizPool("synonym")
  );
  const [qIdx, setQIdx] = useState(0);
  const [qAnswers, setQAnswers] = useState<Record<number, number>>({});
  const [quizDone, setQuizDone] = useState(false);

  const userHighlightCount = useMemo(
    () => N3_VOCAB_ENTRIES.filter((e) => e.isUserHighlight).length,
    []
  );

  const groupFilteredEntries = useMemo(() => {
    return N3_VOCAB_ENTRIES.filter((entry) => {
      if (groupFilter === "user") return Boolean(entry.isUserHighlight);
      if (groupFilter !== "all" && entry.group !== groupFilter) return false;
      return true;
    });
  }, [groupFilter]);

  const normSearch = search.trim().toLowerCase();

  const visibleTableEntries = useMemo(() => {
    if (!normSearch) return groupFilteredEntries;
    return groupFilteredEntries.filter((e) => {
      const synReading = N3_SYNONYM_DETAILS[e.id]?.reading ?? "";
      return (
        e.word.includes(normSearch) ||
        e.reading.includes(normSearch) ||
        (e.synonymJp?.includes(normSearch) ?? false) ||
        synReading.includes(normSearch) ||
        e.meaningVi.toLowerCase().includes(normSearch) ||
        e.exampleJp.includes(normSearch)
      );
    });
  }, [groupFilteredEntries, normSearch]);

  // Dismiss floating synonym breakdown popover on scroll or view change
  useEffect(() => {
    if (!hoveredSynonym) return;
    const onScroll = () => setHoveredSynonym(null);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hoveredSynonym]);

  useEffect(() => {
    setHoveredSynonym(null);
  }, [tab, groupFilter, search]);

  const openSynonymPopover = (
    entry: N3VocabEntry,
    detail: N3SynonymDetail,
    targetEl: HTMLElement
  ) => {
    const rect = targetEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceBelow < 270 && rect.top > 270;
    const clampedX = Math.min(Math.max(rect.left, 16), Math.max(16, window.innerWidth - 384));
    setHoveredSynonym({
      entry,
      detail,
      x: clampedX,
      y: placeAbove ? rect.top - 10 : rect.bottom + 10,
      placeAbove,
    });
  };

  // Sync Quizlet deck when group filter changes
  useEffect(() => {
    setDeck(groupFilteredEntries);
    setCardIdx(0);
    setFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
  }, [groupFilteredEntries]);

  const currentCard = deck[cardIdx];
  const quizletFinished = deck.length > 0 && cardIdx >= deck.length;

  const handleFlipCard = useCallback(() => {
    if (!currentCard) return;
    setFlipped((prev) => {
      const next = !prev;
      if (next && autoSpeak) {
        speakJapanese(currentCard.reading, { rate: speechRate });
      }
      return next;
    });
  }, [autoSpeak, currentCard, speechRate]);

  const handleGradeCard = useCallback(
    (knewIt: boolean) => {
      if (!currentCard) return;
      if (knewIt) {
        playSfx("correct");
        setKnownIds((prev) => (prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]));
        addXp(5);
      } else {
        playSfx("wrong");
        setReviewIds((prev) => (prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]));
      }
      setFlipped(false);
      setCardIdx((i) => i + 1);
    },
    [addXp, currentCard]
  );

  useEffect(() => {
    if (tab !== "quizlet" || quizletFinished || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.code === "Space") {
        e.preventDefault();
        handleFlipCard();
      } else if (e.key === "1" || e.key === "ArrowLeft") {
        e.preventDefault();
        handleGradeCard(false);
      } else if (e.key === "2" || e.key === "ArrowRight") {
        e.preventDefault();
        handleGradeCard(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tab, quizletFinished, currentCard, handleFlipCard, handleGradeCard]);

  const startVocabQuiz = (kind: QuizKindFilter) => {
    setQuizKind(kind);
    setQuizItems(buildVocabQuizPool(kind));
    setQIdx(0);
    setQAnswers({});
    setQuizDone(false);
  };

  const currentQ = quizItems[qIdx];
  const currentQSel = qAnswers[qIdx];
  const quizCorrectCount = Object.entries(qAnswers).filter(
    ([idx, sel]) => quizItems[Number(idx)]?.correctIndex === sel
  ).length;

  return (
    <div className="space-y-4">
      {/* Top Unified Header + Mode Switcher + Category Pills */}
      <div className="card-3d space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="sera-aurora-text font-mono text-xs font-extrabold">02</span>
            <h2 className="sera-aurora-text text-sm font-black sm:text-base">
              Từ vựng N3 & Cặp đồng nghĩa trúng tủ JLPT
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100/80 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab("table")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                tab === "table"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Bảng từ ({N3_VOCAB_ENTRIES.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("quizlet")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                tab === "quizlet"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Học Quizlet ({groupFilteredEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("quiz")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                tab === "quiz"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Đề JLPT (83 câu)
            </button>
          </div>
        </div>

        {/* Category Filter Strip (shared by Table & Quizlet) */}
        {tab !== "quiz" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGroupFilter("all")}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                groupFilter === "all"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              Tất cả ({N3_VOCAB_ENTRIES.length})
            </button>
            <button
              type="button"
              onClick={() => setGroupFilter("user")}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                groupFilter === "user"
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-rose-200 bg-rose-50 text-rose-800 hover:border-rose-400"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Bộ từ bạn gửi ({userHighlightCount})
            </button>
            {N3_VOCAB_GROUPS.map((g) => {
              const count = N3_VOCAB_ENTRIES.filter((e) => e.group === g.id).length;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    groupFilter === g.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {g.label} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: BẢNG TỔNG HỢP TỪ VỰNG & CẶP ĐỒNG NGHĨA N3                  */}
      {/* ================================================================= */}
      {tab === "table" && (
        <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("quizlet")}
                className="btn-3d-sky px-3 py-1.5 text-xs"
              >
                <Layers className="h-3.5 w-3.5" /> Học Quizlet nhóm này ({groupFilteredEntries.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("quiz");
                  startVocabQuiz("synonym");
                }}
                className="btn-3d-meadow px-3 py-1.5 text-xs"
              >
                <ListChecks className="h-3.5 w-3.5" /> Luyện đồng nghĩa 問題4 (35 câu)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHideAnswers((v) => !v);
                  setRevealedIds({});
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${
                  hideAnswers
                    ? "border-amber-400 bg-amber-100 text-amber-950"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                }`}
              >
                {hideAnswers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {hideAnswers ? "Đang che (bấm hàng để mở)" : "Che nghĩa & đồng nghĩa"}
              </button>

              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm từ vựng, đồng nghĩa..."
                  className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-zinc-800 outline-none focus:border-zinc-900"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-200/80 bg-white">
            <table className="w-full min-w-[800px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/90 text-[11px] font-black uppercase text-zinc-500">
                  <th className="w-44 px-3 py-2.5">Từ vựng N3</th>
                  <th className="w-60 px-3 py-2.5">
                    Đồng nghĩa (＝)
                    <span className="ml-1 font-semibold normal-case text-zinc-400">
                      (di chuột xem cấu tạo)
                    </span>
                  </th>
                  <th className="w-44 px-3 py-2.5">Nghĩa tiếng Việt</th>
                  <th className="px-3 py-2.5">Ví dụ sát đề thi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {visibleTableEntries.map((item) => {
                  const isHidden = hideAnswers && !revealedIds[item.id];
                  const synDetail = N3_SYNONYM_DETAILS[item.id];
                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        if (hideAnswers) {
                          setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                        }
                      }}
                      className={`hover:bg-zinc-50/80 ${hideAnswers ? "cursor-pointer" : ""}`}
                    >
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex items-start justify-between gap-1.5">
                          <div>
                            <p className="font-jp text-sm font-black text-zinc-950">{item.word}</p>
                            {item.word !== item.reading && (
                              <p className="font-jp text-[11px] font-semibold text-sky-700">
                                {item.reading}
                              </p>
                            )}
                            {item.isUserHighlight && (
                              <span className="mt-1 inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[9.5px] font-black text-rose-800">
                                Tủ bạn gửi
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakJapanese(item.reading, { rate: speechRate });
                            }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                            title="Nghe phát âm"
                          >
                            <Volume2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        {isHidden ? (
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-400">
                            Bấm mở
                          </span>
                        ) : item.synonymJp ? (
                          <div className="flex items-start justify-between gap-1.5">
                            <div
                              tabIndex={synDetail ? 0 : undefined}
                              onMouseEnter={(e) => {
                                if (synDetail) openSynonymPopover(item, synDetail, e.currentTarget);
                              }}
                              onMouseLeave={() => setHoveredSynonym(null)}
                              onFocus={(e) => {
                                if (synDetail) openSynonymPopover(item, synDetail, e.currentTarget);
                              }}
                              onBlur={() => setHoveredSynonym(null)}
                              onClick={(e) => {
                                if (!hideAnswers && synDetail) {
                                  e.stopPropagation();
                                  if (hoveredSynonym?.entry.id === item.id) {
                                    setHoveredSynonym(null);
                                  } else {
                                    openSynonymPopover(item, synDetail, e.currentTarget);
                                  }
                                }
                              }}
                              className={`group inline-block outline-none ${
                                synDetail ? "cursor-help" : ""
                              }`}
                            >
                              <span className="font-jp inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-black text-rose-800 transition-colors group-hover:border-rose-400 group-hover:bg-rose-100">
                                <span>＝ {item.synonymJp}</span>
                                {synDetail && (
                                  <Info className="h-3 w-3 shrink-0 text-rose-500 opacity-75 group-hover:opacity-100" />
                                )}
                              </span>
                              {synDetail && (
                                <p className="font-jp mt-1 text-[11px] font-semibold leading-snug text-sky-700">
                                  {synDetail.reading}
                                </p>
                              )}
                            </div>
                            {synDetail && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakJapanese(synDetail.reading.replace(/[（）・〜]/g, " "), {
                                    rate: speechRate,
                                  });
                                }}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500 hover:border-rose-400 hover:text-rose-700"
                                title="Nghe cụm đồng nghĩa"
                              >
                                <Volume2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-400">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        {isHidden ? (
                          <span className="text-zinc-300">••••••</span>
                        ) : (
                          <div>
                            <p className="font-bold text-zinc-900">{item.meaningVi}</p>
                            {item.tip && (
                              <p className="mt-0.5 text-[11px] font-semibold text-amber-800">
                                💡 {item.tip}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2.5 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-jp font-bold text-zinc-900">{item.exampleJp}</p>
                            <p className="mt-0.5 text-[11px] text-zinc-600">{item.exampleVi}</p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakJapanese(item.exampleJp, { rate: speechRate });
                            }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                            title="Nghe câu ví dụ"
                          >
                            <Volume2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: HỌC FLASHCARD KIỂU QUIZLET                                 */}
      {/* ================================================================= */}
      {tab === "quizlet" && (
        <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-900">
                Đã thuộc: {knownIds.length}
              </span>
              <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
                Cần học lại: {reviewIds.length}
              </span>
              <span className="text-zinc-500">
                Thẻ {Math.min(cardIdx + 1, deck.length)} / {deck.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
                  autoSpeak
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-zinc-200 bg-white text-zinc-600"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" /> Tự đọc
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeck(shuffle(groupFilteredEntries));
                  setCardIdx(0);
                  setFlipped(false);
                  setKnownIds([]);
                  setReviewIds([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-900"
              >
                <Shuffle className="h-3.5 w-3.5" /> Trộn thẻ
              </button>
            </div>
          </div>

          {quizletFinished ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                <Trophy className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-black text-zinc-950">
                Hoàn thành! Đã thuộc {knownIds.length} • Cần học lại {reviewIds.length}
              </h3>
              <div className="flex flex-wrap justify-center gap-2">
                {reviewIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const set = new Set(reviewIds);
                      setDeck(shuffle(groupFilteredEntries.filter((e) => set.has(e.id))));
                      setCardIdx(0);
                      setFlipped(false);
                      setReviewIds([]);
                    }}
                    className="btn-3d-meadow px-5 py-2 text-xs font-black"
                  >
                    <Sparkles className="h-4 w-4" /> Chỉ ôn lại {reviewIds.length} thẻ chưa thuộc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDeck(shuffle(groupFilteredEntries));
                    setCardIdx(0);
                    setFlipped(false);
                    setKnownIds([]);
                    setReviewIds([]);
                  }}
                  className="btn-3d-sky px-4 py-2 text-xs font-black"
                >
                  <RotateCcw className="h-4 w-4" /> Học lại từ đầu
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <div className="mx-auto max-w-2xl space-y-4">
              <div
                role="button"
                tabIndex={0}
                onClick={handleFlipCard}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleFlipCard();
                }}
                className={`min-h-[250px] cursor-pointer rounded-3xl border-2 p-6 shadow-sm transition-all sm:p-8 ${
                  flipped
                    ? "border-sky-300 bg-gradient-to-br from-white via-sky-50/40 to-rose-50/30"
                    : "border-zinc-200/90 bg-white hover:border-zinc-900"
                }`}
              >
                <div className="mb-4 flex items-center justify-between text-[11px] font-bold">
                  <span className="text-zinc-400">
                    {flipped ? "Mặt sau (Đồng nghĩa & Ví dụ)" : "Bấm thẻ hoặc Space để lật"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakJapanese(currentCard.reading, { rate: speechRate });
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {!flipped ? (
                  <div className="flex min-h-[160px] flex-col items-center justify-center space-y-2 text-center">
                    <p className="font-jp text-4xl font-black text-zinc-950 sm:text-5xl">
                      {currentCard.word}
                    </p>
                    {currentCard.word !== currentCard.reading && (
                      <p className="font-jp text-base font-bold text-sky-700">
                        {currentCard.reading}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start gap-2 border-b border-zinc-200/80 pb-3">
                      <div>
                        <span className="font-jp text-2xl font-black text-zinc-950">
                          {currentCard.word}
                        </span>
                        {currentCard.word !== currentCard.reading && (
                          <p className="font-jp text-xs font-semibold text-zinc-500">
                            {currentCard.reading}
                          </p>
                        )}
                      </div>
                      {currentCard.synonymJp && (
                        <div>
                          <span className="font-jp inline-block rounded-xl border border-rose-200 bg-rose-100 px-3 py-1 text-base font-black text-rose-900">
                            ＝ {currentCard.synonymJp}
                          </span>
                          {N3_SYNONYM_DETAILS[currentCard.id] && (
                            <p className="font-jp mt-0.5 px-1 text-xs font-bold text-sky-700">
                              {N3_SYNONYM_DETAILS[currentCard.id].reading}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-base font-black text-zinc-950">{currentCard.meaningVi}</p>
                    {N3_SYNONYM_DETAILS[currentCard.id] && (
                      <div className="space-y-1.5 rounded-xl border border-rose-200/70 bg-rose-50/50 p-2.5 text-xs">
                        <p className="text-[10.5px] font-black uppercase tracking-wide text-rose-800">
                          Cấu tạo cụm đồng nghĩa & sắc thái
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {N3_SYNONYM_DETAILS[currentCard.id].parts.map((part, idx) => (
                            <span
                              key={`${currentCard.id}-part-${idx}`}
                              className="inline-flex items-baseline gap-1 rounded-md border border-rose-200/80 bg-white px-2 py-0.5 text-[11px]"
                            >
                              <span className="font-jp font-black text-zinc-950">{part.part}</span>
                              {part.reading && (
                                <span className="font-jp font-semibold text-sky-700">
                                  ({part.reading})
                                </span>
                              )}
                              <span className="text-zinc-600">: {part.meaning}</span>
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] font-medium leading-relaxed text-zinc-700">
                          {N3_SYNONYM_DETAILS[currentCard.id].meaningDetail}
                        </p>
                      </div>
                    )}
                    {currentCard.tip && (
                      <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
                        💡 {currentCard.tip}
                      </p>
                    )}
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs">
                      <p className="font-jp font-black text-zinc-900">{currentCard.exampleJp}</p>
                      <p className="mt-0.5 font-medium text-zinc-600">{currentCard.exampleVi}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleGradeCard(false)}
                  className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-xs font-black text-amber-950 hover:border-amber-500 hover:bg-amber-100 sm:text-sm"
                >
                  <X className="h-4 w-4 stroke-[3] text-amber-700" />
                  Chưa thuộc (1 / ←)
                </button>
                <button
                  type="button"
                  onClick={() => handleGradeCard(true)}
                  className="flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3 text-xs font-black text-emerald-950 hover:border-emerald-600 hover:bg-emerald-100 sm:text-sm"
                >
                  <Check className="h-4 w-4 stroke-[3] text-emerald-700" />
                  Đã thuộc (2 / →)
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: TRẮC NGHIỆM TỪ VỰNG CHUẨN JLPT (問題3, 4, 5 — 83 CÂU)       */}
      {/* ================================================================= */}
      {tab === "quiz" && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "synonym", label: "問題4: Đồng nghĩa (35 câu)" },
                  { id: "context", label: "問題3: Ngữ cảnh (33 câu)" },
                  { id: "usage", label: "問題5: Cách dùng (15 câu)" },
                  { id: "all", label: "Trộn tất cả (83 câu)" },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => startVocabQuiz(k.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    quizKind === k.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startVocabQuiz(quizKind)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn lại
            </button>
          </div>

          {quizDone ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                <Trophy className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-black text-zinc-950">
                Hoàn thành: {quizCorrectCount} / {quizItems.length} câu đúng (
                {Math.round((quizCorrectCount / Math.max(1, quizItems.length)) * 100)}%)
              </h3>
              <button
                type="button"
                onClick={() => startVocabQuiz(quizKind)}
                className="btn-3d-meadow px-5 py-2 text-xs font-black"
              >
                <RotateCcw className="h-4 w-4" /> Làm lại bộ này
              </button>
            </div>
          ) : currentQ ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
                    Câu {qIdx + 1} / {quizItems.length}
                  </span>
                  <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-rose-900">
                    {currentQ.badge}
                  </span>
                </div>
                <span className="text-emerald-700">Đúng: {quizCorrectCount}</span>
              </div>

              {currentQ.usageWord ? (
                <div className="flex items-center justify-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/85 p-5">
                  <span className="font-jp rounded-xl bg-zinc-900 px-4 py-1.5 text-2xl font-black text-white">
                    {currentQ.usageWord.word}
                  </span>
                  {currentQ.usageWord.word !== currentQ.usageWord.reading && (
                    <span className="font-jp text-sm font-bold text-sky-800">
                      ({currentQ.usageWord.reading})
                    </span>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
                  <p className="font-jp text-lg font-black leading-relaxed text-zinc-950 sm:text-xl">
                    {currentQ.before}
                    {currentQ.highlightMode === "underline" ? (
                      <span className="mx-0.5 rounded bg-amber-100 px-1.5 py-0.5 underline decoration-rose-500 decoration-2 underline-offset-4">
                        {currentQ.highlight}
                      </span>
                    ) : (
                      <span className="mx-1 inline-block rounded-lg border-2 border-dashed border-sky-400 bg-white px-3 py-0.5 text-sky-600">
                        {currentQ.highlight}
                      </span>
                    )}
                    {currentQ.after}
                  </p>
                </div>
              )}

              <div className={`grid gap-2.5 ${currentQ.usageWord ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                {currentQ.options.map((opt, idx) => {
                  const answered = currentQSel !== undefined;
                  const isCorrect = idx === currentQ.correctIndex;
                  const isSelected = currentQSel === idx;
                  let cls =
                    "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900 cursor-pointer";
                  if (answered) {
                    if (isCorrect)
                      cls =
                        "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200";
                    else if (isSelected)
                      cls = "border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-200";
                    else cls = "border-zinc-200 bg-white/60 text-zinc-400";
                  }
                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setQAnswers((prev) => ({ ...prev, [qIdx]: idx }));
                        if (isCorrect) {
                          playSfx("correct");
                          addXp(10);
                        } else {
                          playSfx("wrong");
                        }
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-xs font-black text-zinc-700">
                          {idx + 1}
                        </span>
                        <span className="font-jp text-sm font-black sm:text-base">{opt}</span>
                      </div>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      )}
                      {answered && isSelected && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {currentQSel !== undefined && (
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
                  {currentQ.translationVi && (
                    <p className="font-bold text-zinc-900">{currentQ.translationVi}</p>
                  )}
                  <p className="leading-relaxed text-zinc-600">{currentQ.explanation}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (qIdx + 1 < quizItems.length) setQIdx(qIdx + 1);
                        else setQuizDone(true);
                      }}
                      className="btn-3d-meadow px-4 py-1.5 text-xs"
                    >
                      {qIdx + 1 < quizItems.length ? (
                        <>
                          Câu tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        "Xem kết quả"
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Floating Fixed Popover: Cấu tạo cụm đồng nghĩa & Nghĩa cụ thể */}
      {hoveredSynonym && (
        <div
          style={{
            left: `${hoveredSynonym.x}px`,
            top: `${hoveredSynonym.y}px`,
            transform: hoveredSynonym.placeAbove ? "translateY(-100%)" : "none",
          }}
          className="pointer-events-none fixed z-50 w-[368px] max-w-[calc(100vw-32px)] rounded-2xl border-2 border-zinc-900 bg-white/95 p-3.5 shadow-2xl backdrop-blur-md"
        >
          <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-zinc-100 pb-2">
            <div className="min-w-0">
              <p className="font-jp text-base font-black text-rose-800">
                ＝ {hoveredSynonym.entry.synonymJp}
              </p>
              <p className="font-jp text-xs font-bold text-sky-700">
                {hoveredSynonym.detail.reading}
              </p>
            </div>
            <span className="font-jp shrink-0 rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-black text-white">
              {hoveredSynonym.entry.word}
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                Cấu tạo cụm từ
              </p>
              <div className="space-y-1.5">
                {hoveredSynonym.detail.parts.map((part, idx) => (
                  <div
                    key={`${hoveredSynonym.entry.id}-pop-${idx}`}
                    className="flex items-start gap-2 text-xs"
                  >
                    <span className="font-jp shrink-0 rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-black text-white">
                      {part.part}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {part.reading && (
                          <span className="font-jp text-[11px] font-bold text-sky-700">
                            {part.reading}
                          </span>
                        )}
                        {part.hanViet && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-black uppercase text-amber-900">
                            {part.hanViet}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] leading-snug text-zinc-700">{part.meaning}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-amber-50/90 p-2.5">
              <p className="mb-0.5 text-[10px] font-black uppercase tracking-wider text-amber-900">
                Nghĩa cụ thể & sắc thái
              </p>
              <p className="text-[11.5px] font-medium leading-relaxed text-zinc-800">
                {hoveredSynonym.detail.meaningDetail}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
