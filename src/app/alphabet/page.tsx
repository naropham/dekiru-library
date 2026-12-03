"use client";

import React, { useMemo, useState } from "react";
import { Volume2, Gamepad2, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { HIRAGANA_LIST, KATAKANA_LIST } from "@/data/kana";
import { KanaChar } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { WritingCanvas } from "@/components/study/WritingCanvas";
import { useApp } from "@/context/AppContext";
import { SeraCard } from "@/components/ui/SeraCard";
import { SeraTabs } from "@/components/ui/SeraTabs";
import { SeraButton } from "@/components/ui/SeraButton";
import { SeraModal } from "@/components/ui/SeraModal";

export default function AlphabetPage() {
  const { addXp, speechRate } = useApp();
  const [script, setScript] = useState<"hiragana" | "katakana">("hiragana");
  const [mode, setMode] = useState<"chart" | "quiz">("chart");
  const [showDakuon, setShowDakuon] = useState(false);
  const [modalChar, setModalChar] = useState<KanaChar | null>(null);

  const list = useMemo(() => {
    const base = script === "hiragana" ? HIRAGANA_LIST : KATAKANA_LIST;
    return showDakuon ? base : base.filter((c) => c.group === "seion");
  }, [script, showDakuon]);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<"correct" | "wrong" | null>(null);

  const quizDeck = useMemo(() => {
    const seion = (script === "hiragana" ? HIRAGANA_LIST : KATAKANA_LIST).filter(
      (c) => c.group === "seion"
    );
    return seion.slice(0, 15);
  }, [script]);

  const currentQuizChar = quizDeck[quizIndex % quizDeck.length];
  const quizOptions = useMemo(() => {
    const pool = quizDeck.filter((c) => c.char !== currentQuizChar.char);
    const all = [currentQuizChar, ...pool.slice(0, 3)];
    return all.sort((a, b) => a.romaji.localeCompare(b.romaji));
  }, [quizDeck, currentQuizChar]);

  const handleOpenChar = (c: KanaChar) => {
    setModalChar(c);
    speakJapanese(c.char, { rate: speechRate });
  };

  const handleQuizAnswer = (opt: KanaChar) => {
    if (quizFeedback) return;
    if (opt.char === currentQuizChar.char) {
      playSfx("correct");
      setQuizFeedback("correct");
      setQuizScore((s) => s + 1);
      addXp(10);
    } else {
      playSfx("wrong");
      setQuizFeedback("wrong");
    }
    setTimeout(() => {
      setQuizFeedback(null);
      setQuizIndex((i) => i + 1);
    }, 850);
  };

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <SeraCard className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Nền tảng nhập môn
          </p>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">
            Bảng Chữ Cái Hiragana & Katakana
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Nhấn vào bất kỳ chữ nào để nghe phát âm, xem mẹo nhớ và mở bảng tập viết trong cửa sổ gọn nhẹ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SeraTabs
            layoutId="kana-script"
            value={script}
            onChange={(val) => {
              setScript(val);
              setShowDakuon(false);
            }}
            items={[
              { id: "hiragana", label: "あ Hiragana" },
              { id: "katakana", label: "ア Katakana" },
            ]}
          />
          <SeraTabs
            layoutId="kana-mode"
            value={mode}
            onChange={setMode}
            items={[
              { id: "chart", label: "Bảng chữ", icon: <Sparkles className="h-3.5 w-3.5" /> },
              { id: "quiz", label: "Phản xạ", icon: <Gamepad2 className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </SeraCard>

      {/* Mode 1: Clean Compact Chart */}
      {mode === "chart" && (
        <SeraCard className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-500">
              Hiển thị {list.length} ký tự • Nhấn để nghe & tập viết
            </p>
            {script === "hiragana" && (
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => setShowDakuon((v) => !v)}
              >
                {showDakuon ? "Ẩn âm đục (Dakuon)" : "+ Hiện thêm Âm đục (が・ぱ)"}
              </SeraButton>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
            {list.map((c) => (
              <button
                key={`${c.char}-${c.romaji}`}
                onClick={() => handleOpenChar(c)}
                className="group flex flex-col items-center justify-center rounded-xl border border-zinc-200/80 bg-white/90 py-3 transition-all hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-sm"
              >
                <span className="font-jp text-2xl font-bold text-zinc-900 group-hover:text-rose-600">
                  {c.char}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-zinc-500">
                  {c.romaji}
                </span>
              </button>
            ))}
          </div>
        </SeraCard>
      )}

      {/* Mode 2: Reaction Mini-game */}
      {mode === "quiz" && (
        <SeraCard className="mx-auto max-w-lg p-7 text-center">
          <div className="mb-4 flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Câu số {quizIndex + 1}</span>
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
              Điểm: {quizScore} (+10 XP/câu)
            </span>
          </div>

          <p className="text-xs font-medium text-zinc-500">Chữ tiếng Nhật này đọc là gì?</p>

          <div className="my-5 flex flex-col items-center gap-3">
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 font-jp text-6xl font-bold text-zinc-900">
              {currentQuizChar.char}
            </div>
            <SeraButton
              variant="outline"
              size="sm"
              onClick={() => speakJapanese(currentQuizChar.char, { rate: speechRate })}
            >
              <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
            </SeraButton>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {quizOptions.map((opt) => (
              <SeraButton
                key={opt.char}
                variant="outline"
                onClick={() => handleQuizAnswer(opt)}
                className="py-3 text-base font-semibold uppercase"
              >
                {opt.romaji}
              </SeraButton>
            ))}
          </div>

          {quizFeedback && (
            <div
              className={`mt-4 flex items-center justify-center gap-2 rounded-xl p-2.5 text-xs font-semibold ${
                quizFeedback === "correct"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {quizFeedback === "correct" ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Chính xác! +10 XP
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" /> Đáp án đúng: {currentQuizChar.romaji}
                </>
              )}
            </div>
          )}
        </SeraCard>
      )}

      {/* Sera UI Modal: Character Detail + Interactive Writing Canvas */}
      <SeraModal
        isOpen={Boolean(modalChar)}
        onClose={() => setModalChar(null)}
        title={
          modalChar
            ? `Chữ ${modalChar.char} (${modalChar.romaji.toUpperCase()})`
            : undefined
        }
        description={
          modalChar
            ? `${modalChar.strokes} nét viết • Đọc gần giống "${modalChar.viHint}"`
            : undefined
        }
        size="lg"
        footer={
          modalChar && (
            <>
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe lại
              </SeraButton>
              <SeraButton size="sm" onClick={() => setModalChar(null)}>
                Đóng
              </SeraButton>
            </>
          )
        }
      >
        {modalChar && (
          <div className="grid items-center gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 font-jp text-5xl font-bold text-zinc-900">
                  {modalChar.char}
                </div>
                <div>
                  <p className="text-2xl font-bold uppercase tracking-wider text-zinc-900">
                    {modalChar.romaji}
                  </p>
                  <SeraButton
                    variant="secondary"
                    size="sm"
                    className="mt-1.5"
                    onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Đọc âm
                  </SeraButton>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Mẹo ghi nhớ
                </p>
                <p className="mt-1 text-sm text-zinc-800">{modalChar.mnemonic}</p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white p-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Từ ví dụ
                  </p>
                  <p className="font-jp mt-0.5 text-base font-bold text-zinc-900">
                    {modalChar.exampleWord}{" "}
                    <span className="font-sans text-xs font-normal text-zinc-500">
                      ({modalChar.exampleReading})
                    </span>
                  </p>
                  <p className="text-xs font-medium text-emerald-700">
                    {modalChar.exampleMeaning}
                  </p>
                </div>
                <SeraButton
                  variant="outline"
                  size="sm"
                  onClick={() => speakJapanese(modalChar.exampleWord, { rate: speechRate })}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </SeraButton>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-2 text-xs font-medium text-zinc-500">
                Tập viết trực tiếp trên ô ly
              </p>
              <WritingCanvas character={modalChar.char} size={230} />
            </div>
          </div>
        )}
      </SeraModal>
    </div>
  );
}
