"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BookMeta } from "@/data/booksMeta";
import { BookSlug } from "@/types/dekiru";
import { SeraButton } from "@/components/ui/SeraButton";

interface DekiruOrbitCarouselProps {
  books: BookMeta[];
  progress: Record<string, { stars?: number }>;
}

interface BookTheme {
  emoji: string;
  shortTitle: string;
  ring: string;
  glow: string;
  orbitStroke: string;
  topBar: string;
  iconBg: string;
  badge: string;
  bar: string;
  track: string;
  dot: string;
}

const BOOK_THEMES: Record<BookSlug, BookTheme> = {
  "so-cap": {
    emoji: "🌱",
    shortTitle: "Sơ cấp",
    ring: "ring-emerald-400/90 border-emerald-300",
    glow: "shadow-[0_0_28px_rgba(16,185,129,0.38)]",
    orbitStroke: "rgba(52, 211, 153, 0.52)",
    topBar: "from-emerald-400 via-teal-400 to-emerald-500",
    iconBg: "bg-emerald-50 border-emerald-200/80",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    bar: "bg-emerald-500",
    track: "bg-emerald-100/80",
    dot: "bg-emerald-500",
  },
  "so-trung-cap": {
    emoji: "🌸",
    shortTitle: "Sơ trung cấp",
    ring: "ring-pink-400/90 border-pink-300",
    glow: "shadow-[0_0_28px_rgba(244,114,182,0.42)]",
    orbitStroke: "rgba(244, 114, 182, 0.55)",
    topBar: "from-pink-400 via-rose-400 to-fuchsia-400",
    iconBg: "bg-pink-50 border-pink-200/80",
    badge: "bg-pink-50 text-pink-700 border-pink-200/80",
    bar: "bg-pink-500",
    track: "bg-pink-100/80",
    dot: "bg-pink-500",
  },
  "trung-cap": {
    emoji: "🗻",
    shortTitle: "Trung cấp",
    ring: "ring-sky-400/90 border-sky-300",
    glow: "shadow-[0_0_28px_rgba(56,189,248,0.42)]",
    orbitStroke: "rgba(56, 189, 248, 0.55)",
    topBar: "from-sky-400 via-blue-400 to-indigo-400",
    iconBg: "bg-sky-50 border-sky-200/80",
    badge: "bg-sky-50 text-sky-700 border-sky-200/80",
    bar: "bg-sky-500",
    track: "bg-sky-100/80",
    dot: "bg-sky-500",
  },
};

