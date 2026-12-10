"use client";

import { useEffect, useRef, useState } from "react";
import {
  Headphones,
  Play,
  Square,
  Repeat,
  CheckCircle2,
  Volume2,
} from "lucide-react";
import { DialogueTrack, GrammarPoint } from "@/types/dekiru";
import { playSfx, speakJapanese, stopJapaneseSpeech } from "@/lib/speech";
import { ListeningQuizPanel } from "./ListeningQuizPanel";
import { LessonGrammarBreakdown } from "./LessonGrammarBreakdown";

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

interface DialoguePlayerProps {
  lessonNumber: number;
  lessonTitle: string;
  dialogues?: DialogueTrack[];
  grammar?: GrammarPoint[];
  onCompleteListening?: () => void;
}

export function DialoguePlayer({
  lessonNumber,
  lessonTitle,
  dialogues = [],
  grammar = [],
  onCompleteListening,
}: DialoguePlayerProps) {
  const [slideData, setSlideData] = useState<SlideApiResponse | null>(null);
  const [loadingSlides, setLoadingSlides] = useState(true);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [audioRate, setAudioRate] = useState<number>(1);
  const [loopTrack, setLoopTrack] = useState(false);
  const [playingTts, setPlayingTts] = useState(false);
  const ttsStopRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlides(true);
    fetch(`/api/dialogues/so-trung-cap/${lessonNumber}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SlideApiResponse | null) => {
        if (!active) return;
        setSlideData(data);
        setActiveTrackIdx(0);
      })
      .catch(() => {
        if (!active) return;
        setSlideData(null);
      })
      .finally(() => {
        if (active) setLoadingSlides(false);
      });

    return () => {
      active = false;
    };
  }, [lessonNumber]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = audioRate;
    }
  }, [audioRate, activeTrackIdx]);

  useEffect(() => {
    return () => {
      ttsStopRef.current = true;
      stopJapaneseSpeech();
    };
  }, [lessonNumber]);

  const currentTrack = slideData?.tracks?.[activeTrackIdx];

  return (
    <div className="card-3d space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#ECD0D1] bg-[#FDF5F5] text-[#B83B3E]">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Nghe hội thoại — Bài {lessonNumber}
            </h2>
            <p className="text-xs text-stone-500">{lessonTitle}</p>
          </div>
        </div>

        {onCompleteListening && (
          <button
            type="button"
            onClick={() => {
              onCompleteListening();
              playSfx("correct");
            }}
            className="btn-3d-torii text-xs"
          >
            <CheckCircle2 className="h-4 w-4" /> Hoàn thành Nghe hội thoại (+25 XP)
          </button>
        )}
      </div>

      {loadingSlides ? (
        <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-5 text-center text-xs font-medium text-stone-500">
          Đang tải danh sách hội thoại Bài {lessonNumber}...
        </div>
      ) : slideData && slideData.tracks.length > 0 ? (
        <div className="space-y-4">
          {/* Active Audio Deck */}
          {currentTrack && (
            <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-stone-900 sm:text-base">
                  {currentTrack.title}
                </h3>

                {/* Speed & Loop Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0.75, 1, 1.25].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setAudioRate(spd)}
                      className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                        audioRate === spd
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setLoopTrack((l) => !l)}
                    title="Lặp lại để luyện nghe"
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      loopTrack
                        ? "border-[#B83B3E] bg-[#B83B3E] text-white"
                        : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" /> Lặp
                  </button>
                </div>
              </div>

              <audio
                key={currentTrack.id}
                ref={audioRef}
                src={currentTrack.streamUrl}
                controls
                loop={loopTrack}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = audioRate;
                }}
                className="mt-3 w-full"
              />
            </div>
          )}

          {/* Clean Dialogue Track Selector */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {slideData.tracks.map((track, idx) => {
              const isActive = idx === activeTrackIdx;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setActiveTrackIdx(idx)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                    isActive
                      ? "border-[#1C1917] bg-[#1C1917] text-white"
                      : "border-[#E5DFD3] bg-[#FFFEFB] text-stone-700 hover:border-stone-400 hover:bg-white"
                  }`}
                >
                  <span className="text-sm font-semibold">{track.title}</span>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                      isActive ? "bg-white/15 text-white" : "bg-[#F3EEE4] text-stone-600"
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Per-Track Listening Comprehension (MCQ + Fill-in-the-blank) */}
          {currentTrack && (
            <ListeningQuizPanel
              lessonNumber={lessonNumber}
              trackIndex={activeTrackIdx}
              trackTitle={currentTrack.title}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Built-in Japanese Voice Player fallback when lesson has no slide audio files */}
          {dialogues.length > 0 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 sm:text-base">
                      Hội thoại {Math.min(activeTrackIdx, dialogues.length - 1) + 1}
                    </h3>
                    <p className="text-xs font-medium text-stone-500">
                      {dialogues[Math.min(activeTrackIdx, dialogues.length - 1)]?.situation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0.75, 1, 1.25].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setAudioRate(spd)}
                        className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                          audioRate === spd
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        if (playingTts) {
                          ttsStopRef.current = true;
                          stopJapaneseSpeech();
                          setPlayingTts(false);
                          return;
                        }
                        const d = dialogues[Math.min(activeTrackIdx, dialogues.length - 1)];
                        if (!d || d.lines.length === 0) return;
                        ttsStopRef.current = false;
                        setPlayingTts(true);
                        const playLine = (lineIdx: number) => {
                          if (ttsStopRef.current || lineIdx >= d.lines.length) {
                            setPlayingTts(false);
                            return;
                          }
                          speakJapanese(d.lines[lineIdx].jp, {
                            rate: audioRate,
                            onEnd: () => {
                              if (!ttsStopRef.current) {
                                setTimeout(() => playLine(lineIdx + 1), 450);
                              }
                            },
                          });
                        };
                        playLine(0);
                      }}
                      className={playingTts ? "btn-3d-white text-xs" : "btn-3d-torii text-xs"}
                    >
                      {playingTts ? (
                        <>
                          <Square className="h-3.5 w-3.5" /> Dừng nghe
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" /> Nghe Hội thoại{" "}
                          {Math.min(activeTrackIdx, dialogues.length - 1) + 1}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {dialogues.map((d, idx) => {
                  const isActive = idx === Math.min(activeTrackIdx, dialogues.length - 1);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        ttsStopRef.current = true;
                        stopJapaneseSpeech();
                        setPlayingTts(false);
                        setActiveTrackIdx(idx);
                      }}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                        isActive
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#E5DFD3] bg-[#FFFEFB] text-stone-700 hover:border-stone-400 hover:bg-white"
                      }`}
                    >
                      <span className="text-sm font-semibold">Hội thoại {idx + 1}</span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                          isActive ? "bg-white/15 text-white" : "bg-[#F3EEE4] text-stone-600"
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Static Listening Matrix always ready immediately! */}
          <ListeningQuizPanel
            lessonNumber={lessonNumber}
            trackIndex={activeTrackIdx}
            trackTitle={`Hội thoại ${activeTrackIdx + 1}`}
          />
        </div>
      )}

      {/* Grammar Structures Explanation Used in This Listening Lesson */}
      {grammar.length > 0 && (
        <LessonGrammarBreakdown
          grammar={grammar}
          title={`Giải thích các cấu trúc ngữ pháp sử dụng trong Bài nghe ${lessonNumber}`}
          subtitle="Tổng hợp toàn bộ mẫu ngữ pháp xuất hiện trong các đoạn hội thoại kèm công thức & phát âm"
        />
      )}
    </div>
  );
}
