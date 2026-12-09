"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEKIRU_BOOKS_META } from "@/data/booksMeta";
import { useApp } from "@/context/AppContext";
import type { BookSlug } from "@/types/dekiru";

const BOOK_EDITORIAL_THEME: Record<
  BookSlug,
  { spine: string; stampBg: string; stampText: string; jpLevel: string; jlpt: string }
> = {
  "so-cap": {
    spine: "#B83B3E",
    stampBg: "#FAF0F0",
    stampText: "#9E2E31",
    jpLevel: "初級",
    jlpt: "N5 → N4",
  },
  "so-trung-cap": {
    spine: "#1F4B73",
    stampBg: "#EEF3F8",
    stampText: "#1A3F61",
    jpLevel: "初中級",
    jlpt: "N4 → N3",
  },
  "trung-cap": {
    spine: "#2E5D4B",
    stampBg: "#EEF5F1",
    stampText: "#23493A",
    jpLevel: "中級",
    jlpt: "N3 → N2",
  },
};

export default function BooksPage() {
  const { progress } = useApp();

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5DFD3] pb-4">
        <div>
          <p className="font-jp text-xs font-medium tracking-widest text-stone-500">
            できる日本語シリーズ • LỘ TRÌNH GIÁO TRÌNH
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            3 Quyển Giáo Trình Dekiru Nihongo
          </h1>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-stone-500 sm:text-right">
          Mỗi quyển gồm 15 bài học đồng bộ 8 phân hệ: Từ vựng, Kanji, Ngữ pháp, Nghe hội thoại,
          Đọc hiểu JLPT, Luyện nói AI, Đề 30 câu và Xuất đề PDF tự luận.
        </p>
      </div>

      {/* 3 Textbook-Cover Cards with Spines */}
      <div className="grid gap-6 lg:grid-cols-3">
        {DEKIRU_BOOKS_META.map((book) => {
          const theme = BOOK_EDITORIAL_THEME[book.slug];
          const importedCount = book.importedCount;
          let doneCount = 0;
          for (let n = 1; n <= book.totalLessons; n += 1) {
            if ((progress[`${book.slug}-${n}`]?.stars ?? 0) > 0) doneCount += 1;
          }
          const pct = Math.round((doneCount / book.totalLessons) * 100);
          const isReady = importedCount > 0;

          return (
            <article
              key={book.slug}
              className="group relative flex overflow-hidden rounded-xl border border-[#DFD8CA] bg-[#FFFEFB] transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-400"
              style={{
                boxShadow:
                  "0 1px 2px rgba(28, 25, 23, 0.05), 0 10px 24px -16px rgba(28, 25, 23, 0.14)",
              }}
            >
              {/* Book Spine */}
              <div
                className="relative flex w-3.5 shrink-0 flex-col items-center justify-between py-4"
                style={{ backgroundColor: theme.spine }}
              >
                <span className="h-6 w-[1px] bg-white/35" />
                <span className="h-6 w-[1px] bg-white/35" />
              </div>

              {/* Subtle Book Crease Shadow */}
              <div
                aria-hidden="true"
                className="w-1.5 shrink-0 bg-gradient-to-r from-stone-900/[0.06] to-transparent"
              />

              {/* Cover Body */}
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        <span>Quyển {book.order}</span>
                        <span className="text-stone-300">•</span>
                        <span>{theme.jlpt}</span>
                      </div>
                      <h2 className="text-xl font-bold leading-snug tracking-tight text-stone-900">
                        {book.title}
                      </h2>
                      <p className="font-jp text-xs font-medium text-stone-500">{book.subtitle}</p>
                    </div>

                    {/* Vertical Japanese Textbook Stamp */}
                    <div
                      className="font-jp flex shrink-0 items-center justify-center rounded border px-1.5 py-2 text-xs font-bold tracking-widest"
                      style={{
                        backgroundColor: theme.stampBg,
                        color: theme.stampText,
                        borderColor: `${theme.spine}30`,
                        writingMode: "vertical-rl",
                      }}
                    >
                      {theme.jpLevel}
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-stone-600">{book.description}</p>
                </div>

                {/* Metadata + Progress + CTA */}
                <div className="mt-6 space-y-4 border-t border-[#EFEAE0] pt-4">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span>
                      Học liệu:{" "}
                      <strong className="font-semibold text-stone-800">
                        {importedCount}/{book.totalLessons} bài
                      </strong>
                    </span>
                    <span>
                      Tiến độ:{" "}
                      <strong className="font-semibold text-stone-800">
                        {doneCount}/{book.totalLessons} ({pct}%)
                      </strong>
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${doneCount > 0 ? Math.max(pct, 4) : 0}%`,
                        backgroundColor: theme.spine,
                      }}
                    />
                  </div>

                  <Link
                    href={`/books/${book.slug}`}
                    prefetch={false}
                    className={`flex w-full items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      isReady
                        ? "border-[#1C1917] bg-[#1C1917] text-white hover:bg-[#2E2925]"
                        : "border-[#DDD6C8] bg-[#FAF7F0] text-stone-600 hover:border-stone-400 hover:text-stone-900"
                    }`}
                  >
                    <span>
                      {isReady ? `Mở mục lục ${book.totalLessons} bài` : "Xem khung 15 bài học"}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
