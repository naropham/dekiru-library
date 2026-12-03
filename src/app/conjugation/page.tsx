"use client";

import React, { useState } from "react";
import { Volume2, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { CONJUGATION_VERBS, FORM_LABELS, VerbEntry } from "@/data/conjugation";
import { speakJapanese, playSfx } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

const FORM_KEYS = Object.keys(FORM_LABELS) as (keyof VerbEntry["forms"])[];

export default function ConjugationPage() {
  const { addXp, speechRate } = useApp();
  const [verbIdx, setVerbIdx] = useState(0);
  const [targetForm, setTargetForm] = useState<keyof VerbEntry["forms"]>("te");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [streakCount, setStreakCount] = useState(0);

  const verb = CONJUGATION_VERBS[verbIdx % CONJUGATION_VERBS.length];
  const expected = verb.forms[targetForm];

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;

    if (cleaned === expected) {
      playSfx("correct");
      setStatus("correct");
      setStreakCount((s) => s + 1);
      addXp(15);
      speakJapanese(expected, { rate: speechRate });
    } else {
      playSfx("wrong");
      setStatus("wrong");
      setStreakCount(0);
    }
  };

  const handleNext = () => {
    setVerbIdx((i) => (i + 1) % CONJUGATION_VERBS.length);
    setInput("");
    setStatus("idle");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card-3d p-6 text-center">
        <span className="text-xs font-black uppercase tracking-wider text-purple-600">
          Luyện phản xạ chia thể N5 → N3
        </span>
        <h1 className="mt-1 text-2xl font-black text-slate-800 sm:text-3xl">
          Phòng Tập Chia Thể Động Từ
        </h1>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Chọn thể muốn luyện, gõ đáp án bằng Hiragana và nghe phát âm ngay lập tức.
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {FORM_KEYS.map((fk) => (
            <button
              key={fk}
              onClick={() => {
                setTargetForm(fk);
                setInput("");
                setStatus("idle");
              }}
              className={
                targetForm === fk ? "btn-3d-lavender px-3.5 py-2 text-xs" : "btn-3d-white px-3.5 py-2 text-xs"
              }
            >
              {FORM_LABELS[fk].label}
            </button>
          ))}
        </div>
      </div>

      <div className="card-3d space-y-5 p-8 text-center">
        <div className="flex items-center justify-between text-xs font-black text-slate-500">
          <span>Động từ Nhóm {verb.group}</span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">
            Chuỗi đúng: {streakCount} 🔥
          </span>
        </div>

        <div>
          <p className="font-jp text-5xl font-black text-slate-800">{verb.dict}</p>
          <p className="font-jp mt-1 text-lg font-bold text-sky-600">
            {verb.kana} — <span className="font-sans text-slate-600">{verb.meaning}</span>
          </p>
          <button
            onClick={() => speakJapanese(verb.kana, { rate: speechRate })}
            className="btn-3d-sky mt-3 px-4 py-1.5 text-xs"
          >
            <Volume2 className="h-3.5 w-3.5" /> Nghe thể từ điển
          </button>
        </div>

        <div className="rounded-2xl bg-purple-50 p-4">
          <p className="text-xs font-black uppercase text-purple-700">
            Hãy chuyển sang: {FORM_LABELS[targetForm].label}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            {FORM_LABELS[targetForm].desc}
          </p>
        </div>

        <form onSubmit={handleCheck} className="space-y-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập đáp án Hiragana (ví dụ: たべて)..."
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 text-center font-jp text-xl font-black text-slate-800 outline-none focus:border-purple-400"
          />

          <div className="flex justify-center gap-3">
            <button type="submit" className="btn-3d-meadow text-sm">
              Kiểm tra (+15 XP)
            </button>
            <button type="button" onClick={handleNext} className="btn-3d-white text-sm">
              <RefreshCw className="h-4 w-4" /> Động từ tiếp theo
            </button>
          </div>
        </form>

        {status !== "idle" && (
          <div
            className={`rounded-2xl p-4 font-bold ${
              status === "correct"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-rose-50 text-rose-800"
            }`}
          >
            {status === "correct" ? (
              <p className="flex items-center justify-center gap-2 font-black">
                <CheckCircle2 className="h-5 w-5" /> Quá đỉnh! {expected} (+15 XP)
              </p>
            ) : (
              <div className="space-y-1">
                <p className="flex items-center justify-center gap-2 font-black">
                  <XCircle className="h-5 w-5" /> Đáp án đúng là:{" "}
                  <span className="font-jp text-lg">{expected}</span>
                </p>
                <button
                  type="button"
                  onClick={() => speakJapanese(expected, { rate: speechRate })}
                  className="text-xs font-extrabold text-sky-600 underline"
                >
                  Nghe cách đọc đáp án
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
