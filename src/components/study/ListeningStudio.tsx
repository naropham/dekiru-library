"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  CheckCircle2,
  Disc3,
  Eye,
  EyeOff,
  Headphones,
  History,
  MessageSquareText,
  Play,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { BookSlug, LessonData } from "@/types/dekiru";
import {
  JLPT_MONDAI_META,
  type JlptListeningExercise,
  type KaiwaTrack,
  getLessonListeningPack,
} from "@/data/listening";
import {
  type LessonQuizAttemptRecord,
  clearLessonQuizCategoryHistory,
  deleteLessonQuizAttempt,
  loadLessonQuizHistory,
  saveLessonQuizAttempt,
} from "@/lib/lessonQuizHistory";
import { LessonQuizHistoryPanel } from "@/components/study/LessonQuizHistoryPanel";
import { LessonGrammarBreakdown } from "@/components/study/LessonGrammarBreakdown";
import { ListeningQuizPanel } from "@/components/study/ListeningQuizPanel";
import { KanjiTextWithHover } from "@/components/study/KanjiAnatomyHover";
import {
  playSfx,
  speakJapanese,
  speakJapaneseDialogue,
  stopJapaneseSpeech,
} from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface SlideAudioMeta {
  id: string;
  title: string;
  mimeType: string;
  streamUrl: string;
}

interface SlideApiResponse {
  lessonNumber: number;
  folder: string;
  slidesFound: string[];
  tracks: SlideAudioMeta[];
}

interface ListeningStudioProps {
  lesson: LessonData;
  bookSlug: BookSlug;
  onCompleteListening?: (scorePct?: number) => void;
}

type StudioSectionTab = "kaiwa" | "jlpt" | "cd" | "history";

/** Session-level cache mapping logical audioPath -> actual playable URL (.mp3 or .wav) or null */
const AUDIO_SRC_CACHE = new Map<string, string | null>();

async function probeAudioUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) return false;
    const ct = res.headers.get("content-type") ?? "";
    return ct.startsWith("audio/") || ct.includes("octet-stream") || ct === "";
  } catch {
    return false;
  }
}

function useLocalAudioSrc(audioPath?: string): string | null {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() =>
    audioPath ? AUDIO_SRC_CACHE.get(audioPath) ?? null : null
  );

  useEffect(() => {
    if (!audioPath) {
      setResolvedSrc(null);
      return;
    }
    if (AUDIO_SRC_CACHE.has(audioPath)) {
      setResolvedSrc(AUDIO_SRC_CACHE.get(audioPath) ?? null);
      return;
    }

    let alive = true;
    (async () => {
      // Ưu tiên kiểm tra .mp3 trước, sau đó tự động kiểm tra .wav (xuất từ VOICEVOX không cần ffmpeg)
      if (await probeAudioUrl(audioPath)) {
        AUDIO_SRC_CACHE.set(audioPath, audioPath);
        if (alive) setResolvedSrc(audioPath);
        return;
      }
      const wavPath = audioPath.replace(/\.mp3$/i, ".wav");
      if (wavPath !== audioPath && (await probeAudioUrl(wavPath))) {
        AUDIO_SRC_CACHE.set(audioPath, wavPath);
        if (alive) setResolvedSrc(wavPath);
        return;
      }
      AUDIO_SRC_CACHE.set(audioPath, null);
      if (alive) setResolvedSrc(null);
    })();

    return () => {
      alive = false;
    };
  }, [audioPath]);

  return resolvedSrc;
}

function renderHighlightedEvidence(text: string, quote: string): React.ReactNode {
  if (!quote || !text.includes(quote)) return text;
  const idx = text.indexOf(quote);
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-amber-200/90 px-1 py-0.5 font-black text-zinc-950">
        {quote}
      </mark>
      {text.slice(idx + quote.length)}
    </>
  );
}

