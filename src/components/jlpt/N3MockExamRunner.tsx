"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Trash2,
  XCircle,
} from "lucide-react";
import type { N3MockExamAttempt, N3ReadingPassage } from "@/data/jlpt/types";
import { N3_KANJI_SENTENCE_QUESTIONS } from "@/data/jlpt/n3KanjiData";
import {
  N3_CLOZE_PASSAGES,
  N3_GRAMMAR_MCQS,
  N3_STAR_QUESTIONS,
} from "@/data/jlpt/n3GrammarData";
import { N3_READING_PASSAGES } from "@/data/jlpt/n3ReadingData";
import { formatDurationVi, formatHistoryTimestamp } from "@/lib/conjugationHistory";
import { playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface UnifiedExamQuestion {
  num: number;
  section: "lang" | "read";
  mondaiLabel: string;
  promptHtml?: {
    before: string;
    highlight?: string;
    highlightKind?: "underline" | "blank";
    after: string;
  };
  starInfo?: {
    before: string;
    after: string;
    starSlot: 0 | 1 | 2 | 3;
  };
  contextPassage?: {
    title: string;
    paragraphs: string[];
    infoTable?: N3ReadingPassage["infoTable"];
    clozeSegments?: string[];
    highlightBlankNum?: number;
  };
  questionPrompt?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

const EXAM_DURATION_SECONDS = 50 * 60; // 50 phút tiêu chuẩn cho tổ hợp 37 câu

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildExamPaper(mode: "standard" | "random"): UnifiedExamQuestion[] {
  const m1Pool = N3_KANJI_SENTENCE_QUESTIONS.filter((q) => q.mondai === 1);
  const m2Pool = N3_KANJI_SENTENCE_QUESTIONS.filter((q) => q.mondai === 2);

  const pickM1 = (mode === "random" ? shuffle(m1Pool) : m1Pool).slice(0, 6);
  const pickM2 = (mode === "random" ? shuffle(m2Pool) : m2Pool).slice(0, 4);
  const pickGram = (mode === "random" ? shuffle(N3_GRAMMAR_MCQS) : N3_GRAMMAR_MCQS).slice(0, 8);
  const pickStar = (mode === "random" ? shuffle(N3_STAR_QUESTIONS) : N3_STAR_QUESTIONS).slice(0, 4);
  const pickCloze =
    mode === "random"
      ? shuffle(N3_CLOZE_PASSAGES)[0]
      : N3_CLOZE_PASSAGES[0];

  const shortPs = N3_READING_PASSAGES.filter((p) => p.type === "short");
  const medPs = N3_READING_PASSAGES.filter((p) => p.type === "medium");
  const longPs = N3_READING_PASSAGES.filter((p) => p.type === "long");
  const infoPs = N3_READING_PASSAGES.filter((p) => p.type === "info");

  const chosenPassages: N3ReadingPassage[] = [
    ...(mode === "random" ? shuffle(shortPs) : shortPs).slice(0, 2),
    ...(mode === "random" ? shuffle(medPs) : medPs).slice(0, 1),
    ...(mode === "random" ? shuffle(longPs) : longPs).slice(0, 1),
    ...(mode === "random" ? shuffle(infoPs) : infoPs).slice(0, 1),
  ];

  const list: UnifiedExamQuestion[] = [];
  let num = 1;

  // 問題1: Đọc Kanji (6 câu)
  for (const q of pickM1) {
    list.push({
      num: num++,
      section: "lang",
      mondaiLabel: "問題1 • Đọc Kanji (漢字読み)",
      promptHtml: {
        before: q.before,
        highlight: q.target,
        highlightKind: "underline",
        after: q.after,
      },
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: `${q.hanViet} (${q.meaningVi}) — ${q.explanation}`,
    });
  }

  // 問題2: Chọn Kanji (4 câu)
  for (const q of pickM2) {
    list.push({
      num: num++,
      section: "lang",
      mondaiLabel: "問題2 • Viết Kanji (表記)",
      promptHtml: {
        before: q.before,
        highlight: q.target,
        highlightKind: "underline",
        after: q.after,
      },
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: `${q.hanViet} (${q.meaningVi}) — ${q.explanation}`,
    });
  }

  // 問題3: Ngữ pháp chọn đáp án (8 câu)
  for (const q of pickGram) {
    list.push({
      num: num++,
      section: "lang",
      mondaiLabel: "問題3 • Ngữ pháp câu (文法形式)",
      promptHtml: {
        before: q.beforeJp,
        highlight: "（　）",
        highlightKind: "blank",
        after: q.afterJp,
      },
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: `${q.translationVi} — ${q.explanation}`,
    });
  }

  // 問題4: Sắp xếp dấu sao ★ (4 câu)
  for (const q of pickStar) {
    list.push({
      num: num++,
      section: "lang",
      mondaiLabel: "問題4 • Sắp xếp câu tìm ★ (文の組み立て)",
      starInfo: {
        before: q.beforeJp,
        after: q.afterJp,
        starSlot: q.starSlot,
      },
      questionPrompt: "Chọn mảnh điền vào vị trí ★:",
      options: q.choices,
      correctIndex: q.correctOrder[q.starSlot] as 0 | 1 | 2 | 3,
      explanation: `Câu đúng: ${q.fullSentenceJp} (${q.translationVi}) — ${q.explanation}`,
    });
  }

  // 問題5: Đục lỗ đoạn văn (5 câu)
  for (const blank of pickCloze.blanks) {
    list.push({
      num: num++,
      section: "lang",
      mondaiLabel: "問題5 • Ngữ pháp đoạn văn (文章の文法)",
      contextPassage: {
        title: pickCloze.title,
        paragraphs: [],
        clozeSegments: pickCloze.segments,
        highlightBlankNum: blank.blankNumber,
      },
      questionPrompt: `Chọn đáp án phù hợp nhất điền vào chỗ trống [${blank.blankNumber}]:`,
      options: blank.options,
      correctIndex: blank.correctIndex,
      explanation: blank.explanation,
    });
  }

  // 問題6–9: Đọc hiểu (10 câu)
  for (const p of chosenPassages) {
    for (const rq of p.questions) {
      list.push({
        num: num++,
        section: "read",
        mondaiLabel: `読解 • ${p.typeLabel}`,
        contextPassage: {
          title: p.titleJp,
          paragraphs: p.paragraphs,
          infoTable: p.infoTable,
        },
        questionPrompt: rq.questionJp,
        options: rq.options,
        correctIndex: rq.correctIndex,
        explanation: `Chứng cứ: 「${rq.evidenceJp}」 — ${rq.explanation}`,
      });
    }
  }

  return list;
}

function getHistoryKey(scope: string): string {
  return `dekiru-3d-jlpt-n3-mock-v1:${scope}`;
}

function loadHistory(scope: string): N3MockExamAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getHistoryKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as N3MockExamAttempt[]) : [];
  } catch {
    return [];
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, seconds);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function N3MockExamRunner() {
  const { addXp } = useApp();
  const { data: session, status: authStatus } = useSession();

  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const [phase, setPhase] = useState<"lobby" | "exam" | "result" | "history">("lobby");
  const [examTitle, setExamTitle] = useState("Đề thi chuẩn JLPT N3 — Đề 01");
  const [paper, setPaper] = useState<UnifiedExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flags, setFlags] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS);
  const [paused, setPaused] = useState(false);
  const [history, setHistory] = useState<N3MockExamAttempt[]>([]);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistory(loadHistory(userScope));
  }, [authStatus, userScope]);

  const submitExam = useCallback(() => {
    if (submittedRef.current || paper.length === 0) return;
    submittedRef.current = true;

    const langQs = paper.filter((q) => q.section === "lang");
    const readQs = paper.filter((q) => q.section === "read");

    const langCorrect = langQs.filter((q) => answers[q.num] === q.correctIndex).length;
    const readCorrect = readQs.filter((q) => answers[q.num] === q.correctIndex).length;

    const scaledLang = Math.round((langCorrect / Math.max(1, langQs.length)) * 60);
    const scaledRead = Math.round((readCorrect / Math.max(1, readQs.length)) * 60);
    // Đạt chuẩn JLPT N3 phần viết: không liệt phần nào (>=19/60) & tổng >= 64/120 (~95/180)
    const passed = scaledLang >= 19 && scaledRead >= 19 && scaledLang + scaledRead >= 64;

    const entry: N3MockExamAttempt = {
      id: `n3mock-${Date.now()}`,
      examTitle,
      completedAt: new Date().toISOString(),
      durationSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      langCorrect,
      langTotal: langQs.length,
      readCorrect,
      readTotal: readQs.length,
      scaledLang,
      scaledRead,
      passed,
    };

    const next = [entry, ...loadHistory(userScope)].slice(0, 20);
    try {
      localStorage.setItem(getHistoryKey(userScope), JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setHistory(next);
    setPhase("result");

    addXp(langCorrect * 5 + readCorrect * 10);
    if (passed) {
      playSfx("correct");
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
  }, [addXp, answers, examTitle, paper, userScope]);

  useEffect(() => {
    if (phase !== "exam" || paused) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused]);

  useEffect(() => {
    if (phase === "exam" && secondsLeft === 0) {
      submitExam();
    }
  }, [phase, secondsLeft, submitExam]);

  const startExam = (mode: "standard" | "random") => {
    const generated = buildExamPaper(mode);
    setPaper(generated);
    setExamTitle(
      mode === "standard"
        ? "Đề thi chuẩn JLPT N3 — Đề tiêu chuẩn 01"
        : "Đề thi thử JLPT N3 — Bộ đề trộn ngẫu nhiên"
    );
    setCurrentIdx(0);
    setAnswers({});
    setFlags({});
    setSecondsLeft(EXAM_DURATION_SECONDS);
    setPaused(false);
    startedAtRef.current = Date.now();
    submittedRef.current = false;
    setPhase("exam");
  };

  // =========================================================================
  // HISTORY VIEW
  // =========================================================================
  if (phase === "history") {
    return (
      <div className="card-3d space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-violet-600" />
            <h2 className="sera-aurora-text text-sm font-black">
              Lịch sử thi thử JLPT N3 ({history.length} lần)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(getHistoryKey(userScope));
                  } catch {
                    // ignore
                  }
                  setHistory([]);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase("lobby")}
              className="btn-3d-sky px-3 py-1.5 text-xs"
            >
              Quay lại phòng thi
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="py-10 text-center text-xs font-semibold text-zinc-500">
            Chưa có lượt thi thử nào. Hãy bấm làm đề để lưu kết quả quy đổi điểm JLPT N3!
          </p>
        ) : (
          <div className="space-y-2.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-black ${
                        item.passed
                          ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                          : "border-rose-200 bg-rose-100 text-rose-800"
                      }`}
                    >
                      {item.passed ? "ĐẠT CHUẨN N3" : "CHƯA ĐẠT"}
                    </span>
                    <span className="font-black text-zinc-900">{item.examTitle}</span>
                  </div>
                  <p className="text-[11px] font-semibold text-zinc-500">
                    {formatHistoryTimestamp(item.completedAt)} • Thời gian làm:{" "}
                    {formatDurationVi(item.durationSeconds)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-sky-900">
                    Ngôn ngữ: {item.scaledLang}/60 ({item.langCorrect}/{item.langTotal})
                  </span>
                  <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-violet-900">
                    Đọc hiểu: {item.scaledRead}/60 ({item.readCorrect}/{item.readTotal})
                  </span>
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-amber-300">
                    Tổng: {item.scaledLang + item.scaledRead}/120
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LOBBY VIEW
  // =========================================================================
  if (phase === "lobby") {
    return (
      <div className="card-3d space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="sera-aurora-text font-mono text-xs font-extrabold">04</span>
            <h2 className="sera-aurora-text text-sm font-black sm:text-base">
              Thi thử tổng hợp chuẩn JLPT N3 (Có bấm giờ & Chấm điểm quy đổi)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setPhase("history")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900"
          >
            <History className="h-3.5 w-3.5 text-violet-600" />
            Lịch sử thi ({history.length})
          </button>
        </div>

        {/* Official JLPT N3 Blueprint */}
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
            <p className="text-[11px] font-black uppercase text-sky-700">Phần 1 • Kiến thức ngôn ngữ</p>
            <p className="mt-1 text-lg font-black text-zinc-950">27 câu (Thang 60 điểm)</p>
            <p className="mt-1 text-xs text-zinc-600">
              Đủ 5 dạng: Đọc Kanji • Viết Kanji • Chọn ngữ pháp • Xếp dấu sao ★ • Đục lỗ đoạn văn.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
            <p className="text-[11px] font-black uppercase text-violet-700">Phần 2 • Đọc hiểu (読解)</p>
            <p className="mt-1 text-lg font-black text-zinc-950">10 câu (Thang 60 điểm)</p>
            <p className="mt-1 text-xs text-zinc-600">
              Đủ 4 dạng: Đoạn ngắn • Đoạn trung • Đoạn dài • Tìm kiếm thông tin (bảng & chú thích ※).
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-4">
            <p className="text-[11px] font-black uppercase text-amber-800">Quy tắc đỗ chuẩn JLPT N3</p>
            <p className="mt-1 text-lg font-black text-amber-950">Không liệt ≥ 19/60</p>
            <p className="mt-1 text-xs text-amber-900">
              Mỗi phần bắt buộc ≥ 19/60 điểm liệt và tổng 2 phần viết ≥ 64/120 (tương đương ≥ 95/180 toàn bài).
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col justify-between space-y-3 rounded-2xl border-2 border-zinc-900 bg-white p-5">
            <div>
              <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-black text-amber-300">
                KHUYÊN LÀM TRƯỚC
              </span>
              <h3 className="mt-2 text-base font-black text-zinc-950">
                Đề thi chuẩn JLPT N3 — Đề số 01
              </h3>
              <p className="mt-1 text-xs text-zinc-600">
                37 câu tuyển chọn bám sát cấu trúc đề thi JLPT N3 các năm gần đây • Đồng hồ 50 phút •
                Phiếu tô đáp án & cắm cờ câu khó.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startExam("standard")}
              className="btn-3d-meadow w-full justify-center py-2.5 text-xs font-black sm:text-sm"
            >
              <Play className="h-4 w-4" /> Bắt đầu thi Đề chuẩn 01
            </button>
          </div>

          <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
            <div>
              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                KHÔNG TRÙNG LẶP
              </span>
              <h3 className="mt-2 text-base font-black text-zinc-950">
                Đề thi trộn ngẫu nhiên mới
              </h3>
              <p className="mt-1 text-xs text-zinc-600">
                Tự động rút và xáo trộn bộ đề mới từ toàn bộ ngân hàng Kanji, Ngữ pháp, Dấu sao ★,
                Đục lỗ và Đọc hiểu để luyện phản xạ phòng thi nhiều lượt.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startExam("random")}
              className="btn-3d-sky w-full justify-center py-2.5 text-xs font-black sm:text-sm"
            >
              <Shuffle className="h-4 w-4" /> Tạo & Thi đề trộn mới
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RESULT VIEW
  // =========================================================================
  if (phase === "result") {
    const langQs = paper.filter((q) => q.section === "lang");
    const readQs = paper.filter((q) => q.section === "read");
    const langCorrect = langQs.filter((q) => answers[q.num] === q.correctIndex).length;
    const readCorrect = readQs.filter((q) => answers[q.num] === q.correctIndex).length;
    const scaledLang = Math.round((langCorrect / Math.max(1, langQs.length)) * 60);
    const scaledRead = Math.round((readCorrect / Math.max(1, readQs.length)) * 60);
    const totalScaled = scaledLang + scaledRead;
    const passed = scaledLang >= 19 && scaledRead >= 19 && totalScaled >= 64;

    return (
      <div className="space-y-4">
        <div className="card-3d space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/90 p-5">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                  passed ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                }`}
              >
                <Award className="h-7 w-7" />
              </div>
              <div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-black ${
                    passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {passed ? "ĐẠT CHUẨN JLPT N3 (PHẦN VIẾT)" : "CHƯA ĐẠT — CẦN ÔN LẠI CÂU SAI"}
                </span>
                <p className="mt-1 text-2xl font-black text-zinc-950">
                  {totalScaled} / 120 điểm quy đổi
                </p>
                <p className="text-xs font-semibold text-zinc-600">
                  Kiến thức ngôn ngữ: <strong>{scaledLang}/60</strong> ({langCorrect}/{langQs.length})
                  {scaledLang < 19 && " ⚠️ Dưới điểm liệt 19"} • Đọc hiểu:{" "}
                  <strong>{scaledRead}/60</strong> ({readCorrect}/{readQs.length})
                  {scaledRead < 19 && " ⚠️ Dưới điểm liệt 19"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startExam("random")}
                className="btn-3d-meadow px-4 py-2 text-xs"
              >
                <Shuffle className="h-3.5 w-3.5" /> Thi đề trộn mới
              </button>
              <button
                type="button"
                onClick={() => setPhase("history")}
                className="btn-3d-white px-4 py-2 text-xs"
              >
                <History className="h-3.5 w-3.5 text-violet-600" /> Lịch sử
              </button>
              <button
                type="button"
                onClick={() => setPhase("lobby")}
                className="btn-3d-sky px-4 py-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Về sảnh phòng thi
              </button>
            </div>
          </div>

          <h3 className="text-sm font-black text-zinc-950">
            Chữa chi tiết toàn bộ {paper.length} câu:
          </h3>

          <div className="grid gap-3 md:grid-cols-2">
            {paper.map((q) => {
              const userSel = answers[q.num];
              const isRight = userSel === q.correctIndex;
              return (
                <div
                  key={q.num}
                  className={`space-y-1.5 rounded-xl border p-3.5 text-xs ${
                    isRight
                      ? "border-emerald-200 bg-emerald-50/45"
                      : "border-rose-200 bg-rose-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {isRight ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      <span className="font-black text-zinc-900">Câu {q.num}</span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                        {q.mondaiLabel}
                      </span>
                    </div>
                  </div>
                  <p className="font-jp font-bold text-zinc-900">
                    Đáp án đúng: {q.correctIndex + 1}. {q.options[q.correctIndex]}
                  </p>
                  {!isRight && (
                    <p className="font-jp font-bold text-rose-700">
                      Bạn chọn:{" "}
                      {userSel !== undefined
                        ? `${userSel + 1}. ${q.options[userSel]}`
                        : "Chưa khoanh"}
                    </p>
                  )}
                  <p className="leading-relaxed text-zinc-600">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE TIMED EXAM ROOM
  // =========================================================================
  const currentQ = paper[currentIdx];
  if (!currentQ) return null;

  const answeredCount = Object.keys(answers).length;
  const isUrgent = secondsLeft <= 300;

  return (
    <div className="space-y-4">
      {/* Top Exam Control Bar */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-black ${
              isUrgent ? "bg-rose-600 text-white" : "bg-zinc-900 text-amber-300"
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatClock(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:border-zinc-900"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Tiếp tục" : "Tạm dừng"}
          </button>
          <span className="rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-bold text-zinc-700">
            Đã làm: {answeredCount} / {paper.length}
          </span>
        </div>

        <button
          type="button"
          onClick={submitExam}
          className="btn-3d-meadow px-4 py-2 text-xs font-black"
        >
          <Send className="h-3.5 w-3.5" /> Nộp bài & Chấm điểm
        </button>
      </div>

      {/* Main Split: Question Paper + Answer Sheet */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Active Question */}
        <div className="card-3d space-y-4 rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-black text-white">
                Câu {currentQ.num} / {paper.length}
              </span>
              <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-900">
                {currentQ.mondaiLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setFlags((prev) => ({ ...prev, [currentQ.num]: !prev[currentQ.num] }))
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                flags[currentQ.num]
                  ? "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {flags[currentQ.num] ? "Đã đánh dấu xem lại" : "Đánh dấu câu khó"}
            </button>
          </div>

          {/* Context Passage (Cloze or Reading) */}
          {currentQ.contextPassage && (
            <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/85 p-4">
              <p className="font-jp text-xs font-black text-zinc-500">
                {currentQ.contextPassage.title}
              </p>

              {currentQ.contextPassage.clozeSegments ? (
                <p className="font-jp text-sm font-bold leading-loose text-zinc-900">
                  {currentQ.contextPassage.clozeSegments.map((seg, i) => (
                    <React.Fragment key={i}>
                      {seg}
                      {i < currentQ.contextPassage!.clozeSegments!.length - 1 && (
                        <span
                          className={`mx-1 inline-block rounded px-1.5 py-0.5 text-xs font-black ${
                            currentQ.contextPassage?.highlightBlankNum === i + 1
                              ? "bg-amber-200 text-amber-950 ring-2 ring-amber-400"
                              : "bg-zinc-200 text-zinc-700"
                          }`}
                        >
                          [{i + 1}]
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </p>
              ) : (
                <div className="space-y-2">
                  {currentQ.contextPassage.paragraphs.map((p, i) => (
                    <p key={i} className="font-jp text-sm font-bold leading-loose text-zinc-900">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              {currentQ.contextPassage.infoTable && (
                <div className="space-y-2">
                  <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
                    <table className="w-full min-w-[420px] border-collapse text-left text-[11.5px]">
                      <thead>
                        <tr className="bg-zinc-900 text-white">
                          {currentQ.contextPassage.infoTable.headers.map((h) => (
                            <th key={h} className="px-2.5 py-1.5 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {currentQ.contextPassage.infoTable.rows.map((r, ri) => (
                          <tr key={ri}>
                            {r.map((cell, ci) => (
                              <td key={ci} className="font-jp px-2.5 py-1.5 font-medium text-zinc-800">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {currentQ.contextPassage.infoTable.notes && (
                    <div className="space-y-0.5 rounded-lg bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-950">
                      {currentQ.contextPassage.infoTable.notes.map((n, i) => (
                        <p key={i} className="font-jp">
                          {n}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Main Question Prompt */}
          {currentQ.promptHtml && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5">
              <p className="font-jp text-lg font-black leading-relaxed text-zinc-950">
                {currentQ.promptHtml.before}
                {currentQ.promptHtml.highlightKind === "underline" ? (
                  <span className="mx-0.5 rounded bg-amber-100 px-1.5 py-0.5 underline decoration-rose-500 decoration-2 underline-offset-4">
                    {currentQ.promptHtml.highlight}
                  </span>
                ) : (
                  <span className="mx-1 inline-block rounded-lg border-2 border-dashed border-sky-400 bg-white px-3 py-0.5 text-sky-600">
                    {currentQ.promptHtml.highlight}
                  </span>
                )}
                {currentQ.promptHtml.after}
              </p>
            </div>
          )}

          {currentQ.starInfo && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5">
              <p className="font-jp flex flex-wrap items-center gap-2 text-lg font-black text-zinc-950">
                <span>{currentQ.starInfo.before}</span>
                {[0, 1, 2, 3].map((slot) => (
                  <span
                    key={slot}
                    className={`inline-block min-w-[44px] border-b-2 text-center ${
                      slot === currentQ.starInfo?.starSlot
                        ? "border-amber-500 text-amber-600"
                        : "border-zinc-400 text-zinc-400"
                    }`}
                  >
                    {slot === currentQ.starInfo?.starSlot ? "★" : "＿"}
                  </span>
                ))}
                <span>{currentQ.starInfo.after}</span>
              </p>
            </div>
          )}

          {currentQ.questionPrompt && (
            <p className="font-jp text-sm font-black text-zinc-950">{currentQ.questionPrompt}</p>
          )}

          {/* 4 Options */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {currentQ.options.map((opt, idx) => {
              const selected = answers[currentQ.num] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQ.num]: idx }))
                  }
                  className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
                    selected
                      ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                      : "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      selected ? "bg-amber-400 text-zinc-950" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-jp text-sm font-bold leading-relaxed sm:text-base">
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Prev / Next */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="btn-3d-white px-4 py-2 text-xs disabled:opacity-40"
            >
              Câu trước
            </button>
            <button
              type="button"
              disabled={currentIdx >= paper.length - 1}
              onClick={() => setCurrentIdx((i) => Math.min(paper.length - 1, i + 1))}
              className="btn-3d-sky px-4 py-2 text-xs disabled:opacity-40"
            >
              Câu tiếp theo
            </button>
          </div>
        </div>

        {/* Right: Answer Sheet Navigator */}
        <aside className="card-3d space-y-3 rounded-2xl p-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2.5">
            <h3 className="text-xs font-black uppercase text-zinc-700">Phiếu tô đáp án</h3>
            <span className="text-[11px] font-bold text-zinc-500">
              Còn trống: {paper.length - answeredCount}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
            {paper.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = answers[q.num] !== undefined;
              const isFlagged = Boolean(flags[q.num]);
              return (
                <button
                  key={q.num}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-black transition-all ${
                    isCurrent
                      ? "border-sky-600 bg-sky-600 text-white ring-2 ring-sky-200"
                      : isAnswered
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                  }`}
                >
                  {q.num}
                  {isFlagged && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-zinc-100 pt-2.5 text-[11px] font-semibold text-zinc-500">
            <p className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded bg-zinc-900" /> Đã khoanh đáp án
            </p>
            <p className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" /> Câu đã đánh dấu xem lại
            </p>
            {paper.length - answeredCount > 0 && (
              <p className="mt-1 flex items-center gap-1 text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Nhớ tô kín toàn bộ câu trước khi bấm Nộp bài!
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
