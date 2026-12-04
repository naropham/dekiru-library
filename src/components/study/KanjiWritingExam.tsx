"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import confetti from "canvas-confetti";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Grid3X3,
  Loader2,
  PenTool,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Trophy,
  Undo2,
  Video,
  Volume2,
  XCircle,
  AlertTriangle,
  Target,
  Trash2,
} from "lucide-react";
import { BookSlug, KanjiItem, VocabItem } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { kanaToRomaji } from "@/lib/kanaToRomaji";
import {
  CharGradeResult,
  StrokePoint,
  gradeSingleKanji,
} from "@/lib/kanjiGrader";
import { KanjiStrokeGuide } from "./KanjiStrokeGuide";

interface KanjiWritingExamProps {
  kanjiItems: KanjiItem[];
  vocabItems: VocabItem[];
  bookSlug: BookSlug;
  lessonNumber: number;
  onCompleteExam?: (scorePct: number) => void;
}

export interface WritingWordItem {
  id: string;
  word: string; // Cleaned target Japanese word, e.g. "教師" or "教える"
  reading: string; // Hiragana reading, e.g. "きょうし"
  romaji: string; // e.g. "kyoushi"
  meaning: string; // Vietnamese meaning
  source: "kanji" | "vocab";
  kanjiIndices: number[]; // indices of Kanji chars inside `word`
  strokeHints: Record<number, number>; // fallback stroke counts from lesson.kanji
}

interface WordGradeResult {
  item: WritingWordItem;
  charResults: { charIdx: number; result: CharGradeResult }[];
  wordScore: number; // 0..100
  passed: boolean; // +1 point or 0 point
  savedStrokes: Record<number, StrokePoint[][]>;
}

const KANJI_RE = /[\u4e00-\u9faf]/;
const HARD_WORDS_STORAGE_KEY = "dekiru-hard-kanji-words-v1";

function cleanWritableWord(raw: string): string {
  return raw
    .replace(/[〜～]/g, "")
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/・する$/g, "")
    .replace(/\s+/g, "")
    .trim();
}

