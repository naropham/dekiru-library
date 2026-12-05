"use client";

import React, { useState } from "react";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Languages,
  Lock,
  Sparkles,
} from "lucide-react";
import type { JlptExamRoomLevel } from "@/data/jlpt/types";
import { N3KanjiModule } from "@/components/jlpt/N3KanjiModule";
import { N3VocabModule } from "@/components/jlpt/N3VocabModule";
import { N3GrammarModule } from "@/components/jlpt/N3GrammarModule";
import { N3ReadingModule } from "@/components/jlpt/N3ReadingModule";
import { N3MockExamRunner } from "@/components/jlpt/N3MockExamRunner";

type N3SectionId = "kanji" | "vocab" | "grammar" | "reading" | "mock";

const N3_SECTIONS: Array<{
  id: N3SectionId;
  order: string;
  label: string;
  sub: string;
  icon: typeof BookOpen;
}> = [
  {
    id: "kanji",
    order: "01",
    label: "Kanji N3",
    sub: "282 từ • Quizlet & 84 câu",
    icon: BookOpen,
  },
  {
    id: "vocab",
    order: "02",
    label: "Từ vựng N3",
    sub: "92 từ tủ • Đồng nghĩa & Quizlet",
    icon: Languages,
  },
  {
    id: "grammar",
    order: "03",
    label: "Ngữ pháp N3",
    sub: "36 mẫu • ★ & Đục lỗ",
    icon: Sparkles,
  },
  {
    id: "reading",
    order: "04",
    label: "Đọc hiểu N3",
    sub: "6 chiến thuật • 7 bài 4 dạng",
    icon: FileText,
  },
  {
    id: "mock",
    order: "05",
    label: "Thi thử tổng hợp",
    sub: "3 đề • 102 câu • 140p • 180đ",
    icon: ClipboardCheck,
  },
];

export default function JlptExamRoomPage() {
  const [selectedLevel, setSelectedLevel] = useState<JlptExamRoomLevel>("N3");
  const [activeSection, setActiveSection] = useState<N3SectionId>("kanji");
  const [showKana, setShowKana] = useState(true);

  return (
    <div className="space-y-4">
      {/* Sticky Header: Room Title + Level Selector (N5 / N4 / N3) */}
      <div className="sticky top-[58px] z-30 space-y-2 pb-1">
        <div className="card-3d flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-sm font-black text-zinc-900">
              <GraduationCap className="h-4 w-4 text-amber-600" />
              Phòng luyện thi ảo JLPT
            </span>

            {/* Level Pills: N5, N4, N3 */}
            <div className="flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-100/75 p-0.5 text-xs font-bold">
              {(["N5", "N4", "N3"] as const).map((lv) => {
                const active = selectedLevel === lv;
                const ready = lv === "N3";
                return (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setSelectedLevel(lv)}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-all ${
                      active
                        ? "bg-zinc-900 text-white shadow-sm"
                        : "text-zinc-600 hover:text-zinc-950"
                    }`}
                  >
                    {!ready && <Lock className="h-3 w-3 opacity-60" />}
                    {lv}
                    {ready && (
                      <span className="rounded bg-amber-400 px-1 py-0.5 text-[9px] font-black text-zinc-950">
                        Sẵn sàng
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedLevel === "N3" && (activeSection === "grammar" || activeSection === "reading") && (
            <button
              type="button"
              onClick={() => setShowKana((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
            >
              {showKana ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showKana ? "Ẩn Hiragana" : "Hiện Hiragana"}
            </button>
          )}
        </div>

        {/* 5 Stage Tabs inside N3 Exam Room */}
        {selectedLevel === "N3" && (
          <div className="card-3d grid grid-cols-2 gap-1.5 rounded-xl p-1.5 sm:grid-cols-3 lg:grid-cols-5">
            {N3_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                      : "border-transparent bg-white/75 text-zinc-700 hover:border-zinc-300 hover:bg-white"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          active ? "text-amber-300" : "text-zinc-400"
                        }`}
                      >
                        {sec.order}
                      </span>
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? "text-amber-300" : "text-zinc-500"
                        }`}
                      />
                      <span className="truncate text-xs font-black sm:text-[13px]">
                        {sec.label}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 truncate text-[10.5px] font-medium ${
                        active ? "text-zinc-300" : "text-zinc-400"
                      }`}
                    >
                      {sec.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Coming-soon cards for N5 / N4 */}
      {selectedLevel !== "N3" ? (
        <div className="card-3d space-y-4 rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 text-amber-400">
            <Award className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-zinc-950">
              Phòng luyện thi JLPT {selectedLevel} đang được xây dựng
            </h2>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-zinc-600">
              Hiện tại toàn bộ nội dung ôn thi cấp tốc (282 Kanji trúng tủ, 36 mẫu Ngữ pháp + dấu
              sao ★ + đục lỗ, 7 bài Đọc hiểu và Đề thi thử tổng hợp bấm giờ) đã hoàn thiện 100% cho{" "}
              <strong>Phòng thi JLPT N3</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedLevel("N3")}
            className="btn-3d-meadow px-5 py-2 text-xs font-black"
          >
            Vào ngay Phòng luyện thi N3
          </button>
        </div>
      ) : (
        <>
          {activeSection === "kanji" && <N3KanjiModule />}
          {activeSection === "vocab" && <N3VocabModule />}
          {activeSection === "grammar" && <N3GrammarModule showKana={showKana} />}
          {activeSection === "reading" && <N3ReadingModule showKana={showKana} />}
          {activeSection === "mock" && <N3MockExamRunner />}
        </>
      )}
    </div>
  );
}
