"use client";

import React, { useMemo, useState, useEffect } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Shuffle,
  Volume2,
  Trophy,
  Keyboard,
  ListChecks,
  HelpCircle,
  Send,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { BookSlug, LessonData } from "@/types/dekiru";
import { getBookBySlug } from "@/data/books";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface GrammarCheckStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteCheck?: (scorePct: number) => void;
}

interface GrammarMcq {
  id: string;
  kind: "practice" | "meaning" | "formation" | "cloze" | "translate";
  badge: string;
  prompt: string;
  promptJp?: string;
  promptVi?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface GrammarTypedItem {
  id: string;
  kind: "cloze-type" | "translate-type" | "essay-bank";
  badge: string;
  patternLabel: string;
  prompt: string;
  sentenceWithBlank?: string;
  hint?: string;
  expectedJp: string;
  expectedKana?: string;
  meaningVi?: string;
  keyToken?: string;
}

interface TypedGrade {
  scorePct: number;
  status: "correct" | "partial" | "wrong";
  feedback: string;
}

// Common Japanese grammar markers sorted longest-first for clean cloze extraction
const GRAMMAR_MARKERS = [
  "いらっしゃいますか",
  "いらっしゃいます",
  "よろしくおねがいいたします",
  "よろしくお願いいたします",
  "といういみですか",
  "どういう意味ですか",
  "てしまいました",
  "てしまって",
  "ていただきました",
  "てくださいました",
  "てくれました",
  "てもらいました",
  "てあげました",
  "てみてもいいですか",
  "てみましょう",
  "させられました",
  "させてください",
  "させてもらえ",
  "ようと思っています",
  "ようと思います",
  "ようになりました",
  "なくなりました",
  "ようにしています",
  "ようにします",
  "ておきました",
  "ておきます",
  "かもしれません",
  "かもしれない",
  "ほうがいいですよ",
  "ほうがいいです",
  "なければなりません",
  "てはいけません",
  "ことができます",
  "ご覧になりました",
  "召し上がって",
  "おっしゃいます",
  "なさいますか",
  "なさいます",
  "まいります",
  "申します",
  "つもりです",
  "かどうか",
  "によって",
  "によると",
  "そうです",
  "すぎます",
  "すぎて",
  "やすいです",
  "にくいです",
  "得意です",
  "苦手です",
  "ために、",
  "ために",
  "ように、",
  "ように",
  "のに、",
  "なら、",
  "という",
  "できます",
  "し、",
  "たり、",
  "ので、",
  "から、",
  "ながら",
  "たら、",
  "れば、",
];

const CLOZE_DISTRACTOR_POOL = [
  "ために",
  "ように",
  "のに、",
  "なら、",
  "かどうか",
  "つもりです",
  "によって",
  "によると",
  "すぎます",
  "やすいです",
  "にくいです",
  "ておきます",
  "てしまいました",
  "かもしれません",
  "ほうがいいです",
  "ようになりました",
  "ようにしています",
  "てくれました",
  "てもらいました",
  "てくださいました",
  "ていただきました",
  "申します",
  "まいります",
  "いらっしゃいます",
  "という",
  "そうです",
  "できます",
  "し、",
  "たり、",
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeJp(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s　。、.,!！?？「」『』（）()・〜～ー\-]/g, "")
    .trim();
}

/** Longest Common Subsequence length for fair Japanese typing evaluation */
function lcsLen(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;
  let prev = new Array<number>(n + 1).fill(0);
  let curr = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) curr[j] = prev[j - 1] + 1;
      else curr[j] = Math.max(prev[j], curr[j - 1]);
    }
    [prev, curr] = [curr, prev];
    curr.fill(0);
  }
  return prev[n];
}

