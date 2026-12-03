"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Headphones,
  Play,
  Square,
  Volume2,
  Eye,
  EyeOff,
  FileAudio,
  Repeat,
  FolderOpen,
  CheckCircle2,
  Sparkles,
  FileText,
} from "lucide-react";
import { DialogueTrack } from "@/types/dekiru";
import { speakJapanese, stopJapaneseSpeech, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface SlideScriptSection {
  label: string;
  lines: string[];
}

interface SlideAudioMeta {
  id: string;
  title: string;
  slideNum?: number;
  slideHint?: string;
  sourceFile: string;
  mimeType: string;
  scriptSections?: SlideScriptSection[];
  streamUrl: string;
}

interface SlideApiResponse {
  lessonNumber: number;
  folder: string;
  slidesFound: string[];
  tracks: SlideAudioMeta[];
  availableFilesSample?: string[];
}

interface DialoguePlayerProps {
  lessonNumber: number;
  lessonTitle: string;
  dialogues: DialogueTrack[];
  onCompleteListening?: () => void;
}

/**
 * Split a Japanese dialogue line into optional speaker + content if formatted like "山本：..."
 */
function parseSpeakerLine(line: string): { speaker: string | null; text: string } {
  const m = line.match(/^([^：:]{1,14})[：:]\s*(.+)$/);
  if (m) {
    return { speaker: m[1].trim(), text: m[2].trim() };
  }
  return { speaker: null, text: line };
}

export function DialoguePlayer({
  lessonNumber,
  lessonTitle,
  dialogues,
  onCompleteListening,
}: DialoguePlayerProps) {
  const { showFurigana, speechRate } = useApp();

  // Slide audio fetched from data_sources/02-so-trung-cap/JPD216 1_7 or JPD226 8_15
  const [slideData, setSlideData] = useState<SlideApiResponse | null>(null);
  const [loadingSlides, setLoadingSlides] = useState(true);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [audioRate, setAudioRate] = useState<number>(1);
  const [loopTrack, setLoopTrack] = useState(false);
  const [showSlideScript, setShowSlideScript] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Built-in bilingual shadowing script state
  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showJapanese, setShowJapanese] = useState(true);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const [isPlayingScript, setIsPlayingScript] = useState(false);
  const stopScriptRef = useRef(false);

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
      stopScriptRef.current = true;
      stopJapaneseSpeech();
    };
  }, [lessonNumber]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = audioRate;
    }
  }, [audioRate, activeTrackIdx]);

  const currentTrack = slideData?.tracks?.[activeTrackIdx];
  const currentScript = dialogues[selectedScriptIdx] ?? dialogues[0];

  const handleTogglePlayScript = () => {
    if (isPlayingScript) {
      stopScriptRef.current = true;
      stopJapaneseSpeech();
      setIsPlayingScript(false);
      setPlayingLineIdx(null);
      return;
    }
    if (!currentScript?.lines?.length) return;

    stopScriptRef.current = false;
    setIsPlayingScript(true);

    const playAt = (idx: number) => {
      if (stopScriptRef.current || idx >= currentScript.lines.length) {
        setIsPlayingScript(false);
        setPlayingLineIdx(null);
        return;
      }
      setPlayingLineIdx(idx);
      const line = currentScript.lines[idx];
      speakJapanese(line.jp, {
        rate: speechRate,
        onEnd: () => {
          setTimeout(() => playAt(idx + 1), 650);
        },
      });
    };

    playAt(0);
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: REAL SLIDE AUDIO PLAYER + EXTRACTED SLIDE SCRIPT */}
      <div className="card-3d space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-zinc-900">
                  Nghe hội thoại từ Slide Bài {lessonNumber}
                </h2>
                <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-semibold text-pink-700">
                  {lessonNumber <= 7 ? "Nguồn: JPD216 1_7" : "Nguồn: JPD226 8_15"}
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Tự động trích xuất audio và script nội dung trực tiếp từ slide bài {lessonNumber} ({lessonTitle}).
              </p>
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
            Đang quét slide và trích xuất âm thanh + script từ thư mục{" "}
            <code>{lessonNumber <= 7 ? "JPD216 1_7" : "JPD226 8_15"}</code>...
          </div>
        ) : slideData && slideData.tracks.length > 0 ? (
          <div className="space-y-4">
            {/* Active Audio Deck + Live Slide Script Panel */}
            {currentTrack && (
              <div className="space-y-3 rounded-2xl border border-pink-200/80 bg-gradient-to-br from-pink-50/90 via-white/95 to-amber-50/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-pink-700">
                      <FileAudio className="h-3.5 w-3.5 shrink-0" />
                      {currentTrack.sourceFile}
                      {currentTrack.slideHint ? ` • ${currentTrack.slideHint}` : ""}
                    </p>
                    <h3 className="mt-0.5 truncate text-base font-bold text-zinc-900">
                      {currentTrack.title}
                    </h3>
                  </div>

                  {/* Speed, Loop & Script Visibility Controls */}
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
                      title="Lặp lại để luyện Shadowing"
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        loopTrack
                          ? "bg-pink-500 text-white"
                          : "bg-white/90 text-zinc-600 hover:bg-white"
                      }`}
                    >
                      <Repeat className="h-3.5 w-3.5" /> Lặp
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSlideScript((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        showSlideScript
                          ? "bg-sky-600 text-white"
                          : "bg-white/90 text-zinc-700 hover:bg-white"
                      }`}
                    >
                      {showSlideScript ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Ẩn script
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Hiện script
                        </>
                      )}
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
                  className="w-full"
                />

                {/* Slide Script Content (Directly Extracted from PPTX Slide & Notes) */}
                <div className="rounded-xl border border-zinc-200/80 bg-white/90 p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                      <FileText className="h-3.5 w-3.5 text-pink-600" />
                      Script nội dung trích từ Slide ({currentTrack.sourceFile}
                      {currentTrack.slideHint ? ` — ${currentTrack.slideHint}` : ""})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSlideScript((v) => !v)}
                      className="text-xs font-semibold text-sky-600 hover:underline"
                    >
                      {showSlideScript ? "Thu gọn / Ẩn script" : "Mở xem script"}
                    </button>
                  </div>

                  {!showSlideScript ? (
                    <p className="mt-2 text-xs italic text-zinc-400">
                      Đang ẩn script để bạn luyện nghe chay — nhấn &ldquo;Hiện script&rdquo; bất cứ lúc nào để đối chiếu nội dung trong slide.
                    </p>
                  ) : currentTrack.scriptSections && currentTrack.scriptSections.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {currentTrack.scriptSections.map((sec, sIdx) => (
                        <div
                          key={sIdx}
                          className="space-y-1.5 rounded-xl bg-zinc-50/90 p-3"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wide text-pink-700">
                            {sec.label}
                          </p>
                          <div className="space-y-1.5">
                            {sec.lines.map((rawLine, lIdx) => {
                              const { speaker, text } = parseSpeakerLine(rawLine);
                              return (
                                <div
                                  key={lIdx}
                                  className="flex items-start justify-between gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm text-zinc-800 shadow-sm"
                                >
                                  <div className="min-w-0 flex-1 font-jp leading-relaxed">
                                    {speaker && (
                                      <span className="mr-2 inline-block rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                                        {speaker}
                                      </span>
                                    )}
                                    <span className="font-medium">{text}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(text, { rate: speechRate })}
                                    title="Đọc câu này"
                                    className="shrink-0 rounded-lg bg-sky-50 p-1.5 text-sky-600 hover:bg-sky-100"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-zinc-500">
                      Slide này chủ yếu chứa hình ảnh/âm thanh và không có văn bản chữ nhúng trong PowerPoint. Bạn có thể tham khảo kịch bản hội thoại tham khảo ngay bên dưới.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Track list */}
            <div>
              <p className="mb-2 text-xs font-semibold text-zinc-500">
                Danh sách âm thanh trích xuất từ slide ({slideData.tracks.length} track — bấm chọn để nghe và xem script tương ứng):
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {slideData.tracks.map((track, idx) => {
                  const isActive = idx === activeTrackIdx;
                  const scriptCount =
                    track.scriptSections?.reduce((acc, s) => acc + s.lines.length, 0) ?? 0;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => setActiveTrackIdx(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        isActive
                          ? "border-pink-400 bg-pink-50/90 text-zinc-900 shadow-sm"
                          : "border-zinc-200/80 bg-white/80 text-zinc-700 hover:border-pink-300 hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">
                          {idx + 1}. {track.title}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500">
                          {track.sourceFile}
                          {scriptCount > 0 ? ` • ${scriptCount} dòng script` : ""}
                        </p>
                      </div>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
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
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1.5">
                <p className="font-bold">
                  {slideData?.slidesFound?.length
                    ? `Đã tìm thấy slide (${slideData.slidesFound.join(", ")}) nhưng chưa thấy file âm thanh nhúng (.mp3/.wav/.m4a) bên trong.`
                    : `Chưa tìm thấy file slide/audio mang số Bài ${lessonNumber} trong thư mục data_sources/02-so-trung-cap/${lessonNumber <= 7 ? "JPD216 1_7" : "JPD226 8_15"}.`}
                </p>
                <p className="text-amber-800/90">
                  Mẹo: Nếu slide của bạn ở định dạng <code>.pptx</code> có chèn âm thanh hoặc file <code>.mp3/.wav</code> rời đặt tên chứa số bài, hệ thống sẽ tự động nhận diện ngay khi tải lại trang.
                </p>
                {slideData?.availableFilesSample && slideData.availableFilesSample.length > 0 && (
                  <details className="pt-1">
                    <summary className="cursor-pointer font-semibold text-amber-800 hover:underline">
                      Xem các file đang có trong {slideData.folder} ({slideData.availableFilesSample.length})
                    </summary>
                    <ul className="mt-1.5 max-h-36 list-disc space-y-0.5 overflow-y-auto pl-5 font-mono text-[11px] text-amber-900/80">
                      {slideData.availableFilesSample.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: INTERACTIVE BILINGUAL DIALOGUE SHADOWING */}
      {dialogues.length > 0 && currentScript && (
        <div className="card-3d space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-600" />
                <h2 className="text-base font-bold text-zinc-900">
                  Hội thoại Song ngữ Mẫu & Luyện Shadowing — Bài {lessonNumber}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500">
                Có sẵn Furigana + dịch tiếng Việt để luyện nghe hiểu và nói đuổi theo chủ đề bài học.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowJapanese((v) => !v)}
                className="btn-3d-white text-xs"
              >
                {showJapanese ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showJapanese ? "Ẩn chữ Nhật" : "Hiện chữ Nhật"}
              </button>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className="btn-3d-white text-xs"
              >
                {showTranslation ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {showTranslation ? "Ẩn dịch Việt" : "Hiện dịch Việt"}
              </button>
              <button
                type="button"
                onClick={handleTogglePlayScript}
                className={isPlayingScript ? "btn-3d-torii text-xs" : "btn-3d-sky text-xs"}
              >
                {isPlayingScript ? (
                  <>
                    <Square className="h-3.5 w-3.5" /> Dừng đọc
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Đọc toàn bộ hội thoại
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dialogue selector pills */}
          <div className="flex flex-wrap gap-2">
            {dialogues.map((d, idx) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  stopScriptRef.current = true;
                  stopJapaneseSpeech();
                  setIsPlayingScript(false);
                  setPlayingLineIdx(null);
                  setSelectedScriptIdx(idx);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  selectedScriptIdx === idx
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "bg-white/80 text-zinc-700 hover:bg-white"
                }`}
              >
                {d.title}
              </button>
            ))}
          </div>

          {/* Situation banner */}
          <div className="rounded-xl bg-sky-50/80 px-4 py-2.5 text-xs font-medium text-sky-900">
            <strong>Tình huống:</strong> {currentScript.situation}
          </div>

          {/* Dialogue lines */}
          <div className="space-y-2.5">
            {currentScript.lines.map((line, lIdx) => {
              const isSpeaking = playingLineIdx === lIdx;
              return (
                <div
                  key={lIdx}
                  className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                    isSpeaking
                      ? "border-sky-400 bg-sky-50/90 shadow-sm"
                      : "border-zinc-200/70 bg-white/80 hover:border-sky-300"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="inline-block rounded-md bg-zinc-900/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {line.speaker}
                    </span>

                    {showJapanese ? (
                      <>
                        <p className="font-jp text-base font-bold text-zinc-900">{line.jp}</p>
                        {showFurigana && (
                          <p className="font-jp text-xs font-medium text-sky-700">{line.kana}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-xs italic text-zinc-400">
                        (Đang ẩn chữ Nhật — nhấn nút loa để luyện nghe trước)
                      </p>
                    )}

                    {showTranslation && (
                      <p className="text-sm font-medium text-emerald-700">{line.vi}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPlayingLineIdx(lIdx);
                      speakJapanese(line.jp, {
                        rate: speechRate,
                        onEnd: () => setPlayingLineIdx(null),
                      });
                    }}
                    title="Nghe câu này"
                    className="btn-3d-sky shrink-0 px-2.5 py-2"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
