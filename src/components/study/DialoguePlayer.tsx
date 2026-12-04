"use client";

import React, { useEffect, useRef, useState } from "react";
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900">
              Nghe hội thoại — Bài {lessonNumber}
            </h2>
            <p className="text-xs text-zinc-500">{lessonTitle}</p>
          </div>
        </div>

        {onCompleteListening && (
          <button
            type="button"
            onClick={() => {
              onCompleteListening();
              playSfx("correct");
            }}
            className="btn-3d-meadow text-xs"
          >
            <CheckCircle2 className="h-4 w-4" /> Hoàn thành Nghe hội thoại (+25 XP)
          </button>
        )}
      </div>

      {loadingSlides ? (
        <div className="rounded-2xl border border-zinc-200/70 bg-white/70 p-5 text-center text-xs font-medium text-zinc-500">
          Đang tải danh sách hội thoại Bài {lessonNumber}...
        </div>
      ) : slideData && slideData.tracks.length > 0 ? (
        <div className="space-y-4">
          {/* Active Audio Deck */}
          {currentTrack && (
            <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-br from-pink-50/90 via-white/95 to-amber-50/70 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-zinc-900">
                  {currentTrack.title}
                </h3>

                {/* Speed & Loop Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0.75, 1, 1.25].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setAudioRate(spd)}
                      className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                        audioRate === spd
                          ? "bg-zinc-900 text-white"
                          : "bg-white/90 text-zinc-600 hover:bg-white"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setLoopTrack((l) => !l)}
                    title="Lặp lại để luyện nghe"
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      loopTrack
                        ? "bg-pink-500 text-white"
                        : "bg-white/90 text-zinc-600 hover:bg-white"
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
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                    isActive
                      ? "border-pink-400 bg-pink-50/90 text-zinc-900 shadow-sm"
                      : "border-zinc-200/80 bg-white/80 text-zinc-700 hover:border-pink-300 hover:bg-white"
                  }`}
                >
                  <span className="text-sm font-bold">{track.title}</span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      isActive ? "bg-pink-500 text-white" : "bg-zinc-100 text-zinc-600"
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
              <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-br from-pink-50/90 via-white/95 to-amber-50/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">
                      Hội thoại {Math.min(activeTrackIdx, dialogues.length - 1) + 1}
                    </h3>
                    <p className="text-xs font-medium text-zinc-500">
                      {dialogues[Math.min(activeTrackIdx, dialogues.length - 1)]?.situation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0.75, 1, 1.25].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setAudioRate(spd)}
                        className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                          audioRate === spd
                            ? "bg-zinc-900 text-white"
                            : "bg-white/90 text-zinc-600 hover:bg-white"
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
                      className={playingTts ? "btn-3d-torii text-xs" : "btn-3d-sky text-xs"}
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
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                        isActive
                          ? "border-pink-400 bg-pink-50/90 text-zinc-900 shadow-sm"
                          : "border-zinc-200/80 bg-white/80 text-zinc-700 hover:border-pink-300 hover:bg-white"
                      }`}
                    >
                      <span className="text-sm font-bold">Hội thoại {idx + 1}</span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isActive ? "bg-pink-500 text-white" : "bg-zinc-100 text-zinc-600"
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