function gradeTypedJapanese(
  userInput: string,
  expectedJp: string,
  expectedKana?: string,
  keyToken?: string
): TypedGrade {
  const u = normalizeJp(userInput);
  if (!u) {
    return {
      scorePct: 0,
      status: "wrong",
      feedback: "Bạn chưa nhập câu trả lời.",
    };
  }

  const targets = [normalizeJp(expectedJp)];
  if (expectedKana) targets.push(normalizeJp(expectedKana));

  let bestSim = 0;
  for (const t of targets) {
    if (!t) continue;
    if (u === t) {
      bestSim = 100;
      break;
    }
    const lcs = lcsLen(u, t);
    const f1 = (2 * lcs) / (u.length + t.length);
    bestSim = Math.max(bestSim, Math.round(f1 * 100));
  }

  // Slight bonus if the user clearly used the target grammar token in a longer essay sentence
  const normKey = keyToken ? normalizeJp(keyToken) : "";
  const hasKey = normKey.length >= 2 && u.includes(normKey);
  if (hasKey && bestSim >= 55 && bestSim < 80) {
    bestSim = Math.min(86, bestSim + 10);
  }

  if (bestSim >= 78) {
    return {
      scorePct: bestSim,
      status: "correct",
      feedback:
        bestSim === 100
          ? "Chính xác tuyệt đối!"
          : "Rất tốt! Đúng cấu trúc ngữ pháp và nội dung câu.",
    };
  }
  if (bestSim >= 55) {
    return {
      scorePct: bestSim,
      status: "partial",
      feedback: hasKey
        ? "Đúng mẫu ngữ pháp nhưng còn sai/thiếu vài từ trong câu — xem đối chiếu bên dưới."
        : "Gần đúng — hãy đối chiếu lại trợ từ và cấu trúc ngữ pháp chuẩn bên dưới.",
    };
  }
  return {
    scorePct: bestSim,
    status: "wrong",
    feedback: "Chưa khớp đáp án chuẩn — hãy xem đáp án mẫu và thử gõ lại để nhớ chắc mẫu ngữ pháp.",
  };
}

function findGrammarMarkerInSentence(jp: string): string | null {
  for (const marker of GRAMMAR_MARKERS) {
    if (jp.includes(marker)) {
      return marker;
    }
  }
  return null;
}

