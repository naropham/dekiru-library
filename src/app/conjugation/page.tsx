"use client";

import React, { useMemo, useState } from "react";
import {
  Volume2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  BookOpen,
  Eye,
  EyeOff,
  Shuffle,
  Lightbulb,
} from "lucide-react";
import {
  CONJUGATION_VERBS,
  FORM_GUIDES,
  FORM_KEYS,
  VerbEntry,
  VerbFormKey,
} from "@/data/conjugation";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";
import { SeraDocTabs } from "@/components/ui/SeraDocTabs";

type GroupFilter = "ALL" | "I" | "II" | "III";

export default function ConjugationPage() {
  const { addXp, speechRate } = useApp();
  const [targetForm, setTargetForm] = useState<VerbFormKey>("te");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("ALL");
  const [showGuide, setShowGuide] = useState(true);

  const [verbIdx, setVerbIdx] = useState(0);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [streakCount, setStreakCount] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);

  const filteredVerbs = useMemo<VerbEntry[]>(() => {
    if (groupFilter === "ALL") return CONJUGATION_VERBS;
    return CONJUGATION_VERBS.filter((v) => v.group === groupFilter);
  }, [groupFilter]);

  const verb = filteredVerbs[verbIdx % filteredVerbs.length] ?? CONJUGATION_VERBS[0];
  const guide = FORM_GUIDES[targetForm];
  const answerObj = verb.forms[targetForm];

  // For practicing Dictionary Form (辞書形), prompt shows the ます form so learner converts back!
  const isDictPractice = targetForm === "dict";
  const promptKanji = isDictPractice ? verb.forms.masu.kanji : verb.dict;
  const promptKana = isDictPractice ? verb.forms.masu.kana : verb.kana;

  const acceptedList = useMemo(() => {
    const base = [answerObj.kana, answerObj.kanji, ...(answerObj.accepted ?? [])];
    return Array.from(new Set(base.map((s) => s.trim())));
  }, [answerObj]);

  const handleSelectForm = (fk: VerbFormKey) => {
    setTargetForm(fk);
    setInput("");
    setStatus("idle");
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "correct") {
      handleNext();
      return;
    }

    const cleaned = input.replace(/\s+/g, "").trim();
    if (!cleaned) return;

    if (acceptedList.includes(cleaned)) {
      playSfx("correct");
      setStatus("correct");
      setStreakCount((s) => s + 1);
      setTotalCorrect((c) => c + 1);
      addXp(15);
      speakJapanese(answerObj.kana, { rate: speechRate });
    } else {
      playSfx("wrong");
      setStatus("wrong");
      setStreakCount(0);
    }
  };

  const handleNext = () => {
    setVerbIdx((i) => (i + 1) % filteredVerbs.length);
    setInput("");
    setStatus("idle");
  };

  const handleRandomVerb = () => {
    if (filteredVerbs.length <= 1) return;
    let next = Math.floor(Math.random() * filteredVerbs.length);
    if (next === verbIdx % filteredVerbs.length) {
      next = (next + 1) % filteredVerbs.length;
    }
    setVerbIdx(next);
    setInput("");
    setStatus("idle");
  };

  return (
    <div className="space-y-3.5">
      {/* Slim Compact Header Bar */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-black text-zinc-900 sm:text-base">
            Phòng Tập Chia 11 Thể Động Từ
          </h1>
          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-black text-purple-700">
            13 dạng • N5 → N2
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Group Filter Pills */}
          <div className="flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/80 p-0.5">
            {(
              [
                { id: "ALL", label: "Tất cả" },
                { id: "I", label: "Nhóm 1" },
                { id: "II", label: "Nhóm 2" },
                { id: "III", label: "Nhóm 3" },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setGroupFilter(g.id);
                  setVerbIdx(0);
                  setInput("");
                  setStatus("idle");
                }}
                className={`rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                  groupFilter === g.id
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* Toggle Guide Button */}
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className={
              showGuide
                ? "btn-3d-lavender px-2.5 py-1 text-[11px]"
                : "btn-3d-white px-2.5 py-1 text-[11px]"
            }
          >
            {showGuide ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Ẩn hướng dẫn
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Hiện hướng dẫn
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sera UI DocTabs for All 13 Verb Forms */}
      <SeraDocTabs<VerbFormKey>
        layoutId="conjugation-13-forms"
        value={targetForm}
        onChange={handleSelectForm}
        className="flex-wrap"
        items={FORM_KEYS.map((fk) => ({
          id: fk,
          label: `${FORM_GUIDES[fk].order}. ${FORM_GUIDES[fk].label}`,
        }))}
      />

      {/* Collapsible Rule Guide Panel for Selected Form */}
      {showGuide && (
        <div className="card-3d space-y-3 border border-purple-200/80 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                  <BookOpen className="h-3 w-3" /> Cách chia {guide.label}
                </span>
                <span className="font-jp text-sm font-black text-zinc-900">{guide.jpName}</span>
              </div>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-zinc-600">
                {guide.usage}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-500 hover:border-purple-300 hover:text-purple-700"
            >
              <EyeOff className="h-3 w-3" /> Ẩn để tự thử sức
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {/* Group 1 */}
            <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3">
              <p className="text-[11px] font-black uppercase text-sky-800">Nhóm 1 (Động từ nhóm I)</p>
              <ul className="mt-1.5 space-y-1 text-xs font-semibold text-zinc-800">
                {guide.rules.group1.map((line, i) => (
                  <li key={i} className="font-jp flex items-start gap-1.5 leading-snug">
                    <span className="text-sky-600">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Group 2 */}
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3">
              <p className="text-[11px] font-black uppercase text-emerald-800">
                Nhóm 2 (Động từ nhóm II)
              </p>
              <p className="font-jp mt-1.5 text-xs font-semibold leading-snug text-zinc-800">
                {guide.rules.group2}
              </p>
            </div>

            {/* Group 3 */}
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3">
              <p className="text-[11px] font-black uppercase text-rose-800">
                Nhóm 3 (Bất quy tắc)
              </p>
              <p className="font-jp mt-1.5 text-xs font-semibold leading-snug text-zinc-800">
                {guide.rules.group3}
              </p>
            </div>
          </div>

          {guide.note && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs font-semibold text-amber-900">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{guide.note}</span>
            </div>
          )}
        </div>
      )}

      {/* Interactive Practice Area */}
      <div className="card-3d mx-auto max-w-3xl space-y-5 p-6 text-center sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-zinc-700">
              Động từ Nhóm {verb.group}
            </span>
            {verb.endingHint && (
              <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-sky-700">
                {verb.endingHint}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-purple-50 px-3 py-1 text-purple-700">
              Đã đúng: {totalCorrect}
            </span>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
              Chuỗi đúng: {streakCount} 🔥
            </span>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">
            {isDictPractice ? "Thể ます (chuyển về Thể Từ điển)" : "Thể Từ điển (辞書形)"}
          </p>
          <p className="font-jp mt-1 text-5xl font-black text-zinc-900">{promptKanji}</p>
          <p className="font-jp mt-1.5 text-lg font-bold text-sky-600">
            {promptKana} — <span className="font-sans text-zinc-600">{verb.meaning}</span>
          </p>
          <button
            type="button"
            onClick={() => speakJapanese(promptKana, { rate: speechRate })}
            className="btn-3d-sky mt-2.5 px-3.5 py-1.5 text-xs"
          >
            <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm đề bài
          </button>
        </div>

        <div className="rounded-2xl bg-purple-50/90 px-4 py-3">
          <p className="text-xs font-black uppercase text-purple-700">
            Hãy chuyển sang: {guide.label} — {guide.jpName}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-zinc-500">{guide.desc}</p>
        </div>

        <form onSubmit={handleCheck} className="space-y-3">
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (status !== "idle") setStatus("idle");
            }}
            placeholder="Nhập đáp án bằng Hiragana hoặc Kanji..."
            className="font-jp w-full rounded-2xl border-2 border-zinc-200 bg-white px-4 py-3 text-center text-xl font-black text-zinc-900 outline-none focus:border-purple-500"
          />

          <div className="flex flex-wrap justify-center gap-2.5">
            <button type="submit" className="btn-3d-meadow text-xs sm:text-sm">
              {status === "correct" ? "Câu tiếp theo →" : "Kiểm tra (+15 XP)"}
            </button>
            <button type="button" onClick={handleNext} className="btn-3d-white text-xs sm:text-sm">
              <RefreshCw className="h-4 w-4" /> Động từ tiếp theo
            </button>
            <button
              type="button"
              onClick={handleRandomVerb}
              className="btn-3d-sky text-xs sm:text-sm"
            >
              <Shuffle className="h-4 w-4" /> Chọn ngẫu nhiên
            </button>
          </div>
        </form>

        {status !== "idle" && (
          <div
            className={`rounded-2xl p-4 font-bold ${
              status === "correct"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {status === "correct" ? (
              <p className="flex flex-wrap items-center justify-center gap-2 font-black">
                <CheckCircle2 className="h-5 w-5" />
                Chính xác! <span className="font-jp text-lg">{answerObj.kanji}</span>
                {answerObj.kanji !== answerObj.kana && (
                  <span className="font-jp text-sm font-bold text-emerald-700">
                    ({answerObj.kana})
                  </span>
                )}{" "}
                (+15 XP)
              </p>
            ) : (
              <div className="space-y-1.5">
                <p className="flex flex-wrap items-center justify-center gap-2 font-black">
                  <XCircle className="h-5 w-5" /> Đáp án đúng:
                  <span className="font-jp text-lg">{answerObj.kanji}</span>
                  {answerObj.kanji !== answerObj.kana && (
                    <span className="font-jp text-sm">({answerObj.kana})</span>
                  )}
                </p>
                {targetForm === "causativePassive" && verb.group === "I" && !verb.kana.endsWith("す") && (
                  <p className="text-[11px] font-semibold text-rose-700">
                    (Cũng chấp nhận dạng đầy đủ: {verb.forms.causative.kana.slice(0, -1)}られる)
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => speakJapanese(answerObj.kana, { rate: speechRate })}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-700 underline"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Nghe cách đọc đáp án
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
