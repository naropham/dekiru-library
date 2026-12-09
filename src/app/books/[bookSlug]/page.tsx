"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, FileDown, Star, Check } from "lucide-react";
import { BookSlug, LessonData } from "@/types/dekiru";
import {
  getBookMetaBySlug,
  getCachedBookLessons,
  loadBookLessons,
} from "@/data/booksLoader";
import { useApp } from "@/context/AppContext";

const BOOK_ACCENT: Record<BookSlug, { color: string; jpLevel: string; jlpt: string }> = {
  "so-cap": { color: "#B83B3E", jpLevel: "初級", jlpt: "N5 → N4" },
  "so-trung-cap": { color: "#1F4B73", jpLevel: "初中級", jlpt: "N4 → N3" },
  "trung-cap": { color: "#2E5D4B", jpLevel: "中級", jlpt: "N3 → N2" },
};

export default function BookRoadmapPage() {
  const params = useParams<{ bookSlug: string }>();
  const book = getBookMetaBySlug(params.bookSlug);
  const { getLessonProgress } = useApp();

  const [lessons, setLessons] = useState<LessonData[]>(() =>
    book ? getCachedBookLessons(book.slug) ?? [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    () => Boolean(book) && !getCachedBookLessons(params.bookSlug)
  );

  useEffect(() => {
    if (!book) return;
    const cached = getCachedBookLessons(book.slug);
    if (cached) {
      setLessons(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    loadBookLessons(book.slug)
      .then((loaded) => {
        if (!cancelled) {
          setLessons(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book]);

  if (!book) {
    return (
      <div className="card-3d p-10 text-center">
        <p className="text-lg font-bold text-stone-800">Không tìm thấy quyển sách này.</p>
        <Link href="/books" className="btn-3d-torii mt-4">
          Quay lại danh sách 3 quyển
        </Link>
      </div>
    );
  }

  const accent = BOOK_ACCENT[book.slug];
  let completedLessons = 0;
  for (let n = 1; n <= book.totalLessons; n += 1) {
    if ((getLessonProgress(book.slug, n).stars ?? 0) > 0) completedLessons += 1;
  }

  return (
    <div className="space-y-6">
      {/* Editorial Textbook Chapter Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <Link
              href="/books"
              prefetch={false}
              className="inline-flex items-center gap-1 font-medium text-stone-500 transition-colors hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 3 Quyển Dekiru
            </Link>
            <span className="text-stone-300">/</span>
            <span className="font-jp font-semibold" style={{ color: accent.color }}>
              {accent.jpLevel} • {accent.jlpt}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              {book.title}
            </h1>
            <span className="font-jp text-sm font-medium text-stone-400">
              目次 ({book.totalLessons}課)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] px-3 py-1.5 text-xs text-stone-600">
            Hoàn thành:{" "}
            <strong className="font-semibold text-stone-900">
              {completedLessons}/{book.totalLessons} bài
            </strong>
          </div>
          <Link href="/pdf-exam" prefetch={false} className="btn-3d-white text-xs">
            <FileDown className="h-3.5 w-3.5" />
            Xuất đề PDF A4
          </Link>
        </div>
      </div>

      {/* Chapter Index Grid — Textbook Table of Contents Aesthetic */}
      {loading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="card-3d h-40 animate-pulse p-5">
              <div className="h-4 w-16 rounded bg-stone-200/80" />
              <div className="mt-3 h-5 w-3/4 rounded bg-stone-200/80" />
              <div className="mt-2 h-3.5 w-1/2 rounded bg-stone-200/60" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((lesson) => {
            const prog = getLessonProgress(book.slug, lesson.lessonNumber);
            const paddedNum = String(lesson.lessonNumber).padStart(2, "0");

            return (
              <Link
                key={lesson.lessonNumber}
                href={`/books/${book.slug}/lessons/${lesson.lessonNumber}`}
                prefetch={false}
                className={`group relative flex flex-col justify-between rounded-xl border bg-[#FFFEFB] p-5 transition-all duration-150 ${
                  lesson.isImported
                    ? "border-[#E5DFD3] hover:-translate-y-0.5 hover:border-stone-500"
                    : "border-dashed border-[#DDD6C8] bg-[#FAF7F0]/70 opacity-80"
                }`}
              >
                <div>
                  {/* Top Chapter Line */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-jp inline-flex items-center rounded px-2 py-0.5 text-xs font-bold tracking-wide"
                        style={{
                          backgroundColor: lesson.isImported ? `${accent.color}14` : "#EFEAE0",
                          color: lesson.isImported ? accent.color : "#78716C",
                        }}
                      >
                        第{lesson.lessonNumber}課
                      </span>
                      <span className="text-[11px] font-medium text-stone-400">
                        Bài {paddedNum}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5" title={`${prog.stars}/3 sao`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            prog.stars >= s
                              ? "fill-[#C6922E] text-[#C6922E]"
                              : "text-stone-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Titles */}
                  <h2 className="font-jp mt-3 text-base font-bold leading-snug text-stone-900 transition-colors group-hover:text-stone-950">
                    {lesson.titleJp}
                  </h2>
                  <p className="mt-0.5 text-sm font-semibold text-stone-700">{lesson.titleVi}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-500">
                    {lesson.canDo}
                  </p>
                </div>

                {/* Editorial Footer Stats */}
                <div className="mt-4 flex items-center justify-between border-t border-[#F0EBE1] pt-3 text-[11px]">
                  {lesson.isImported ? (
                    <span className="font-medium text-stone-500">
                      {lesson.vocab.length} từ · {lesson.kanji.length} Kanji ·{" "}
                      {lesson.grammar.length} NP
                    </span>
                  ) : (
                    <span className="text-stone-400">Chưa nạp dữ liệu</span>
                  )}

                  {prog.testScore !== undefined ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2F6B4F]">
                      <Check className="h-3 w-3" /> {prog.testScore}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-700 transition-colors group-hover:text-stone-950">
                      Học bài
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
