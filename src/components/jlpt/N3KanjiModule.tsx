"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  ListChecks,
  RotateCcw,
  Search,
  Shuffle,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import type { N3KanjiEntry, N3KanjiSentenceQuestion } from "@/data/jlpt/types";
import { N3_KANJI_282, N3_KANJI_SENTENCE_QUESTIONS } from "@/data/jlpt/n3KanjiData";
import { playSfx, speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

type KanjiTab = "table" | "jlpt-quiz" | "blitz";
type FreqFilter = "all" | "top" | "mid" | "ext";

interface BlitzQuestion {
  entry: N3KanjiEntry;
  mode: "reading" | "meaning";
  options: string[];
  correctIndex: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBlitzQuestions(pool: N3KanjiEntry[], count: number): BlitzQuestion[] {
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  return picked.map((entry, idx) => {
    const mode: "reading" | "meaning" = idx % 2 === 0 ? "reading" : "meaning";
    const correctVal = mode === "reading" ? entry.reading : entry.meaningVi;
    const distractors = shuffle(
      N3_KANJI_282.filter((e) => e.stt !== entry.stt)
    )
      .map((e) => (mode === "reading" ? e.reading : e.meaningVi))
      .filter((v, i, arr) => v !== correctVal && arr.indexOf(v) === i)
      .slice(0, 3);
    const options = shuffle([correctVal, ...distractors]);
    return {
      entry,
      mode,
      options,
      correctIndex: options.indexOf(correctVal),
    };
  });
}

function getFreqBadge(freq: 4 | 3 | 2 | 1): string {
  if (freq >= 3) return "border-rose-200 bg-rose-100 text-rose-800";
  if (freq === 2) return "border-amber-200 bg-amber-100 text-amber-800";
  return "border-zinc-200 bg-zinc-100 text-zinc-600";
}

export function N3KanjiModule() {
  const { addXp, speechRate } = useApp();

  const [tab, setTab] = useState<KanjiTab>("table");
  const [freqFilter, setFreqFilter] = useState<FreqFilter>("top");
  const [search, setSearch] = useState("");
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedStts, setRevealedStts] = useState<Record<number, boolean>>({});

  // JLPT Sentence Quiz state (Mondai 1 & 2)
  const [mondaiFilter, setMondaiFilter] = useState<"all" | 1 | 2>("all");
  const [quizItems, setQuizItems] = useState<N3KanjiSentenceQuestion[]>(() =>
    shuffle(N3_KANJI_SENTENCE_QUESTIONS)
  );
  const [qIdx, setQIdx] = useState(0);
  const [qAnswers, setQAnswers] = useState<Record<number, number>>({});
  const [quizDone, setQuizDone] = useState(false);

  // Blitz 282 state
  const [blitzTier, setBlitzTier] = useState<FreqFilter>("top");
  const [blitzQs, setBlitzQs] = useState<BlitzQuestion[]>([]);
  const [bIdx, setBIdx] = useState(0);
  const [bAnswers, setBAnswers] = useState<Record<number, number>>({});
  const [blitzStarted, setBlitzStarted] = useState(false);
  const [blitzDone, setBlitzDone] = useState(false);

  const normSearch = search.trim().toLowerCase();

  const filteredKanji = useMemo(() => {
    return N3_KANJI_282.filter((item) => {
      if (freqFilter === "top" && item.freq < 3) return false;
      if (freqFilter === "mid" && item.freq !== 2) return false;
      if (freqFilter === "ext" && item.freq !== 1) return false;
      if (!normSearch) return true;
      return (
        item.kanji.includes(normSearch) ||
        item.reading.includes(normSearch) ||
        item.meaningVi.toLowerCase().includes(normSearch) ||
        item.hanViet.toLowerCase().includes(normSearch) ||
        String(item.stt) === normSearch
      );
    });
  }, [freqFilter, normSearch]);

  const startSentenceQuiz = (filter: "all" | 1 | 2 = mondaiFilter) => {
    const pool =
      filter === "all"
        ? N3_KANJI_SENTENCE_QUESTIONS
        : N3_KANJI_SENTENCE_QUESTIONS.filter((q) => q.mondai === filter);
    setMondaiFilter(filter);
    setQuizItems(shuffle(pool));
    setQIdx(0);
    setQAnswers({});
    setQuizDone(false);
  };

  const startBlitz = (tier: FreqFilter = blitzTier) => {
    const pool = N3_KANJI_282.filter((item) => {
      if (tier === "top") return item.freq >= 3;
      if (tier === "mid") return item.freq === 2;
      if (tier === "ext") return item.freq === 1;
      return true;
    });
    const qs = buildBlitzQuestions(pool, tier === "top" ? 14 : 20);
    setBlitzTier(tier);
    setBlitzQs(qs);
    setBIdx(0);
    setBAnswers({});
    setBlitzStarted(true);
    setBlitzDone(false);
  };

  const currentSentenceQ = quizItems[qIdx];
  const currentSentenceSel = qAnswers[qIdx];
  const sentenceCorrectCount = Object.entries(qAnswers).filter(
    ([idx, sel]) => quizItems[Number(idx)]?.correctIndex === sel
  ).length;

  const currentBlitzQ = blitzQs[bIdx];
  const currentBlitzSel = bAnswers[bIdx];
  const blitzCorrectCount = Object.entries(bAnswers).filter(
    ([idx, sel]) => blitzQs[Number(idx)]?.correctIndex === sel
  ).length;

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
          <h2 className="sera-aurora-text text-sm font-black sm:text-base">
            Kanji N3 — 282 Từ Trúng Tủ JLPT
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
            Bảng 282 Kanji
          </button>
          <button
            type="button"
            onClick={() => setTab("jlpt-quiz")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "jlpt-quiz"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Trắc nghiệm JLPT (30 câu)
          </button>
          <button
            type="button"
            onClick={() => setTab("blitz")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              tab === "blitz"
                ? "bg-zinc-900 text-white shadow-sm"
                : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Quét nhanh 282 từ
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: BẢNG 282 KANJI TRÚNG TỦ                                    */}
      {/* ================================================================= */}
      {tab === "table" && (
        <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
          {/* Tier Filter + Recall Toggle + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "top", label: "Siêu tủ XH 3–4 (14 từ)" },
                  { id: "mid", label: "Tủ mạnh XH 2 (66 từ)" },
                  { id: "ext", label: "Mở rộng XH 1 (202 từ)" },
                  { id: "all", label: "Tất cả (282 từ)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFreqFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    freqFilter === f.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHideAnswers((v) => !v);
                  setRevealedStts({});
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all ${
                  hideAnswers
                    ? "border-amber-400 bg-amber-100 text-amber-950"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                }`}
              >
                {hideAnswers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {hideAnswers ? "Đang che đáp án (bấm hàng để mở)" : "Che cách đọc tự dò bài"}
              </button>

              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm Kanji, Hán Việt, nghĩa..."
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
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/90 text-[11px] font-black uppercase text-zinc-500">
                  <th className="w-12 px-3 py-2.5">STT</th>
                  <th className="w-32 px-3 py-2.5">Kanji</th>
                  <th className="w-36 px-3 py-2.5">Cách đọc</th>
                  <th className="px-3 py-2.5">Nghĩa & Mẹo nhớ</th>
                  <th className="w-36 px-3 py-2.5">Hán Việt</th>
                  <th className="w-20 px-3 py-2.5 text-center">XH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredKanji.map((item) => {
                  const isHidden = hideAnswers && !revealedStts[item.stt];
                  return (
                    <tr
                      key={item.stt}
                      onClick={() => {
                        if (hideAnswers) {
                          setRevealedStts((prev) => ({
                            ...prev,
                            [item.stt]: !prev[item.stt],
                          }));
                        }
                      }}
                      className={`hover:bg-zinc-50/80 ${hideAnswers ? "cursor-pointer" : ""}`}
                    >
                      <td className="px-3 py-2.5 font-mono text-[11px] font-bold text-zinc-400">
                        {item.stt}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-jp text-base font-black text-zinc-950">
                            {item.kanji}
                          </span>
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
                      <td className="px-3 py-2.5">
                        {isHidden ? (
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-400">
                            Bấm để xem
                          </span>
                        ) : (
                          <span className="font-jp text-sm font-bold text-sky-800">
                            {item.reading}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {isHidden ? (
                          <span className="text-[11px] text-zinc-300">••••••</span>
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
                      <td className="px-3 py-2.5 font-bold uppercase text-zinc-600">
                        {item.hanViet}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-black ${getFreqBadge(item.freq)}`}
                        >
                          {item.freq} lần
                        </span>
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
      {/* TAB 2: TRẮC NGHIỆM CHUẨN JLPT (問題1 & 問題2)                      */}
      {/* ================================================================= */}
      {tab === "jlpt-quiz" && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Cả 問題1 & 問題2 (30 câu)" },
                  { id: 1, label: "問題1: Đọc Kanji (18 câu)" },
                  { id: 2, label: "問題2: Chọn Kanji (12 câu)" },
                ] as const
              ).map((m) => (
                <button
                  key={String(m.id)}
                  type="button"
                  onClick={() => startSentenceQuiz(m.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    mondaiFilter === m.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startSentenceQuiz(mondaiFilter)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
            >
              <Shuffle className="h-3.5 w-3.5" /> Trộn lại đề
            </button>
          </div>

          {quizDone ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
                <Trophy className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-black text-zinc-950">
                Hoàn thành: {sentenceCorrectCount} / {quizItems.length} câu đúng (
                {Math.round((sentenceCorrectCount / Math.max(1, quizItems.length)) * 100)}%)
              </h3>
              <button
                type="button"
                onClick={() => startSentenceQuiz(mondaiFilter)}
                className="btn-3d-meadow px-5 py-2 text-xs font-black"
              >
                <RotateCcw className="h-4 w-4" /> Làm lại bộ câu hỏi
              </button>
            </div>
          ) : currentSentenceQ ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
                    Câu {qIdx + 1} / {quizItems.length}
                  </span>
                  <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-sky-900">
                    {currentSentenceQ.mondai === 1
                      ? "問題1 • Chọn cách đọc đúng"
                      : "問題2 • Chọn chữ Kanji đúng"}
                  </span>
                </div>
                <span className="text-emerald-700">
                  Đúng: {sentenceCorrectCount}/{quizItems.length}
                </span>
              </div>

              <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-5">
                <p className="font-jp text-lg font-black leading-relaxed text-zinc-950 sm:text-xl">
                  {currentSentenceQ.before}
                  <span className="mx-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 underline decoration-rose-500 decoration-2 underline-offset-4">
                    {currentSentenceQ.target}
                  </span>
                  {currentSentenceQ.after}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentSentenceQ.options.map((opt, idx) => {
                  const answered = currentSentenceSel !== undefined;
                  const isCorrect = idx === currentSentenceQ.correctIndex;
                  const isSelected = currentSentenceSel === idx;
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
                      key={`${currentSentenceQ.id}-${idx}`}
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
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-xs font-black text-zinc-700">
                          {idx + 1}
                        </span>
                        <span className="font-jp text-lg font-black">{opt}</span>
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

              {currentSentenceSel !== undefined && (
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/90 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-black text-zinc-900">
                      Hán Việt: <span className="text-rose-700">{currentSentenceQ.hanViet}</span> •
                      Nghĩa: {currentSentenceQ.meaningVi}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(
                          `${currentSentenceQ.before}${currentSentenceQ.options[currentSentenceQ.correctIndex]}${currentSentenceQ.after}`,
                          { rate: speechRate }
                        )
                      }
                      className="btn-3d-sky px-2.5 py-1 text-xs"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe câu
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-zinc-700">
                    {currentSentenceQ.translationVi}
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {currentSentenceQ.explanation}
                  </p>
                  <div className="flex justify-end pt-1">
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

      {/* ================================================================= */}
      {/* TAB 3: QUÉT NHANH TOÀN BỘ 282 KANJI (BLITZ DRILL)                 */}
      {/* ================================================================= */}
      {tab === "blitz" && (
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "top", label: "Siêu tủ XH 3–4 (14 câu)" },
                  { id: "mid", label: "Tủ mạnh XH 2 (20 câu)" },
                  { id: "ext", label: "Mở rộng XH 1 (20 câu)" },
                  { id: "all", label: "Trộn 282 từ (20 câu)" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => startBlitz(t.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                    blitzTier === t.id && blitzStarted
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {!blitzStarted ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm font-bold text-zinc-700">
                Chọn 1 nhóm tần suất bên trên để quét phản xạ 4 đáp án trên kho 282 Kanji N3.
              </p>
              <button
                type="button"
                onClick={() => startBlitz("top")}
                className="btn-3d-meadow px-5 py-2.5 text-xs font-black"
              >
                <Flame className="h-4 w-4" /> Quét ngay 14 từ Siêu tủ XH 3–4
              </button>
            </div>
          ) : blitzDone ? (
            <div className="space-y-4 py-6 text-center">
              <p className="text-2xl font-black text-zinc-950">
                {blitzCorrectCount} / {blitzQs.length} câu đúng (
                {Math.round((blitzCorrectCount / Math.max(1, blitzQs.length)) * 100)}%)
              </p>
              <button
                type="button"
                onClick={() => startBlitz(blitzTier)}
                className="btn-3d-meadow px-5 py-2 text-xs font-black"
              >
                <Shuffle className="h-4 w-4" /> Quét vòng mới
              </button>
            </div>
          ) : currentBlitzQ ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white">
                  Câu {bIdx + 1} / {blitzQs.length}
                </span>
                <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
                  {currentBlitzQ.mode === "reading"
                    ? "Chọn cách đọc Hiragana đúng"
                    : "Chọn nghĩa tiếng Việt đúng"}
                </span>
                <span className="text-emerald-700">Đúng: {blitzCorrectCount}</span>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50/80 py-7">
                <span
                  className={`mb-2 rounded border px-2 py-0.5 text-[10px] font-black ${getFreqBadge(currentBlitzQ.entry.freq)}`}
                >
                  STT #{currentBlitzQ.entry.stt} • XH {currentBlitzQ.entry.freq} lần •{" "}
                  {currentBlitzQ.entry.hanViet}
                </span>
                <p className="font-jp text-4xl font-black text-zinc-950">
                  {currentBlitzQ.entry.kanji}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentBlitzQ.options.map((opt, idx) => {
                  const answered = currentBlitzSel !== undefined;
                  const isCorrect = idx === currentBlitzQ.correctIndex;
                  const isSelected = currentBlitzSel === idx;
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
                      key={`${currentBlitzQ.entry.stt}-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setBAnswers((prev) => ({ ...prev, [bIdx]: idx }));
                        if (isCorrect) {
                          playSfx("correct");
                          addXp(8);
                        } else {
                          playSfx("wrong");
                        }
                      }}
                      className={`rounded-xl border-2 px-4 py-3 text-left text-sm font-black transition-all ${cls}`}
                    >
                      <span className="font-jp">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {currentBlitzSel !== undefined && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs">
                  <div>
                    <p className="font-black text-zinc-900">
                      <span className="font-jp">{currentBlitzQ.entry.kanji}</span> (
                      <span className="font-jp text-sky-700">{currentBlitzQ.entry.reading}</span>) ={" "}
                      {currentBlitzQ.entry.meaningVi}
                    </p>
                    {currentBlitzQ.entry.tip && (
                      <p className="mt-0.5 font-semibold text-amber-800">
                        💡 {currentBlitzQ.entry.tip}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakJapanese(currentBlitzQ.entry.reading, { rate: speechRate })
                      }
                      className="rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:border-zinc-900"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (bIdx + 1 < blitzQs.length) setBIdx(bIdx + 1);
                        else setBlitzDone(true);
                      }}
                      className="btn-3d-meadow px-4 py-1.5 text-xs"
                    >
                      {bIdx + 1 < blitzQs.length ? "Tiếp theo" : "Tổng kết"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
