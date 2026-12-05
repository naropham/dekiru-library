"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Headphones,
  History,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import type {
  N3ExamSectionBlueprint,
  N3ExamSectionId,
  N3FullExamAttempt,
  N3OfficialExamPaper,
} from "@/data/jlpt/fullExamTypes";
import { N3_OFFICIAL_EXAMS } from "@/data/jlpt/n3FullExamsBuilder";
import { formatDurationVi, formatHistoryTimestamp } from "@/lib/conjugationHistory";
import { playSfx, speakJapaneseDialogue, stopJapaneseSpeech } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

type ExamRunMode = "full" | N3ExamSectionId;

function getHistoryKey(scope: string): string {
  return `dekiru-3d-jlpt-n3-official-v2:${scope}`;
}

function loadHistory(scope: string): N3FullExamAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getHistoryKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as N3FullExamAttempt[]) : [];
  } catch {
    return [];
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, seconds);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (hh > 0) {
    return `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }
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
  const [activeExam, setActiveExam] = useState<N3OfficialExamPaper>(N3_OFFICIAL_EXAMS[0]);
  const [runMode, setRunMode] = useState<ExamRunMode>("full");
  const [activeSections, setActiveSections] = useState<N3ExamSectionBlueprint[]>([]);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);

  // Answers keyed by globalNum (1..102)
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flags, setFlags] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [paused, setPaused] = useState(false);

  // Listening Audio state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playingLineIdx, setPlayingLineIdx] = useState(-1);
  const [audioRate, setAudioRate] = useState<number>(0.95);
  const [showHiddenListenText, setShowHiddenListenText] = useState(false);

  // Result Review filter
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | N3ExamSectionId>("all");
  const [history, setHistory] = useState<N3FullExamAttempt[]>([]);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    if (authStatus === "loading") return;
    setHistory(loadHistory(userScope));
  }, [authStatus, userScope]);

  // Stop audio whenever navigating questions or exiting exam
  useEffect(() => {
    stopJapaneseSpeech();
    setIsPlayingAudio(false);
    setPlayingLineIdx(-1);
  }, [sectionIdx, questionIdx, phase]);

  useEffect(() => {
    return () => stopJapaneseSpeech();
  }, []);

  const currentSection = activeSections[sectionIdx];
  const currentQ = currentSection?.questions[questionIdx];

  const allActiveQuestions = useMemo(
    () => activeSections.flatMap((sec) => sec.questions),
    [activeSections]
  );

  const submitExam = useCallback(() => {
    if (submittedRef.current || activeSections.length === 0) return;
    submittedRef.current = true;
    stopJapaneseSpeech();
    setIsPlayingAudio(false);

    const calcSec = (id: N3ExamSectionId) => {
      const sec = activeSections.find((s) => s.id === id);
      if (!sec) return { correct: 0, total: 0, score: 0, included: false };
      const correct = sec.questions.filter((q) => answers[q.globalNum] === q.correctIndex).length;
      const score = Math.round((correct / Math.max(1, sec.questions.length)) * 60);
      return { correct, total: sec.questions.length, score, included: true };
    };

    const s1 = calcSec("vocab");
    const s2 = calcSec("grammar_reading");
    const s3 = calcSec("listening");

    const totalScore = s1.score + s2.score + s3.score;
    const passed =
      runMode === "full"
        ? s1.score >= 19 && s2.score >= 19 && s3.score >= 19 && totalScore >= 95
        : totalScore >= 32; // >= ~53% for single-section practice

    const modeLabel =
      runMode === "full"
        ? "Trọn bộ 3 phần (102 câu)"
        : activeSections[0]?.label ?? "Luyện từng phần";

    const entry: N3FullExamAttempt = {
      id: `n3full-${Date.now()}`,
      examId: activeExam.id,
      examTitle: activeExam.title,
      modeLabel,
      completedAt: new Date().toISOString(),
      durationSeconds: Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)),
      vocabCorrect: s1.correct,
      vocabTotal: s1.total,
      vocabScore: s1.score,
      grCorrect: s2.correct,
      grTotal: s2.total,
      grScore: s2.score,
      listenCorrect: s3.correct,
      listenTotal: s3.total,
      listenScore: s3.score,
      totalScore,
      passed,
    };

    const next = [entry, ...loadHistory(userScope)].slice(0, 25);
    try {
      localStorage.setItem(getHistoryKey(userScope), JSON.stringify(next));
    } catch {
      // ignore quota
    }
    setHistory(next);
    setReviewFilter("all");
    setPhase("result");

    addXp((s1.correct + s2.correct + s3.correct) * 4);
    if (passed) {
      playSfx("correct");
      confetti({ particleCount: 90, spread: 72, origin: { y: 0.6 } });
    }
  }, [activeExam.id, activeExam.title, activeSections, addXp, answers, runMode, userScope]);

  // Countdown timer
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

  const startExam = (exam: N3OfficialExamPaper, mode: ExamRunMode) => {
    const secs =
      mode === "full"
        ? [...exam.sections]
        : exam.sections.filter((s) => s.id === mode);
    const totalMins = secs.reduce((sum, s) => sum + s.durationMinutes, 0);

    setActiveExam(exam);
    setRunMode(mode);
    setActiveSections(secs);
    setSectionIdx(0);
    setQuestionIdx(0);
    setAnswers({});
    setFlags({});
    setSecondsLeft(totalMins * 60);
    setPaused(false);
    setShowHiddenListenText(false);
    startedAtRef.current = Date.now();
    submittedRef.current = false;
    setPhase("exam");
  };

  const handlePlayCurrentAudio = (lines: Array<{ speaker: "narrator" | "M" | "F"; text: string }>) => {
    if (isPlayingAudio) {
      stopJapaneseSpeech();
      setIsPlayingAudio(false);
      setPlayingLineIdx(-1);
      return;
    }
    setIsPlayingAudio(true);
    speakJapaneseDialogue(lines, {
      rate: audioRate,
      onLineChange: (idx) => setPlayingLineIdx(idx),
      onEnd: () => {
        setIsPlayingAudio(false);
        setPlayingLineIdx(-1);
      },
    });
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
              Lịch sử thi thử JLPT N3 chuẩn 102 câu ({history.length} lần)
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
              Về phòng thi
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="py-10 text-center text-xs font-semibold text-zinc-500">
            Chưa có lượt thi nào được lưu.
          </p>
        ) : (
          <div className="space-y-2.5">
            {history.map((item) => {
              const isFull = item.vocabTotal > 0 && item.grTotal > 0 && item.listenTotal > 0;
              return (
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
                        {item.passed ? "ĐẠT" : "CHƯA ĐẠT"}
                      </span>
                      <span className="font-black text-zinc-900">{item.examTitle}</span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10.5px] font-bold text-zinc-600">
                        {item.modeLabel}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-zinc-500">
                      {formatHistoryTimestamp(item.completedAt)} • Thời gian:{" "}
                      {formatDurationVi(item.durationSeconds)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-black">
                    {item.vocabTotal > 0 && (
                      <span className="rounded-lg bg-sky-50 px-2 py-1 text-sky-900">
                        P1: {item.vocabScore}/60
                      </span>
                    )}
                    {item.grTotal > 0 && (
                      <span className="rounded-lg bg-violet-50 px-2 py-1 text-violet-900">
                        P2: {item.grScore}/60
                      </span>
                    )}
                    {item.listenTotal > 0 && (
                      <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-900">
                        P3: {item.listenScore}/60
                      </span>
                    )}
                    <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-amber-300">
                      {item.totalScore}/{isFull ? 180 : 60}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LOBBY VIEW: OFFICIAL BLUEPRINT + 3 COMPLETE 102-Q EXAMS
  // =========================================================================
  if (phase === "lobby") {
    return (
      <div className="space-y-4">
        {/* Official Structure Blueprint Card */}
        <div className="card-3d space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2">
              <span className="sera-aurora-text font-mono text-xs font-extrabold">04</span>
              <h2 className="sera-aurora-text text-sm font-black sm:text-base">
                Phòng thi thử tổng hợp chuẩn JLPT N3 (3 đề • 102 câu / đề • 140 phút)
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

          <div className="overflow-x-auto rounded-xl border border-zinc-200/80 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-900 text-[11px] font-black uppercase text-white">
                  <th className="px-3 py-2.5">Phần thi</th>
                  <th className="px-3 py-2.5">Cấu trúc chi tiết</th>
                  <th className="px-3 py-2.5 text-center">Thời gian</th>
                  <th className="px-3 py-2.5 text-center">Số câu</th>
                  <th className="px-3 py-2.5 text-center">Tối đa</th>
                  <th className="px-3 py-2.5 text-center">Điểm liệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="px-3 py-2.5 font-black text-zinc-950">
                    1. Chữ Hán – Từ vựng
                  </td>
                  <td className="px-3 py-2.5 text-zinc-600">
                    Đọc Kanji (8) • Viết Kanji (6) • Ngữ cảnh (11) • Đồng nghĩa (5) • Cách dùng (5)
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">30 phút</td>
                  <td className="px-3 py-2.5 text-center font-mono font-black text-sky-800">
                    35 câu
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">60 điểm</td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-700">
                    19 điểm
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-black text-zinc-950">
                    2. Ngữ pháp – Đọc hiểu
                  </td>
                  <td className="px-3 py-2.5 text-zinc-600">
                    <strong>NP (23):</strong> Chọn dạng (13) • Dấu sao ★ (5) • Đục lỗ (5) •{" "}
                    <strong>ĐH (16):</strong> Ngắn (4) • Trung (6) • Dài (4) • Thông tin (2)
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">70 phút</td>
                  <td className="px-3 py-2.5 text-center font-mono font-black text-violet-800">
                    39 câu
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">60 điểm</td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-700">
                    19 điểm
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2.5 font-black text-zinc-950">3. Nghe hiểu (Chōkai)</td>
                  <td className="px-3 py-2.5 text-zinc-600">
                    Hành động tiếp (6) • Điểm chính (6) • Khái quát (3) • Tình huống (4) • Phản xạ (9)
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">40 phút</td>
                  <td className="px-3 py-2.5 text-center font-mono font-black text-emerald-800">
                    28 câu
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold">60 điểm</td>
                  <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-700">
                    19 điểm
                  </td>
                </tr>
                <tr className="bg-amber-50/75 font-black text-zinc-950">
                  <td className="px-3 py-2.5">TỔNG CỘNG</td>
                  <td className="px-3 py-2.5">Đủ 3 phần thi chuẩn JLPT N3</td>
                  <td className="px-3 py-2.5 text-center font-mono">140 phút</td>
                  <td className="px-3 py-2.5 text-center font-mono">102 câu</td>
                  <td className="px-3 py-2.5 text-center font-mono">180 điểm</td>
                  <td className="px-3 py-2.5 text-center font-mono text-emerald-800">
                    Đỗ ≥ 95 điểm
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 3 Official Exam Papers */}
        <div className="grid gap-4 lg:grid-cols-3">
          {N3_OFFICIAL_EXAMS.map((exam, idx) => (
            <div
              key={exam.id}
              className={`card-3d flex flex-col justify-between space-y-4 rounded-2xl p-5 ${
                idx === 0 ? "ring-2 ring-zinc-900" : ""
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 font-mono text-xs font-black text-amber-300">
                    {exam.code}
                  </span>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10.5px] font-black text-emerald-800">
                    {exam.totalQuestions} câu • {exam.totalMinutes} phút
                  </span>
                </div>
                <h3 className="text-base font-black text-zinc-950">{exam.title}</h3>
                <p className="text-xs leading-relaxed text-zinc-600">{exam.subtitle}</p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => startExam(exam, "full")}
                  className="btn-3d-meadow w-full justify-center py-2.5 text-xs font-black"
                >
                  <Play className="h-4 w-4" /> Thi trọn bộ 3 phần (102 câu • 140p)
                </button>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => startExam(exam, "vocab")}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-center text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
                  >
                    P1: Từ vựng
                    <span className="block font-mono text-[10px] text-sky-700">35 câu • 30p</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startExam(exam, "grammar_reading")}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-center text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
                  >
                    P2: NP–ĐH
                    <span className="block font-mono text-[10px] text-violet-700">
                      39 câu • 70p
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startExam(exam, "listening")}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-center text-[11px] font-bold text-zinc-700 hover:border-zinc-900"
                  >
                    P3: Nghe
                    <span className="block font-mono text-[10px] text-emerald-700">
                      28 câu • 40p
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RESULT VIEW: 180-POINT SCORECARD & FULL REVIEW WITH AUDIO SCRIPTS
  // =========================================================================
  if (phase === "result") {
    const getSecResult = (id: N3ExamSectionId) => {
      const sec = activeSections.find((s) => s.id === id);
      if (!sec) return null;
      const correct = sec.questions.filter((q) => answers[q.globalNum] === q.correctIndex).length;
      const score = Math.round((correct / Math.max(1, sec.questions.length)) * 60);
      return { sec, correct, total: sec.questions.length, score };
    };

    const r1 = getSecResult("vocab");
    const r2 = getSecResult("grammar_reading");
    const r3 = getSecResult("listening");

    const totalScore = (r1?.score ?? 0) + (r2?.score ?? 0) + (r3?.score ?? 0);
    const maxTotal = (r1 ? 60 : 0) + (r2 ? 60 : 0) + (r3 ? 60 : 0);
    const passed =
      runMode === "full"
        ? (r1?.score ?? 0) >= 19 &&
          (r2?.score ?? 0) >= 19 &&
          (r3?.score ?? 0) >= 19 &&
          totalScore >= 95
        : totalScore >= 32;

    const filteredReview = allActiveQuestions.filter((q) => {
      if (reviewFilter === "wrong") return answers[q.globalNum] !== q.correctIndex;
      if (reviewFilter === "vocab" || reviewFilter === "grammar_reading" || reviewFilter === "listening") {
        return q.section === reviewFilter;
      }
      return true;
    });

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
                  {passed ? "ĐẠT CHUẨN JLPT N3" : "CHƯA ĐẠT — CẦN RÀ LẠI CÂU SAI"}
                </span>
                <p className="mt-1 text-2xl font-black text-zinc-950">
                  {totalScore} / {maxTotal} điểm
                  {runMode === "full" && (
                    <span className="ml-2 text-xs font-bold text-zinc-500">(Chuẩn đỗ ≥ 95/180)</span>
                  )}
                </p>
                <p className="text-xs font-semibold text-zinc-600">{activeExam.title}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startExam(activeExam, runMode)}
                className="btn-3d-meadow px-4 py-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Thi lại đề này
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
                Chọn đề khác
              </button>
            </div>
          </div>

          {/* Per-section Score Cards */}
          <div className="grid gap-3 md:grid-cols-3">
            {[r1, r2, r3].map((r) => {
              if (!r) return null;
              const failedMin = r.score < 19;
              return (
                <div
                  key={r.sec.id}
                  className={`rounded-xl border p-4 ${
                    failedMin
                      ? "border-rose-300 bg-rose-50/70"
                      : "border-emerald-200 bg-emerald-50/45"
                  }`}
                >
                  <p className="text-xs font-black text-zinc-900">{r.sec.label}</p>
                  <p className="mt-1 font-mono text-xl font-black text-zinc-950">
                    {r.score} / 60 điểm
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-zinc-600">
                    Đúng {r.correct} / {r.total} câu •{" "}
                    {failedMin ? (
                      <span className="font-black text-rose-700">Dưới điểm liệt 19!</span>
                    ) : (
                      <span className="font-black text-emerald-700">Qua điểm liệt ≥ 19</span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Review Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3">
            <h3 className="text-sm font-black text-zinc-950">
              Chữa chi tiết ({filteredReview.length} câu):
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "wrong", label: "Chỉ câu sai" },
                  ...(r1 ? [{ id: "vocab", label: "Phần 1" }] : []),
                  ...(r2 ? [{ id: "grammar_reading", label: "Phần 2" }] : []),
                  ...(r3 ? [{ id: "listening", label: "Phần 3 Nghe" }] : []),
                ] as Array<{ id: "all" | "wrong" | N3ExamSectionId; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1 transition-all ${
                    reviewFilter === f.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredReview.map((q) => {
              const userSel = answers[q.globalNum];
              const isRight = userSel === q.correctIndex;
              return (
                <div
                  key={q.globalNum}
                  className={`space-y-1.5 rounded-xl border p-3.5 text-xs ${
                    isRight
                      ? "border-emerald-200 bg-emerald-50/40"
                      : "border-rose-200 bg-rose-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isRight ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      <span className="font-black text-zinc-900">Câu {q.globalNum}</span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                        {q.mondaiTitle}
                      </span>
                    </div>
                    {q.listeningContext && (
                      <button
                        type="button"
                        onClick={() => handlePlayCurrentAudio(q.listeningContext!.lines)}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10.5px] font-bold text-sky-800 hover:border-zinc-900"
                      >
                        <Volume2 className="h-3 w-3" /> Nghe lại
                      </button>
                    )}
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
                  {q.translationVi && (
                    <p className="font-semibold text-zinc-700">{q.translationVi}</p>
                  )}
                  <p className="leading-relaxed text-zinc-600">{q.explanation}</p>

                  {q.listeningContext && (
                    <div className="space-y-0.5 rounded-lg bg-white/90 p-2 text-[11px] text-zinc-700">
                      <p className="font-black text-zinc-500">Script hội thoại:</p>
                      {q.listeningContext.lines.map((l, li) => (
                        <p key={li} className="font-jp">
                          <span className="mr-1 font-sans font-black text-sky-700">
                            {l.speaker === "M" ? "Nam:" : l.speaker === "F" ? "Nữ:" : "MC:"}
                          </span>
                          {l.text}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE EXAM ROOM (3 SECTIONS + AUDIO PLAYER + ANSWER SHEET)
  // =========================================================================
  if (!currentSection || !currentQ) return null;

  const totalAnswered = allActiveQuestions.filter((q) => answers[q.globalNum] !== undefined).length;
  const isUrgent = secondsLeft <= 300;
  const isLastInSec = questionIdx >= currentSection.questions.length - 1;
  const hasNextSec = sectionIdx < activeSections.length - 1;

  return (
    <div className="space-y-4">
      {/* Top Sticky Exam Bar */}
      <div className="card-3d space-y-2.5 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-zinc-900 px-2.5 py-1 font-mono text-xs font-black text-amber-300">
              {activeExam.code}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-sm font-black ${
                isUrgent ? "bg-rose-600 text-white" : "bg-zinc-900 text-white"
              }`}
            >
              <Clock className="h-4 w-4 text-amber-300" />
              {formatClock(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Tiếp tục" : "Tạm dừng"}
            </button>
            <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-700">
              Đã tô: {totalAnswered} / {allActiveQuestions.length}
            </span>
          </div>

          <button
            type="button"
            onClick={submitExam}
            className="btn-3d-meadow px-4 py-1.5 text-xs font-black"
          >
            <Send className="h-3.5 w-3.5" /> Nộp bài & Chấm 180 điểm
          </button>
        </div>

        {/* Section Tabs (for Full 3-Section Exam) */}
        {activeSections.length > 1 && (
          <div className="grid grid-cols-3 gap-1.5 border-t border-zinc-100 pt-2.5">
            {activeSections.map((sec, sIdx) => {
              const secDone = sec.questions.filter((q) => answers[q.globalNum] !== undefined).length;
              const active = sIdx === sectionIdx;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setSectionIdx(sIdx);
                    setQuestionIdx(0);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-all ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-900"
                  }`}
                >
                  <p className="truncate font-black">{sec.label}</p>
                  <p
                    className={`font-mono text-[10px] ${
                      active ? "text-amber-300" : "text-zinc-500"
                    }`}
                  >
                    {secDone}/{sec.questions.length} câu • {sec.durationMinutes}p
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Split: Question Paper + Answer Sheet */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Question Paper */}
        <div className="card-3d space-y-4 rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-black text-white">
                Câu {currentQ.localNum} / {currentSection.questions.length}
              </span>
              <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-900">
                {currentQ.mondaiTitle}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setFlags((prev) => ({
                  ...prev,
                  [currentQ.globalNum]: !prev[currentQ.globalNum],
                }))
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                flags[currentQ.globalNum]
                  ? "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {flags[currentQ.globalNum] ? "Đã cắm cờ" : "Đánh dấu xem lại"}
            </button>
          </div>

          {/* 1. LISTENING AUDIO PLAYER (SECTION 3) */}
          {currentQ.listeningContext && (
            <div className="space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/55 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePlayCurrentAudio(currentQ.listeningContext!.lines)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black shadow-sm transition-all ${
                      isPlayingAudio
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : "bg-zinc-900 text-amber-300 hover:bg-zinc-800"
                    }`}
                  >
                    {isPlayingAudio ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" /> Dừng phát
                      </>
                    ) : (
                      <>
                        <Headphones className="h-4 w-4" /> Nghe hội thoại (
                        {currentQ.listeningContext.lines.length} câu)
                      </>
                    )}
                  </button>

                  {isPlayingAudio && (
                    <span className="animate-pulse text-xs font-black text-emerald-800">
                      Đang đọc câu {playingLineIdx + 1}/{currentQ.listeningContext.lines.length}…
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-[11px] font-bold">
                  <span className="text-zinc-500">Tốc độ:</span>
                  {[0.85, 0.95, 1.1].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAudioRate(r)}
                      className={`rounded-md border px-2 py-0.5 ${
                        audioRate === r
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      {r === 0.85 ? "Chậm" : r === 0.95 ? "Chuẩn" : "Nhanh"}
                    </button>
                  ))}
                </div>
              </div>

              {currentQ.listeningContext.situationJp && (
                <div className="rounded-xl border border-emerald-200/80 bg-white p-3 text-xs">
                  <p className="text-[10.5px] font-black uppercase text-emerald-700">
                    Tình huống (問題4):
                  </p>
                  <p className="font-jp mt-0.5 font-black text-zinc-950">
                    {currentQ.listeningContext.situationJp}
                  </p>
                  {currentQ.listeningContext.situationVi && (
                    <p className="mt-0.5 font-medium text-zinc-600">
                      {currentQ.listeningContext.situationVi}
                    </p>
                  )}
                </div>
              )}

              {currentQ.listeningContext.hideOptionsOnPaper && (
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-900">
                  <span>
                    Trong đề thật JLPT, dạng này chỉ nghe audio không in chữ đáp án.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHiddenListenText((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-300 bg-white px-2 py-0.5 font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    {showHiddenListenText ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Ẩn chữ đáp án
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Hiện chữ hỗ trợ
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. PASSAGE CONTEXT (CLOZE OR READING) */}
          {currentQ.passageContext && (
            <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/85 p-4">
              <p className="font-jp text-xs font-black text-zinc-500">
                {currentQ.passageContext.title}
              </p>

              {currentQ.passageContext.clozeSegments ? (
                <p className="font-jp text-sm font-bold leading-loose text-zinc-900">
                  {currentQ.passageContext.clozeSegments.map((seg, i) => (
                    <React.Fragment key={i}>
                      {seg}
                      {i < currentQ.passageContext!.clozeSegments!.length - 1 && (
                        <span
                          className={`mx-1 inline-block rounded px-1.5 py-0.5 text-xs font-black ${
                            currentQ.passageContext?.highlightBlankNum === i + 1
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
                  {currentQ.passageContext.paragraphs.map((p, i) => (
                    <p key={i} className="font-jp text-sm font-bold leading-loose text-zinc-900">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              {currentQ.passageContext.infoTable && (
                <div className="space-y-2">
                  <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
                    <table className="w-full min-w-[440px] border-collapse text-left text-[11.5px]">
                      <thead>
                        <tr className="bg-zinc-900 text-white">
                          {currentQ.passageContext.infoTable.headers.map((h) => (
                            <th key={h} className="px-2.5 py-1.5 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {currentQ.passageContext.infoTable.rows.map((r, ri) => (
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
                  {currentQ.passageContext.infoTable.notes && (
                    <div className="space-y-0.5 rounded-lg bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-950">
                      {currentQ.passageContext.infoTable.notes.map((n, i) => (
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

          {/* 3. SENTENCE PROMPT (KANJI / VOCAB M1-4 / GRAMMAR M1) */}
          {currentQ.promptSentence && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5">
              <p className="font-jp text-lg font-black leading-relaxed text-zinc-950">
                {currentQ.promptSentence.before}
                {currentQ.promptSentence.kind === "underline" ? (
                  <span className="mx-0.5 rounded bg-amber-100 px-1.5 py-0.5 underline decoration-rose-500 decoration-2 underline-offset-4">
                    {currentQ.promptSentence.highlight}
                  </span>
                ) : (
                  <span className="mx-1 inline-block rounded-lg border-2 border-dashed border-sky-400 bg-white px-3 py-0.5 text-sky-600">
                    {currentQ.promptSentence.highlight}
                  </span>
                )}
                {currentQ.promptSentence.after}
              </p>
            </div>
          )}

          {/* 4. VOCAB USAGE TARGET WORD (SECTION 1 MONDAI 5) */}
          {currentQ.usageTargetWord && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/85 p-5">
              <span className="font-jp rounded-xl bg-zinc-900 px-4 py-1.5 text-2xl font-black text-white">
                {currentQ.usageTargetWord.word}
              </span>
              {currentQ.usageTargetWord.word !== currentQ.usageTargetWord.reading && (
                <span className="font-jp text-sm font-bold text-sky-800">
                  ({currentQ.usageTargetWord.reading})
                </span>
              )}
            </div>
          )}

          {/* 5. STAR ORDERING PROMPT (SECTION 2 MONDAI 2) */}
          {currentQ.starPrompt && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5">
              <p className="font-jp flex flex-wrap items-center gap-2 text-lg font-black text-zinc-950">
                <span>{currentQ.starPrompt.before}</span>
                {[0, 1, 2, 3].map((slot) => (
                  <span
                    key={slot}
                    className={`inline-block min-w-[44px] border-b-2 text-center ${
                      slot === currentQ.starPrompt?.starSlot
                        ? "border-amber-500 text-amber-600"
                        : "border-zinc-400 text-zinc-400"
                    }`}
                  >
                    {slot === currentQ.starPrompt?.starSlot ? "★" : "＿"}
                  </span>
                ))}
                <span>{currentQ.starPrompt.after}</span>
              </p>
            </div>
          )}

          {currentQ.questionText && (
            <p className="font-jp text-sm font-black text-zinc-950">{currentQ.questionText}</p>
          )}

          {/* OPTIONS GRID */}
          <div
            className={`grid gap-2.5 ${
              currentQ.usageTargetWord || currentQ.section === "grammar_reading" && currentQ.mondaiNum >= 4
                ? "grid-cols-1"
                : "sm:grid-cols-2"
            }`}
          >
            {currentQ.options.map((opt, idx) => {
              const selected = answers[currentQ.globalNum] === idx;
              const hideText =
                Boolean(currentQ.listeningContext?.hideOptionsOnPaper) && !showHiddenListenText;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQ.globalNum]: idx }))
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
                    {hideText ? `Đáp án số ${idx + 1} (nghe audio)` : opt}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={questionIdx === 0 && sectionIdx === 0}
              onClick={() => {
                if (questionIdx > 0) {
                  setQuestionIdx(questionIdx - 1);
                } else if (sectionIdx > 0) {
                  const prevSec = activeSections[sectionIdx - 1];
                  setSectionIdx(sectionIdx - 1);
                  setQuestionIdx(prevSec.questions.length - 1);
                }
              }}
              className="btn-3d-white px-4 py-2 text-xs disabled:opacity-40"
            >
              Câu trước
            </button>

            {isLastInSec && hasNextSec ? (
              <button
                type="button"
                onClick={() => {
                  setSectionIdx(sectionIdx + 1);
                  setQuestionIdx(0);
                }}
                className="btn-3d-meadow px-4 py-2 text-xs font-black"
              >
                Chuyển sang {activeSections[sectionIdx + 1].label} →
              </button>
            ) : (
              <button
                type="button"
                disabled={isLastInSec}
                onClick={() => setQuestionIdx(questionIdx + 1)}
                className="btn-3d-sky px-4 py-2 text-xs disabled:opacity-40"
              >
                Câu tiếp theo
              </button>
            )}
          </div>
        </div>

        {/* Right: Answer Sheet Navigator for Current Section */}
        <aside className="card-3d space-y-3 rounded-2xl p-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-zinc-200/80 pb-2.5">
            <div>
              <h3 className="text-xs font-black uppercase text-zinc-700">
                Phiếu tô — {currentSection.label}
              </h3>
              <p className="font-jp text-[10.5px] font-semibold text-zinc-400">
                {currentSection.jpLabel}
              </p>
            </div>
            <span className="text-[11px] font-bold text-zinc-500">
              {currentSection.questions.filter((q) => answers[q.globalNum] !== undefined).length}/
              {currentSection.questions.length}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
            {currentSection.questions.map((q, idx) => {
              const isCurrent = idx === questionIdx;
              const isAnswered = answers[q.globalNum] !== undefined;
              const isFlagged = Boolean(flags[q.globalNum]);
              return (
                <button
                  key={q.globalNum}
                  type="button"
                  onClick={() => setQuestionIdx(idx)}
                  className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-black transition-all ${
                    isCurrent
                      ? "border-sky-600 bg-sky-600 text-white ring-2 ring-sky-200"
                      : isAnswered
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-900"
                  }`}
                >
                  {q.localNum}
                  {isFlagged && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-zinc-100 pt-2.5 text-[11px] font-semibold text-zinc-500">
            <p className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded bg-zinc-900" /> Đã tô đáp án
            </p>
            <p className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" /> Câu đã cắm cờ
            </p>
            {allActiveQuestions.length - totalAnswered > 0 && (
              <p className="mt-1 flex items-center gap-1 text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Còn {allActiveQuestions.length - totalAnswered} câu chưa tô trong toàn đề.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