export function ListeningStudio({
  lesson,
  bookSlug,
  onCompleteListening,
}: ListeningStudioProps) {
  const { addXp, addMistake } = useApp();
  const { data: session, status: authStatus } = useSession();
  const userScope = useMemo(
    () => (authStatus === "authenticated" && session?.user?.id ? `user:${session.user.id}` : "guest"),
    [authStatus, session?.user?.id]
  );

  const pack = useMemo(
    () => getLessonListeningPack(bookSlug, lesson.lessonNumber),
    [bookSlug, lesson.lessonNumber]
  );

  const [sectionTab, setSectionTab] = useState<StudioSectionTab>("kaiwa");
  const [activeKaiwaIdx, setActiveKaiwaIdx] = useState<number>(0);
  const [activeExIdx, setActiveExIdx] = useState<number>(0);
  const [audioRate, setAudioRate] = useState<number>(1);
  const [loopMp3, setLoopMp3] = useState<boolean>(false);

  // Kaiwa script visibility toggles (default: hide script first? Let learner toggle smoothly)
  const [showJpScript, setShowJpScript] = useState<boolean>(true);
  const [showKanaScript, setShowKanaScript] = useState<boolean>(false);
  const [showViScript, setShowViScript] = useState<boolean>(false);

  // Multi-voice TTS playback state
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingLineIdx, setSpeakingLineIdx] = useState<number>(-1);
  const [showAudioGuide, setShowAudioGuide] = useState<boolean>(false);

  // JLPT 3-exercise answers & scoring
  const [exAnswers, setExAnswers] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<LessonQuizAttemptRecord[]>([]);
  const savedPackAttemptRef = useRef<boolean>(false);
  const exStartedAtRef = useRef<number>(Date.now());
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Local slide/CD audio tracks (for so-trung-cap data_sources/ slides if present)
  const [slideData, setSlideData] = useState<SlideApiResponse | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  // Reset when lesson changes
  useEffect(() => {
    stopJapaneseSpeech();
    setIsSpeaking(false);
    setSpeakingLineIdx(-1);
    setActiveKaiwaIdx(0);
    setActiveExIdx(0);
    setExAnswers({});
    savedPackAttemptRef.current = false;
    exStartedAtRef.current = Date.now();
    setSectionTab("kaiwa");
  }, [bookSlug, lesson.lessonNumber]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      stopJapaneseSpeech();
    };
  }, []);

  // Load listening quiz history
  useEffect(() => {
    setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "listening"));
  }, [userScope, bookSlug, lesson.lessonNumber]);

  // Fetch optional local slide CD audio (so-trung-cap)
  useEffect(() => {
    if (bookSlug !== "so-trung-cap") {
      setSlideData(null);
      return;
    }
    let alive = true;
    fetch(`/api/dialogues/so-trung-cap/${lesson.lessonNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SlideApiResponse | null) => {
        if (!alive) return;
        setSlideData(data && data.tracks.length > 0 ? data : null);
        setActiveSlideIdx(0);
      })
      .catch(() => {
        if (alive) setSlideData(null);
      });
    return () => {
      alive = false;
    };
  }, [bookSlug, lesson.lessonNumber]);

  const currentKaiwa: KaiwaTrack | undefined = pack?.kaiwa[activeKaiwaIdx];
  const currentEx: JlptListeningExercise | undefined = pack?.exercises[activeExIdx];

  const kaiwaAudioSrc = useLocalAudioSrc(currentKaiwa?.audioPath);
  const exAudioSrc = useLocalAudioSrc(currentEx?.audioPath);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = audioRate;
    }
  }, [audioRate, activeKaiwaIdx, activeExIdx, sectionTab]);

  const handleStopAudio = useCallback(() => {
    stopJapaneseSpeech();
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsSpeaking(false);
    setSpeakingLineIdx(-1);
  }, []);

  const handlePlayKaiwaTts = useCallback(
    (track: KaiwaTrack) => {
      if (isSpeaking) {
        handleStopAudio();
        return;
      }
      setIsSpeaking(true);
      speakJapaneseDialogue(
        track.lines.map((l) => ({
          speaker: l.speaker,
          speakerName: l.speakerName,
          text: l.jp,
        })),
        {
          rate: audioRate,
          onLineChange: (idx) => setSpeakingLineIdx(idx),
          onEnd: () => {
            setIsSpeaking(false);
            setSpeakingLineIdx(-1);
          },
        }
      );
    },
    [isSpeaking, handleStopAudio, audioRate]
  );

  const handlePlayJlptExerciseTts = useCallback(
    (ex: JlptListeningExercise) => {
      if (isSpeaking) {
        handleStopAudio();
        return;
      }
      const script: Array<{ speaker: "narrator" | "M" | "F"; speakerName?: string; text: string }> = [
        { speaker: "narrator", speakerName: "Narrator", text: ex.narratorIntroJp },
        ...ex.dialogueLines.map((l) => ({
          speaker: l.speaker,
          speakerName: l.speakerName,
          text: l.jp,
        })),
      ];
      if (ex.spokenOptions) {
        const replyGender = ex.dialogueLines[0]?.speaker === "M" ? "F" : "M";
        ex.options.forEach((opt, i) => {
          script.push({ speaker: "narrator", speakerName: "Narrator", text: `${i + 1}` });
          script.push({ speaker: replyGender, speakerName: `Option`, text: opt });
        });
      } else if (ex.narratorRepeatJp) {
        script.push({ speaker: "narrator", speakerName: "Narrator", text: ex.narratorRepeatJp });
      }

      setIsSpeaking(true);
      speakJapaneseDialogue(script, {
        rate: audioRate,
        onLineChange: (idx) => setSpeakingLineIdx(idx),
        onEnd: () => {
          setIsSpeaking(false);
          setSpeakingLineIdx(-1);
        },
      });
    },
    [isSpeaking, handleStopAudio, audioRate]
  );

  const handlePickExOption = useCallback(
    (ex: JlptListeningExercise, optIdx: number) => {
      if (exAnswers[ex.id] !== undefined) return;
      const ok = optIdx === ex.correctIndex;
      const nextAnswers = { ...exAnswers, [ex.id]: optIdx };
      setExAnswers(nextAnswers);

      if (ok) {
        playSfx("correct");
        addXp(10, {
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          section: "dialogue",
        });
      } else {
        playSfx("wrong");
        addMistake({
          bookSlug,
          lessonNumber: lesson.lessonNumber,
          prompt: `[Nghe JLPT ${ex.mondaiLabel}] ${ex.promptJp}`,
          correctAnswer: ex.options[ex.correctIndex],
          userAnswer: ex.options[optIdx],
          explanation: `${ex.explanationVi} (Điểm bẫy: ${ex.trapNote})`,
        });
      }

      // Check if all 3 JLPT exercises are completed
      if (pack && !savedPackAttemptRef.current) {
        const allDone = pack.exercises.every((item) => nextAnswers[item.id] !== undefined);
        if (allDone) {
          savedPackAttemptRef.current = true;
          const right = pack.exercises.filter(
            (item) => nextAnswers[item.id] === item.correctIndex
          ).length;
          const scorePct = Math.round((right / pack.exercises.length) * 100);
          const durationSeconds = Math.max(
            1,
            Math.round((Date.now() - exStartedAtRef.current) / 1000)
          );

          const wrongItems = pack.exercises
            .filter((item) => nextAnswers[item.id] !== item.correctIndex)
            .map((item) => ({
              prompt: `[${item.mondaiLabel}] ${item.promptJp}`,
              userAnswer: item.options[nextAnswers[item.id]] ?? "(Bỏ trống)",
              correctAnswer: item.options[item.correctIndex],
              explanation: item.explanationVi,
              isTricky: true,
              badge: item.mondaiLabel,
            }));

          saveLessonQuizAttempt(userScope, {
            bookSlug,
            lessonNumber: lesson.lessonNumber,
            category: "listening",
            durationSeconds,
            totalQuestions: pack.exercises.length,
            correctCount: right,
            scorePct,
            trickyTotal: pack.exercises.length,
            trickyCorrect: right,
            modeLabel: `3 bài nghe JLPT (${pack.jlptLevel})`,
            wrongItems,
          });
          setHistory(
            loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "listening")
          );

          if (scorePct >= 66) {
            playSfx("celebrate");
            confetti({ particleCount: 65, spread: 70, origin: { y: 0.65 } });
          }
          onCompleteListening?.(scorePct);
        }
      }
    },
    [exAnswers, addXp, addMistake, bookSlug, lesson.lessonNumber, pack, userScope, onCompleteListening]
  );

  const handleResetJlptExercises = () => {
    handleStopAudio();
    setExAnswers({});
    setActiveExIdx(0);
    savedPackAttemptRef.current = false;
    exStartedAtRef.current = Date.now();
  };

  if (!pack) {
    return (
      <div className="card-3d p-8 text-center">
        <Headphones className="mx-auto h-10 w-10 text-zinc-400" />
        <p className="mt-2 text-base font-black text-zinc-800">
          Chưa có bộ bài nghe cho bài học này.
        </p>
      </div>
    );
  }

  const completedExCount = pack.exercises.filter((e) => exAnswers[e.id] !== undefined).length;
  const correctExCount = pack.exercises.filter(
    (e) => exAnswers[e.id] === e.correctIndex
  ).length;
  const activeSlideTrack = slideData?.tracks[activeSlideIdx];

  return (
    <div className="space-y-4">
      {/* Top Studio Header & Mode Switcher */}
      <div className="card-3d space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black text-zinc-900 sm:text-lg">
                  Phòng Luyện Nghe & Hội Thoại — Bài {lesson.lessonNumber}
                </h2>
                <span className="rounded-lg bg-zinc-900 px-2 py-0.5 text-[11px] font-black text-white">
                  JLPT {pack.jlptLevel}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-500">{pack.themeVi}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed Controls */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-bold">
              <span className="text-[11px] text-zinc-500">Tốc độ:</span>
              {[0.75, 1, 1.25].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setAudioRate(spd)}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-black transition-colors ${
                    audioRate === spd
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-200/70"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {onCompleteListening && (
              <button
                type="button"
                onClick={() => {
                  onCompleteListening(100);
                  playSfx("correct");
                }}
                className="btn-3d-meadow text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn thành Nghe (+25 XP)
              </button>
            )}
          </div>
        </div>

        {/* Section Tabs: 2 Kaiwa | 3 JLPT Choukai | Optional CD Slide | History */}
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
          <button
            type="button"
            onClick={() => {
              handleStopAudio();
              setSectionTab("kaiwa");
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-all ${
              sectionTab === "kaiwa"
                ? "border-pink-400 bg-pink-50 text-pink-900 shadow-sm"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-pink-300"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            2 bài Kaiwa (Hội thoại)
          </button>

          <button
            type="button"
            onClick={() => {
              handleStopAudio();
              setSectionTab("jlpt");
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-all ${
              sectionTab === "jlpt"
                ? "border-sky-400 bg-sky-50 text-sky-900 shadow-sm"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-sky-300"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            3 bài tập nghe chuẩn JLPT
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                completedExCount === 3
                  ? "bg-emerald-500 text-white"
                  : "bg-zinc-100 text-zinc-700"
              }`}
            >
              {completedExCount}/3
            </span>
          </button>

          {slideData && slideData.tracks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                handleStopAudio();
                setSectionTab("cd");
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition-all ${
                sectionTab === "cd"
                  ? "border-amber-400 bg-amber-50 text-amber-950 shadow-sm"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-amber-300"
              }`}
            >
              <Disc3 className="h-3.5 w-3.5" />
              Audio CD / Slide gốc ({slideData.tracks.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              handleStopAudio();
              setSectionTab("history");
            }}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              sectionTab === "history"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            <History className="h-3.5 w-3.5" /> Lịch sử ({history.length})
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 2 BÀI KAIWA (HỘI THOẠI THỰC TẾ + SHADOWING)                */}
      {/* ================================================================= */}
      {sectionTab === "kaiwa" && currentKaiwa && (
        <div className="space-y-4">
          {/* 2-Kaiwa Selector Cards */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {pack.kaiwa.map((k, idx) => {
              const isActive = idx === activeKaiwaIdx;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => {
                    handleStopAudio();
                    setActiveKaiwaIdx(idx);
                  }}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                    isActive
                      ? "border-pink-400 bg-pink-50/90 text-zinc-900 shadow-sm"
                      : "border-zinc-200/80 bg-white/90 text-zinc-700 hover:border-pink-300"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="inline-block rounded-md bg-pink-600 px-2 py-0.5 text-[10px] font-black text-white">
                      Kaiwa {k.trackNumber}
                    </span>
                    <p className="font-jp mt-1 truncate text-sm font-black text-zinc-900">
                      {k.titleJp}
                    </p>
                    <p className="truncate text-xs font-medium text-zinc-500">{k.titleVi}</p>
                  </div>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      isActive ? "bg-pink-500 text-white" : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    <Play className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Kaiwa Audio Deck */}
          <div className="card-3d space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-pink-100 px-2.5 py-0.5 text-xs font-black text-pink-800">
                    Kaiwa {currentKaiwa.trackNumber} / 2
                  </span>
                  {kaiwaAudioSrc ? (
                    <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                      Audio phòng thu chuẩn bản xứ
                    </span>
                  ) : (
                    <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                      Đa giọng Nam/Nữ trực tiếp
                    </span>
                  )}
                </div>
                <h3 className="font-jp mt-1.5 text-lg font-black text-zinc-900">
                  {currentKaiwa.titleJp} — {currentKaiwa.titleVi}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-zinc-600">
                  Tình huống: {currentKaiwa.situation}
                </p>
              </div>

              {!kaiwaAudioSrc && (
                <button
                  type="button"
                  onClick={() => handlePlayKaiwaTts(currentKaiwa)}
                  className={isSpeaking ? "btn-3d-torii text-xs" : "btn-3d-sky text-xs"}
                >
                  {isSpeaking ? (
                    <>
                      <Square className="h-3.5 w-3.5" /> Dừng phát hội thoại
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" /> Nghe toàn bộ Kaiwa {currentKaiwa.trackNumber}
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Layer 1/2: Studio MP3/WAV Deck when file exists */}
            {kaiwaAudioSrc && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
                <audio
                  key={kaiwaAudioSrc}
                  ref={audioElRef}
                  src={kaiwaAudioSrc}
                  controls
                  loop={loopMp3}
                  onLoadedMetadata={(e) => {
                    e.currentTarget.playbackRate = audioRate;
                  }}
                  className="min-w-[240px] flex-1"
                />
                <button
                  type="button"
                  onClick={() => setLoopMp3((l) => !l)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold ${
                    loopMp3
                      ? "border-pink-500 bg-pink-500 text-white"
                      : "border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" /> Lặp
                </button>
              </div>
            )}

            {/* Script Controls (Nghe chay / Kanji / Kana / Dịch Việt) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-zinc-100 py-2.5">
              <span className="text-xs font-black text-zinc-700">
                Kịch bản & Luyện Shadowing (bấm loa từng câu để nhại theo):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowJpScript((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    showJpScript
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  {showJpScript ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {showJpScript ? "Đang hiện Script" : "Đang ẩn (Nghe chay)"}
                </button>
                {showJpScript && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowKanaScript((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        showKanaScript
                          ? "border-sky-400 bg-sky-50 text-sky-900"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      Hiragana
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowViScript((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        showViScript
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      Dịch tiếng Việt
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Dialogue Lines */}
            {showJpScript ? (
              <div className="space-y-2.5">
                {currentKaiwa.lines.map((line, idx) => {
                  const isActiveLine = isSpeaking && speakingLineIdx === idx;
                  const isMale = line.speaker === "M";
                  return (
                    <div
                      key={`${currentKaiwa.id}-l-${idx}`}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-all ${
                        isActiveLine
                          ? "border-pink-400 bg-pink-50/80 shadow-sm"
                          : "border-zinc-200/70 bg-zinc-50/50 hover:border-zinc-300"
                      }`}
                    >
                      <button
                        type="button"
                        title="Nghe lại câu này để luyện Shadowing"
                        onClick={() => {
                          handleStopAudio();
                          speakJapanese(line.jp, { rate: audioRate });
                        }}
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          isMale
                            ? "border-sky-200 bg-sky-100 text-sky-700 hover:bg-sky-200"
                            : "border-rose-200 bg-rose-100 text-rose-700 hover:bg-rose-200"
                        }`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10.5px] font-black ${
                              isMale
                                ? "bg-sky-100 text-sky-900"
                                : "bg-rose-100 text-rose-900"
                            }`}
                          >
                            {line.speakerName} ({isMale ? "Nam" : "Nữ"})
                          </span>
                          {isActiveLine && (
                            <span className="text-[10px] font-black text-pink-600">
                              ● Đang phát...
                            </span>
                          )}
                        </div>
                        <p className="font-jp text-sm font-black leading-relaxed text-zinc-900 sm:text-base">
                          <KanjiTextWithHover text={line.jp} lessonKanji={lesson.kanji} />
                        </p>
                        {showKanaScript && (
                          <p className="font-jp text-xs font-semibold text-sky-700">
                            {line.kana}
                          </p>
                        )}
                        {showViScript && (
                          <p className="text-xs font-medium text-zinc-600">{line.vi}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-pink-300 bg-pink-50/40 p-8 text-center">
                <Headphones className="mx-auto h-9 w-9 text-pink-500" />
                <p className="mt-2 text-sm font-black text-zinc-800">
                  Chế độ Nghe chay (Đã ẩn kịch bản)
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-500">
                  Nghe tập trung 2–3 lần rồi bấm nút &ldquo;Đang ẩn (Nghe chay)&rdquo; ở trên để đối chiếu Script & Dịch.
                </p>
              </div>
            )}

            {/* Key Expressions */}
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                <BookOpen className="h-3.5 w-3.5 text-amber-600" /> Mẫu câu trọng tâm trong Kaiwa{" "}
                {currentKaiwa.trackNumber}:
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {currentKaiwa.keyExpressions.map((expr) => (
                  <div
                    key={expr.jp}
                    className="rounded-xl border border-amber-200/70 bg-white px-3 py-2"
                  >
                    <p className="font-jp text-xs font-black text-zinc-900">{expr.jp}</p>
                    <p className="font-jp text-[10.5px] font-semibold text-sky-700">
                      {expr.reading}
                    </p>
                    <p className="text-[11px] font-medium text-zinc-600">{expr.vi}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: 3 BÀI TẬP NGHE CHUẨN ĐỀ THI JLPT 聴解                      */}
      {/* ================================================================= */}
      {sectionTab === "jlpt" && currentEx && (
        <div className="space-y-4">
          {/* 3-Exercise JLPT Selector */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            {pack.exercises.map((ex, idx) => {
              const meta = JLPT_MONDAI_META[ex.mondai];
              const isActive = idx === activeExIdx;
              const picked = exAnswers[ex.id];
              const answered = picked !== undefined;
              const ok = picked === ex.correctIndex;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    handleStopAudio();
                    setActiveExIdx(idx);
                  }}
                  className={`flex items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                    isActive
                      ? "border-sky-500 bg-sky-50/90 shadow-sm"
                      : "border-zinc-200/80 bg-white/90 hover:border-sky-300"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-black ${meta.badgeClass}`}
                    >
                      Bài {idx + 1} • {meta.shortTitle}
                    </span>
                    <p className="mt-1 truncate text-xs font-black text-zinc-800">
                      {meta.title}
                    </p>
                  </div>
                  <span className="shrink-0">
                    {answered ? (
                      ok ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-rose-500" />
                      )
                    ) : (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-black text-zinc-500">
                        {idx + 1}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* All 3 Exercises Completed Banner */}
          {completedExCount === 3 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/90 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-amber-500" />
                <div>
                  <p className="text-sm font-black text-emerald-950">
                    Hoàn thành cả 3 bài nghe JLPT Bài {lesson.lessonNumber}: Đúng{" "}
                    {correctExCount}/3 câu ({Math.round((correctExCount / 3) * 100)}%)
                  </p>
                  <p className="text-xs font-medium text-emerald-800">
                    Kết quả đã được lưu vào Lịch sử. Bạn có thể bấm từng bài để xem Script tô sáng dẫn chứng.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetJlptExercises}
                className="btn-3d-white text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Làm lại 3 bài nghe
              </button>
            </div>
          )}

          {/* Active JLPT Listening Exercise Card */}
          {(() => {
            const meta = JLPT_MONDAI_META[currentEx.mondai];
            const picked = exAnswers[currentEx.id];
            const answered = picked !== undefined;
            const isCorrect = picked === currentEx.correctIndex;

            return (
              <div className="card-3d space-y-5 p-5 sm:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-black ${meta.badgeClass}`}
                    >
                      {currentEx.mondaiLabel}
                    </span>
                    <span className="rounded-lg bg-zinc-900 px-2 py-0.5 text-[11px] font-black text-white">
                      JLPT {currentEx.jlptLevel}
                    </span>
                    {exAudioSrc && (
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                        Audio phòng thu chuẩn bản xứ
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-zinc-500">{meta.description}</p>
                </div>

                {/* JLPT Audio Playback Deck */}
                <div className="space-y-3 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/60 p-4 sm:p-5">
                  {currentEx.preReadQuestion && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5">
                      <p className="text-[11px] font-black uppercase tracking-wide text-amber-800">
                        📖 Đọc trước câu hỏi (chuẩn 問題2 phòng thi JLPT):
                      </p>
                      <p className="font-jp mt-1 text-base font-black text-zinc-950">
                        {currentEx.promptJp}
                      </p>
                    </div>
                  )}

                  {!currentEx.preReadQuestion && !currentEx.spokenOptions && (
                    <p className="font-jp text-base font-black text-zinc-950">
                      {currentEx.promptJp}
                    </p>
                  )}

                  {currentEx.spokenOptions && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-bold text-rose-900">
                      🎧 Chuẩn thi thật 問題4 (即時応答): Bấm phát để nghe 1 câu nói ngắn và 3 câu
                      đáp (1・2・3) không hiện chữ, sau đó chọn câu đáp tự nhiên nhất!
                    </div>
                  )}

                  {exAudioSrc ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <audio
                        key={exAudioSrc}
                        ref={audioElRef}
                        src={exAudioSrc}
                        controls
                        loop={loopMp3}
                        onLoadedMetadata={(e) => {
                          e.currentTarget.playbackRate = audioRate;
                        }}
                        className="min-w-[240px] flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setLoopMp3((l) => !l)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold ${
                          loopMp3
                            ? "border-sky-500 bg-sky-500 text-white"
                            : "border-zinc-200 bg-white text-zinc-600"
                        }`}
                      >
                        <Repeat className="h-3.5 w-3.5" /> Lặp
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handlePlayJlptExerciseTts(currentEx)}
                        className={isSpeaking ? "btn-3d-torii text-sm" : "btn-3d-sky text-sm"}
                      >
                        {isSpeaking ? (
                          <>
                            <Square className="h-4 w-4" /> Dừng phát bài nghe
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" /> Phát bài nghe JLPT (Narrator + Nam/Nữ)
                          </>
                        )}
                      </button>

                      {currentEx.spokenOptions && (
                        <button
                          type="button"
                          onClick={() => {
                            handleStopAudio();
                            const firstLine = currentEx.dialogueLines[0];
                            if (firstLine) speakJapanese(firstLine.jp, { rate: audioRate });
                          }}
                          className="btn-3d-white text-xs"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Nghe lại câu mở đầu
                        </button>
                      )}

                      {isSpeaking && (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-pink-100 px-2.5 py-1 text-xs font-black text-pink-800">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-pink-600" />
                          Đang phát đoạn {Math.max(1, speakingLineIdx + 1)}...
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Answer Options (ZERO SPOILERS BEFORE ANSWERING!) */}
                <div
                  className={`grid gap-3 ${
                    currentEx.spokenOptions ? "sm:grid-cols-3" : "sm:grid-cols-2"
                  }`}
                >
                  {currentEx.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const isCorrectOpt = idx === currentEx.correctIndex;
                    let cls =
                      "border-zinc-200 bg-white text-zinc-900 hover:border-sky-400 hover:bg-sky-50/40";
                    let numCls = "bg-zinc-100 text-zinc-700";

                    if (answered) {
                      if (isCorrectOpt) {
                        cls = "border-emerald-500 bg-emerald-50/90 text-emerald-950";
                        numCls = "bg-emerald-600 text-white";
                      } else if (isPicked) {
                        cls = "border-rose-500 bg-rose-50/90 text-rose-950";
                        numCls = "bg-rose-600 text-white";
                      } else {
                        cls = "border-zinc-200/70 bg-zinc-50/50 text-zinc-500";
                      }
                    }

                    return (
                      <div
                        key={`${currentEx.id}-opt-${idx}`}
                        className={`flex flex-col justify-between gap-2 rounded-2xl border-2 p-4 transition-all ${cls}`}
                      >
                        <button
                          type="button"
                          disabled={answered}
                          onClick={() => handlePickExOption(currentEx, idx)}
                          className="flex items-start gap-3 text-left"
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${numCls}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            {currentEx.spokenOptions && !answered ? (
                              <p className="text-sm font-black text-zinc-800">
                                Chọn đáp án số {idx + 1}
                              </p>
                            ) : (
                              <p className="font-jp text-sm font-black leading-snug sm:text-base">
                                {answered ? (
                                  <KanjiTextWithHover text={opt} lessonKanji={lesson.kanji} />
                                ) : (
                                  opt
                                )}
                              </p>
                            )}

                            {answered && currentEx.optionsVi[idx] && (
                              <p className="text-xs font-medium text-zinc-600">
                                {currentEx.optionsVi[idx]}
                              </p>
                            )}
                          </div>
                        </button>

                        {/* In 問題4, allow replaying individual spoken options 1/2/3 */}
                        {currentEx.spokenOptions && (
                          <button
                            type="button"
                            onClick={() => {
                              handleStopAudio();
                              speakJapanese(opt, { rate: audioRate });
                            }}
                            className="inline-flex w-fit items-center gap-1 rounded-lg border border-zinc-200 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-50"
                          >
                            <Volume2 className="h-3 w-3" /> Nghe câu {idx + 1}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* POST-ANSWER FEEDBACK: EXPLANATION + TRAP NOTE + HIGHLIGHTED SCRIPT */}
                {answered && (
                  <div
                    className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${
                      isCorrect
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-rose-200 bg-rose-50/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`flex items-center gap-1.5 text-sm font-black ${
                          isCorrect ? "text-emerald-800" : "text-rose-800"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Chính xác! +10 XP
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-rose-600" /> Chưa chính xác (Đã lưu
                            vào Sổ lỗi sai)
                          </>
                        )}
                      </p>

                      {activeExIdx < pack.exercises.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            handleStopAudio();
                            setActiveExIdx((i) => i + 1);
                          }}
                          className="btn-3d-meadow text-xs"
                        >
                          Sang Bài nghe {activeExIdx + 2} →
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs">
                      <p className="flex items-center gap-1.5 font-black text-amber-950">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> Điểm bẫy JLPT:
                      </p>
                      <p className="font-semibold text-amber-900">{currentEx.trapNote}</p>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-black text-zinc-900">
                        Câu hỏi: {currentEx.promptJp} —{" "}
                        <span className="font-semibold text-zinc-700">{currentEx.promptVi}</span>
                      </p>
                      <p className="font-semibold leading-relaxed text-zinc-800">
                        👉 Giải thích: {currentEx.explanationVi}
                      </p>
                    </div>

                    {/* Full Transcript with Highlighted Evidence */}
                    <div className="space-y-2 rounded-xl border border-zinc-200 bg-white/95 p-3.5">
                      <p className="text-xs font-black text-zinc-800">
                        📜 Script bài nghe (Dẫn chứng đáp án được tô sáng vàng):
                      </p>
                      <p className="text-[11px] font-semibold italic text-zinc-500">
                        [Narrator] {currentEx.narratorIntroJp} ({currentEx.narratorIntroVi})
                      </p>
                      <div className="space-y-2 pt-1">
                        {currentEx.dialogueLines.map((line, lIdx) => (
                          <div
                            key={`${currentEx.id}-script-${lIdx}`}
                            className="flex items-start gap-2.5 rounded-xl border border-zinc-100 bg-zinc-50/70 p-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                handleStopAudio();
                                speakJapanese(line.jp, { rate: audioRate });
                              }}
                              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 hover:bg-sky-200"
                              title="Nghe lại câu này"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <span className="text-[10.5px] font-black text-zinc-600">
                                {line.speakerName}
                              </span>
                              <p className="font-jp text-sm font-black text-zinc-900">
                                {renderHighlightedEvidence(line.jp, currentEx.evidenceQuote)}
                              </p>
                              <p className="font-jp text-[11px] font-semibold text-sky-700">
                                {line.kana}
                              </p>
                              <p className="text-[11.5px] font-medium text-zinc-600">{line.vi}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: AUDIO CD / SLIDE CỤC BỘ (NẾU CÓ TRONG data_sources/)       */}
      {/* ================================================================= */}
      {sectionTab === "cd" && slideData && slideData.tracks.length > 0 && (
        <div className="card-3d space-y-4 p-5">
          {activeSlideTrack && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-zinc-900">{activeSlideTrack.title}</h3>
                <button
                  type="button"
                  onClick={() => setLoopMp3((l) => !l)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    loopMp3 ? "bg-amber-500 text-white" : "bg-white text-zinc-600"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" /> Lặp
                </button>
              </div>
              <audio
                key={activeSlideTrack.id}
                ref={audioElRef}
                src={activeSlideTrack.streamUrl}
                controls
                loop={loopMp3}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = audioRate;
                }}
                className="mt-3 w-full"
              />
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {slideData.tracks.map((track, idx) => (
              <button
                key={track.id}
                type="button"
                onClick={() => setActiveSlideIdx(idx)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold ${
                  idx === activeSlideIdx
                    ? "border-amber-400 bg-amber-50 text-zinc-900"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-amber-300"
                }`}
              >
                <span className="truncate">{track.title}</span>
                <Play className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              </button>
            ))}
          </div>

          {activeSlideTrack && (
            <ListeningQuizPanel
              lessonNumber={lesson.lessonNumber}
              trackIndex={activeSlideIdx}
              trackTitle={activeSlideTrack.title}
            />
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: LỊCH SỬ LUYỆN NGHE JLPT                                    */}
      {/* ================================================================= */}
      {sectionTab === "history" && (
        <LessonQuizHistoryPanel
          title={`Luyện nghe JLPT — Bài ${lesson.lessonNumber}`}
          history={history}
          lessonKanji={lesson.kanji}
          onDeleteAttempt={(id) => {
            deleteLessonQuizAttempt(userScope, id);
            setHistory(loadLessonQuizHistory(userScope, bookSlug, lesson.lessonNumber, "listening"));
          }}
          onClearAll={() => {
            clearLessonQuizCategoryHistory(userScope, bookSlug, lesson.lessonNumber, "listening");
            setHistory([]);
          }}
        />
      )}

      {/* Collapsible Guide for VOICEVOX Studio Audio / Official ALC CD Audio */}
      {!kaiwaAudioSrc && !exAudioSrc && sectionTab !== "history" && (
        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-3 text-xs text-zinc-600">
          <button
            type="button"
            onClick={() => setShowAudioGuide((v) => !v)}
            className="flex w-full items-center justify-between font-bold text-zinc-700 hover:text-zinc-950"
          >
            <span>
              💡 Nâng cấp lên 5 giọng diễn viên Nhật VOICEVOX mượt như CD Minna / CD chính hãng ALC
            </span>
            <span className="text-[11px] text-sky-700">
              {showAudioGuide ? "Ẩn hướng dẫn ▲" : "Xem hướng dẫn tạo 150 bài ▼"}
            </span>
          </button>
          {showAudioGuide && (
            <div className="mt-2.5 space-y-1.5 border-t border-zinc-200/80 pt-2.5 leading-relaxed">
              <p>
                <strong>Cách 1 — VOICEVOX (Khuyên dùng, 5 diễn viên lồng tiếng Nhật mượt như CD):</strong>{" "}
                Mở ứng dụng VOICEVOX (tải miễn phí tại <code>voicevox.hiroshiba.jp</code>) rồi chạy trong{" "}
                <code>cmd.exe</code>:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-rose-700">
                  python scripts/generate-listening-mp3.py --engine voicevox --overwrite
                </code>{" "}
                (không cần cài thêm pip hay ffmpeg!).
              </p>
              <p>
                <strong>Cách 2 — CD chính hãng Dekiru Nihongo từ ALC:</strong> Tải âm thanh từ{" "}
                <code>portal-dlc.alc.co.jp</code> rồi đặt vào{" "}
                <code>
                  public/audio/listening/{bookSlug}/l{lesson.lessonNumber}/
                </code>{" "}
                theo đúng tên file (VD: <code>{currentKaiwa?.id}.mp3</code> hoặc <code>.wav</code>).
              </p>
            </div>
          )}
        </div>
      )}

      {/* Grammar Structures Explanation Used in This Listening Lesson */}
      {lesson.grammar.length > 0 && (
        <LessonGrammarBreakdown
          grammar={lesson.grammar}
          title={`Cấu trúc ngữ pháp xuất hiện trong Bài nghe ${lesson.lessonNumber}`}
          subtitle="Ôn lại nhanh toàn bộ mẫu ngữ pháp dùng trong 2 bài Kaiwa và 3 bài tập nghe JLPT"
        />
      )}
    </div>
  );
}