export function DekiruOrbitCarousel({ books, progress }: DekiruOrbitCarouselProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = books.length;
  const activeBook = books[activeIdx] ?? books[0];
  const activeTheme = BOOK_THEMES[activeBook.slug];

  const handleNext = useCallback(() => {
    setActiveIdx((prev) => (prev + 1) % count);
  }, [count]);

  const handlePrev = useCallback(() => {
    setActiveIdx((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Keyboard Left / Right navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") handleNext();
      else if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev]);

  // Gentle auto-orbit every 5.5s (pauses automatically when user hovers or focuses)
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  const getBookStats = (book: BookMeta) => {
    let doneCount = 0;
    for (let n = 1; n <= book.totalLessons; n += 1) {
      if ((progress[`${book.slug}-${n}`]?.stars ?? 0) > 0) doneCount += 1;
    }
    const pct = Math.round((doneCount / book.totalLessons) * 100);
    return { doneCount, pct };
  };

  const activeStats = getBookStats(activeBook);

  // Verified non-overlapping orbit geometry (660 x 446):
  // Top crown bottom = 90px vs Center card top = 118px (+28px gap)
  // Side nodes inner edge = ±191px vs Center card edge = ±148px (+43px gap)
  const STAGE_W = 660;
  const STAGE_H = 446;
  const ORBIT_OFFSET_Y = 15;
  const RX = 264;
  const RY = 186;

  return (
    <section
      aria-label="Chọn quyển sách Dekiru Nihongo"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative flex w-full flex-col items-center"
    >
      {/* DESKTOP / TABLET: True Sera UI Orbit Carousel Stage */}
      <div
        className="relative hidden items-center justify-center md:flex"
        style={{ width: STAGE_W, height: STAGE_H }}
      >
        {/* Concentric Luminous Orbit Rings (SVG) */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Outer subtle halo ring */}
          <ellipse
            cx={STAGE_W / 2}
            cy={STAGE_H / 2 + ORBIT_OFFSET_Y}
            rx={RX + 16}
            ry={RY + 14}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
          />
          {/* Primary dashed orbit path */}
          <ellipse
            cx={STAGE_W / 2}
            cy={STAGE_H / 2 + ORBIT_OFFSET_Y}
            rx={RX}
            ry={RY}
            fill="none"
            stroke="rgba(255,255,255,0.62)"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />
          {/* Active colored accent arc ring */}
          <ellipse
            cx={STAGE_W / 2}
            cy={STAGE_H / 2 + ORBIT_OFFSET_Y}
            rx={RX}
            ry={RY}
            fill="none"
            stroke={activeTheme.orbitStroke}
            strokeWidth="2.4"
            strokeDasharray="130 960"
            strokeLinecap="round"
            style={{ transition: "stroke 350ms ease" }}
          />
        </svg>

        {/* Orbiting Book Medallions (3 nodes at 116° spacing; active glides to top crown -90°) */}
        {books.map((book, idx) => {
          const theme = BOOK_THEMES[book.slug];
          const isActive = idx === activeIdx;

          // Compute shortest relative slot (-1, 0, +1) so transitions always glide naturally
          let rel = (idx - activeIdx + count) % count;
          if (rel > count / 2) rel -= count;

          // Active = -90° (top crown), +1 = +26° (lower right), -1 = +154° (lower left)
          const angleDeg = -90 + rel * 116;
          const rad = (angleDeg * Math.PI) / 180;
          const x = Math.round(Math.cos(rad) * RX);
          const y = Math.round(Math.sin(rad) * RY) + ORBIT_OFFSET_Y;

          return (
            <motion.button
              key={book.slug}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveIdx(idx)}
              animate={{
                x,
                y,
                scale: isActive ? 1.08 : 0.94,
                opacity: isActive ? 1 : 0.9,
              }}
              whileHover={{ scale: isActive ? 1.12 : 1.04, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className={`absolute z-20 flex min-w-[92px] flex-col items-center gap-1 rounded-2xl border bg-white/90 px-3 py-2 backdrop-blur-md transition-shadow ${
                isActive
                  ? `ring-2 ${theme.ring} ${theme.glow}`
                  : "border-white/85 shadow-lg hover:bg-white"
              }`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl shadow-sm ${theme.iconBg}`}
              >
                {theme.emoji}
              </div>
              <span className="whitespace-nowrap text-[11px] font-extrabold leading-tight text-zinc-900">
                {theme.shortTitle}
              </span>
            </motion.button>
          );
        })}

        {/* Central Spotlight Book Card */}
        <div className="relative z-10 mt-9 w-[296px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBook.slug}
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -10 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="relative overflow-hidden rounded-3xl border border-white/95 bg-white/90 px-5 pb-4 pt-5 text-center shadow-[0_22px_50px_-14px_rgba(15,23,42,0.3)] backdrop-blur-xl"
            >
              {/* Colored top ribbon */}
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${activeTheme.topBar}`}
              />

              {/* Level Badge */}
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold ${activeTheme.badge}`}
              >
                Quyển {activeBook.order} • {activeBook.totalLessons} bài
              </span>

              {/* Title & Japanese Subtitle */}
              <h2 className="mt-2.5 text-xl font-black tracking-tight text-zinc-950">
                {activeTheme.shortTitle}
              </h2>
              <p className="font-jp text-xs font-semibold text-zinc-400">{activeBook.subtitle}</p>

              {/* Short Description */}
              <p className="mt-2 line-clamp-2 text-[11.5px] font-medium leading-relaxed text-zinc-600">
                {activeBook.description}
              </p>

              {/* Progress Bar */}
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                  <span>
                    Đã nạp {activeBook.importedCount}/{activeBook.totalLessons} bài
                  </span>
                  <span className="font-bold text-zinc-700">{activeStats.pct}%</span>
                </div>
                <div className={`h-1.5 w-full overflow-hidden rounded-full ${activeTheme.track}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${activeTheme.bar}`}
                    style={{ width: `${Math.max(activeStats.pct, 8)}%` }}
                  />
                </div>
              </div>

              {/* Navigation Arrows + Open Book CTA */}
              <div className="mt-4 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Sách trước"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200/90 bg-white text-zinc-600 shadow-sm transition-all hover:border-zinc-900 hover:text-zinc-950"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <Link href={`/books/${activeBook.slug}`} className="flex-1">
                  <SeraButton variant="primary" size="sm" fullWidth className="rounded-full">
                    {activeBook.importedCount > 0 ? (
                      <>
                        Mở sách học
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Xem lộ trình
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </SeraButton>
                </Link>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Sách tiếp theo"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200/90 bg-white text-zinc-600 shadow-sm transition-all hover:border-zinc-900 hover:text-zinc-950"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Orbit Indicator Dots */}
              <div className="mt-3 flex items-center justify-center gap-1.5">
                {books.map((b, i) => (
                  <button
                    key={b.slug}
                    type="button"
                    aria-label={`Chọn ${BOOK_THEMES[b.slug].shortTitle}`}
                    onClick={() => setActiveIdx(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === activeIdx
                        ? `w-5 ${BOOK_THEMES[b.slug].dot}`
                        : "w-1.5 bg-zinc-300 hover:bg-zinc-400"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* MOBILE FALLBACK: Compact Arc Selector + Spotlight Card */}
      <div className="flex w-full max-w-sm flex-col items-center gap-4 md:hidden">
        <div className="grid w-full grid-cols-3 gap-2">
          {books.map((book, idx) => {
            const theme = BOOK_THEMES[book.slug];
            const isActive = idx === activeIdx;
            return (
              <button
                key={book.slug}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`flex flex-col items-center gap-1 rounded-2xl border bg-white/90 px-2 py-2.5 backdrop-blur-md transition-all ${
                  isActive
                    ? `scale-105 ring-2 ${theme.ring} ${theme.glow}`
                    : "border-white/80 opacity-80"
                }`}
              >
                <span className="text-xl">{theme.emoji}</span>
                <span className="text-[11px] font-extrabold text-zinc-900">{theme.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full overflow-hidden rounded-3xl border border-white/95 bg-white/90 px-5 pb-5 pt-6 text-center shadow-xl backdrop-blur-xl">
          <div
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${activeTheme.topBar}`}
          />
          <span
            className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[11px] font-bold ${activeTheme.badge}`}
          >
            Quyển {activeBook.order} • {activeBook.totalLessons} bài
          </span>
          <h2 className="mt-2 text-xl font-black text-zinc-950">{activeTheme.shortTitle}</h2>
          <p className="font-jp text-xs text-zinc-400">{activeBook.subtitle}</p>
          <p className="mt-2 text-xs text-zinc-600">{activeBook.description}</p>

          <div className="mt-4 space-y-1">
            <div className="flex justify-between text-[11px] font-semibold text-zinc-500">
              <span>
                {activeBook.importedCount}/{activeBook.totalLessons} bài
              </span>
              <span>{activeStats.pct}%</span>
            </div>
            <div className={`h-1.5 w-full overflow-hidden rounded-full ${activeTheme.track}`}>
              <div
                className={`h-full rounded-full ${activeTheme.bar}`}
                style={{ width: `${Math.max(activeStats.pct, 8)}%` }}
              />
            </div>
          </div>

          <Link href={`/books/${activeBook.slug}`} className="mt-4 block">
            <SeraButton variant="primary" size="sm" fullWidth className="rounded-full">
              {activeBook.importedCount > 0 ? "Mở sách học" : "Xem lộ trình"}
              <ArrowRight className="h-3.5 w-3.5" />
            </SeraButton>
          </Link>
        </div>
      </div>
    </section>
  );
}
