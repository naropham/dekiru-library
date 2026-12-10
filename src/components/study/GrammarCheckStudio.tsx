"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  History,
  Keyboard,
  ListChecks,
  RotateCcw,
  Send,
  ShieldAlert,
  Shuffle,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import {
  ALL_GRAMMAR_QUESTION_TYPES,
  GRAMMAR_QUESTION_TYPE_META,
  GrammarBankQuestion,
  GrammarQuestionType,
  drawBalancedGrammarPack,
  getGrammarQuestionBank,
} from "@/lib/grammarQuizBank";
import type { QuizDifficultyFilter } from "@/lib/vocabQuizBank";
import {
  LessonQuizAttemptRecord,
  clearLessonQuizCategoryHistory,
  deleteLessonQuizAttempt,
  loadLessonQuizHistory,
  saveLessonQuizAttempt,
} from "@/lib/lessonQuizHistory";
import { LessonQuizHistoryPanel } from "@/components/study/LessonQuizHistoryPanel";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";
import { QuizExplanationCard } from "@/components/study/QuizExplanationCard";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface GrammarCheckStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteCheck?: (scorePct: number) => void;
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

interface AnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
}

const PACK_SIZES = [10, 15, 20, 30, 50] as const;

const TYPED_MARKERS = [
  "いらっしゃいますか",
  "いらっしゃいます",
  "てしまいました",
  "ていただきました",
  "てくださいました",
  "てくれました",
  "てもらいました",
  "てあげました",
  "ようになりました",
  "ようにしています",
  "ておきます",
  "かもしれません",
  "ほうがいいです",
  "なければなりません",
  "てはいけません",
  "ことができます",
  "つもりです",
  "かどうか",
  "によって",
  "によると",
  "そうです",
  "すぎます",
  "やすいです",
  "にくいです",
  "ために",
  "ように",
  "のに、",
  "なら、",
  "という",
  "できます",
  "ながら",
  "たら、",
  "れば、",
];

function findTypedMarker(jp: string): string | null {
  for (const marker of TYPED_MARKERS) {
    if (jp.includes(marker)) return marker;
  }
  return null;
}

function normalizeJp(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s　。、.,!！?？「」『』（）()・〜～ー\-]/g, "")
    .trim();
}

function lcsLen(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;
  let prev = new Array<number>(n + 1).fill(0);
  let curr = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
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
    return { scorePct: 0, status: "wrong", feedback: "Bạn chưa nhập câu trả lời." };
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
    feedback: "Chưa khớp đáp án chuẩn — hãy xem đáp án mẫu và thử gõ lại.",
  };
}

