"use client";

import React from "react";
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
import { getBookBySlug } from "@/data/books";
import { useApp } from "@/context/AppContext";

export default function BookRoadmapPage() {
  const params = useParams<{ bookSlug: string }>();
  const book = getBookBySlug(params.bookSlug);
  const { getLessonProgress } = useApp();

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
    <div className="space-y-8">
      {/* Book Banner */}
      <div className="card-3d flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="space-y-1">
          <Link
            href="/books"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại 3 quyển Dekiru
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-black text-slate-800 sm:text-3xl">{book.title}</h1>
            <span
              className="rounded-full px-3 py-1 text-xs font-black text-white"
              style={{ backgroundColor: book.accentColor }}
            >
              {book.jlptRange} • {book.totalLessons} bài
            </span>
          </div>
          <p className="font-jp text-sm font-bold text-slate-400">{book.subtitle}</p>
        </div>

        <Link href="/pdf-exam" className="btn-3d-sun text-sm">
          <FileDown className="h-4 w-4" />
          Tạo đề PDF gộp nhiều bài
        </Link>
      </div>

      {/* Duolingo × Ghibli Winding Island Roadmap */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {book.lessons.map((lesson) => {
          const prog = getLessonProgress(book.slug, lesson.lessonNumber);
          return (
            <Link
              key={lesson.lessonNumber}
              href={`/books/${book.slug}/lessons/${lesson.lessonNumber}`}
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
    </div>
  );
}
