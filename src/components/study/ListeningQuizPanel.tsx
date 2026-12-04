"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Send,
  RotateCcw,
  ListChecks,
  Keyboard,
  HelpCircle,
  Sparkles,
  Loader2,
  Wand2,
} from "lucide-react";
import {
  SO_TRUNG_CAP_LISTENING_QUIZZES,
  TrackListeningExercise,
} from "@/data/so-trung-cap/listeningQuizzes";
import { playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface ListeningQuizPanelProps {
  lessonNumber: number;
  trackIndex: number;
  trackTitle: string;
}

function normalizeAnswer(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s　。、.,!！?？「」『』（）()・〜～\-]/g, "")
    .trim();
}

export function ListeningQuizPanel({
  lessonNumber,
  trackIndex,
  trackTitle,
}: ListeningQuizPanelProps) {
  const { addXp, addMistake } = useApp();
  const exercise: TrackListeningExercise | undefined =
    SO_TRUNG_CAP_LISTENING_QUIZZES[lessonNumber]?.[trackIndex];

  const [mcqSelected, setMcqSelected] = useState<Record<string, number>>({});
  const [clozeInputs, setClozeInputs] = useState<Record<string, string>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  // Dev helper to trigger 1-click slide context extraction
  const [extracting, setExtracting] = useState(false);
  const [extractDoneMsg, setExtractDoneMsg] = useState<string | null>(null);

  useEffect(() => {
    setMcqSelected({});
    setClozeInputs({});
    setHintsOpen({});
    setSubmitted(false);
  }, [lessonNumber, trackIndex]);

  const handleRunSlideExtract = async () => {
    setExtracting(true);
    setExtractDoneMsg(null);
    try {
      const res = await fetch("/api/dialogues/so-trung-cap/extract-slides");
      const data = await res.json();
      if (data?.ok) {
        setExtractDoneMsg(
          `Đã trích xuất xong ${data.totalTracks} bài nghe của ${data.totalLessons} bài! Hãy nhắn "xong" để AI nạp câu hỏi nghe khớp 100% với từng hội thoại.`
        );
      } else {
        setExtractDoneMsg("Không trích xuất được (chỉ chạy ở môi trường dev local).");
      }
    } catch {
      setExtractDoneMsg("Lỗi kết nối server local.");
    } finally {
      setExtracting(false);
    }
  };

  if (!exercise) {
    return (
      <div className="rounded-2xl border border-dashed border-pink-200 bg-white/75 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-800">
              <Sparkles className="h-4 w-4 text-pink-500" />
              Bài tập Trắc nghiệm & Điền từ còn thiếu cho {trackTitle}
            </p>
            <p className="mt-0.5 text-xs font-medium text-zinc-500">
              Để câu hỏi khớp 100% từng câu chữ với file âm thanh {trackTitle} trong slide của bạn, bấm nút bên cạnh để trích xuất nội dung slide bài nghe 1 lần duy nhất.
            </p>
          </div>

          <button
            type="button"
            disabled={extracting}
            onClick={handleRunSlideExtract}
            className="btn-3d-sky shrink-0 text-xs"
          >
            {extracting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang trích xuất slide...
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5" /> Trích xuất dữ liệu slide bài nghe (15 bài)
              </>
            )}
          </button>
        </div>

        {extractDoneMsg && (
          <p className="mt-2.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            ✅ {extractDoneMsg}
          </p>
        )}
      </div>
    );
  }

  const totalQuestions = exercise.mcqs.length + exercise.clozes.length;

  const isClozeCorrect = (id: string, accepted: string[]) => {
    const normUser = normalizeAnswer(clozeInputs[id] ?? "");
    if (!normUser) return false;
    return accepted.some((a) => normalizeAnswer(a) === normUser);
  };

  const correctCount = submitted
    ? exercise.mcqs.filter((q) => mcqSelected[q.id] === q.correctIndex).length +
      exercise.clozes.filter((c) => isClozeCorrect(c.id, c.acceptedAnswers)).length
    : 0;

  const handleSubmit = () => {
    setSubmitted(true);
    let score = 0;

    exercise.mcqs.forEach((q) => {
      if (mcqSelected[q.id] === q.correctIndex) {
        score++;
      } else {
        addMistake({
          bookSlug: "so-trung-cap",
          lessonNumber,
          prompt: `[${trackTitle}] ${q.question}`,
          correctAnswer: q.options[q.correctIndex],
          userAnswer:
            mcqSelected[q.id] !== undefined ? q.options[mcqSelected[q.id]] : "(Bỏ trống)",
          explanation: q.explanation,
        });
      }
    });

    exercise.clozes.forEach((c) => {
      if (isClozeCorrect(c.id, c.acceptedAnswers)) {
        score++;
      } else {
        addMistake({
          bookSlug: "so-trung-cap",
          lessonNumber,
          prompt: `[${trackTitle} - Điền từ nghe] ${c.sentenceBefore}（___）${c.sentenceAfter}`,
          correctAnswer: c.acceptedAnswers[0],
          userAnswer: clozeInputs[c.id]?.trim() || "(Bỏ trống)",
          explanation: c.explanation,
        });
      }
    });

    addXp(Math.max(5, score * 4), {
      bookSlug: "so-trung-cap",
      lessonNumber,
      section: "dialogue",
    });
    playSfx(score === totalQuestions ? "celebrate" : "correct");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-pink-200/80 bg-white/85 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 pb-3">
        <div>
          <h4 className="flex items-center gap-1.5 text-sm font-black text-zinc-900">
            <ListChecks className="h-4 w-4 text-pink-600" />
            Kiểm tra nghe hiểu — {trackTitle}
            {exercise.topicHint ? ` (${exercise.topicHint})` : ""}
          </h4>
          <p className="text-xs font-medium text-zinc-500">
            Nghe kỹ đoạn âm thanh ở trên rồi chọn đáp án trắc nghiệm & điền từ còn thiếu bên dưới.
          </p>
        </div>

        {submitted && (
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
              Điểm: {correctCount} / {totalQuestions}
            </span>
            <button
              type="button"
              onClick={() => {
                setMcqSelected({});
                setClozeInputs({});
                setSubmitted(false);
              }}
              className="btn-3d-white px-2.5 py-1 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Làm lại
            </button>
          </div>
        )}
      </div>

      {/* Part 1: Listening MCQs */}
      {exercise.mcqs.length > 0 && (
        <div className="space-y-3">
          <p className="text-[11px] font-black uppercase tracking-wide text-pink-700">
            Phần A • Trắc nghiệm nghe hiểu ({exercise.mcqs.length} câu)
          </p>
          {exercise.mcqs.map((q, idx) => {
            const chosen = mcqSelected[q.id];
            const ok = submitted && chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5"
              >
                <p className="text-xs font-extrabold text-zinc-900">
                  {idx + 1}. {q.question}
                </p>
                {q.questionJp && (
                  <p className="font-jp text-xs font-bold text-zinc-600">{q.questionJp}</p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const sel = chosen === oIdx;
                    let cls =
                      "border-zinc-200 bg-white text-zinc-700 hover:border-pink-300";
                    if (submitted) {
                      if (oIdx === q.correctIndex)
                        cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
                      else if (sel)
                        cls = "border-rose-400 bg-rose-50 text-rose-900";
                      else cls = "border-zinc-100 bg-zinc-50 text-zinc-400";
                    } else if (sel) {
                      cls = "border-pink-500 bg-pink-50 text-pink-900";
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setMcqSelected((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-all ${cls}`}
                      >
                        <span className="mr-1.5 font-black">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        <span className="font-jp">{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p
                    className={`flex items-start gap-1.5 text-xs font-bold ${
                      ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{q.explanation}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Part 2: Listening Fill-in-the-blank (Cloze) */}
      {exercise.clozes.length > 0 && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-sky-700">
            <Keyboard className="h-3.5 w-3.5" />
            Phần B • Nghe và điền từ còn thiếu trong câu ({exercise.clozes.length} câu)
          </p>
          {exercise.clozes.map((c, idx) => {
            const ok = submitted && isClozeCorrect(c.id, c.acceptedAnswers);
            const showHint = Boolean(hintsOpen[c.id]);
            return (
              <div
                key={c.id}
                className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-700">
                    Câu {idx + 1} • Nghĩa: {c.meaningVi}
                  </span>
                  {c.hint && (
                    <button
                      type="button"
                      onClick={() =>
                        setHintsOpen((prev) => ({ ...prev, [c.id]: !prev[c.id] }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <HelpCircle className="h-3 w-3" /> {showHint ? "Ẩn gợi ý" : "Gợi ý"}
                    </button>
                  )}
                </div>

                <div className="font-jp flex flex-wrap items-center gap-1.5 text-sm font-black text-zinc-900">
                  <span>{c.sentenceBefore}</span>
                  <input
                    type="text"
                    disabled={submitted}
                    value={clozeInputs[c.id] ?? ""}
                    onChange={(e) =>
                      setClozeInputs((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Điền từ nghe được..."
                    className={`font-jp w-40 rounded-lg border-2 px-2.5 py-1 text-sm font-bold outline-none ${
                      submitted
                        ? ok
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                          : "border-rose-400 bg-rose-50 text-rose-900"
                        : "border-sky-300 bg-white focus:border-pink-500"
                    }`}
                  />
                  <span>{c.sentenceAfter}</span>
                </div>

                {showHint && c.hint && (
                  <p className="text-[11px] font-semibold text-amber-800">💡 {c.hint}</p>
                )}

                {submitted && (
                  <p
                    className={`flex items-start gap-1.5 text-xs font-bold ${
                      ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      Đáp án: <strong className="font-jp">{c.acceptedAnswers.join(" / ")}</strong> —{" "}
                      {c.explanation}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!submitted && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-3d-meadow px-4 py-2 text-xs font-black"
          >
            <Send className="h-3.5 w-3.5" /> Nộp bài nghe {trackTitle}
          </button>
        </div>
      )}
    </div>
  );
}