function renderGrammarPassage(text: string) {
  // Highlight both （　　　） blanks and ★ Star markers
  const parts = text.split(/(（　　　）|★)/g);
  return parts.map((part, idx) => {
    if (part === "（　　　）") {
      return (
        <span
          key={idx}
          className="mx-1 inline-block rounded-md border border-dashed border-stone-400 bg-[#FAF7F0] px-3 py-0.5 font-sans text-sm font-semibold text-stone-600"
        >
          （　？　）
        </span>
      );
    }
    if (part === "★") {
      return (
        <span
          key={idx}
          className="mx-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#B07A28] bg-[#FBF6EC] text-sm font-bold text-[#6B5437]"
        >
          ★
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function GrammarCheckStudio({
  lesson,
  bookSlug,
  onCompleteCheck,
}: GrammarCheckStudioProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const { data: session, status: authStatus } = useSession();
  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const [subMode, setSubMode] = useState<"mcq" | "typed" | "history">("mcq");
  const fullBank = useMemo(() => getGrammarQuestionBank(lesson), [lesson]);
  const bankTrickyCount = useMemo(() => fullBank.filter((q) => q.isTricky).length, [fullBank]);

  // ==================== 200-Q JLPT MCQ STATE ====================
  const [packSize, setPackSize] = useState<number>(20);
  const [filterType, setFilterType] = useState<GrammarQuestionType | "all">("all");
  const [difficulty, setDifficulty] = useState<QuizDifficultyFilter>("balanced");
  const [questions, setQuestions] = useState<GrammarBankQuestion[]>(() =>
    fullBank.slice(0, Math.min(20, fullBank.length))
  );
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerRecord>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [isRetryWrongMode, setIsRetryWrongMode] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // ==================== HISTORY STATE ====================
  const [history, setHistory] = useState<LessonQuizAttemptRecord[]>([]);
  const startedAtRef = useRef<number>(Date.now());
  const savedPackRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "grammar"));
  }, [authStatus, userScope, bookSlug, lesson.lessonNumber]);

  const startNewPack = useCallback(
    (
      size: number,
      type: GrammarQuestionType | "all",
      diff: QuizDifficultyFilter,
      customQuestions?: GrammarBankQuestion[]
    ) => {
      const drawn = customQuestions ?? drawBalancedGrammarPack(fullBank, size, type, diff);
      setQuestions(drawn);
      setQIdx(0);
      setAnswers({});
      setShowSummary(false);
      setIsRetryWrongMode(Boolean(customQuestions));
      setSubMode("mcq");
      startedAtRef.current = Date.now();
      savedPackRef.current = false;
    },
    [fullBank]
  );

  useEffect(() => {
    startNewPack(packSize, filterType, difficulty);
  }, [packSize, filterType, difficulty, startNewPack]);

  useEffect(() => {
    setShowHint(false);
  }, [qIdx, questions]);

  const currentQ = questions[qIdx];
  const currentRec = answers[qIdx];
  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () => Object.values(answers).filter((a) => a.isCorrect).length,
    [answers]
  );
  const allAnswered = questions.length > 0 && answeredCount >= questions.length;
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const packTrickyStats = useMemo(() => {
    let total = 0;
    let right = 0;
    questions.forEach((q, idx) => {
      if (q.isTricky) {
        total += 1;
        if (answers[idx]?.isCorrect) right += 1;
      }
    });
    return { total, right };
  }, [questions, answers]);

  const wrongQuestions = useMemo(
    () => questions.filter((_, idx) => answers[idx] && !answers[idx].isCorrect),
    [questions, answers]
  );

  const finishAndShowSummary = useCallback(
    (latestAnswers: Record<number, AnswerRecord>) => {
      const totalRight = Object.values(latestAnswers).filter((a) => a.isCorrect).length;
      const pct = questions.length > 0 ? Math.round((totalRight / questions.length) * 100) : 0;
      setShowSummary(true);
      onCompleteCheck?.(pct);

      if (!savedPackRef.current && questions.length > 0) {
        savedPackRef.current = true;
        let trickyTotal = 0;
        let trickyCorrect = 0;
        const wrongItems = questions
          .map((q, idx) => ({ q, rec: latestAnswers[idx] }))
          .filter(({ q, rec }) => {
            if (q.isTricky) {
              trickyTotal += 1;
              if (rec?.isCorrect) trickyCorrect += 1;
            }
            return Boolean(rec && !rec.isCorrect);
          })
          .map(({ q, rec }) => ({
            prompt: q.passageJp ? `${q.prompt} ${q.passageJp}` : q.prompt,
            userAnswer: q.options[rec!.selectedIndex],
            correctAnswer: q.options[q.correctIndex],
            explanation: q.explanation,
            isTricky: q.isTricky,
            badge: q.badge,
          }));

        const modeLabel = isRetryWrongMode
          ? "Ôn lại câu sai"
          : `${
              filterType === "all"
                ? "Đủ 4 dạng Ngữ pháp JLPT"
                : GRAMMAR_QUESTION_TYPE_META[filterType].shortLabel
            } • ${
              difficulty === "tricky"
                ? "100% Bẫy JLPT"
                : difficulty === "standard"
                  ? "Chuẩn JLPT"
                  : "50/50 Bẫy"
            }`;

        const saved = saveLessonQuizAttempt(userScope, {
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          category: "grammar",
          durationSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
          totalQuestions: questions.length,
          correctCount: totalRight,
          scorePct: pct,
          trickyTotal,
          trickyCorrect,
          modeLabel,
          wrongItems,
        });
        setHistory((prev) => [saved, ...prev]);
      }

      if (pct >= 75) {
        playSfx("celebrate");
        confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 } });
      }
    },
    [
      onCompleteCheck,
      questions,
      isRetryWrongMode,
      filterType,
      difficulty,
      userScope,
      bookSlug,
      lesson.lessonNumber,
    ]
  );

  const handlePickOption = (optIdx: number) => {
    if (!currentQ || answers[qIdx]) return;
    const isCorrect = optIdx === currentQ.correctIndex;
    setAnswers((prev) => ({ ...prev, [qIdx]: { selectedIndex: optIdx, isCorrect } }));

    if (isCorrect) {
      playSfx("correct");
      addXp(currentQ.isTricky ? 15 : 10, {
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        section: "grammar",
      });
    } else {
      playSfx("wrong");
      addMistake({
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        prompt: currentQ.passageJp ? `${currentQ.prompt} ${currentQ.passageJp}` : currentQ.prompt,
        correctAnswer: currentQ.options[currentQ.correctIndex],
        userAnswer: currentQ.options[optIdx],
        explanation: currentQ.explanation,
      });
    }
  };

  const handleNext = () => {
    const nextUnanswered = questions.findIndex((_, i) => i > qIdx && !answers[i]);
    if (nextUnanswered !== -1) {
      setQIdx(nextUnanswered);
      return;
    }
    const firstUnanswered = questions.findIndex((_, i) => !answers[i]);
    if (firstUnanswered !== -1) {
      setQIdx(firstUnanswered);
      return;
    }
    finishAndShowSummary(answers);
  };

  // ==================== TYPED ESSAY MODE ====================
  const typedList = useMemo<GrammarTypedItem[]>(() => {
    const out: GrammarTypedItem[] = [];
    lesson.grammar.forEach((g) => {
      const exWithMarker = g.examples.find((ex) => findTypedMarker(ex.jp));
      if (exWithMarker) {
        const marker = findTypedMarker(exWithMarker.jp)!;
        const cleanMarker = marker.replace(/[、。]$/g, "");
        out.push({
          id: `t-cloze-${g.id}`,
          kind: "cloze-type",
          badge: "Gõ điền khuyết ngữ pháp",
          patternLabel: g.pattern,
          prompt: "Gõ phần tiếng Nhật còn thiếu vào chỗ trống (chấp nhận Kanji hoặc Hiragana):",
          sentenceWithBlank: exWithMarker.jp.replace(cleanMarker, "（　　　）"),
          hint: `Gợi ý cấu trúc: ${g.formation}`,
          expectedJp: cleanMarker,
          meaningVi: exWithMarker.vi,
          keyToken: cleanMarker,
        });
      }
      const exForTrans = g.examples[1] ?? g.examples[0];
      if (exForTrans) {
        const marker = findTypedMarker(exForTrans.jp) ?? undefined;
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
  }, [lesson]);

  const [typedInputs, setTypedInputs] = useState<Record<string, string>>({});
  const [typedHintsShown, setTypedHintsShown] = useState<Record<string, boolean>>({});
  const [typedGrades, setTypedGrades] = useState<Record<string, TypedGrade> | null>(null);
  const typedStartedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    setTypedInputs({});
    setTypedHintsShown({});
    setTypedGrades(null);
    typedStartedAtRef.current = Date.now();
  }, [lesson.lessonNumber, bookSlug]);

  const handleSubmitTyped = () => {
    const nextGrades: Record<string, TypedGrade> = {};
    let totalPoints = 0;
    const wrongItems: LessonQuizAttemptRecord["wrongItems"] = [];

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
        const userAns = typedInputs[item.id]?.trim() || "(Bỏ trống)";
        const exp = item.meaningVi
          ? `${item.expectedJp} (${item.expectedKana ?? ""}) — ${item.meaningVi}`
          : item.expectedJp;
        addMistake({
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          prompt: item.prompt,
          correctAnswer: item.expectedJp,
          userAnswer: userAns,
          explanation: exp,
        });
        wrongItems.push({
          prompt: item.prompt,
          userAnswer: userAns,
          correctAnswer: item.expectedJp,
          explanation: exp,
          badge: item.badge,
        });
      }
    });

    setTypedGrades(nextGrades);
    const pct = Math.round((totalPoints / Math.max(typedList.length, 1)) * 100);
    const saved = saveLessonQuizAttempt(userScope, {
      bookSlug,
      lessonNumber: lesson.lessonNumber,
      category: "grammar",
      durationSeconds: Math.max(1, Math.round((Date.now() - typedStartedAtRef.current) / 1000)),
      totalQuestions: typedList.length,
      correctCount: Math.round(totalPoints),
      scorePct: pct,
      trickyTotal: 0,
      trickyCorrect: 0,
      modeLabel: "Tự luận đánh máy",
      wrongItems,
    });
    setHistory((prev) => [saved, ...prev]);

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
    <div className="space-y-4">
      {/* Header Switcher: JLPT MCQ vs Typed Essay vs History */}
      <div className="card-3d space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
            <button
              type="button"
              onClick={() => setSubMode("mcq")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                subMode === "mcq"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Ngữ pháp Bài {lesson.lessonNumber} ({fullBank.length} câu)
            </button>
            <button
              type="button"
              onClick={() => setSubMode("typed")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                subMode === "typed"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              Đánh máy tự luận ({typedList.length} câu)
            </button>
            <button
              type="button"
              onClick={() => setSubMode("history")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                subMode === "history"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
            </button>
          </div>

          {subMode === "mcq" && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-1 text-[11px] font-semibold text-stone-700">
                <ShieldAlert className="h-3.5 w-3.5 text-[#B07A28]" />
                {bankTrickyCount} câu nâng cao
              </span>
              <div className="flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#F4EFE5] p-0.5">
                <span className="px-2 text-[11px] font-medium text-stone-500">Số câu:</span>
                {PACK_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPackSize(sz)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      packSize === sz && !isRetryWrongMode
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => startNewPack(packSize, filterType, difficulty)}
                className="btn-3d-torii px-3 py-1.5 text-xs"
              >
                <Shuffle className="h-3.5 w-3.5" /> Trộn đề mới
              </button>
            </div>
          )}
        </div>

        {/* Difficulty & JLPT Format Filters (MCQ only) */}
        {subMode === "mcq" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] pt-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "balanced", label: "Cân bằng (Chuẩn + Nâng cao)" },
                  { id: "tricky", label: `Nâng cao (${bankTrickyCount})` },
                  { id: "standard", label: `Cơ bản (${fullBank.length - bankTrickyCount})` },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    difficulty === d.id
                      ? "border-[#1C1917] bg-[#1C1917] text-white"
                      : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterType("all")}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  filterType === "all"
                    ? "border-[#1F4B73] bg-[#1F4B73] text-white"
                    : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                Tất cả ({fullBank.length})
              </button>
              {ALL_GRAMMAR_QUESTION_TYPES.map((t) => {
                const countInBank = fullBank.filter((q) => q.type === t).length;
                if (countInBank === 0) return null;
                const meta = GRAMMAR_QUESTION_TYPE_META[t];
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilterType(t)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      filterType === t
                        ? "border-[#1F4B73] bg-[#1F4B73] text-white"
                        : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                    }`}
                  >
                    {meta.shortLabel} ({countInBank})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ==================== HISTORY TAB ==================== */}
      {subMode === "history" && (
        <div className="card-3d p-5 sm:p-6">
          <LessonQuizHistoryPanel
            title={`Ngữ pháp Bài ${lesson.lessonNumber}`}
            history={history}
            lessonKanji={lesson.kanji}
            onDeleteAttempt={(id) => {
              deleteLessonQuizAttempt(userScope, id);
              setHistory((prev) => prev.filter((r) => r.id !== id));
            }}
            onClearAll={() => {
              clearLessonQuizCategoryHistory(userScope, bookSlug, lesson.lessonNumber, "grammar");
              setHistory([]);
            }}
          />
        </div>
      )}

      {/* ==================== MODE 1: JLPT GRAMMAR MCQ ==================== */}
      {subMode === "mcq" && (
        <div className="card-3d p-5 sm:p-6">
          {/* Question Navigator */}
          <div className="mb-5 space-y-2.5 border-b border-[#EFEAE0] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-stone-500">
                {isRetryWrongMode
                  ? `Đang ôn lại ${questions.length} câu sai`
                  : `Gói ${questions.length} câu (${packTrickyStats.total} câu nâng cao)`}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-stone-700">
                  Đúng: {correctCount}/{questions.length}
                </span>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!showSummary && allAnswered) {
                        finishAndShowSummary(answers);
                      } else {
                        setShowSummary((s) => !s);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-stone-700 hover:border-stone-500 hover:text-stone-950"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    {showSummary ? "Quay lại bài" : "Xem tổng kết"}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((q, idx) => {
                const rec = answers[idx];
                const isActive = !showSummary && idx === qIdx;
                let cls =
                  "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900";
                if (rec?.isCorrect) cls = "border-[#2F6B4F] bg-[#2F6B4F] text-white";
                else if (rec && !rec.isCorrect) cls = "border-[#B83B3E] bg-[#B83B3E] text-white";
                if (isActive) cls += " ring-2 ring-[#1C1917] ring-offset-1";
                return (
                  <button
                    key={`${q.id}-${idx}`}
                    type="button"
                    title={`Câu ${idx + 1} (${q.badge})`}
                    onClick={() => {
                      setQIdx(idx);
                      setShowSummary(false);
                    }}
                    className={`relative flex h-7 w-7 items-center justify-center rounded-md border text-xs font-semibold transition-all ${cls}`}
                  >
                    {idx + 1}
                    {q.isTricky && !rec && (
                      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#B07A28]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {showSummary ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1C1917] text-amber-300">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      Hoàn thành Trắc nghiệm Ngữ pháp Bài {lesson.lessonNumber}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold text-stone-900">
                      {correctCount} / {questions.length} câu đúng ({scorePct}%)
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#6B5437]">
                      Vượt câu nâng cao: {packTrickyStats.right}/{packTrickyStats.total} câu · Đã tự
                      động lưu vào Lịch sử
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {wrongQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startNewPack(packSize, filterType, difficulty, wrongQuestions)}
                      className="btn-3d-white px-4 py-2 text-xs sm:text-sm"
                    >
                      <RotateCcw className="h-4 w-4" /> Ôn lại {wrongQuestions.length} câu sai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startNewPack(packSize, filterType, difficulty)}
                    className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
                  >
                    <Shuffle className="h-4 w-4" /> Rút gói {packSize} câu mới
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {questions.map((q, idx) => {
                  const rec = answers[idx];
                  const isRight = rec?.isCorrect;
                  const isWrong = Boolean(rec && !rec.isCorrect);
                  return (
                    <div
                      key={`${q.id}-grev-${idx}`}
                      className={`rounded-lg border p-3.5 text-xs ${
                        isRight
                          ? "border-[#CFE3D7] bg-[#F4FAF6]"
                          : isWrong
                            ? "border-[#ECD0D1] bg-[#FDF5F5]"
                            : "border-[#E5DFD3] bg-[#FFFEFB]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-semibold text-stone-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isRight ? (
                          <CheckCircle2 className="h-4 w-4 text-[#2F6B4F]" />
                        ) : isWrong ? (
                          <XCircle className="h-4 w-4 text-[#B83B3E]" />
                        ) : null}
                        <span className="rounded border border-[#E5DFD3] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                          {q.badge}
                        </span>
                        {q.isTricky && (
                          <span className="rounded border border-[#E6DAC4] bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B5437]">
                            Bẫy JLPT
                          </span>
                        )}
                      </div>
                      <p className="font-jp mt-1.5 font-bold text-stone-900">
                        <KanjiTextWithHover
                          text={q.passageJp || q.prompt}
                          lessonKanji={lesson.kanji}
                        />
                      </p>
                      {isWrong && rec && (
                        <p className="font-jp mt-1 font-medium text-[#9E2E31] line-through">
                          Bạn chọn:{" "}
                          <KanjiTextWithHover
                            text={q.options[rec.selectedIndex]}
                            lessonKanji={lesson.kanji}
                          />
                        </p>
                      )}
                      <p className="font-jp mt-1 font-semibold text-[#23533C]">
                        Đáp án:{" "}
                        <KanjiTextWithHover
                          text={q.options[q.correctIndex]}
                          lessonKanji={lesson.kanji}
                        />
                      </p>
                      <p className="mt-1 text-stone-600">
                        <KanjiTextWithHover text={q.explanation} lessonKanji={lesson.kanji} />
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : currentQ ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#1C1917] px-2.5 py-1 text-xs font-semibold text-white">
                    Câu {qIdx + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-xs font-semibold text-stone-700">
                    {currentQ.badge}
                  </span>
                  {currentQ.isTricky && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#E6DAC4] bg-[#FBF6EC] px-2.5 py-1 text-xs font-semibold text-[#6B5437]">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#B07A28]" /> Câu Bẫy JLPT
                    </span>
                  )}
                </div>

                {currentQ.audioText && currentRec && (
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentQ.audioText!, { rate: speechRate })}
                    className="btn-3d-white px-3 py-1.5 text-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe câu hoàn chỉnh
                  </button>
                )}
              </div>

              {/* Prompt Box */}
              <div className="space-y-3 rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5">
                <p className="font-jp text-sm font-bold leading-relaxed text-stone-900 sm:text-base">
                  {currentQ.prompt}
                </p>

                {currentQ.passageJp && (
                  <div className="font-jp rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] px-4 py-4 text-base font-bold leading-relaxed text-stone-900 sm:text-lg">
                    {renderGrammarPassage(currentQ.passageJp)}
                  </div>
                )}

                {currentQ.hintVi && !currentRec && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition-colors hover:border-stone-500 hover:text-stone-950"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showHint ? "Ẩn gợi ý" : "Xem gợi ý"}
                    </button>
                    {showHint && (
                      <p className="mt-2 rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] px-3 py-1.5 text-xs font-medium text-[#1F4B73]">
                        Gợi ý: {currentQ.hintVi}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 4 Options */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => {
                  const answered = Boolean(currentRec);
                  const isCorrect = idx === currentQ.correctIndex;
                  const isPicked = currentRec?.selectedIndex === idx;

                  let cls =
                    "border-[#E5DFD3] bg-[#FFFEFB] text-stone-900 hover:border-stone-700 hover:bg-white cursor-pointer";
                  if (answered) {
                    if (isCorrect)
                      cls = "border-[#2F6B4F] bg-[#F4FAF6] text-[#1D4632]";
                    else if (isPicked)
                      cls = "border-[#B83B3E] bg-[#FDF5F5] text-[#8E2629]";
                    else cls = "border-[#EFEAE0] bg-[#FAF7F0]/60 text-stone-400 opacity-75";
                  }

                  return (
                    <button
                      key={`${currentQ.id}-gopt-${idx}`}
                      type="button"
                      disabled={answered}
                      onClick={() => handlePickOption(idx)}
                      className={`font-jp flex items-start justify-between gap-2 rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors sm:text-base ${cls}`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                            answered && isCorrect
                              ? "bg-[#2F6B4F] text-white"
                              : answered && isPicked
                                ? "bg-[#B83B3E] text-white"
                                : "bg-[#F3EEE4] text-stone-700"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </div>
                      {answered && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2F6B4F]" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0 text-[#B83B3E]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Feedback & Detailed 4-Option Explanation Card */}
              {currentRec && (
                <QuizExplanationCard
                  isCorrect={currentRec.isCorrect}
                  xpEarned={currentQ.isTricky ? 15 : 10}
                  isTricky={currentQ.isTricky}
                  trapNote={currentQ.trapNote}
                  detail={currentQ.explanationDetail}
                  fallbackExplanation={currentQ.explanation}
                  pickedIndex={currentRec.selectedIndex}
                  lessonKanji={lesson.kanji}
                  actionButton={
                    <button
                      type="button"
                      onClick={handleNext}
                      className="btn-3d-torii px-5 py-2 text-xs sm:text-sm"
                    >
                      {allAnswered ? (
                        <>
                          <Trophy className="h-4 w-4" /> Tổng kết & Lưu lịch sử
                        </>
                      ) : (
                        <>
                          Câu tiếp theo <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  }
                />
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* ==================== MODE 2: TYPED ESSAY ==================== */}
      {subMode === "typed" && (
        <div className="space-y-4">
          {typedGrades && (
            <div className="card-3d flex flex-wrap items-center justify-between gap-4 border-[#E5DFD3] bg-[#FAF7F0] p-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-[#1C1917] font-bold text-white">
                  <span className="text-base leading-none">
                    {typedScorePoints}/{typedList.length}
                  </span>
                  <span className="mt-1 text-[10px] text-stone-300">
                    {Math.round((typedScorePoints / Math.max(typedList.length, 1)) * 100)}%
                  </span>
                </div>
                <div>
                  <p className="text-base font-bold text-stone-900">
                    Kết quả Đánh máy Tự luận Ngữ pháp
                  </p>
                  <p className="text-xs font-medium text-stone-500">
                    Đã tự động lưu vào Lịch sử làm bài
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTypedInputs({});
                  setTypedGrades(null);
                  typedStartedAtRef.current = Date.now();
                }}
                className="btn-3d-white text-xs"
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
                className={`card-3d space-y-3 p-5 ${
                  grade?.status === "correct"
                    ? "border-[#CFE3D7]"
                    : grade?.status === "partial"
                      ? "border-[#E6DAC4]"
                      : grade?.status === "wrong"
                        ? "border-[#ECD0D1]"
                        : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#1C1917] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Tự luận {idx + 1} / {typedList.length}
                      </span>
                      <span className="rounded border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-0.5 text-[10.5px] font-semibold text-stone-600">
                        {item.badge}
                      </span>
                      <span className="font-jp rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-stone-700">
                        {item.patternLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-stone-900">{item.prompt}</p>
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
                      className="inline-flex items-center gap-1 rounded-md border border-[#DDD6C8] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:border-stone-500 hover:text-stone-950"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showHint ? "Ẩn gợi ý" : "Gợi ý"}
                    </button>
                  )}
                </div>

                {item.sentenceWithBlank && (
                  <div className="rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] px-4 py-2.5">
                    <p className="font-jp text-base font-bold text-stone-900">
                      {item.sentenceWithBlank}
                    </p>
                    {item.meaningVi && (
                      <p className="mt-0.5 text-xs font-medium text-stone-600">
                        Nghĩa: {item.meaningVi}
                      </p>
                    )}
                  </div>
                )}

                {showHint && item.hint && (
                  <div className="rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] px-3.5 py-2 text-xs font-medium text-[#1F4B73]">
                    Gợi ý: {item.hint}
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
                      className="font-jp w-full rounded-xl border border-[#DDD6C8] bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 outline-none transition-colors focus:border-[#1C1917]"
                    />
                  ) : (
                    <textarea
                      rows={2}
                      value={val}
                      onChange={(e) =>
                        setTypedInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Gõ câu trả lời tiếng Nhật của bạn (chấp nhận cả Kanji và Hiragana)..."
                      className="font-jp w-full rounded-xl border border-[#DDD6C8] bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 outline-none transition-colors focus:border-[#1C1917]"
                    />
                  )}
                </div>

                {grade && (
                  <div
                    className={`space-y-2 rounded-lg border p-3.5 text-xs ${
                      grade.status === "correct"
                        ? "border-[#CFE3D7] bg-[#F4FAF6] text-[#1D4632]"
                        : grade.status === "partial"
                          ? "border-[#E6DAC4] bg-[#FBF6EC] text-[#6B5437]"
                          : "border-[#ECD0D1] bg-[#FDF5F5] text-[#8E2629]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        {grade.status === "correct" ? (
                          <CheckCircle2 className="h-4 w-4 text-[#2F6B4F]" />
                        ) : grade.status === "partial" ? (
                          <BookOpen className="h-4 w-4 text-[#6B5437]" />
                        ) : (
                          <XCircle className="h-4 w-4 text-[#B83B3E]" />
                        )}
                        {grade.feedback}
                      </span>
                      <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 font-semibold text-stone-700">
                        Khớp {grade.scorePct}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] px-3 py-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                          Đáp án mẫu chuẩn
                        </p>
                        <p className="font-jp text-sm font-bold text-stone-900">
                          <KanjiTextWithHover text={item.expectedJp} lessonKanji={lesson.kanji} />
                        </p>
                        {item.expectedKana && (
                          <p className="font-jp text-[11px] font-medium text-stone-500">
                            {item.expectedKana}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese(item.expectedJp, { rate: speechRate })}
                        className="rounded-md border border-[#E5DFD3] bg-white p-2 text-stone-600 hover:border-stone-500 hover:text-stone-950"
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

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-4">
            <span className="text-xs font-semibold text-stone-600">
              Đã gõ:{" "}
              <strong className="text-stone-900">
                {typedList.filter((t) => (typedInputs[t.id] ?? "").trim().length > 0).length} /{" "}
                {typedList.length} câu
              </strong>
            </span>
            <button
              type="button"
              onClick={handleSubmitTyped}
              className="btn-3d-torii px-5 py-2 text-xs font-semibold"
            >
              <Send className="h-4 w-4" /> Nộp bài & Chấm câu Tự luận
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
