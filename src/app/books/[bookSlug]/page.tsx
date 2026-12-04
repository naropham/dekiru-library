"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Star,
  BookOpen,
  FileDown,
  Sparkles,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { LessonData } from "@/types/dekiru";
import {
  getBookMetaBySlug,
  getCachedBookLessons,
  loadBookLessons,
} from "@/data/booksLoader";
import { useApp } from "@/context/AppContext";

export default function BookRoadmapPage() {
  const params = useParams<{ bookSlug: string }>();
  const book = getBookMetaBySlug(params.bookSlug);
  const { getLessonProgress } = useApp();

  const [lessons, setLessons] = useState<LessonData[]>(
    () => (book ? getCachedBookLessons(book.slug) ?? [] : [])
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
        <p className="text-xl font-black text-slate-800">Không tìm thấy quyển sách này.</p>
        <Link href="/books" className="btn-3d-sky mt-4">
          Quay lại danh sách 3 quyển
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Slim Compact Book Bar */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/books"
            prefetch={false}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/80 px-2 py-1 text-[11px] font-bold text-zinc-600 hover:border-sky-300 hover:text-sky-700"
          >
            <ArrowLeft className="h-3 w-3" /> 3 quyển
          </Link>
          <h1 className="text-sm font-black text-zinc-900 sm:text-base">{book.title}</h1>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-black text-white"
            style={{ backgroundColor: book.accentColor }}
          >
            {book.totalLessons} bài học
          </span>
        </div>

        <Link href="/pdf-exam" prefetch={false} className="btn-3d-sun px-3 py-1.5 text-xs">
          <FileDown className="h-3.5 w-3.5" />
          Tạo đề PDF
        </Link>
      </div>

      {/* Duolingo × Ghibli Winding Island Roadmap */}
      {loading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card-3d h-44 animate-pulse p-5">
              <div className="h-10 w-10 rounded-2xl bg-slate-200/80" />
              <div className="mt-4 h-4 w-3/4 rounded bg-slate-200/80" />
              <div className="mt-2 h-3 w-1/2 rounded bg-slate-200/60" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lessons.map((lesson) => {
            const prog = getLessonProgress(book.slug, lesson.lessonNumber);
            return (
              <Link
                key={lesson.lessonNumber}
                href={`/books/${book.slug}/lessons/${lesson.lessonNumber}`}
                prefetch={false}
                className={`card-3d group relative flex flex-col justify-between p-5 transition-all hover:-translate-y-1 ${
                  lesson.isImported
                    ? "border-emerald-200/90 hover:border-emerald-400"
                    : "border-dashed border-slate-200 bg-white/75"
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl text-base font-black text-white shadow-sm ${
                        lesson.isImported ? "bg-[#58CC02]" : "bg-slate-400"
                      }`}
                    >
                      {lesson.lessonNumber}
                    </span>

                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            prog.stars >= s
                              ? "fill-[#FFC800] text-[#FFC800]"
                              : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <h2 className="font-jp text-lg font-black text-slate-800 group-hover:text-[#FF5A4E]">
                    Bài {lesson.lessonNumber}: {lesson.titleJp}
                  </h2>
                  <p className="text-sm font-extrabold text-emerald-700">{lesson.titleVi}</p>
                  <p className="mt-1.5 text-xs font-semibold text-slate-500">{lesson.canDo}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-extrabold">
                  {lesson.isImported ? (
                    <span className="inline-flex flex-wrap items-center gap-1 text-emerald-600">
                      <Sparkles className="h-3.5 w-3.5" />
                      {lesson.vocab.length} từ • {lesson.kanji.length} Kanji •{" "}
                      {lesson.grammar.length} NP
                      {book.slug === "so-trung-cap" && (
                        <span className="ml-1 rounded-md bg-pink-100 px-1.5 py-0.5 text-[10px] font-bold text-pink-700">
                          🎧 Hội thoại
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" /> Chờ nạp sách đầu vào
                    </span>
                  )}

                  {prog.testScore !== undefined ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                      <CheckCircle2 className="h-3 w-3" /> {prog.testScore}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sky-600">
                      <BookOpen className="h-3.5 w-3.5" /> Học ngay →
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
