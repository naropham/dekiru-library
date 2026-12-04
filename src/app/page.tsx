"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileDown,
  Languages,
  Dumbbell,
  Star,
  Sparkles,
} from "lucide-react";
import { DEKIRU_BOOKS_META } from "@/data/booksMeta";
import { useApp } from "@/context/AppContext";
import { SeraButton } from "@/components/ui/SeraButton";

const BOOK_STYLES = {
  "so-cap": {
    emoji: "🌱",
    spine: "border-l-emerald-400",
    iconBg: "bg-emerald-50 border-emerald-200/70",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    bar: "bg-emerald-500",
    track: "bg-emerald-100/80",
    shortTitle: "Sơ cấp",
  },
  "so-trung-cap": {
    emoji: "🌸",
    spine: "border-l-pink-400",
    iconBg: "bg-pink-50 border-pink-200/70",
    badge: "bg-pink-50 text-pink-700 border-pink-200/70",
    bar: "bg-pink-400",
    track: "bg-pink-100/80",
    shortTitle: "Sơ trung cấp",
  },
  "trung-cap": {
    emoji: "🗻",
    spine: "border-l-sky-400",
    iconBg: "bg-sky-50 border-sky-200/70",
    badge: "bg-sky-50 text-sky-700 border-sky-200/70",
    bar: "bg-sky-500",
    track: "bg-sky-100/80",
    shortTitle: "Trung cấp",
  },
} as const;

export default function HomePage() {
  const { progress } = useApp();

  return (
    <div className="mx-auto flex min-h-[76vh] max-w-4xl flex-col items-center justify-center gap-7 py-4">
      {/* Compact Cute Frosted Title Pill */}
      <div className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm backdrop-blur-md">
        <Sparkles className="h-3.5 w-3.5 text-rose-500" />
        <span>Dekiru Nihongo • Chọn quyển sách để bắt đầu</span>
      </div>

      {/* 3 Kawaii Standing Book Cover Cards */}
      <section className="grid w-full max-w-3xl gap-5 sm:grid-cols-3">
        {DEKIRU_BOOKS_META.map((book, idx) => {
          const st = BOOK_STYLES[book.slug];
          let doneCount = 0;
          for (let n = 1; n <= book.totalLessons; n += 1) {
            if ((progress[`${book.slug}-${n}`]?.stars ?? 0) > 0) doneCount += 1;
          }
          const importedCount = book.importedCount;
          const pct = Math.round((doneCount / book.totalLessons) * 100);

          return (
            <Link key={book.slug} href={`/books/${book.slug}`} className="group block">
              <div
                className={`relative flex h-full flex-col items-center justify-between rounded-3xl border border-white/90 border-l-[6px] ${st.spine} bg-white/80 px-5 py-6 text-center shadow-[0_12px_30px_-12px_rgba(15,23,42,0.16)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:bg-white/95 hover:shadow-[0_18px_38px_-12px_rgba(15,23,42,0.22)]`}
              >
                {/* Subtle vertical book crease line */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-3 left-2.5 w-px bg-zinc-200/70"
                />

                <div className="flex flex-col items-center">
                  {/* Cute Pastel Icon Emblem */}
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${st.iconBg} text-2xl shadow-sm transition-transform duration-200 group-hover:scale-105`}
                  >
                    {st.emoji}
                  </div>

                  {/* Level Badge */}
                  <span
                    className={`mt-3.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.badge}`}
                  >
                    {book.jlptRange} • {book.totalLessons} bài
                  </span>

                  {/* Book Title */}
                  <h2 className="mt-2.5 text-lg font-bold tracking-tight text-zinc-900">
                    {st.shortTitle}
                  </h2>
                  <p className="font-jp text-xs text-zinc-400">{book.subtitle}</p>
                </div>

                {/* Progress + Action Pill */}
                <div className="mt-5 w-full space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
                      <span>
                        {importedCount}/{book.totalLessons} bài
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className={`h-1.5 w-full overflow-hidden rounded-full ${st.track}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${st.bar}`}
                        style={{ width: `${Math.max(pct, 8)}%` }}
                      />
                    </div>
                  </div>

                  <SeraButton
                    variant={idx === 0 ? "primary" : "outline"}
                    size="sm"
                    className="w-full rounded-full"
                  >
                    {idx === 0 ? (
                      <>
                        Mở sách học
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      "Xem lộ trình"
                    )}
                  </SeraButton>
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Cute Translucent Glass Pills Row */}
      <section className="flex flex-wrap items-center justify-center gap-2.5">
        {[
          {
            href: "/alphabet",
            label: "Bảng chữ cái",
            icon: Languages,
            accent: "text-rose-500",
          },
          {
            href: "/conjugation",
            label: "Chia thể động từ",
            icon: Dumbbell,
            accent: "text-violet-500",
          },
          {
            href: "/pdf-exam",
            label: "Xuất đề PDF tự luận",
            icon: FileDown,
            accent: "text-sky-600",
          },
          {
            href: "/dashboard",
            label: "Tiến độ & Lỗi sai",
            icon: Star,
            accent: "text-amber-500",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 py-2 text-xs font-semibold text-zinc-800 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_16px_rgba(56,189,248,0.3)]"
            >
              <Icon className={`h-3.5 w-3.5 ${item.accent}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
