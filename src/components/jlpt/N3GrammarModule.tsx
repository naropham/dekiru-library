"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  ListChecks,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { N3_GRAMMAR_GROUPS, type N3GrammarGroupId } from "@/data/jlpt/types";
import {
  N3_CLOZE_PASSAGES,
  N3_GRAMMAR_MCQS,
  N3_GRAMMAR_PATTERNS,
  N3_STAR_QUESTIONS,
} from "@/data/jlpt/n3GrammarData";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface N3GrammarModuleProps {
  showKana: boolean;
}

type GrammarTab = "guide" | "mcq" | "star" | "cloze";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getPriorityBadge(priority: "S" | "A" | "B"): string {
  if (priority === "S") return "border-rose-200 bg-rose-100 text-rose-800";
  if (priority === "A") return "border-amber-200 bg-amber-100 text-amber-800";
  return "border-sky-200 bg-sky-100 text-sky-800";
}

export function N3GrammarModule({ showKana }: N3GrammarModuleProps) {
  const { addXp, speechRate } = useApp();

  const [tab, setTab] = useState<GrammarTab>("guide");
  const [activeGroup, setActiveGroup] = useState<"all" | N3GrammarGroupId>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | "S" | "A">("all");
  const [search, setSearch] = useState("");

  // Mondai 1 MCQ state
  const [mcqs, setMcqs] = useState(() => shuffle(N3_GRAMMAR_MCQS));
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [mcqDone, setMcqDone] = useState(false);

  // Mondai 2 Star Puzzle state
  const [starIdx, setStarIdx] = useState(0);
  const [starSlots, setStarSlots] = useState<number[]>([]); // sequence of chosen choice indices (0..3)
  const [starChecked, setStarChecked] = useState(false);
  const [starScore, setStarScore] = useState(0);

  // Mondai 3 Cloze Passage state
  const [clozeIdx, setClozeIdx] = useState(0);
  const [clozeAnswers, setClozeAnswers] = useState<Record<number, number>>({});
  const [clozeSubmitted, setClozeSubmitted] = useState(false);

  const normSearch = search.trim().toLowerCase();

  const filteredPatterns = useMemo(() => {
    return N3_GRAMMAR_PATTERNS.filter((p) => {
      if (activeGroup !== "all" && p.group !== activeGroup) return false;
      if (priorityFilter !== "all" && p.priority !== priorityFilter) return false;
      if (!normSearch) return true;
      return (
        p.pattern.toLowerCase().includes(normSearch) ||
        p.reading.toLowerCase().includes(normSearch) ||
        p.meaningVi.toLowerCase().includes(normSearch) ||
        p.n5Bridge.toLowerCase().includes(normSearch)
      );
    });
  }, [activeGroup, priorityFilter, normSearch]);

  const currentMcq = mcqs[mcqIdx];
  const currentMcqSel = mcqAnswers[mcqIdx];
  const mcqCorrect = Object.entries(mcqAnswers).filter(
    ([idx, sel]) => mcqs[Number(idx)]?.correctIndex === sel
  ).length;

  const currentStar = N3_STAR_QUESTIONS[starIdx];
  const starCorrectChoiceIdx = currentStar
    ? currentStar.correctOrder[currentStar.starSlot]
    : 0;
  const userStarChoiceIdx =
    currentStar && starSlots.length === 4 ? starSlots[currentStar.starSlot] : -1;
  const isStarRight = starChecked && userStarChoiceIdx === starCorrectChoiceIdx;

  const currentCloze = N3_CLOZE_PASSAGES[clozeIdx];
  const clozeCorrect = currentCloze
    ? currentCloze.blanks.filter((b) => clozeAnswers[b.blankNumber] === b.correctIndex).length
    : 0;

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <span className="sera-aurora-text font-mono text-xs font-extrabold">02</span>
          <h2 className="sera-aurora-text text-sm font-black sm:text-base">
            Ngữ pháp N3 — Cốt lõi từ N5 & 3 Dạng Đề JLPT
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100/80 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab("guide")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "guide"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            36 Mẫu cốt lõi
          </button>
          <button
            type="button"
            onClick={() => setTab("mcq")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "mcq"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            問題1 (24 câu)
          </button>
          <button
            type="button"
            onClick={() => setTab("star")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "star"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            問題2 ★ (10 câu)
          </button>
          <button
            type="button"
            onClick={() => setTab("cloze")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "cloze"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            問題3 Đục lỗ (2 bài)
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 36 MẪU NGỮ PHÁP CỐT LÕI + CẦU NỐI TỪ N5                    */}
      {/* ================================================================= */}
      {tab === "guide" && (
        <div className="space-y-4">
          <div className="card-3d space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "Tất cả (36 mẫu)" },
                    { id: "S", label: "Hạng S — Siêu tủ" },
                    { id: "A", label: "Hạng A — Rất hay ra" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriorityFilter(p.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                      priorityFilter === p.id
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm mẫu câu (うちに, わけ, べき...)"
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

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveGroup("all")}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                  activeGroup === "all"
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                Tất cả 7 nhóm
              </button>
              {N3_GRAMMAR_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroup(g.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    activeGroup === g.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3.5 lg:grid-cols-2">
            {filteredPatterns.map((item) => (
              <article
                key={item.id}
                className="card-3d flex flex-col justify-between space-y-3 rounded-2xl p-4 sm:p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-jp rounded-xl bg-zinc-900 px-3 py-1 text-sm font-black text-white">
                        {item.pattern}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${getPriorityBadge(item.priority)}`}
                      >
                        Hạng {item.priority}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakJapanese(item.exampleHira, { rate: speechRate })}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                      title="Nghe ví dụ"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="font-jp inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-900 ring-1 ring-sky-200/70">
                    {item.connection}
                  </p>
                  <p className="text-xs font-black text-zinc-950">{item.meaningVi}</p>

                  <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-2.5 py-2 text-[11.5px] leading-relaxed text-emerald-950">
                    <span className="inline-flex items-center gap-1 font-black text-emerald-800">
                      <Sparkles className="h-3 w-3" /> Mẹo hiểu nhanh từ N5:
                    </span>{" "}
                    {item.n5Bridge}
                  </div>

                  <div className="rounded-lg border border-amber-200/80 bg-amber-50/75 px-2.5 py-2 text-[11.5px] leading-relaxed text-amber-950">
                    <span className="inline-flex items-center gap-1 font-black text-amber-800">
                      <AlertTriangle className="h-3 w-3" /> Bẫy đề JLPT:
                    </span>{" "}
                    {item.jlptTrap}
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-100 bg-zinc-50/90 p-3">
                  <p className="font-jp text-sm font-black text-zinc-950">{item.exampleJp}</p>
                  {showKana && (
                    <p className="font-jp mt-0.5 text-[11.5px] font-semibold text-sky-700">
                      {item.exampleHira}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs font-medium text-zinc-600">{item.exampleVi}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: 問題1 — TRẮC NGHIỆM CHỌN MẪU CÂU (24 CÂU)                  */}
      {/* ================================================================= */}
      {tab === "mcq" && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          {mcqDone ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                <Trophy className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-black text-zinc-950">
                Kết quả 問題1: {mcqCorrect} / {mcqs.length} câu đúng (
                {Math.round((mcqCorrect / Math.max(1, mcqs.length)) * 100)}%)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setMcqs(shuffle(N3_GRAMMAR_MCQS));
                  setMcqIdx(0);
                  setMcqAnswers({});
                  setMcqDone(false);
                }}
                className="btn-3d-meadow px-5 py-2 text-xs font-black"
              >
                <Shuffle className="h-4 w-4" /> Trộn lại 24 câu
              </button>
            </div>
          ) : currentMcq ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
                    Câu {mcqIdx + 1} / {mcqs.length}
                  </span>
                  <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-violet-900">
                    問題1 • {currentMcq.tag}
                  </span>
                </div>
                <span className="text-emerald-700">Đúng: {mcqCorrect}</span>
              </div>

              <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
                <p className="font-jp text-lg font-black leading-relaxed text-zinc-950 sm:text-xl">
                  {currentMcq.beforeJp}
                  {currentMcqSel !== undefined ? (
                    <span className="mx-1 rounded-lg bg-emerald-100 px-2.5 py-0.5 text-emerald-900 ring-1 ring-emerald-400">
                      {currentMcq.options[currentMcq.correctIndex]}
                    </span>
                  ) : (
                    <span className="mx-1 inline-block min-w-[76px] rounded-lg border-2 border-dashed border-sky-400 bg-white px-2.5 py-0.5 text-center text-sky-500">
                      （　）
                    </span>
                  )}
                  {currentMcq.afterJp}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentMcq.options.map((opt, idx) => {
                  const answered = currentMcqSel !== undefined;
                  const isCorrect = idx === currentMcq.correctIndex;
                  const isSelected = currentMcqSel === idx;
                  let cls =
                    "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900 cursor-pointer";
                  if (answered) {
                    if (isCorrect)
                      cls = "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200";
                    else if (isSelected)
                      cls = "border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-200";
                    else cls = "border-zinc-200 bg-white/60 text-zinc-400";
                  }
                  return (
                    <button
                      key={`${currentMcq.id}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setMcqAnswers((prev) => ({ ...prev, [mcqIdx]: idx }));
                        if (isCorrect) {
                          playSfx("correct");
                          addXp(12);
                        } else {
                          playSfx("wrong");
                        }
                      }}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left transition-all ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-xs font-black text-zinc-700">
                          {idx + 1}
                        </span>
                        <span className="font-jp text-base font-black">{opt}</span>
                      </div>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      )}
                      {answered && isSelected && !isCorrect && (
                        <XCircle className="h-5 w-5 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {currentMcqSel !== undefined && (
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-zinc-900">{currentMcq.translationVi}</p>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentMcq.fullHira, { rate: speechRate })}
                      className="btn-3d-sky px-2.5 py-1 text-xs"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe câu
                    </button>
                  </div>
                  {showKana && (
                    <p className="font-jp font-semibold text-sky-700">{currentMcq.fullHira}</p>
                  )}
                  <p className="leading-relaxed text-zinc-600">{currentMcq.explanation}</p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (mcqIdx + 1 < mcqs.length) setMcqIdx(mcqIdx + 1);
                        else setMcqDone(true);
                      }}
                      className="btn-3d-meadow px-4 py-1.5 text-xs"
                    >
                      {mcqIdx + 1 < mcqs.length ? (
                        <>
                          Câu tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        "Xem tổng kết"
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: 問題2 — SẮP XẾP DẤU SAO ★ (10 CÂU)                         */}
      {/* ================================================================= */}
      {tab === "star" && currentStar && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3 text-xs font-bold">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
                Câu ★ {starIdx + 1} / {N3_STAR_QUESTIONS.length}
              </span>
              <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
                {currentStar.tag}
              </span>
            </div>
            <span className="text-emerald-700">Đúng: {starScore}</span>
          </div>

          <p className="text-xs font-semibold text-zinc-500">
            Bấm lần lượt 4 mảnh bên dưới theo đúng thứ tự câu hoàn chỉnh để tìm mảnh nằm ở vị trí{" "}
            <strong className="text-amber-600">★</strong> (bấm lại mảnh trong ô để gỡ ra):
          </p>

          {/* Sentence with 4 interactive slots */}
          <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/85 p-5">
            <div className="font-jp flex flex-wrap items-center gap-2 text-lg font-black text-zinc-950">
              <span>{currentStar.beforeJp}</span>
              {[0, 1, 2, 3].map((slotPos) => {
                const chosenChoiceIdx = starSlots[slotPos];
                const isStarPos = slotPos === currentStar.starSlot;
                const hasVal = chosenChoiceIdx !== undefined;
                return (
                  <button
                    key={slotPos}
                    type="button"
                    disabled={starChecked || !hasVal}
                    onClick={() => {
                      if (starChecked || !hasVal) return;
                      setStarSlots((prev) => prev.filter((_, i) => i !== slotPos));
                    }}
                    className={`min-w-[84px] rounded-xl border-2 px-3 py-1 text-center text-sm font-black transition-all ${
                      isStarPos
                        ? hasVal
                          ? "border-amber-500 bg-amber-100 text-amber-950"
                          : "border-dashed border-amber-500 bg-amber-50 text-amber-700"
                        : hasVal
                          ? "border-zinc-900 bg-white text-zinc-950"
                          : "border-dashed border-zinc-300 bg-white text-zinc-400"
                    }`}
                  >
                    {hasVal
                      ? `${isStarPos ? "★ " : ""}${currentStar.choices[chosenChoiceIdx]}`
                      : isStarPos
                        ? "★"
                        : `＿`}
                  </button>
                );
              })}
              <span>{currentStar.afterJp}</span>
            </div>
          </div>

          {/* 4 Choices */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {currentStar.choices.map((piece, idx) => {
              const used = starSlots.includes(idx);
              return (
                <button
                  key={`${currentStar.id}-c-${idx}`}
                  type="button"
                  disabled={starChecked || used}
                  onClick={() => {
                    if (starSlots.length < 4 && !used) {
                      setStarSlots((prev) => [...prev, idx]);
                    }
                  }}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
                    used
                      ? "border-zinc-200 bg-zinc-100 text-zinc-400 line-through"
                      : "cursor-pointer border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900"
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-xs font-black text-white">
                    {idx + 1}
                  </span>
                  <span className="font-jp text-base font-black">{piece}</span>
                </button>
              );
            })}
          </div>

          {/* Action bar */}
          {!starChecked ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStarSlots([])}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Xếp lại
              </button>
              <button
                type="button"
                disabled={starSlots.length < 4}
                onClick={() => {
                  setStarChecked(true);
                  if (starSlots[currentStar.starSlot] === starCorrectChoiceIdx) {
                    playSfx("correct");
                    setStarScore((s) => s + 1);
                    addXp(15);
                  } else {
                    playSfx("wrong");
                  }
                }}
                className="btn-3d-meadow px-5 py-2 text-xs font-black disabled:opacity-40"
              >
                Kiểm tra đáp án ★
              </button>
            </div>
          ) : (
            <div
              className={`space-y-2 rounded-xl border-2 p-4 text-xs ${
                isStarRight
                  ? "border-emerald-200 bg-emerald-50/75"
                  : "border-rose-200 bg-rose-50/75"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-black text-zinc-950">
                  {isStarRight ? "Chính xác! " : "Chưa khớp vị trí ★ — "}
                  Đáp án ★: số {starCorrectChoiceIdx + 1} (
                  <span className="font-jp text-emerald-800">
                    {currentStar.choices[starCorrectChoiceIdx]}
                  </span>
                  )
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakJapanese(currentStar.fullSentenceHira, { rate: speechRate })
                  }
                  className="btn-3d-sky px-2.5 py-1 text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Nghe câu chuẩn
                </button>
              </div>
              <p className="font-jp text-sm font-black text-zinc-900">
                {currentStar.fullSentenceJp}
              </p>
              {showKana && (
                <p className="font-jp font-semibold text-sky-700">
                  {currentStar.fullSentenceHira}
                </p>
              )}
              <p className="font-semibold text-zinc-700">{currentStar.translationVi}</p>
              <p className="leading-relaxed text-zinc-600">{currentStar.explanation}</p>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (starIdx + 1) % N3_STAR_QUESTIONS.length;
                    setStarIdx(nextIdx);
                    setStarSlots([]);
                    setStarChecked(false);
                  }}
                  className="btn-3d-meadow px-4 py-1.5 text-xs"
                >
                  Câu ★ tiếp theo <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: 問題3 — NGỮ PHÁP ĐỤC LỖ ĐOẠN VĂN (2 BÀI)                   */}
      {/* ================================================================= */}
      {tab === "cloze" && currentCloze && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {N3_CLOZE_PASSAGES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setClozeIdx(idx);
                    setClozeAnswers({});
                    setClozeSubmitted(false);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${
                    clozeIdx === idx
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  Bài đục lỗ 0{idx + 1}
                </button>
              ))}
            </div>
            {clozeSubmitted && (
              <span className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">
                Đúng: {clozeCorrect} / {currentCloze.blanks.length} câu
              </span>
            )}
          </div>

          <div>
            <h3 className="text-sm font-black text-zinc-950">{currentCloze.title}</h3>
            <p className="mt-0.5 text-xs text-zinc-500">{currentCloze.introVi}</p>
          </div>

          {/* Inline Passage */}
          <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/85 p-5">
            <p className="font-jp text-base font-bold leading-loose text-zinc-900">
              {currentCloze.segments.map((seg, i) => {
                const blank = currentCloze.blanks[i];
                const chosen = blank ? clozeAnswers[blank.blankNumber] : undefined;
                return (
                  <React.Fragment key={i}>
                    {seg}
                    {blank && (
                      <span
                        className={`mx-1 inline-block rounded-lg border px-2 py-0.5 text-sm font-black ${
                          clozeSubmitted
                            ? chosen === blank.correctIndex
                              ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                              : "border-rose-500 bg-rose-100 text-rose-900"
                            : chosen !== undefined
                              ? "border-zinc-900 bg-zinc-900 text-white"
                              : "border-sky-400 bg-white text-sky-700"
                        }`}
                      >
                        [{blank.blankNumber}]{" "}
                        {chosen !== undefined ? blank.options[chosen] : "＿＿"}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </p>
          </div>

          {/* Blanks MCQ selector */}
          <div className="grid gap-3 md:grid-cols-2">
            {currentCloze.blanks.map((blank) => {
              const sel = clozeAnswers[blank.blankNumber];
              return (
                <div
                  key={blank.blankNumber}
                  className="space-y-2 rounded-xl border border-zinc-200/80 bg-white p-3.5"
                >
                  <p className="text-xs font-black text-zinc-900">
                    Chỗ trống [{blank.blankNumber}]
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {blank.options.map((opt, oIdx) => {
                      const isSel = sel === oIdx;
                      const isRight = oIdx === blank.correctIndex;
                      let cls =
                        "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-zinc-900";
                      if (clozeSubmitted) {
                        if (isRight)
                          cls = "border-emerald-500 bg-emerald-100 text-emerald-950";
                        else if (isSel) cls = "border-rose-500 bg-rose-100 text-rose-950";
                        else cls = "border-zinc-200 bg-white text-zinc-400";
                      } else if (isSel) {
                        cls = "border-zinc-900 bg-zinc-900 text-white";
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={clozeSubmitted}
                          onClick={() =>
                            setClozeAnswers((prev) => ({
                              ...prev,
                              [blank.blankNumber]: oIdx,
                            }))
                          }
                          className={`font-jp rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-all ${cls}`}
                        >
                          {oIdx + 1}. {opt}
                        </button>
                      );
                    })}
                  </div>
                  {clozeSubmitted && (
                    <p className="text-[11px] leading-relaxed text-zinc-600">
                      💡 {blank.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!clozeSubmitted ? (
              <button
                type="button"
                disabled={Object.keys(clozeAnswers).length < currentCloze.blanks.length}
                onClick={() => {
                  setClozeSubmitted(true);
                  addXp(25);
                }}
                className="btn-3d-meadow px-5 py-2 text-xs font-black disabled:opacity-40"
              >
                Chấm điểm bài đục lỗ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setClozeAnswers({});
                  setClozeSubmitted(false);
                }}
                className="btn-3d-white px-4 py-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Làm lại bài này
              </button>
            )}
          </div>

          {clozeSubmitted && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs leading-relaxed text-sky-950">
              <p className="mb-1 font-black">Bản dịch toàn bài:</p>
              <p>{currentCloze.translationVi}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
