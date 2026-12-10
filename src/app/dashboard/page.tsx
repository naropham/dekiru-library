"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Flame,
  Zap,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  Star,
  Brain,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { DEKIRU_BOOKS_META } from "@/data/booksMeta";

const BOOK_BAR_COLORS: Record<string, string> = {
  "so-cap": "#B83B3E",
  "so-trung-cap": "#1F4B73",
  "trung-cap": "#2E5D4B",
};

const BOOK_SHORT_TITLES: Record<string, string> = {
  "so-cap": "Sơ cấp",
  "so-trung-cap": "Sơ trung cấp",
  "trung-cap": "Trung cấp",
};

const BOOK_STAMPS: Record<string, string> = {
  "so-cap": "初級",
  "so-trung-cap": "初中級",
  "trung-cap": "中級",
};

export default function DashboardPage() {
  const { xp, streak, progress, srs, mistakes, resolveMistake } = useApp();
  const [mistakeBookFilter, setMistakeBookFilter] = useState<string>("all");

  const srsCount = Object.keys(srs).length;
  const totalStars = Object.values(progress).reduce((sum, p) => sum + (p.stars ?? 0), 0);
  const completedLessons = Object.values(progress).filter((p) => p.stars > 0).length;
  const totalAllLessons = DEKIRU_BOOKS_META.reduce((sum, b) => sum + b.totalLessons, 0);
  const overallPct =
    totalAllLessons > 0 ? Math.round((completedLessons / totalAllLessons) * 100) : 0;

  const bookStats = DEKIRU_BOOKS_META.map((book) => {
    let done = 0;
    let bookStars = 0;
    for (let n = 1; n <= book.totalLessons; n += 1) {
      const stars = progress[`${book.slug}-${n}`]?.stars ?? 0;
      if (stars > 0) done += 1;
      bookStars += stars;
    }
    const pct = Math.round((done / book.totalLessons) * 100);
    return {
      book,
      done,
      bookStars,
      pct,
      barColor: BOOK_BAR_COLORS[book.slug] ?? "#1C1917",
      stamp: BOOK_STAMPS[book.slug] ?? `巻${book.order}`,
      shortTitle: BOOK_SHORT_TITLES[book.slug] ?? book.title,
    };
  });

  const activeMistakeFilter =
    mistakeBookFilter !== "all" && mistakes.some((m) => m.bookSlug === mistakeBookFilter)
      ? mistakeBookFilter
      : "all";

  const filteredMistakes =
    activeMistakeFilter === "all"
      ? mistakes
      : mistakes.filter((m) => m.bookSlug === activeMistakeFilter);

  const mistakeCountsByBook = DEKIRU_BOOKS_META.map((b) => ({
    slug: b.slug,
    label: BOOK_SHORT_TITLES[b.slug] ?? b.title,
    count: mistakes.filter((m) => m.bookSlug === b.slug).length,
  })).filter((b) => b.count > 0);

  return (
    <div className="w-full space-y-4">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-3.5">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-2">
            <h1 className="font-handwriting text-xl font-semibold tracking-[0.12em] text-stone-900 sm:text-2xl">
              学習記録
            </h1>
            <span
              title="Tiến độ học tập"
              className="font-handwriting inline-flex select-none items-center justify-center rounded-[2px] border-[1.5px] border-[#B83B3E] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#B83B3E]"
            >
              進捗
            </span>
          </div>
          <span className="hidden border-l border-[#E5DFD3] pl-3.5 text-xs font-medium text-stone-500 sm:inline">
            Tiến độ học tập &amp; Sổ tay lỗi sai
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/books"
            prefetch={false}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-500 hover:text-stone-950"
          >
            <BookOpen className="h-3.5 w-3.5 text-stone-500" />
            3 Quyển Dekiru
          </Link>
          <Link
            href="/conjugation"
            prefetch={false}
            className="btn-3d-torii px-3 py-1.5 text-xs"
          >
            Luyện chia thể
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-3d flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#ECD0D1] bg-[#FDF5F5] text-[#B83B3E]">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Chuỗi ngày học
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums tracking-tight text-stone-900">
              {streak} ngày
            </p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] text-[#6B5437]">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Tổng điểm XP
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums tracking-tight text-stone-900">
              {xp} XP
            </p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#CFE3D7] bg-[#F4FAF6] text-[#2F6B4F]">
            <Star className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Sao &amp; Bài đã học
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums tracking-tight text-stone-900">
              {totalStars} sao{" "}
              <span className="text-xs font-medium text-stone-500">
                ({completedLessons}/{totalAllLessons} bài)
              </span>
            </p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#CBDCEB] bg-[#F2F7FB] text-[#1F4B73]">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Thẻ SRS ghi nhớ
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums tracking-tight text-stone-900">
              {srsCount} thẻ
            </p>
          </div>
        </div>
      </div>

      {/* Compact Horizontal 3-Book Progress Strip (Hover / Focus reveals full detail popover) */}
      <section
        aria-label="Tiến độ theo 3 quyển Dekiru Nihongo"
        className="card-3d relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 shrink-0 text-stone-500" />
          <span className="text-xs font-bold tracking-tight text-stone-900">
            Tiến độ 3 quyển Dekiru
          </span>
          <span className="rounded border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-stone-600">
            {completedLessons}/{totalAllLessons} bài ({overallPct}%)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bookStats.map(({ book, done, bookStars, pct, barColor, stamp, shortTitle }, idx) => (
            <div key={book.slug} className="group/book relative">
              <Link
                href={`/books/${book.slug}`}
                prefetch={false}
                className="flex items-center gap-2.5 rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1.5 transition-colors hover:border-stone-500 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
              >
                <span
                  className="font-jp inline-flex h-6 items-center justify-center rounded px-1.5 text-[10.5px] font-bold text-white"
                  style={{ backgroundColor: barColor }}
                >
                  {stamp}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-stone-800">{shortTitle}</span>
                  <span className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-[#E6DFD2] sm:block">
                    <span
                      className="block h-full rounded-full transition-all"
                      style={{
                        width: `${pct > 0 ? Math.max(pct, 8) : 0}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-stone-600">
                    {pct}%
                  </span>
                  <ChevronDown className="h-3 w-3 text-stone-400 transition-transform duration-150 group-hover/book:rotate-180 group-focus-within/book:rotate-180" />
                </div>
              </Link>

              {/* Floating Detail Popover on Hover / Focus (Zero Layout Shift) */}
              <div
                className={`pointer-events-none invisible absolute top-full z-30 w-72 pt-2 opacity-0 transition-all duration-150 group-hover/book:pointer-events-auto group-hover/book:visible group-hover/book:opacity-100 group-focus-within/book:pointer-events-auto group-focus-within/book:visible group-focus-within/book:opacity-100 ${
                  idx === bookStats.length - 1 ? "right-0" : "left-0 sm:left-auto sm:right-0"
                }`}
              >
                <div className="rounded-xl border border-[#DDD6C8] bg-[#FFFEFB] p-4 shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-stone-400">
                        Quyển {book.order} · {book.jlptRange}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tracking-tight text-stone-900">
                        {book.title}
                      </p>
                      <p className="font-jp text-[11px] text-stone-500">{book.subtitle}</p>
                    </div>
                    <span
                      className="font-jp shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: barColor }}
                    >
                      {stamp}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-stone-500">Tiến độ hoàn thành</span>
                      <span className="font-mono font-semibold tabular-nums text-stone-800">
                        {done}/{book.totalLessons} bài ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct > 0 ? Math.max(pct, 4) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#EFEAE0] pt-2.5 text-[11px] text-stone-500">
                    <span className="tabular-nums">
                      Học liệu: {book.importedCount}/{book.totalLessons} · {bookStars}/
                      {book.totalLessons * 3} sao
                    </span>
                    <Link
                      href={`/books/${book.slug}`}
                      prefetch={false}
                      className="inline-flex items-center gap-1 font-semibold text-stone-800 transition-colors hover:text-[#B83B3E]"
                    >
                      Mục lục
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full-Width Mistake Notebook */}
      <section className="card-3d overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFEAE0] bg-[#FAF7F0] px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight text-stone-900">
              <AlertTriangle className="h-4 w-4 text-[#B83B3E]" />
              Sổ tay lỗi sai
            </h2>
            <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-stone-600">
              {filteredMistakes.length} câu cần ôn lại
            </span>
          </div>

          {mistakeCountsByBook.length > 1 && (
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-0.5">
              <button
                type="button"
                onClick={() => setMistakeBookFilter("all")}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  activeMistakeFilter === "all"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Tất cả ({mistakes.length})
              </button>
              {mistakeCountsByBook.map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  onClick={() => setMistakeBookFilter(b.slug)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    activeMistakeFilter === b.slug
                      ? "bg-white text-stone-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {b.label} ({b.count})
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-4">
          {filteredMistakes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#CFE3D7] bg-[#F4FAF6]/70 px-6 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#CFE3D7] bg-white text-[#2F6B4F]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#23533C]">
                Chưa có lỗi sai nào cần ôn lại
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-stone-600">
                Mọi câu làm sai trong lúc luyện tập sẽ tự động được ghi nhận tại đây để bạn ôn tập
                và nhận thêm +10 XP khi đã hiểu.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Link
                  href="/books"
                  prefetch={false}
                  className="btn-3d-white px-3.5 py-1.5 text-xs"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Học theo bài
                </Link>
                <Link
                  href="/jlpt"
                  prefetch={false}
                  className="btn-3d-torii px-3.5 py-1.5 text-xs"
                >
                  Luyện đề JLPT <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {filteredMistakes.map((m, idx) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[#E5DFD3] bg-white p-4 transition-colors hover:bg-[#FAF7F0]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-stone-400">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <Link
                          href={`/books/${m.bookSlug}/lessons/${m.lessonNumber}`}
                          prefetch={false}
                          className="rounded border border-[#E5DFD3] bg-[#FAF7F0] px-1.5 py-0.5 text-[10.5px] font-semibold text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
                        >
                          {BOOK_SHORT_TITLES[m.bookSlug] ?? m.bookSlug} · Bài {m.lessonNumber}
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => resolveMistake(m.id)}
                        className="btn-3d-white shrink-0 px-2.5 py-1 text-[11px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2F6B4F]" /> Đã hiểu (+10 XP)
                      </button>
                    </div>

                    <p className="font-jp text-sm font-bold leading-snug text-stone-900">
                      {m.prompt}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded border border-[#ECD0D1] bg-[#FDF5F5] px-2 py-0.5 font-semibold text-[#9E2E31]">
                        Bạn chọn: <span className="font-jp line-through">{m.userAnswer}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded border border-[#CFE3D7] bg-[#F4FAF6] px-2 py-0.5 font-semibold text-[#23533C]">
                        Đáp án đúng: <span className="font-jp">{m.correctAnswer}</span>
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-stone-600">{m.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