function cleanReading(raw: string): string {
  return raw
    .replace(/[〜～]/g, "")
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/・する$/g, "")
    .split("/")[0]
    .trim();
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Single interactive handwriting box for one Kanji slot inside a word */
function ExamStrokeBox({
  slotKey,
  strokes,
  onChangeStrokes,
  size = 176,
  label,
}: {
  slotKey: string;
  strokes: StrokePoint[][];
  onChangeStrokes: (next: StrokePoint[][]) => void;
  size?: number;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const activeStrokeRef = useRef<StrokePoint[]>([]);
  const strokesRef = useRef<StrokePoint[][]>(strokes);
  strokesRef.current = strokes;

  const redraw = useCallback((allStrokes: StrokePoint[][], liveStroke?: StrokePoint[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = "#18181B";

    const drawOne = (pts: StrokePoint[]) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo((pts[0].x / 100) * canvas.width, (pts[0].y / 100) * canvas.height);
      if (pts.length === 1) {
        ctx.lineTo(
          (pts[0].x / 100) * canvas.width + 0.5,
          (pts[0].y / 100) * canvas.height + 0.5
        );
      } else {
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo((pts[i].x / 100) * canvas.width, (pts[i].y / 100) * canvas.height);
        }
      }
      ctx.stroke();
    };

    for (const s of allStrokes) drawOne(s);
    if (liveStroke && liveStroke.length > 0) drawOne(liveStroke);
  }, []);

  useEffect(() => {
    redraw(strokes);
  }, [strokes, slotKey, redraw]);

  const toNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = toNormPoint(e);
    activeStrokeRef.current = [pt];
    redraw(strokesRef.current, activeStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = toNormPoint(e);
    const cur = activeStrokeRef.current;
    const last = cur[cur.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.8) {
      cur.push(pt);
      redraw(strokesRef.current, cur);
    }
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = [];
    if (finished.length > 0) {
      onChangeStrokes([...strokesRef.current, finished]);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#FFFDF8] shadow-inner transition-colors focus-within:border-rose-400"
        style={{ width: size, height: size }}
      >
        {/* Genkouyoushi crosshair */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-full w-px border-l border-dashed border-amber-200" />
          <div className="absolute left-0 top-1/2 h-px w-full border-t border-dashed border-amber-200" />
          <span className="absolute left-2 top-1.5 text-[10px] font-bold text-amber-400/90">
            {label}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={size * 2}
          height={size * 2}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="relative z-10 h-full w-full touch-none cursor-crosshair"
        />
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={strokes.length === 0}
          onClick={() => onChangeStrokes(strokes.slice(0, -1))}
          title="Hoàn tác 1 nét"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[10px] font-bold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
        >
          <Undo2 className="h-3 w-3" /> Lùi
        </button>
        <button
          type="button"
          disabled={strokes.length === 0}
          onClick={() => onChangeStrokes([])}
          title="Xóa ô này"
          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700 hover:bg-amber-100 disabled:opacity-40"
        >
          <Eraser className="h-3 w-3" /> Xóa
        </button>
        <span className="rounded-lg bg-zinc-100 px-2 py-1 text-[10px] font-bold text-zinc-600">
          {strokes.length} nét
        </span>
      </div>
    </div>
  );
}

/** Mini SVG snapshot rendering the user's strokes for the results review */
function UserStrokesPreview({
  strokes,
  passed,
}: {
  strokes: StrokePoint[][];
  passed: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-16 w-16 rounded-xl border-2 bg-[#FFFDF8] ${
        passed ? "border-emerald-300" : "border-rose-300"
      }`}
    >
      <line x1="50" y1="0" x2="50" y2="100" stroke="#F1F5F9" strokeDasharray="3 3" />
      <line x1="0" y1="50" x2="100" y2="50" stroke="#F1F5F9" strokeDasharray="3 3" />
      {strokes.length === 0 ? (
        <text x="50" y="55" textAnchor="middle" fontSize="11" fill="#94A3B8" fontWeight="700">
          Trống
        </text>
      ) : (
        strokes.map((pts, idx) => (
          <polyline
            key={idx}
            fill="none"
            stroke={passed ? "#0F172A" : "#BE123C"}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
          />
        ))
      )}
    </svg>
  );
}

export function KanjiWritingExam({
  kanjiItems,
  vocabItems,
  bookSlug,
  lessonNumber,
  onCompleteExam,
}: KanjiWritingExamProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const lessonKey = `${bookSlug}-${lessonNumber}`;

  // 1. Build complete deduplicated Kanji word matrix for this lesson
  const wordMatrix = useMemo<WritingWordItem[]>(() => {
    const strokeLookup = new Map<string, number>();
    for (const k of kanjiItems) {
      strokeLookup.set(k.char, k.strokes);
    }

    const seen = new Set<string>();
    const pool: WritingWordItem[] = [];

    const tryAdd = (
      rawWord: string,
      rawReading: string,
      meaning: string,
      source: "kanji" | "vocab"
    ) => {
      const word = cleanWritableWord(rawWord);
      const reading = cleanReading(rawReading);
      if (!word || !reading) return;
      if (word.includes("/") || word.includes("、") || word.includes("・")) return;
      if (seen.has(word)) return;

      const chars = Array.from(word);
      const kanjiIndices: number[] = [];
      const strokeHints: Record<number, number> = {};
      chars.forEach((ch, idx) => {
        if (KANJI_RE.test(ch)) {
          kanjiIndices.push(idx);
          const hint = strokeLookup.get(ch);
          if (hint) strokeHints[idx] = hint;
        }
      });

      // Must contain at least 1 Kanji and at most 4 Kanji boxes so layout stays crisp
      if (kanjiIndices.length === 0 || kanjiIndices.length > 4) return;

      seen.add(word);
      pool.push({
        id: `${source}-${word}`,
        word,
        reading,
        romaji: kanaToRomaji(reading),
        meaning,
        source,
        kanjiIndices,
        strokeHints,
      });
    };

    // Priority 1: All meaningful compounds from the lesson's Kanji list
    for (const k of kanjiItems) {
      for (const c of k.compounds) {
        tryAdd(c.word, c.reading, c.meaning, "kanji");
      }
    }

    // Priority 2: Meaningful Kanji vocabulary from the lesson's Vocab list
    for (const v of vocabItems) {
      tryAdd(v.kanji, v.kana, v.meaning, "vocab");
    }

    return pool;
  }, [kanjiItems, vocabItems]);

  // 2. Persistent Difficult Words Bank (localStorage)
  const [hardWordMap, setHardWordMap] = useState<Record<string, string[]>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HARD_WORDS_STORAGE_KEY);
      if (raw) setHardWordMap(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const savedHardWords = useMemo(
    () => new Set(hardWordMap[lessonKey] ?? []),
    [hardWordMap, lessonKey]
  );

  const persistHardWords = useCallback(
    (nextSet: Set<string>) => {
      setHardWordMap((prev) => {
        const next = { ...prev, [lessonKey]: Array.from(nextSet) };
        try {
          localStorage.setItem(HARD_WORDS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [lessonKey]
  );

  const toggleHardWord = useCallback(
    (word: string) => {
      const next = new Set(savedHardWords);
      if (next.has(word)) next.delete(word);
      else next.add(word);
      persistHardWords(next);
    },
    [savedHardWords, persistHardWords]
  );

  // 3. Exam selection & state
  const [examWords, setExamWords] = useState<WritingWordItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  // answers[wordId][charIdx] = StrokePoint[][]
  const [answers, setAnswers] = useState<Record<string, Record<number, StrokePoint[][]>>>({});
  const [showMatrixDrawer, setShowMatrixDrawer] = useState(false);
  const [matrixSelected, setMatrixSelected] = useState<Set<string>>(new Set());

  // Grading & results state
  const [isGrading, setIsGrading] = useState(false);
  const [gradingProgress, setGradingProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<WordGradeResult[] | null>(null);
  const [resultFilter, setResultFilter] = useState<"all" | "failed" | "passed" | "hard">("all");
  const [previewVideoChar, setPreviewVideoChar] = useState<string | null>(null);

  const startExamWithWords = useCallback((picked: WritingWordItem[]) => {
    setExamWords(picked);
    setMatrixSelected(new Set(picked.map((w) => w.word)));
    setCurrentIdx(0);
    setAnswers({});
    setResults(null);
    setResultFilter("all");
    setPreviewVideoChar(null);
    setShowMatrixDrawer(false);
  }, []);

  const drawRandomWords = useCallback(
    (count = 20) => {
      const target = Math.min(count, wordMatrix.length);
      // Prioritize Kanji-slide compounds slightly, then mix in vocab so every shuffle feels fresh
      const picked = shuffleArray(wordMatrix).slice(0, target);
      startExamWithWords(picked);
    },
    [wordMatrix, startExamWithWords]
  );

  // Initialize default 20-word exam whenever lesson changes
  useEffect(() => {
    if (wordMatrix.length > 0) {
      drawRandomWords(20);
    }
  }, [wordMatrix, drawRandomWords]);

  const currentWord = examWords[currentIdx];

  const isWordWritten = useCallback(
    (item: WritingWordItem) => {
      const wordSlots = answers[item.id];
      if (!wordSlots) return false;
      return item.kanjiIndices.some((ci) => (wordSlots[ci]?.length ?? 0) > 0);
    },
    [answers]
  );

  const writtenWordCount = useMemo(
    () => examWords.filter((w) => isWordWritten(w)).length,
    [examWords, isWordWritten]
  );

  const updateSlotStrokes = (wordId: string, charIdx: number, nextStrokes: StrokePoint[][]) => {
    setAnswers((prev) => ({
      ...prev,
      [wordId]: {
        ...(prev[wordId] ?? {}),
        [charIdx]: nextStrokes,
      },
    }));
  };

  // 4. Submit & grade all words with real stroke recognition
  const handleSubmitExam = async () => {
    if (examWords.length === 0 || isGrading) return;
    setIsGrading(true);
    setGradingProgress({ done: 0, total: examWords.length });

    const gradedList: WordGradeResult[] = [];

    for (let i = 0; i < examWords.length; i++) {
      const item = examWords[i];
      const wordSlots = answers[item.id] ?? {};
      const charResults: { charIdx: number; result: CharGradeResult }[] = [];

      for (const charIdx of item.kanjiIndices) {
        const ch = Array.from(item.word)[charIdx];
        const strokes = wordSlots[charIdx] ?? [];
        const res = await gradeSingleKanji(ch, strokes, item.strokeHints[charIdx]);
        charResults.push({ charIdx, result: res });
      }

      const wordScore =
        charResults.length > 0
          ? Math.round(
              charResults.reduce((acc, c) => acc + c.result.score, 0) / charResults.length
            )
          : 0;

      // Word passes if overall >= 62% and every Kanji char in the word >= 50%
      const passed =
        wordScore >= 62 && charResults.every((c) => c.result.score >= 50);

      gradedList.push({
        item,
        charResults,
        wordScore,
        passed,
        savedStrokes: wordSlots,
      });

      if (!passed) {
        addMistake({
          bookSlug,
          lessonNumber,
          prompt: `Viết chữ Hán: ${item.reading} (${item.romaji}) — ${item.meaning}`,
          correctAnswer: item.word,
          userAnswer: `Độ khớp nét ${wordScore}%`,
          explanation: charResults
            .map((c) => `${c.result.char}: ${c.result.feedback[0]}`)
            .join(" | "),
        });
      }

      setGradingProgress({ done: i + 1, total: examWords.length });
    }

    const passedCount = gradedList.filter((g) => g.passed).length;
    const scorePct = Math.round((passedCount / gradedList.length) * 100);

    addXp(Math.max(10, passedCount * 3), {
      bookSlug,
      lessonNumber,
      section: "kanji",
      testScore: scorePct,
    });
    onCompleteExam?.(scorePct);

    if (scorePct >= 75) {
      playSfx("celebrate");
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } else {
      playSfx("correct");
    }

    setResults(gradedList);
    setIsGrading(false);
  };

  if (wordMatrix.length === 0) {
    return (
      <div className="card-3d p-8 text-center">
        <p className="text-base font-bold text-zinc-700">
          Bài học này chưa có dữ liệu từ vựng Kanji để tạo bài kiểm tra viết tự luận.
        </p>
      </div>
    );
  }

  // ==================== RESULTS VIEW ====================
  if (results) {
    const totalCount = results.length;
    const passedCount = results.filter((r) => r.passed).length;
    const failedResults = results.filter((r) => !r.passed);
    const scorePct = Math.round((passedCount / Math.max(totalCount, 1)) * 100);

    // Aggregate diagnostic metrics across all Kanji characters tested
    const allChars = results.flatMap((r) => r.charResults.map((c) => c.result));
    const avgShape = Math.round(
      allChars.reduce((a, c) => a + c.shapeScore, 0) / Math.max(allChars.length, 1)
    );
    const avgStrokes = Math.round(
      allChars.reduce((a, c) => a + c.strokeCountScore, 0) / Math.max(allChars.length, 1)
    );
    const avgOrder = Math.round(
      allChars.reduce((a, c) => a + c.orderDirectionScore, 0) / Math.max(allChars.length, 1)
    );

    const blankChars = allChars.filter((c) => c.userStrokeCount === 0);
    const strokeCountErrors = allChars.filter(
      (c) =>
        c.userStrokeCount > 0 &&
        Math.abs(c.userStrokeCount - c.expectedStrokeCount) >= 2
    );
    const shapeErrors = allChars.filter(
      (c) => c.userStrokeCount > 0 && c.shapeScore < 55
    );
    const orderErrors = allChars.filter(
      (c) => c.userStrokeCount > 0 && c.shapeScore >= 50 && c.orderDirectionScore < 55
    );

    const improvements: string[] = [];
    if (blankChars.length > 0) {
      const sample = Array.from(new Set(blankChars.map((c) => c.char))).slice(0, 6).join("、");
      improvements.push(
        `Bạn còn bỏ trống ${blankChars.length} chữ Hán (${sample}) — nên ôn lại mặt chữ bằng Flashcard 3D trước khi viết lại.`
      );
    }
    if (shapeErrors.length > 0) {
      const sample = Array.from(new Set(shapeErrors.map((c) => c.char))).slice(0, 6).join("、");
      improvements.push(
        `Cấu trúc bộ thủ & vị trí nét cần cải thiện ở ${shapeErrors.length} chữ (${sample}). Hãy bấm "Xem video cách viết" bên dưới để đối chiếu.`
      );
    }
    if (strokeCountErrors.length > 0) {
      const sample = Array.from(new Set(strokeCountErrors.map((c) => c.char))).slice(0, 6).join("、");
      improvements.push(
        `Chênh lệch nhiều về số nét ở ${strokeCountErrors.length} chữ (${sample}) — chú ý đếm đủ nét ngang/dọc và bộ thủ.`
      );
    }
    if (orderErrors.length > 0) {
      const sample = Array.from(new Set(orderErrors.map((c) => c.char))).slice(0, 6).join("、");
      improvements.push(
        `Thứ tự hoặc chiều viết nét (trái → phải, trên → dưới) chưa chuẩn ở ${orderErrors.length} chữ (${sample}).`
      );
    }
    if (improvements.length === 0) {
      improvements.push(
        "Tuyệt vời! Bạn viết rất chắc tay cả về hình dáng bộ thủ, số nét lẫn thứ tự nét. Thử bấm Xáo trộn đề mới để luyện thêm các từ khác trong ma trận nhé!"
      );
    }

    const filteredResults = results.filter((r) => {
      if (resultFilter === "failed") return !r.passed;
      if (resultFilter === "passed") return r.passed;
      if (resultFilter === "hard") return savedHardWords.has(r.item.word);
      return true;
    });

    const handleSaveAllFailedToHard = () => {
      const next = new Set(savedHardWords);
      failedResults.forEach((r) => next.add(r.item.word));
      persistHardWords(next);
      playSfx("correct");
    };

    return (
      <div className="space-y-6">
        {/* Top Score Summary Card */}
        <div className="card-3d p-6">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-20 w-20 flex-col items-center justify-center rounded-3xl border-4 font-black shadow-sm ${
                  scorePct >= 80
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : scorePct >= 55
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-rose-300 bg-rose-50 text-rose-700"
                }`}
              >
                <span className="text-2xl leading-none">
                  {passedCount}/{totalCount}
                </span>
                <span className="mt-1 text-xs font-extrabold">{scorePct}%</span>
              </div>

              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-0.5 text-[11px] font-bold text-white">
                  <Trophy className="h-3.5 w-3.5 text-amber-300" />
                  {scorePct >= 85
                    ? "Xuất sắc — Nắm rất vững Kanji!"
                    : scorePct >= 65
                    ? "Khá tốt — Cố gắng thêm vài từ nữa!"
                    : "Cần luyện viết lại các từ chưa đạt"}
                </span>
                <h3 className="mt-1.5 text-xl font-black text-zinc-900">
                  Kết quả kiểm tra viết tự luận Kanji ({passedCount}/{totalCount} điểm)
                </h3>
                <p className="text-xs font-medium text-zinc-500">
                  Mỗi từ đạt ≥ 62% độ chính xác nét (và mọi chữ Hán trong từ ≥ 50%) được tính +1 điểm.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {failedResults.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveAllFailedToHard}
                    className="btn-3d-sun text-xs"
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" /> Lưu {failedResults.length} từ sai vào Từ khó
                  </button>
                  <button
                    type="button"
                    onClick={() => startExamWithWords(failedResults.map((r) => r.item))}
                    className="btn-3d-torii text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Viết lại {failedResults.length} từ chưa đạt
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => drawRandomWords(20)}
                className="btn-3d-sky text-xs"
              >
                <Shuffle className="h-3.5 w-3.5" /> Xáo trộn 20 từ mới
              </button>
            </div>
          </div>

          {/* 3 Accuracy Breakdown Bars */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Hình dáng & cấu trúc bộ thủ", val: avgShape, color: "bg-sky-500" },
              { label: "Độ chính xác số nét", val: avgStrokes, color: "bg-emerald-500" },
              { label: "Thứ tự & chiều viết nét", val: avgOrder, color: "bg-violet-500" },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-zinc-200/80 bg-white/80 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-700">
                  <span>{m.label}</span>
                  <span className="font-black text-zinc-900">{m.val}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className={`h-full rounded-full ${m.color}`}
                    style={{ width: `${m.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Diagnostic Improvement Plan */}
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/75 p-4">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase text-amber-800">
              <AlertTriangle className="h-4 w-4" /> Nhận xét & Điểm cần cải thiện
            </p>
            <ul className="mt-2 space-y-1.5 text-xs font-semibold text-zinc-700">
              {improvements.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-0.5 text-amber-600">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Inline Stroke Video Modal/Panel when reviewing a difficult character */}
        {previewVideoChar && (
          <div className="card-3d flex flex-col items-center gap-3 border-2 border-rose-200 p-5 sm:flex-row sm:justify-between">
            <div className="max-w-xs w-full">
              <KanjiStrokeGuide character={previewVideoChar} compact />
            </div>
            <div className="flex flex-1 flex-col items-start gap-2 sm:pl-4">
              <p className="text-sm font-black text-zinc-900">
                Đang xem lại video thứ tự nét chuẩn của chữ 「{previewVideoChar}」
              </p>
              <p className="text-xs font-medium text-zinc-600">
                Quan sát kỹ điểm bắt đầu và hướng di chuyển chấm đỏ của từng nét để viết lại chuẩn xác hơn.
              </p>
              <button
                type="button"
                onClick={() => setPreviewVideoChar(null)}
                className="btn-3d-white mt-1 text-xs"
              >
                Đóng video xem lại
              </button>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `Tất cả (${results.length})` },
                { id: "failed", label: `Chưa đạt (${failedResults.length})` },
                { id: "passed", label: `Đạt (${passedCount})` },
                {
                  id: "hard",
                  label: `Từ khó đã lưu (${results.filter((r) => savedHardWords.has(r.item.word)).length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setResultFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  resultFilter === f.id
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {savedHardWords.size > 0 && (
            <button
              type="button"
              onClick={() => {
                const list = wordMatrix.filter((w) => savedHardWords.has(w.word));
                if (list.length > 0) startExamWithWords(list);
              }}
              className="btn-3d-lavender text-xs"
            >
              <Bookmark className="h-3.5 w-3.5" /> Luyện thi toàn bộ Từ khó đã lưu ({savedHardWords.size})
            </button>
          )}
        </div>

        {/* Detailed Word-by-Word Review Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {filteredResults.map((r, idx) => {
            const isHard = savedHardWords.has(r.item.word);
            return (
              <div
                key={r.item.id}
                className={`card-3d space-y-3 border-2 p-4 ${
                  r.passed ? "border-emerald-200/90" : "border-rose-200/90"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-zinc-400">#{idx + 1}</span>
                      <span className="font-jp text-2xl font-black text-zinc-900">
                        {r.item.word}
                      </span>
                      <span className="font-jp text-xs font-bold text-sky-700">
                        {r.item.reading} ({r.item.romaji})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-zinc-600">{r.item.meaning}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakJapanese(r.item.reading, { rate: speechRate })}
                      className="rounded-lg bg-sky-50 p-1.5 text-sky-600 hover:bg-sky-100"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHardWord(r.item.word)}
                      title={isHard ? "Bỏ khỏi Từ khó" : "Lưu vào Từ khó cần học lại"}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                        isHard
                          ? "border-amber-300 bg-amber-100 text-amber-800"
                          : "border-zinc-200 bg-white text-zinc-500 hover:border-amber-300 hover:text-amber-700"
                      }`}
                    >
                      {isHard ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" /> Đã lưu
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" /> Lưu khó
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Score Status Pill */}
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-extrabold ${
                      r.passed ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {r.passed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Đạt (+1 điểm)
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" /> Chưa đạt (0 điểm)
                      </>
                    )}
                  </span>
                  <span className="font-black text-zinc-800">Độ khớp nét: {r.wordScore}%</span>
                </div>

                {/* Per-Character Visual Comparison */}
                <div className="space-y-2">
                  {r.charResults.map(({ charIdx, result }) => (
                    <div
                      key={charIdx}
                      className="flex items-center gap-3 rounded-xl border border-zinc-200/70 bg-white/80 p-2.5"
                    >
                      <UserStrokesPreview
                        strokes={r.savedStrokes[charIdx] ?? []}
                        passed={result.passed}
                      />
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50">
                        <span className="font-jp text-3xl font-black text-zinc-800">
                          {result.char}
                        </span>
                        <span className="text-[9px] font-bold text-zinc-400">Mẫu chuẩn</span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span
                            className={`rounded-md px-1.5 py-0.5 ${
                              result.passed
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {result.score}%
                          </span>
                          <span className="text-zinc-500">
                            Nét: {result.userStrokeCount}/{result.expectedStrokeCount}
                          </span>
                          <span className="text-zinc-400">•</span>
                          <span className="text-zinc-500">Hình: {result.shapeScore}%</span>
                        </div>
                        <p className="text-[11px] font-semibold text-zinc-600">
                          {result.feedback[0]}
                        </p>
                        <button
                          type="button"
                          onClick={() => setPreviewVideoChar(result.char)}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-600 hover:underline"
                        >
                          <Video className="h-3 w-3" /> Xem video nét chữ 「{result.char}」
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== EXAM TAKING VIEW ====================
  return (
    <div className="space-y-4">
      {/* Top Toolbar: Shuffle / Matrix Picker / Hard Words */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-zinc-900">
            <PenTool className="h-4 w-4 text-rose-600" />
            Kiểm tra viết tự luận Từ vựng Kanji ({examWords.length} từ)
          </h3>
          <p className="text-xs font-medium text-zinc-500">
            Ma trận bài học có <strong>{wordMatrix.length} từ vựng Kanji</strong> • Viết trực tiếp rồi nộp bài để chấm độ chính xác từng nét.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => drawRandomWords(20)}
            className="btn-3d-sky text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" /> Xáo trộn {Math.min(20, wordMatrix.length)} từ mới
          </button>

          <button
            type="button"
            onClick={() => setShowMatrixDrawer((v) => !v)}
            className={showMatrixDrawer ? "btn-3d-torii text-xs" : "btn-3d-white text-xs"}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            {showMatrixDrawer ? "Đóng ma trận" : `Chọn từ trong ma trận (${wordMatrix.length})`}
          </button>

          {savedHardWords.size > 0 && (
            <button
              type="button"
              onClick={() => {
                const list = wordMatrix.filter((w) => savedHardWords.has(w.word));
                if (list.length > 0) startExamWithWords(list);
              }}
              className="btn-3d-sun text-xs"
            >
              <BookmarkCheck className="h-3.5 w-3.5" /> Ôn Từ khó đã lưu ({savedHardWords.size})
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Full Word Matrix Selector */}
      {showMatrixDrawer && (
        <div className="card-3d space-y-4 border-2 border-sky-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-black text-zinc-900">
                Ma trận toàn bộ từ vựng Kanji trong bài ({wordMatrix.length} từ)
              </p>
              <p className="text-xs font-medium text-zinc-500">
                Bấm chọn/bỏ chọn các từ bạn muốn kiểm tra, hoặc chọn nhanh theo số lượng bên phải.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[10, 15, 20].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    const picked = shuffleArray(wordMatrix).slice(0, Math.min(n, wordMatrix.length));
                    setMatrixSelected(new Set(picked.map((w) => w.word)));
                  }}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-sky-400"
                >
                  Ngẫu nhiên {Math.min(n, wordMatrix.length)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMatrixSelected(new Set(wordMatrix.map((w) => w.word)))}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-sky-400"
              >
                Chọn tất cả
              </button>
              {savedHardWords.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const hard = wordMatrix.filter((w) => savedHardWords.has(w.word));
                    setMatrixSelected(new Set(hard.map((w) => w.word)));
                  }}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800"
                >
                  Chỉ Từ khó ({savedHardWords.size})
                </button>
              )}
              <button
                type="button"
                onClick={() => setMatrixSelected(new Set())}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-500 hover:text-rose-600"
              >
                <Trash2 className="h-3 w-3" /> Bỏ chọn
              </button>
            </div>
          </div>

          <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
            {wordMatrix.map((w) => {
              const checked = matrixSelected.has(w.word);
              const isHard = savedHardWords.has(w.word);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setMatrixSelected((prev) => {
                      const next = new Set(prev);
                      if (next.has(w.word)) next.delete(w.word);
                      else next.add(w.word);
                      return next;
                    });
                  }}
                  className={`flex flex-col items-start rounded-xl border-2 px-3 py-2 text-left transition-all ${
                    checked
                      ? "border-sky-400 bg-sky-50/90 shadow-sm"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-jp text-sm font-black text-zinc-900">{w.reading}</span>
                    {isHard && <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                  </div>
                  <span className="text-[10px] font-semibold text-zinc-500 line-clamp-1">
                    {w.romaji} • {w.meaning}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-zinc-200/80 pt-3">
            <span className="text-xs font-bold text-zinc-600">
              Đang chọn: <strong className="text-sky-700">{matrixSelected.size} từ</strong> (ẩn mặt chữ Hán để thi viết)
            </span>
            <button
              type="button"
              disabled={matrixSelected.size === 0}
              onClick={() => {
                const picked = shuffleArray(
                  wordMatrix.filter((w) => matrixSelected.has(w.word))
                );
                startExamWithWords(picked);
              }}
              className="btn-3d-meadow text-xs disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" /> Bắt đầu thi với {matrixSelected.size} từ đã chọn
            </button>
          </div>
        </div>
      )}

      {/* Question Navigator Strip (1..20) */}
      <div className="card-3d p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-zinc-600">
          <span>
            Câu {currentIdx + 1} / {examWords.length}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <Target className="h-3.5 w-3.5" />
            Đã viết: {writtenWordCount} / {examWords.length} từ
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {examWords.map((w, idx) => {
            const done = isWordWritten(w);
            const active = idx === currentIdx;
            const isHard = savedHardWords.has(w.word);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`relative flex h-8 w-8 items-center justify-center rounded-xl border-2 text-xs font-black transition-all ${
                  active
                    ? "border-rose-500 bg-rose-50 text-rose-700 shadow-sm"
                    : done
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300"
                }`}
              >
                {idx + 1}
                {isHard && (
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Word Writing Card */}
      {currentWord && (
        <div className="card-3d space-y-5 p-6">
          {/* Prompt Header (Reading + Romaji + Meaning — Kanji hidden!) */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200/70 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-700">
                  Từ số {currentIdx + 1} / {examWords.length}
                </span>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-600">
                  Cần viết {currentWord.kanjiIndices.length} chữ Hán
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <span className="font-jp text-3xl font-black text-zinc-900">
                  {currentWord.reading}
                </span>
                <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 text-sm font-extrabold text-sky-700">
                  {currentWord.romaji}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-emerald-700">
                Nghĩa: {currentWord.meaning}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakJapanese(currentWord.reading, { rate: speechRate })}
                className="btn-3d-sky text-xs"
              >
                <Volume2 className="h-4 w-4" /> Nghe đọc
              </button>

              <button
                type="button"
                onClick={() => toggleHardWord(currentWord.word)}
                className={
                  savedHardWords.has(currentWord.word)
                    ? "btn-3d-sun text-xs"
                    : "btn-3d-white text-xs"
                }
              >
                {savedHardWords.has(currentWord.word) ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" /> Đã lưu từ khó
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" /> Lưu từ khó
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Multi-Box Handwriting Grid (Kanji boxes + fixed okurigana) */}
          <div className="flex flex-wrap items-center justify-center gap-4 py-2">
            {Array.from(currentWord.word).map((ch, charIdx) => {
              const isKanji = KANJI_RE.test(ch);
              if (!isKanji) {
                return (
                  <div
                    key={`${currentWord.id}-kana-${charIdx}`}
                    className="flex h-20 w-16 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50/80"
                  >
                    <span className="font-jp text-3xl font-black text-zinc-700">{ch}</span>
                    <span className="text-[9px] font-bold text-zinc-400">Kana</span>
                  </div>
                );
              }

              const kanjiOrder = currentWord.kanjiIndices.indexOf(charIdx) + 1;
              const slotStrokes = answers[currentWord.id]?.[charIdx] ?? [];

              return (
                <ExamStrokeBox
                  key={`${currentWord.id}-box-${charIdx}`}
                  slotKey={`${currentWord.id}-${charIdx}`}
                  strokes={slotStrokes}
                  onChangeStrokes={(next) => updateSlotStrokes(currentWord.id, charIdx, next)}
                  size={currentWord.kanjiIndices.length >= 3 ? 156 : 188}
                  label={`Chữ Hán ${kanjiOrder}`}
                />
              );
            })}
          </div>

          {/* Navigation + Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/70 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="btn-3d-white text-xs disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Từ trước
              </button>
              <button
                type="button"
                disabled={currentIdx >= examWords.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(examWords.length - 1, i + 1))}
                className="btn-3d-sky text-xs disabled:opacity-40"
              >
                Từ tiếp theo <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isGrading}
              onClick={handleSubmitExam}
              className="btn-3d-meadow px-5 py-2.5 text-xs font-black"
            >
              {isGrading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang chấm nét ({gradingProgress.done}/{gradingProgress.total})...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Nộp bài & Chấm độ chính xác nét ({writtenWordCount}/{examWords.length} đã viết)
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
