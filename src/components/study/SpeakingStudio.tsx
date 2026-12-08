"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import {
  SPEAKING_KIND_META,
  type SpeakingBankItem,
  type SpeakingDrawMode,
  drawRandom5SpeakingPack,
  getLessonSpeakingBank20,
} from "@/lib/lessonSpeakingBank20";
import {
  evaluateSpeakingLocal,
  type SpeakingEvaluationResult,
} from "@/lib/speakingEvaluator";
import {
  type LessonQuizAttemptRecord,
  clearLessonQuizCategoryHistory,
  deleteLessonQuizAttempt,
  loadLessonQuizHistory,
  saveLessonQuizAttempt,
} from "@/lib/lessonQuizHistory";
import { LessonQuizHistoryPanel } from "@/components/study/LessonQuizHistoryPanel";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";
import { SeraModal } from "@/components/ui/SeraModal";
import { playSfx, speakJapanese, stopJapaneseSpeech } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface SpeakingStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteSpeaking?: (avgScore: number) => void;
}

interface GradedRecord {
  spokenText: string;
  result: SpeakingEvaluationResult;
}

export function SpeakingStudio({
  lesson,
  bookSlug,
  onCompleteSpeaking,
}: SpeakingStudioProps) {
  const { speechRate, addXp, addMistake } = useApp();
  const { data: session, status: authStatus } = useSession();
  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const fullBank = useMemo(() => getLessonSpeakingBank20(lesson), [lesson]);

  const [viewMode, setViewMode] = useState<"studio" | "history">("studio");
  const [drawMode, setDrawMode] = useState<SpeakingDrawMode>("balanced");
  const [pack, setPack] = useState<SpeakingBankItem[]>(() =>
    drawRandom5SpeakingPack(fullBank, "balanced")
  );
  const [qIdx, setQIdx] = useState(0);
  const [gradedMap, setGradedMap] = useState<Record<string, GradedRecord>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [history, setHistory] = useState<LessonQuizAttemptRecord[]>([]);

  // Per-question display & mic states
  const [showKana, setShowKana] = useState(false);
  const [showViRead, setShowViRead] = useState(false);
  const [showGrammarHint, setShowGrammarHint] = useState(false);
  const [autoSpeakReply, setAutoSpeakReply] = useState(true);

  const [micSupported, setMicSupported] = useState(true);
  const [micPermState, setMicPermState] = useState<"unknown" | "prompt" | "granted" | "denied">(
    "unknown"
  );
  const [micModalOpen, setMicModalOpen] = useState(false);
  const [requestingMicPerm, setRequestingMicPerm] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [spokenInput, setSpokenInput] = useState("");
  const [interimText, setInterimText] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const interimTextRef = useRef<string>("");
  const gradedMapRef = useRef<Record<string, GradedRecord>>(gradedMap);
  const packTokenRef = useRef<number>(0);
  const lastBankRef = useRef<SpeakingBankItem[]>(fullBank);
  const recentIdsRef = useRef<string[]>([]);
  const startedAtRef = useRef<number>(Date.now());
  const savedPackRef = useRef<boolean>(false);
  const micModalPromptedRef = useRef<boolean>(false);

  useEffect(() => {
    gradedMapRef.current = gradedMap;
  }, [gradedMap]);

  // Detect SpeechRecognition & Microphone permission state on mount -> tự mở Modal xin cấp quyền
  useEffect(() => {
    const supported = getSpeechRecognitionCtor() !== null;
    setMicSupported(supported);
    if (!supported || typeof navigator === "undefined") return;

    let permStatus: PermissionStatus | null = null;
    const handlePermChange = () => {
      if (!permStatus) return;
      setMicPermState(permStatus.state);
      if (permStatus.state === "granted") {
        setMicModalOpen(false);
        setMicError(null);
      }
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((status) => {
          permStatus = status;
          setMicPermState(status.state);
          status.addEventListener("change", handlePermChange);
          if (status.state !== "granted" && !micModalPromptedRef.current) {
            micModalPromptedRef.current = true;
            setMicModalOpen(true);
          }
        })
        .catch(() => {
          // Một số trình duyệt không hỗ trợ query("microphone") -> mở modal xin quyền chủ động
          setMicPermState("prompt");
          if (!micModalPromptedRef.current) {
            micModalPromptedRef.current = true;
            setMicModalOpen(true);
          }
        });
    } else if (!micModalPromptedRef.current) {
      micModalPromptedRef.current = true;
      setMicPermState("prompt");
      setMicModalOpen(true);
    }

    return () => {
      if (permStatus) {
        permStatus.removeEventListener("change", handlePermChange);
      }
    };
  }, []);

  const stopMic = useCallback((commitInterim = false) => {
    if (commitInterim && interimTextRef.current.trim()) {
      const merged = `${finalTranscriptRef.current} ${interimTextRef.current}`.trim();
      finalTranscriptRef.current = merged;
      setSpokenInput(merged);
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already inactive
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    interimTextRef.current = "";
    setInterimText("");
  }, []);

  // Reset only when switching to a different lesson bank (avoid double-draw on initial mount)
  useEffect(() => {
    if (lastBankRef.current === fullBank) {
      if (recentIdsRef.current.length === 0) {
        recentIdsRef.current = pack.map((x) => x.id);
      }
      return;
    }
    lastBankRef.current = fullBank;
    packTokenRef.current += 1;
    stopMic(false);
    stopJapaneseSpeech();
    const initialPack = drawRandom5SpeakingPack(fullBank, "balanced");
    recentIdsRef.current = initialPack.map((x) => x.id);
    setDrawMode("balanced");
    setPack(initialPack);
    setQIdx(0);
    setGradedMap({});
    setShowSummary(false);
    setSpokenInput("");
    setInterimText("");
    interimTextRef.current = "";
    setMicError(null);
    setShowGrammarHint(false);
    finalTranscriptRef.current = "";
    startedAtRef.current = Date.now();
    savedPackRef.current = false;
  }, [fullBank, pack, stopMic]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMic(false);
      stopJapaneseSpeech();
    };
  }, [stopMic]);

  // Load history
  useEffect(() => {
    setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "speaking"));
  }, [userScope, bookSlug, lesson.lessonNumber]);

  const currentItem = pack[qIdx];
  const currentItemId = currentItem?.id;
  const currentGraded = currentItem ? gradedMap[currentItem.id] : undefined;

  // Sync input box ONLY when switching questions (do NOT trigger when gradedMap updates!)
  useEffect(() => {
    stopMic(false);
    setMicError(null);
    setShowGrammarHint(false);
    const saved = currentItemId ? gradedMapRef.current[currentItemId] : undefined;
    if (saved) {
      setSpokenInput(saved.spokenText);
      finalTranscriptRef.current = saved.spokenText;
    } else {
      setSpokenInput("");
      finalTranscriptRef.current = "";
    }
  }, [qIdx, currentItemId, stopMic]);

  const handleDrawNewPack = useCallback(
    (nextMode: SpeakingDrawMode = drawMode, customItems?: SpeakingBankItem[]) => {
      packTokenRef.current += 1;
      stopMic(false);
      stopJapaneseSpeech();
      const nextPack =
        customItems ??
        drawRandom5SpeakingPack(fullBank, nextMode, recentIdsRef.current);
      if (!customItems) {
        recentIdsRef.current = [...recentIdsRef.current, ...nextPack.map((x) => x.id)].slice(-15);
      }
      setDrawMode(nextMode);
      setPack(nextPack);
      setQIdx(0);
      setGradedMap({});
      setShowSummary(false);
      setSpokenInput("");
      setInterimText("");
      interimTextRef.current = "";
      setMicError(null);
      setShowGrammarHint(false);
      finalTranscriptRef.current = "";
      startedAtRef.current = Date.now();
      savedPackRef.current = false;
      setViewMode("studio");
    },
    [drawMode, fullBank, stopMic]
  );

  const startSpeechRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicSupported(false);
      setMicError(
        "Trình duyệt này chưa hỗ trợ thu âm giọng nói (SpeechRecognition). Hãy mở bằng Chrome / Edge hoặc gõ câu tiếng Nhật vào ô bên dưới."
      );
      return;
    }

    stopJapaneseSpeech();
    setMicError(null);
    finalTranscriptRef.current = spokenInput.trim() ? `${spokenInput.trim()} ` : "";

    const rec = new Ctor();
    rec.lang = "ja-JP";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsRecording(true);
      setMicPermState("granted");
    };

    rec.onresult = (event: BrowserSpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const transcript = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalTranscriptRef.current += transcript;
        } else {
          interim += transcript;
        }
      }
      setSpokenInput(finalTranscriptRef.current.trim());
      interimTextRef.current = interim;
      setInterimText(interim);
    };

    rec.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicPermState("denied");
        setMicModalOpen(true);
        setMicError(
          "Trình duyệt đang chặn Micro. Hãy bấm nút 'Cho phép dùng Micro' trong cửa sổ vừa hiện hoặc bật Micro ở biểu tượng ⓘ cạnh localhost:3000."
        );
      } else if (event.error === "no-speech") {
        setMicError("Chưa nghe thấy giọng nói. Hãy nói sát micro hơn và thử lại nhé.");
      } else if (event.error !== "aborted") {
        setMicError(
          `Lỗi thu âm (${event.error}). Bạn có thể thử lại hoặc gõ trực tiếp vào ô bên dưới.`
        );
      }
      recognitionRef.current = null;
      setIsRecording(false);
      interimTextRef.current = "";
      setInterimText("");
    };

    rec.onend = () => {
      setIsRecording(false);
      interimTextRef.current = "";
      setInterimText("");
      recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      recognitionRef.current = null;
      setIsRecording(false);
      setMicError("Không thể khởi động micro. Vui lòng thử bấm lại.");
    }
  }, [spokenInput]);

  const requestMicrophonePermission = useCallback(
    async (autoStartRecording = false): Promise<boolean> => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setMicModalOpen(false);
        if (autoStartRecording) startSpeechRecognition();
        return true;
      }

      setRequestingMicPerm(true);
      setMicError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Dừng luồng audio test ngay sau khi trình duyệt đã cấp quyền
        stream.getTracks().forEach((t) => t.stop());
        setMicPermState("granted");
        setMicModalOpen(false);
        setRequestingMicPerm(false);
        if (autoStartRecording) {
          startSpeechRecognition();
        }
        return true;
      } catch (err) {
        setRequestingMicPerm(false);
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setMicError(
            "Không tìm thấy thiết bị Micro trên máy tính. Hãy kiểm tra tai nghe/micro hoặc gõ câu tiếng Nhật vào ô bên dưới."
          );
        } else {
          setMicPermState("denied");
          setMicModalOpen(true);
          setMicError(
            "Bạn chưa cho phép quyền Micro (hoặc trình duyệt đang ghi nhớ trạng thái Chặn)."
          );
        }
        return false;
      }
    },
    [startSpeechRecognition]
  );

  const handleToggleMic = useCallback(async () => {
    if (isRecording || recognitionRef.current) {
      stopMic(true);
      return;
    }

    if (micPermState !== "granted") {
      await requestMicrophonePermission(true);
      return;
    }

    startSpeechRecognition();
  }, [isRecording, stopMic, micPermState, requestMicrophonePermission, startSpeechRecognition]);

  const persistSessionIfComplete = useCallback(
    (nextMap: Record<string, GradedRecord>) => {
      if (savedPackRef.current || pack.length === 0) return;
      const allDone = pack.every((item) => nextMap[item.id] !== undefined);
      if (!allDone) return;

      savedPackRef.current = true;
      const scores = pack.map((item) => nextMap[item.id].result.score);
      const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / pack.length);
      const passCount = scores.filter((s) => s >= 70).length;
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );

      const wrongItems = pack
        .filter((item) => nextMap[item.id].result.score < 70)
        .map((item) => ({
          prompt:
            item.kind === "vi_to_jp"
              ? `[Dịch nói] ${item.vietnamese}`
              : `[Đọc to] ${item.expectedJp}`,
          userAnswer: nextMap[item.id].spokenText || "(Trống)",
          correctAnswer: item.expectedJp,
          explanation: `${nextMap[item.id].result.score}/100đ — ${nextMap[item.id].result.feedbackVi}`,
          badge: item.kindLabel,
        }));

      saveLessonQuizAttempt(userScope, {
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        category: "speaking",
        durationSeconds,
        totalQuestions: pack.length,
        correctCount: passCount,
        scorePct: avgScore,
        trickyTotal: pack.filter((i) => i.kind === "vi_to_jp").length,
        trickyCorrect: pack.filter(
          (i) => i.kind === "vi_to_jp" && nextMap[i.id].result.score >= 70
        ).length,
        modeLabel:
          drawMode === "balanced"
            ? `AI Speaking ${pack.length} câu (Đọc + Dịch)`
            : drawMode === "read_only"
            ? `AI Speaking ${pack.length} câu (Đọc to)`
            : `AI Speaking ${pack.length} câu (Dịch nói Việt → Nhật)`,
        wrongItems,
      });

      setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "speaking"));
      if (avgScore >= 75) {
        playSfx("celebrate");
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
      }
      onCompleteSpeaking?.(avgScore);
    },
    [pack, userScope, bookSlug, lesson.lessonNumber, drawMode, onCompleteSpeaking]
  );

  const handleEvaluate = useCallback(async () => {
    if (!currentItem || isEvaluating) return;
    const reqPackToken = packTokenRef.current;
    const targetItem = currentItem;
    const textToGrade = `${spokenInput} ${interimTextRef.current || interimText}`.trim();
    stopMic(false);

    if (!textToGrade) {
      setMicError("Hãy bấm nút Micro để nói tiếng Nhật (hoặc nhập câu bạn nói) trước khi chấm điểm.");
      return;
    }

    setSpokenInput(textToGrade);
    setInterimText("");
    interimTextRef.current = "";
    setMicError(null);
    setIsEvaluating(true);

    const payload = {
      kind: targetItem.kind,
      spokenText: textToGrade,
      expectedJp: targetItem.expectedJp,
      expectedKana: targetItem.expectedKana,
      vietnamese: targetItem.vietnamese,
      targetGrammar: targetItem.targetGrammar,
      focusKeywords: targetItem.focusKeywords,
      acceptedVariants: targetItem.acceptedVariants,
      aiReplyJp: targetItem.aiReplyJp,
      aiReplyVi: targetItem.aiReplyVi,
      lessonTitle: `Bài ${lesson.lessonNumber}: ${lesson.titleJp} (${lesson.titleVi})`,
    };

    let result: SpeakingEvaluationResult;
    try {
      const res = await fetch("/api/speaking/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        result = (await res.json()) as SpeakingEvaluationResult;
      } else {
        result = evaluateSpeakingLocal(payload);
      }
    } catch {
      result = evaluateSpeakingLocal(payload);
    }

    // Bỏ qua nếu người dùng đã rút bộ câu mới hoặc chuyển bài trong lúc chờ chấm
    if (reqPackToken !== packTokenRef.current) {
      setIsEvaluating(false);
      return;
    }

    setIsEvaluating(false);
    const nextMap: Record<string, GradedRecord> = {
      ...gradedMapRef.current,
      [targetItem.id]: { spokenText: textToGrade, result },
    };
    gradedMapRef.current = nextMap;
    setGradedMap(nextMap);

    if (result.score >= 70) {
      playSfx("correct");
      addXp(5, {
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        section: "speaking",
      });
    } else {
      playSfx("wrong");
      addMistake({
        bookSlug,
        lessonNumber: lesson.lessonNumber,
        prompt:
          targetItem.kind === "vi_to_jp"
            ? `[Luyện nói AI - Dịch nói] ${targetItem.vietnamese}`
            : `[Luyện nói AI - Đọc to] ${targetItem.expectedJp}`,
        correctAnswer: targetItem.expectedJp,
        userAnswer: textToGrade,
        explanation: `${result.score}/100 điểm — ${result.feedbackVi}`,
      });
    }

    if (autoSpeakReply && result.aiReplyJp) {
      speakJapanese(result.aiReplyJp, { rate: speechRate });
    }

    persistSessionIfComplete(nextMap);
  }, [
    currentItem,
    isEvaluating,
    stopMic,
    spokenInput,
    interimText,
    lesson.lessonNumber,
    lesson.titleJp,
    lesson.titleVi,
    addXp,
    bookSlug,
    addMistake,
    autoSpeakReply,
    speechRate,
    persistSessionIfComplete,
  ]);

  const handleRetryCurrent = () => {
    if (!currentItem) return;
    stopMic(false);
    stopJapaneseSpeech();
    setGradedMap((prev) => {
      const copy = { ...prev };
      delete copy[currentItem.id];
      gradedMapRef.current = copy;
      return copy;
    });
    setSpokenInput("");
    setInterimText("");
    interimTextRef.current = "";
    finalTranscriptRef.current = "";
    setMicError(null);
  };

  const gradedCount = pack.filter((item) => gradedMap[item.id] !== undefined).length;
  const avgScore = useMemo(() => {
    const done = pack.filter((item) => gradedMap[item.id] !== undefined);
    if (done.length === 0) return 0;
    return Math.round(
      done.reduce((sum, item) => sum + gradedMap[item.id].result.score, 0) / done.length
    );
  }, [pack, gradedMap]);

  const weakItems = useMemo(
    () =>
      pack.filter(
        (item) => gradedMap[item.id] && gradedMap[item.id].result.score < 80
      ),
    [pack, gradedMap]
  );

  const readBankCount = fullBank.filter((b) => b.kind !== "vi_to_jp").length;
  const translateBankCount = fullBank.filter((b) => b.kind === "vi_to_jp").length;

  return (
    <div className="space-y-4">
      {/* Top Studio Header */}
      <div className="card-3d space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 text-white shadow-sm">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black text-zinc-900 sm:text-lg">
                  Luyện Nói với AI Sensei — Bài {lesson.lessonNumber}
                </h2>
                <span className="rounded-lg bg-zinc-900 px-2 py-0.5 text-[11px] font-black text-white">
                  Kho {fullBank.length} câu ({readBankCount} Đọc + {translateBankCount} Dịch)
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-500">
                Rút ngẫu nhiên mỗi lượt 5 câu sử dụng đúng từ vựng, Kanji &amp; ngữ pháp Bài{" "}
                {lesson.lessonNumber} để nói cho AI chấm điểm.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDrawNewPack(drawMode)}
              className="btn-3d-torii text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" /> Rút 5 câu mới
            </button>
            <button
              type="button"
              onClick={() => {
                stopMic();
                stopJapaneseSpeech();
                setViewMode(viewMode === "studio" ? "history" : "studio");
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === "history"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
            </button>
          </div>
        </div>

        {/* Mode Selector + Auto-Speak Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "balanced", label: "Cân bằng 5 câu (Đọc + Dịch)" },
                { id: "read_only", label: "Chỉ Đọc to (5 câu)" },
                { id: "translate_only", label: "Chỉ Dịch nói Việt → Nhật (5 câu)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleDrawNewPack(opt.id)}
                className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition-all ${
                  viewMode === "studio" && drawMode === opt.id
                    ? "border-violet-400 bg-violet-50 text-violet-900 shadow-sm"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-violet-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-bold text-zinc-700">
            <input
              type="checkbox"
              checked={autoSpeakReply}
              onChange={(e) => setAutoSpeakReply(e.target.checked)}
              className="h-3.5 w-3.5 accent-violet-600"
            />
            AI tự đọc lời phản hồi
          </label>
        </div>
      </div>

      {/* VIEW: HISTORY */}
      {viewMode === "history" ? (
        <LessonQuizHistoryPanel
          title={`Luyện nói AI — Bài ${lesson.lessonNumber}`}
          history={history}
          lessonKanji={lesson.kanji}
          onDeleteAttempt={(id) => {
            deleteLessonQuizAttempt(userScope, id);
            setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "speaking"));
          }}
          onClearAll={() => {
            clearLessonQuizCategoryHistory(userScope, bookSlug, lesson.lessonNumber, "speaking");
            setHistory([]);
          }}
        />
      ) : showSummary ? (
        /* VIEW: 5-QUESTION SUMMARY */
        <div className="card-3d mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-500">
              <Trophy className="h-9 w-9" />
            </div>
            <h3 className="text-2xl font-black text-zinc-900">
              Hoàn thành lượt nói {pack.length} câu — Bài {lesson.lessonNumber}!
            </h3>
            <p className="text-lg font-black text-emerald-600">
              Điểm trung bình AI chấm: {avgScore} / 100 điểm
            </p>
            <p className="text-xs font-medium text-zinc-500">
              Kết quả đã được lưu vào Lịch sử. Bạn có thể rút tiếp 5 câu ngẫu nhiên khác từ ngân hàng{" "}
              {fullBank.length} câu!
            </p>
          </div>

          {/* 5-Item Detailed Breakdown */}
          <div className="space-y-2.5">
            {pack.map((item, idx) => {
              const rec = gradedMap[item.id];
              const meta = SPEAKING_KIND_META[item.kind];
              const score = rec?.result.score ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-black text-white">
                        Câu {idx + 1}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>
                    <p className="font-jp truncate text-sm font-black text-zinc-900">
                      {item.expectedJp}
                    </p>
                    <p className="truncate text-xs font-medium text-zinc-500">
                      Bạn nói: &ldquo;{rec?.spokenText || "—"}&rdquo;
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-base font-black ${
                        score >= 85
                          ? "text-emerald-600"
                          : score >= 65
                          ? "text-amber-600"
                          : "text-rose-600"
                      }`}
                    >
                      {score}/100
                    </p>
                    <p className="text-[10.5px] font-bold text-zinc-500">
                      {rec?.result.verdict ?? "Chưa chấm"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowSummary(false);
                setQIdx(0);
              }}
              className="btn-3d-white text-xs sm:text-sm"
            >
              Xem lại chi tiết 5 câu
            </button>
            {weakItems.length > 0 && (
              <button
                type="button"
                onClick={() => handleDrawNewPack(drawMode, weakItems)}
                className="btn-3d-sky text-xs sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" /> Luyện lại {weakItems.length} câu dưới 80đ
              </button>
            )}
            <button
              type="button"
              onClick={() => handleDrawNewPack(drawMode)}
              className="btn-3d-meadow text-xs sm:text-sm"
            >
              <Shuffle className="h-4 w-4" /> Rút bộ 5 câu ngẫu nhiên mới
            </button>
          </div>
        </div>
      ) : currentItem ? (
        /* VIEW: ACTIVE CONVERSATIONAL SPEAKING CARD */
        <div className="space-y-4">
          {/* 5-Question Palette */}
          <div className="grid grid-cols-5 gap-2">
            {pack.map((item, idx) => {
              const rec = gradedMap[item.id];
              const isCurrent = idx === qIdx;
              const meta = SPEAKING_KIND_META[item.kind];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    stopJapaneseSpeech();
                    setQIdx(idx);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl border px-2 py-2.5 text-center transition-all ${
                    isCurrent
                      ? "border-violet-500 bg-violet-50/90 shadow-sm ring-2 ring-violet-500/20"
                      : rec
                      ? rec.result.score >= 70
                        ? "border-emerald-300 bg-emerald-50/70"
                        : "border-rose-300 bg-rose-50/70"
                      : "border-zinc-200 bg-white hover:border-violet-300"
                  }`}
                >
                  <span className="text-[11px] font-black text-zinc-900">Câu {idx + 1}</span>
                  <span className="text-[10px] font-bold text-zinc-500">{meta.shortLabel}</span>
                  {rec ? (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        rec.result.score >= 85
                          ? "bg-emerald-600 text-white"
                          : rec.result.score >= 65
                          ? "bg-amber-500 text-white"
                          : "bg-rose-600 text-white"
                      }`}
                    >
                      {rec.result.score}đ
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-zinc-400">Chưa nói</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="card-3d space-y-5 p-5 sm:p-6">
            {/* AI Sensei Opening Bubble */}
            <div className="flex items-start gap-3 rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50/90 via-white to-sky-50/70 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-sm">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-violet-900">AI Sensei</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-black ${
                      SPEAKING_KIND_META[currentItem.kind].badgeClass
                    }`}
                  >
                    Câu {qIdx + 1}/{pack.length} • {SPEAKING_KIND_META[currentItem.kind].label}
                  </span>
                </div>
                <p className="font-jp text-sm font-black text-zinc-900">
                  {currentItem.aiSenseiPromptJp}
                </p>
                <p className="text-xs font-medium text-zinc-600">
                  {currentItem.aiSenseiPromptVi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakJapanese(currentItem.aiSenseiPromptJp, { rate: speechRate })}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-700 hover:bg-violet-50"
                title="Nghe lời dẫn của AI Sensei"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            {/* TASK CARD: READ ALOUD vs VIETNAMESE-TO-JAPANESE */}
            {currentItem.kind === "vi_to_jp" ? (
              <div className="space-y-3 rounded-2xl border-2 border-rose-200/90 bg-gradient-to-b from-rose-50/70 to-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wide text-rose-700">
                    🇻🇳 Đề dịch nói sang tiếng Nhật (Không hiện trước tiếng Nhật):
                  </span>
                  {currentItem.targetGrammar && (
                    <button
                      type="button"
                      onClick={() => setShowGrammarHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                      {showGrammarHint ? "Ẩn gợi ý ngữ pháp" : "Gợi ý mẫu ngữ pháp"}
                    </button>
                  )}
                </div>

                <p className="text-lg font-black leading-relaxed text-zinc-950 sm:text-xl">
                  &ldquo;{currentItem.vietnamese}&rdquo;
                </p>

                {showGrammarHint && currentItem.targetGrammar && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-bold text-amber-950">
                    💡 Gợi ý cấu trúc Bài {lesson.lessonNumber}:{" "}
                    <span className="font-jp font-black">{currentItem.targetGrammar}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border-2 border-sky-200/90 bg-gradient-to-b from-sky-50/70 to-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wide text-sky-800">
                    🇯🇵 {SPEAKING_KIND_META[currentItem.kind].instructionVi}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {currentItem.expectedKana && (
                      <button
                        type="button"
                        onClick={() => setShowKana((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                          showKana
                            ? "border-sky-400 bg-sky-100 text-sky-900"
                            : "border-zinc-200 bg-white text-zinc-600"
                        }`}
                      >
                        {showKana ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        Furigana
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowViRead((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        showViRead
                          ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      Dịch Việt
                    </button>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentItem.expectedJp, { rate: 0.9 })}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-[11px] font-black text-sky-700 hover:bg-sky-50"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe mẫu
                    </button>
                  </div>
                </div>

                <p className="font-jp text-lg font-black leading-loose text-zinc-950 sm:text-xl">
                  <KanjiTextWithHover text={currentItem.expectedJp} lessonKanji={lesson.kanji} />
                </p>

                {showKana && currentItem.expectedKana && (
                  <p className="font-jp text-xs font-bold text-sky-700">
                    {currentItem.expectedKana}
                  </p>
                )}

                {showViRead && (
                  <p className="text-xs font-semibold text-zinc-600">
                    Nghĩa: {currentItem.vietnamese}
                  </p>
                )}

                {currentItem.targetGrammar && (
                  <p className="text-[11px] font-bold text-zinc-500">
                    Trọng tâm bài học: <span className="font-jp text-zinc-700">{currentItem.targetGrammar}</span>
                  </p>
                )}
              </div>
            )}

            {/* VOICE RECORDER + LIVE TRANSCRIPT INPUT */}
            <div className="space-y-3 rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isEvaluating}
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-black shadow-sm transition-all ${
                      isRecording
                        ? "animate-pulse bg-rose-600 text-white ring-4 ring-rose-200"
                        : "bg-zinc-900 text-white hover:bg-zinc-800"
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-4 w-4" /> Đang nghe tiếng Nhật... (Bấm để dừng)
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" /> Bắt đầu nói tiếng Nhật
                      </>
                    )}
                  </button>

                  {micSupported && micPermState !== "granted" && (
                    <button
                      type="button"
                      onClick={() => setMicModalOpen(true)}
                      className="rounded-xl border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-black text-violet-800 hover:bg-violet-100"
                    >
                      🎙️ Cấp quyền Micro
                    </button>
                  )}

                  {(spokenInput || interimText) && !isRecording && (
                    <button
                      type="button"
                      onClick={() => {
                        setSpokenInput("");
                        setInterimText("");
                        finalTranscriptRef.current = "";
                      }}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-600 hover:border-rose-300 hover:text-rose-700"
                    >
                      Xóa &amp; nói lại
                    </button>
                  )}
                </div>

                {!micSupported && (
                  <span className="text-[11px] font-bold text-amber-700">
                    Gợi ý: Mở trên Chrome / Edge để bật thu âm giọng nói trực tiếp.
                  </span>
                )}
              </div>

              {micError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                  ⚠️ {micError}
                </p>
              )}

              {/* Live Transcript / Editable Box */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-zinc-500">
                  Nội dung tiếng Nhật AI nghe được từ bạn (có thể chỉnh tay nếu micro bắt nhầm chữ):
                </label>
                <textarea
                  rows={2}
                  value={interimText ? `${spokenInput} ${interimText}`.trim() : spokenInput}
                  onChange={(e) => {
                    if (isRecording) stopMic();
                    setSpokenInput(e.target.value);
                    finalTranscriptRef.current = e.target.value;
                  }}
                  placeholder="Bấm nút Micro màu đen ở trên rồi nói to bằng tiếng Nhật..."
                  className="font-jp w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-base font-bold text-zinc-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isEvaluating || (!spokenInput.trim() && !interimText.trim())}
                  onClick={handleEvaluate}
                  className="btn-3d-meadow text-xs sm:text-sm disabled:opacity-50"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> AI Sensei đang chấm điểm...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Gửi cho AI chấm điểm
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* AI SENSEI EVALUATION & CONVERSATIONAL REPLY */}
            {currentGraded && (
              <div
                className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${
                  currentGraded.result.score >= 70
                    ? "border-emerald-200 bg-emerald-50/70"
                    : "border-rose-200 bg-rose-50/70"
                }`}
              >
                {/* Top Score Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl font-black text-white shadow-sm ${
                        currentGraded.result.score >= 85
                          ? "bg-emerald-600"
                          : currentGraded.result.score >= 65
                          ? "bg-amber-500"
                          : "bg-rose-600"
                      }`}
                    >
                      <span className="text-lg leading-none">{currentGraded.result.score}</span>
                      <span className="text-[9px] opacity-90">/100</span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="flex items-center gap-1 text-base font-black text-zinc-900">
                          {currentGraded.result.score >= 70 ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-rose-600" />
                          )}
                          {currentGraded.result.verdict}
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-black text-violet-800">
                          <Sparkles className="h-3 w-3 text-violet-600" />
                          {currentGraded.result.engine === "gemini"
                            ? "Chấm bởi Gemini AI"
                            : "Chấm bởi AI NLP Tiếng Nhật"}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-[11px] font-bold text-zinc-700">
                        <span>Phát âm: {currentGraded.result.pronunciationScore}đ</span>
                        <span>Ngữ pháp: {currentGraded.result.grammarScore}đ</span>
                        <span>Tự nhiên: {currentGraded.result.naturalnessScore}đ</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRetryCurrent}
                      className="btn-3d-white text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Nói lại câu này
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopJapaneseSpeech();
                        const nextUngradedIdx = pack.findIndex(
                          (item, idx) => idx > qIdx && !gradedMap[item.id]
                        );
                        const firstUngradedIdx = pack.findIndex((item) => !gradedMap[item.id]);
                        if (qIdx + 1 < pack.length) {
                          setQIdx((i) => i + 1);
                        } else if (firstUngradedIdx !== -1) {
                          setQIdx(nextUngradedIdx !== -1 ? nextUngradedIdx : firstUngradedIdx);
                        } else {
                          setShowSummary(true);
                        }
                      }}
                      className="btn-3d-meadow text-xs"
                    >
                      {gradedCount >= pack.length ? (
                        <>
                          Xem tổng kết {pack.length} câu <Trophy className="h-3.5 w-3.5" />
                        </>
                      ) : qIdx + 1 >= pack.length ? (
                        <>
                          Làm tiếp câu chưa nói <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          Câu tiếp theo ({qIdx + 2}/{pack.length}){" "}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* AI Sensei Spoken Conversational Reply */}
                <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-white/95 p-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[10.5px] font-black uppercase text-violet-700">
                      Phản hồi từ AI Sensei:
                    </p>
                    <p className="font-jp text-sm font-black text-zinc-900">
                      {currentGraded.result.aiReplyJp}
                    </p>
                    <p className="text-xs font-medium text-zinc-600">
                      {currentGraded.result.aiReplyVi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(currentGraded.result.aiReplyJp, { rate: speechRate })
                    }
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100"
                    title="Nghe lại lời phản hồi của Sensei"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Detailed Feedback & Model Answer Diff */}
                <div className="space-y-2.5 rounded-xl border border-zinc-200/80 bg-white/95 p-3.5 text-xs">
                  <p className="font-semibold leading-relaxed text-zinc-800">
                    📝 Nhận xét: {currentGraded.result.feedbackVi}
                  </p>

                  <div className="space-y-1 border-t border-zinc-100 pt-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-zinc-700">
                        Đối chiếu câu mẫu chuẩn (xanh = đúng, đỏ = cần đọc rõ hơn):
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(currentGraded.result.correctedJp, { rate: 0.9 })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                      >
                        <Volume2 className="h-3 w-3" /> Nghe câu chuẩn
                      </button>
                    </div>
                    <p className="font-jp text-base font-black leading-relaxed">
                      {currentGraded.result.diffTokens.map((tok, tIdx) => (
                        <span
                          key={tIdx}
                          className={
                            tok.matched
                              ? "text-emerald-700"
                              : "rounded bg-rose-100 px-0.5 text-rose-700 underline decoration-rose-400"
                          }
                        >
                          {tok.text}
                        </span>
                      ))}
                    </p>
                    {currentGraded.result.correctedKana && (
                      <p className="font-jp text-[11.5px] font-semibold text-sky-700">
                        Cách đọc: {currentGraded.result.correctedKana}
                      </p>
                    )}
                    <p className="text-[11.5px] font-medium text-zinc-600">
                      Nghĩa tiếng Việt: {currentItem.vietnamese}
                    </p>
                  </div>

                  {(currentGraded.result.matchedKeywords.length > 0 ||
                    currentGraded.result.missingKeywords.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2">
                      {currentGraded.result.matchedKeywords.map((kw) => (
                        <span
                          key={`ok-${kw}`}
                          className="font-jp rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-900"
                        >
                          ✓ {kw}
                        </span>
                      ))}
                      {currentGraded.result.missingKeywords.map((kw) => (
                        <span
                          key={`miss-${kw}`}
                          className="font-jp rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-900"
                        >
                          ! Cần chú ý: {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Status Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-zinc-500">
            <span>
              Tiến độ lượt này: {gradedCount}/{pack.length} câu đã chấm
              {gradedCount > 0 ? ` • Điểm TB: ${avgScore}/100` : ""}
            </span>
            {gradedCount === pack.length && (
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="text-violet-700 underline hover:text-violet-900"
              >
                Xem bảng tổng kết {pack.length} câu →
              </button>
            )}
          </div>
        </div>
      ) : null}
      {/* Automatic Microphone Permission Modal */}
      <SeraModal
        isOpen={micModalOpen}
        onClose={() => setMicModalOpen(false)}
        title="Cho phép sử dụng Micro để nói với AI Sensei"
        description="Dekiru 3D cần quyền truy cập Micro của bạn để thu âm giọng nói tiếng Nhật và chấm điểm phát âm."
        size="sm"
        footer={
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setMicModalOpen(false)}
              className="btn-3d-white text-xs"
            >
              Không cho phép (Gõ chữ)
            </button>
            <button
              type="button"
              disabled={requestingMicPerm}
              onClick={() => {
                void requestMicrophonePermission(false);
              }}
              className="btn-3d-meadow text-xs disabled:opacity-60"
            >
              {requestingMicPerm ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang mở hộp thoại...
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" /> Cho phép dùng Micro
                </>
              )}
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs text-zinc-700">
          <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Mic className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <p className="font-black text-zinc-900">Bấm &ldquo;Cho phép dùng Micro&rdquo; bên dưới</p>
              <p className="leading-relaxed text-zinc-600">
                Trình duyệt sẽ bật hộp thoại xác nhận ở góc trên bên trái — bạn chỉ cần bấm{" "}
                <strong>Cho phép (Allow)</strong> là có thể nói tiếng Nhật trực tiếp ngay.
              </p>
            </div>
          </div>

          {micPermState === "denied" && (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
              <p className="font-black">Trình duyệt đang ghi nhớ trạng thái Chặn Micro:</p>
              <ol className="list-decimal space-y-1 pl-4 font-medium">
                <li>
                  Bấm vào biểu tượng <strong>ⓘ</strong> ngay sát bên trái chữ{" "}
                  <code>localhost:3000</code> trên thanh địa chỉ Chrome.
                </li>
                <li>
                  Bật công tắc <strong>Micrô (Microphone) → Cho phép</strong> (hoặc bấm{" "}
                  <em>Đặt lại quyền</em>).
                </li>
                <li>
                  Tải lại trang (<strong>F5</strong>) rồi bấm <strong>Cho phép dùng Micro</strong>.
                </li>
              </ol>
            </div>
          )}
        </div>
      </SeraModal>
    </div>
  );
}