export function GrammarCheckStudio({
  lesson,
  bookSlug,
  onCompleteCheck,
}: GrammarCheckStudioProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const [subMode, setSubMode] = useState<"mcq" | "typed">("mcq");
  const [seed, setSeed] = useState(0);

  // Pull sibling grammar items from the same book for realistic distractors
  const book = getBookBySlug(bookSlug);
  const allBookGrammar = useMemo(() => {
    if (!book) return lesson.grammar;
    return book.lessons.flatMap((l) => l.grammar);
  }, [book, lesson.grammar]);

  // ==================== BUILD 10–16 MCQ QUESTIONS ====================
  const mcqList = useMemo<GrammarMcq[]>(() => {
    void seed;
    const out: GrammarMcq[] = [];

    // 1. Existing curated grammar/particle/order practice questions
    lesson.practice
      .filter((p) => p.type === "grammar" || p.type === "particle" || p.type === "order")
      .forEach((p, idx) => {
        out.push({
          id: `curated-${p.id}-${idx}`,
          kind: "practice",
          badge: "Vận dụng ngữ pháp",
          prompt: p.prompt,
          promptJp: p.promptKana,
          options: p.options,
          correctIndex: p.correctIndex,
          explanation: p.explanation,
        });
      });

    // 2. For each grammar pattern -> Meaning MCQ + Formation MCQ
    const otherMeanings = Array.from(
      new Set(allBookGrammar.map((g) => g.meaning).filter(Boolean))
    );
    const otherFormations = Array.from(
      new Set(allBookGrammar.map((g) => g.formation).filter(Boolean))
    );

    lesson.grammar.forEach((g) => {
      // Pattern -> Meaning
      const wrongM = shuffle(otherMeanings.filter((m) => m !== g.meaning)).slice(0, 3);
      if (wrongM.length === 3) {
        const opts = shuffle([g.meaning, ...wrongM]);
        out.push({
          id: `mean-${g.id}`,
          kind: "meaning",
          badge: "Ý nghĩa mẫu câu",
          prompt: `Mẫu ngữ pháp 「${g.pattern}」 diễn tả ý nghĩa nào sau đây?`,
          options: opts,
          correctIndex: opts.indexOf(g.meaning),
          explanation: `${g.pattern}: ${g.meaning}. ${g.explanation}`,
        });
      }

      // Pattern -> Formation
      const wrongF = shuffle(otherFormations.filter((f) => f !== g.formation)).slice(0, 3);
      if (wrongF.length === 3) {
        const opts = shuffle([g.formation, ...wrongF]);
        out.push({
          id: `form-${g.id}`,
          kind: "formation",
          badge: "Cấu trúc kết hợp",
          prompt: `Cách kết hợp (cấu trúc) đúng của mẫu 「${g.pattern}」 là gì?`,
          options: opts,
          correctIndex: opts.indexOf(g.formation),
          explanation: `Cấu trúc chuẩn: ${g.formation}`,
        });
      }
    });

    // 3. Contextual Cloze & Sentence Meaning MCQs from authentic grammar examples
    const allBookExampleVi = Array.from(
      new Set(allBookGrammar.flatMap((g) => g.examples.map((e) => e.vi)).filter(Boolean))
    );

    lesson.grammar.forEach((g) => {
      g.examples.forEach((ex, eIdx) => {
        const marker = findGrammarMarkerInSentence(ex.jp);
        if (marker) {
          const masked = ex.jp.replace(marker, "（　　　）");
          const distractors = shuffle(
            CLOZE_DISTRACTOR_POOL.filter(
              (d) => d !== marker && !ex.jp.includes(d)
            )
          ).slice(0, 3);
          if (distractors.length === 3) {
            const opts = shuffle([marker, ...distractors]);
            out.push({
              id: `cloze-${g.id}-${eIdx}`,
              kind: "cloze",
              badge: "Điền ngữ pháp vào câu",
              prompt: `Chọn cụm từ đúng điền vào chỗ trống (${g.pattern}):`,
              promptJp: masked,
              promptVi: `Nghĩa: "${ex.vi}"`,
              audioText: ex.jp,
              options: opts,
              correctIndex: opts.indexOf(marker),
              explanation: `Câu hoàn chỉnh: ${ex.jp} (${ex.vi})`,
            });
            return;
          }
        }

        // Fallback: Japanese sentence -> Vietnamese meaning MCQ
        const wrongVi = shuffle(allBookExampleVi.filter((v) => v !== ex.vi)).slice(0, 3);
        if (wrongVi.length === 3) {
          const opts = shuffle([ex.vi, ...wrongVi]);
          out.push({
            id: `trans-${g.id}-${eIdx}`,
            kind: "translate",
            badge: "Hiểu nghĩa câu ví dụ",
            prompt: "Câu tiếng Nhật dưới đây có nghĩa tiếng Việt đúng là gì?",
            promptJp: ex.jp,
            audioText: ex.jp,
            options: opts,
            correctIndex: opts.indexOf(ex.vi),
            explanation: `${ex.jp} (${ex.kana}) → ${ex.vi}`,
          });
        }
      });
    });

    // Cap between 10 and 16 questions so every lesson is thorough yet crisp
    return shuffle(out).slice(0, Math.min(16, out.length));
  }, [lesson, allBookGrammar, seed]);

  // ==================== BUILD 8–12 TYPED ESSAY QUESTIONS ====================
  const typedList = useMemo<GrammarTypedItem[]>(() => {
    void seed;
    const out: GrammarTypedItem[] = [];

    // 1. Cloze typing for each grammar pattern
    lesson.grammar.forEach((g) => {
      const exWithMarker = g.examples.find((ex) => findGrammarMarkerInSentence(ex.jp));
      if (exWithMarker) {
        const marker = findGrammarMarkerInSentence(exWithMarker.jp)!;
        const cleanMarker = marker.replace(/[、。]$/g, "");
        out.push({
          id: `t-cloze-${g.id}`,
          kind: "cloze-type",
          badge: "Gõ điền khuyết ngữ pháp",
          patternLabel: g.pattern,
          prompt: `Gõ phần tiếng Nhật còn thiếu vào chỗ trống (có thể gõ Kanji hoặc Hiragana):`,
          sentenceWithBlank: exWithMarker.jp.replace(cleanMarker, "（　　　）"),
          hint: `Gợi ý cấu trúc: ${g.formation}`,
          expectedJp: cleanMarker,
          meaningVi: exWithMarker.vi,
          keyToken: cleanMarker,
        });
      }

      // 2. Full sentence translation typing (pick the second example if available, else first)
      const exForTrans = g.examples[1] ?? g.examples[0];
      if (exForTrans) {
        const marker = findGrammarMarkerInSentence(exForTrans.jp) ?? undefined;
        out.push({
          id: `t-trans-${g.id}`,
          kind: "translate-type",
          badge: "Gõ dịch câu Việt → Nhật",
          patternLabel: g.pattern,
          prompt: `Dịch câu sau sang tiếng Nhật bằng mẫu 「${g.pattern}」: "${exForTrans.vi}"`,
          hint: `Cấu trúc: ${g.formation} • Bắt đầu bằng: ${exForTrans.kana.slice(0, 6)}...`,
          expectedJp: exForTrans.jp,
          expectedKana: exForTrans.kana,
          meaningVi: exForTrans.vi,
          keyToken: marker,
        });
      }
    });

    // 3. Curated grammar/translation prompts from essayBank
    lesson.essayBank
      .filter((e) => e.category === "grammar" || e.category === "translation")
      .forEach((e) => {
        out.push({
          id: `t-essay-${e.id}`,
          kind: "essay-bank",
          badge: "Tự luận ứng dụng",
          patternLabel: e.category === "grammar" ? "Ngữ pháp bài học" : "Dịch câu ứng dụng",
          prompt: e.question,
          hint: e.hint ?? "Hãy gõ bằng tiếng Nhật (Hiragana hoặc Kanji đều được chấm điểm).",
          expectedJp: e.answer,
        });
      });

    return out.slice(0, Math.min(12, out.length));
  }, [lesson, seed]);

  // ==================== MCQ INTERACTIVE STATE ====================
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState(false);

  // ==================== TYPED ESSAY STATE ====================
  const [typedInputs, setTypedInputs] = useState<Record<string, string>>({});
  const [typedHintsShown, setTypedHintsShown] = useState<Record<string, boolean>>({});
  const [typedGrades, setTypedGrades] = useState<Record<string, TypedGrade> | null>(null);

  // Reset states on lesson change or shuffle
  useEffect(() => {
    setMcqAnswers({});
    setMcqSubmitted(false);
    setTypedInputs({});
    setTypedHintsShown({});
    setTypedGrades(null);
  }, [lesson.lessonNumber, bookSlug, seed]);

  const mcqAnsweredCount = Object.keys(mcqAnswers).length;
  const mcqCorrectCount = mcqSubmitted
    ? mcqList.filter((q) => mcqAnswers[q.id] === q.correctIndex).length
    : 0;

  const handleSubmitMcq = () => {
    setMcqSubmitted(true);
    let correct = 0;
    mcqList.forEach((q) => {
      const picked = mcqAnswers[q.id];
      if (picked === q.correctIndex) {
        correct++;
      } else {
        addMistake({
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          prompt: q.promptJp ? `${q.prompt} ${q.promptJp}` : q.prompt,
          correctAnswer: q.options[q.correctIndex],
          userAnswer: picked !== undefined ? q.options[picked] : "(Bỏ trống)",
          explanation: q.explanation,
        });
      }
    });
    const pct = Math.round((correct / Math.max(mcqList.length, 1)) * 100);
    addXp(Math.max(10, correct * 2), {
      bookSlug,
      lessonNumber: lesson.lessonNumber,
      section: "grammar",
      testScore: pct,
    });
    onCompleteCheck?.(pct);
    if (pct >= 75) {
      playSfx("celebrate");
      confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 } });
    } else {
      playSfx("correct");
    }
  };

  const handleSubmitTyped = () => {
    const nextGrades: Record<string, TypedGrade> = {};
    let totalPoints = 0;

    typedList.forEach((item) => {
      const grade = gradeTypedJapanese(
        typedInputs[item.id] ?? "",
        item.expectedJp,
        item.expectedKana,
        item.keyToken
      );
      nextGrades[item.id] = grade;
      if (grade.status === "correct") totalPoints += 1;
      else if (grade.status === "partial") totalPoints += 0.5;
      else {
        addMistake({
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          prompt: item.prompt,
          correctAnswer: item.expectedJp,
          userAnswer: typedInputs[item.id]?.trim() || "(Bỏ trống)",
          explanation: item.meaningVi
            ? `${item.expectedJp} (${item.expectedKana ?? ""}) — ${item.meaningVi}`
            : item.expectedJp,
        });
      }
    });

    setTypedGrades(nextGrades);
    const pct = Math.round((totalPoints / Math.max(typedList.length, 1)) * 100);
    addXp(Math.max(10, Math.round(totalPoints * 3)), {
      bookSlug,
      lessonNumber: lesson.lessonNumber,
      section: "grammar",
      testScore: pct,
    });
    onCompleteCheck?.(pct);
    if (pct >= 75) {
      playSfx("celebrate");
      confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 } });
    } else {
      playSfx("correct");
    }
  };

  const typedScorePoints = typedGrades
    ? Object.values(typedGrades).reduce(
        (sum, g) => sum + (g.status === "correct" ? 1 : g.status === "partial" ? 0.5 : 0),
        0
      )
    : 0;

  return (
    <div className="space-y-5">
      {/* Header Switcher: MCQ vs Typed Essay */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubMode("mcq")}
            className={subMode === "mcq" ? "btn-3d-lavender text-xs" : "btn-3d-white text-xs"}
          >
            <ListChecks className="h-4 w-4" />
            Trắc nghiệm hiểu bài ({mcqList.length} câu)
          </button>
          <button
            type="button"
            onClick={() => setSubMode("typed")}
            className={subMode === "typed" ? "btn-3d-sky text-xs" : "btn-3d-white text-xs"}
          >
            <Keyboard className="h-4 w-4" />
            Đánh máy trả lời tự luận ({typedList.length} câu)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="btn-3d-white text-xs"
        >
          <Shuffle className="h-3.5 w-3.5" /> Trộn lại câu hỏi
        </button>
      </div>

      {/* ==================== MODE 1: GRAMMAR MCQ ==================== */}
      {subMode === "mcq" && (
        <div className="space-y-4">
          {mcqSubmitted && (
            <div className="card-3d flex flex-wrap items-center justify-between gap-4 border-2 border-purple-200 bg-purple-50/70 p-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-purple-600 font-black text-white shadow-sm">
                  <span className="text-xl leading-none">
                    {mcqCorrectCount}/{mcqList.length}
                  </span>
                  <span className="mt-0.5 text-[10px]">
                    {Math.round((mcqCorrectCount / Math.max(mcqList.length, 1)) * 100)}%
                  </span>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-base font-black text-zinc-900">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    Hoàn thành Trắc nghiệm Ngữ pháp Bài {lesson.lessonNumber}
                  </p>
                  <p className="text-xs font-semibold text-zinc-600">
                    Xem giải thích chi tiết từng câu bên dưới hoặc bấm làm lại để nâng điểm tuyệt đối.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMcqAnswers({});
                  setMcqSubmitted(false);
                  setSeed((s) => s + 1);
                }}
                className="btn-3d-sky text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Làm lại bộ đề mới
              </button>
            </div>
          )}

          {mcqList.map((q, idx) => {
            const chosen = mcqAnswers[q.id];
            const isCorrect = mcqSubmitted && chosen === q.correctIndex;
            const isWrong = mcqSubmitted && chosen !== q.correctIndex;

            return (
              <div
                key={q.id}
                className={`card-3d space-y-3 border-2 p-5 ${
                  isCorrect
                    ? "border-emerald-200"
                    : isWrong
                    ? "border-rose-200"
                    : "border-transparent"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-purple-100 px-2.5 py-0.5 text-[11px] font-black text-purple-700">
                        Câu {idx + 1} / {mcqList.length}
                      </span>
                      <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
                        {q.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-extrabold text-zinc-900">{q.prompt}</p>
                    {q.promptJp && (
                      <p className="font-jp mt-1.5 rounded-xl bg-amber-50/80 px-3.5 py-2 text-base font-black text-zinc-900">
                        {q.promptJp}
                      </p>
                    )}
                    {q.promptVi && (
                      <p className="mt-1 text-xs font-bold text-emerald-700">{q.promptVi}</p>
                    )}
                  </div>

                  {q.audioText && (
                    <button
                      type="button"
                      onClick={() => speakJapanese(q.audioText!, { rate: speechRate })}
                      className="btn-3d-sky shrink-0 px-2.5 py-2"
                      title="Nghe câu mẫu"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = chosen === optIdx;
                    let cls =
                      "border-zinc-200 bg-white/90 text-zinc-800 hover:border-purple-300 hover:bg-purple-50/40";
                    if (mcqSubmitted) {
                      if (optIdx === q.correctIndex) {
                        cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
                      } else if (selected) {
                        cls = "border-rose-400 bg-rose-50 text-rose-900";
                      } else {
                        cls = "border-zinc-100 bg-zinc-50/60 text-zinc-400";
                      }
                    } else if (selected) {
                      cls = "border-purple-500 bg-purple-50 text-purple-900 shadow-sm";
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={mcqSubmitted}
                        onClick={() =>
                          setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition-all ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/5 text-[11px] font-black">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="font-jp leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {mcqSubmitted && (
                  <div
                    className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                      isCorrect
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-rose-50 text-rose-800"
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}

          {!mcqSubmitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/85 p-4">
              <span className="text-xs font-bold text-zinc-600">
                Đã chọn đáp án:{" "}
                <strong className="text-purple-700">
                  {mcqAnsweredCount} / {mcqList.length} câu
                </strong>
              </span>
              <button
                type="button"
                onClick={handleSubmitMcq}
                className="btn-3d-meadow px-5 py-2.5 text-xs font-black"
              >
                <Send className="h-4 w-4" /> Nộp bài & Chấm điểm Trắc nghiệm
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODE 2: TYPED ESSAY ==================== */}
      {subMode === "typed" && (
        <div className="space-y-4">
          {typedGrades && (
            <div className="card-3d flex flex-wrap items-center justify-between gap-4 border-2 border-sky-200 bg-sky-50/70 p-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-sky-600 font-black text-white shadow-sm">
                  <span className="text-lg leading-none">
                    {typedScorePoints}/{typedList.length}
                  </span>
                  <span className="mt-0.5 text-[10px]">
                    {Math.round((typedScorePoints / Math.max(typedList.length, 1)) * 100)}%
                  </span>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-base font-black text-zinc-900">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Kết quả Đánh máy Tự luận Ngữ pháp
                  </p>
                  <p className="text-xs font-semibold text-zinc-600">
                    Hệ thống tự so khớp cả Kanji lẫn Hiragana và chấm theo độ chuẩn cấu trúc ngữ pháp.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTypedInputs({});
                  setTypedGrades(null);
                }}
                className="btn-3d-sky text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Gõ lại toàn bộ
              </button>
            </div>
          )}

          {typedList.map((item, idx) => {
            const val = typedInputs[item.id] ?? "";
            const grade = typedGrades?.[item.id];
            const showHint = Boolean(typedHintsShown[item.id]);

            return (
              <div
                key={item.id}
                className={`card-3d space-y-3 border-2 p-5 ${
                  grade?.status === "correct"
                    ? "border-emerald-200"
                    : grade?.status === "partial"
                    ? "border-amber-200"
                    : grade?.status === "wrong"
                    ? "border-rose-200"
                    : "border-transparent"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-sky-700">
                        Tự luận {idx + 1} / {typedList.length}
                      </span>
                      <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
                        {item.badge}
                      </span>
                      <span className="rounded-lg bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                        {item.patternLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-extrabold text-zinc-900">{item.prompt}</p>
                  </div>

                  {item.hint && (
                    <button
                      type="button"
                      onClick={() =>
                        setTypedHintsShown((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showHint ? "Ẩn gợi ý" : "Gợi ý"}
                    </button>
                  )}
                </div>

                {item.sentenceWithBlank && (
                  <div className="rounded-xl bg-amber-50/80 px-4 py-2.5">
                    <p className="font-jp text-base font-black text-zinc-900">
                      {item.sentenceWithBlank}
                    </p>
                    {item.meaningVi && (
                      <p className="mt-0.5 text-xs font-bold text-emerald-700">
                        Nghĩa: {item.meaningVi}
                      </p>
                    )}
                  </div>
                )}

                {showHint && item.hint && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2 text-xs font-semibold text-amber-900">
                    💡 {item.hint}
                  </div>
                )}

                <div>
                  {item.kind === "cloze-type" ? (
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setTypedInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Gõ phần tiếng Nhật còn thiếu (VD: できます, ために...)..."
                      className="font-jp w-full rounded-xl border-2 border-zinc-200 bg-white px-4 py-2.5 text-sm font-bold text-zinc-900 outline-none focus:border-sky-500"
                    />
                  ) : (
                    <textarea
                      rows={2}
                      value={val}
                      onChange={(e) =>
                        setTypedInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Gõ câu trả lời tiếng Nhật của bạn (chấp nhận cả Kanji và Hiragana)..."
                      className="font-jp w-full rounded-xl border-2 border-zinc-200 bg-white px-4 py-2.5 text-sm font-bold text-zinc-900 outline-none focus:border-sky-500"
                    />
                  )}
                </div>

                {grade && (
                  <div
                    className={`space-y-2 rounded-xl p-3.5 text-xs ${
                      grade.status === "correct"
                        ? "bg-emerald-50 text-emerald-900"
                        : grade.status === "partial"
                        ? "bg-amber-50 text-amber-900"
                        : "bg-rose-50 text-rose-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-extrabold">
                        {grade.status === "correct" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : grade.status === "partial" ? (
                          <BookOpen className="h-4 w-4 text-amber-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                        {grade.feedback}
                      </span>
                      <span className="rounded-lg bg-white/80 px-2 py-0.5 font-black">
                        Khớp {grade.scorePct}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg bg-white/80 px-3 py-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-zinc-500">
                          Đáp án mẫu chuẩn
                        </p>
                        <p className="font-jp text-sm font-black text-zinc-900">
                          {item.expectedJp}
                        </p>
                        {item.expectedKana && (
                          <p className="font-jp text-[11px] font-semibold text-zinc-500">
                            {item.expectedKana}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(item.expectedJp, { rate: speechRate })}
                        className="rounded-lg bg-sky-100 p-2 text-sky-700 hover:bg-sky-200"
                        title="Nghe đáp án mẫu"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/85 p-4">
            <span className="text-xs font-bold text-zinc-600">
              Đã gõ:{" "}
              <strong className="text-sky-700">
                {typedList.filter((t) => (typedInputs[t.id] ?? "").trim().length > 0).length} /{" "}
                {typedList.length} câu
              </strong>
            </span>
            <button
              type="button"
              onClick={handleSubmitTyped}
              className="btn-3d-meadow px-5 py-2.5 text-xs font-black"
            >
              <Send className="h-4 w-4" /> Nộp bài & Chấm câu Tự luận
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
