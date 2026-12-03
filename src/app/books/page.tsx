"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Layers } from "lucide-react";
import { DEKIRU_BOOKS } from "@/data/books";
import { useApp } from "@/context/AppContext";

export default function BooksPage() {
  const { progress } = useApp();

  return (
    <div className="space-y-8">
      <div className="card-3d p-6 sm:p-8">
        <span className="text-xs font-black uppercase tracking-wider text-emerald-600">
          Lộ trình chuẩn từ N5 lên N2
        </span>
        <h1 className="mt-1 text-3xl font-black text-slate-800">
          3 Quyển Sách Dekiru Nihongo
        </h1>
        <p className="mt-2 max-w-3xl text-sm font-semibold text-slate-600">
          Mỗi quyển sách được chia rõ từng bài học. Khi chọn vào từng bài, bạn sẽ học trọn
          vẹn 5 phần: <strong>Từ vựng (có phát âm + Flashcard 3D SRS)</strong>,{" "}
          <strong>Kanji ánh xạ theo bài</strong>, <strong>Ngữ pháp</strong>,{" "}
          <strong>Luyện tập</strong> và <strong>Kiểm tra Trắc nghiệm / Xuất PDF tự luận</strong>.
        </p>
      </div>

      <div className="space-y-6">
        {DEKIRU_BOOKS.map((book) => {
          const importedCount = book.lessons.filter((l) => l.isImported).length;
          const doneCount = book.lessons.filter(
            (l) => progress[`${book.slug}-${l.lessonNumber}`]?.stars > 0
          ).length;

          return (
            <div
              key={book.slug}
              className="card-3d grid items-center gap-6 p-6 md:grid-cols-12"
            >
              <div className="flex items-center gap-4 md:col-span-8">
                <div
                  className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-3xl text-white shadow-lg"
                  style={{ backgroundColor: book.accentColor }}
                >
                  <BookOpen className="h-7 w-7" />
                  <span className="mt-0.5 text-xs font-black">{book.jlptRange}</span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-black text-slate-600">
                      Quyển {book.order}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-extrabold text-emerald-700">
                      <Layers className="h-3.5 w-3.5" /> {book.totalLessons} bài học
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-0.5 text-xs font-extrabold text-sky-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đã nạp {importedCount}/{book.totalLessons} bài
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-2xl font-black text-slate-800">{book.title}</h2>
                  <p className="font-jp text-sm font-bold text-slate-400">{book.subtitle}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    {book.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-stretch gap-3 md:col-span-4 md:items-end">
                <div className="w-full space-y-1">
                  <div className="flex justify-between text-xs font-extrabold text-slate-500">
                    <span>Tiến độ hoàn thành</span>
                    <span>
                      {doneCount}/{book.totalLessons} bài
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(Math.round((doneCount / book.totalLessons) * 100), 5)}%`,
                        backgroundColor: book.accentColor,
                      }}
                    />
                  </div>
                </div>
                <Link
                  href={`/books/${book.slug}`}
                  className="btn-3d-meadow w-full text-sm md:w-auto"
                >
                  Vào học {book.totalLessons} bài
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
