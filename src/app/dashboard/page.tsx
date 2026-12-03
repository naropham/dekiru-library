"use client";

import Link from "next/link";
import { Flame, Zap, BookOpen, AlertTriangle, CheckCircle2, Star, Brain } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { DEKIRU_BOOKS } from "@/data/books";

export default function DashboardPage() {
  const { xp, streak, progress, srs, mistakes, resolveMistake, userName } = useApp();

  const srsCount = Object.keys(srs).length;
  const totalStars = Object.values(progress).reduce((sum, p) => sum + (p.stars ?? 0), 0);
  const completedLessons = Object.values(progress).filter((p) => p.stars > 0).length;

  return (
    <div className="space-y-8">
      <div className="card-3d flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-sky-600">
            Bảng điều khiển học tập
          </span>
          <h1 className="mt-1 text-2xl font-black text-slate-800 sm:text-3xl">
            Xin chào, {userName || "Bạn học Dekiru"}! 👋
          </h1>
          <p className="text-sm font-semibold text-slate-500">
            Theo dõi chuỗi ngày học, điểm XP, số thẻ SRS đã ôn và Sổ tay lỗi sai của bạn.
          </p>
        </div>

        <Link href="/books/so-cap" className="btn-3d-meadow text-sm">
          Tiếp tục học Quyển Sơ cấp →
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-3d flex items-center gap-4 border-orange-200 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Flame className="h-6 w-6 fill-orange-500" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-500">Chuỗi ngày học</p>
            <p className="text-2xl font-black text-slate-800">{streak} ngày</p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-4 border-amber-200 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Zap className="h-6 w-6 fill-amber-400" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-500">Tổng điểm XP</p>
            <p className="text-2xl font-black text-slate-800">{xp} XP</p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-4 border-emerald-200 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Star className="h-6 w-6 fill-emerald-500" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-500">Sao & Bài đã học</p>
            <p className="text-2xl font-black text-slate-800">
              {totalStars} ⭐ ({completedLessons} bài)
            </p>
          </div>
        </div>

        <div className="card-3d flex items-center gap-4 border-purple-200 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-500">Thẻ SRS đã ghi nhớ</p>
            <p className="text-2xl font-black text-slate-800">{srsCount} thẻ</p>
          </div>
        </div>
      </div>

      {/* Progress per Book */}
      <div className="card-3d space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-800">
          <BookOpen className="h-5 w-5 text-emerald-600" />
          Tiến độ theo 3 quyển Dekiru Nihongo
        </h2>

        <div className="space-y-4">
          {DEKIRU_BOOKS.map((book) => {
            const done = book.lessons.filter(
              (l) => progress[`${book.slug}-${l.lessonNumber}`]?.stars > 0
            ).length;
            const pct = Math.round((done / book.totalLessons) * 100);
            return (
              <div key={book.slug} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-black text-slate-700">
                  <Link href={`/books/${book.slug}`} className="hover:text-[#FF5A4E]">
                    Quyển {book.order}: {book.title} ({book.jlptRange})
                  </Link>
                  <span>
                    {done} / {book.totalLessons} bài ({pct}%)
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(pct, 4)}%`,
                      backgroundColor: book.accentColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mistake Notebook */}
      <div className="card-3d space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-800">
          <AlertTriangle className="h-5 w-5 text-rose-500" />
          Sổ Tay Lỗi Sai ({mistakes.length} câu cần ôn lại)
        </h2>

        {mistakes.length === 0 ? (
          <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            Tuyệt vời! Bạn chưa có lỗi sai nào cần xử lý. Hãy luyện tập và làm bài kiểm tra để
            thử sức nhé!
          </p>
        ) : (
          <div className="space-y-3">
            {mistakes.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-100 bg-rose-50/50 p-4"
              >
                <div className="space-y-1">
                  <p className="font-jp text-sm font-black text-slate-800">{m.prompt}</p>
                  <p className="text-xs font-bold text-rose-600">
                    Bạn đã chọn: <span className="font-jp">{m.userAnswer}</span>
                  </p>
                  <p className="text-xs font-bold text-emerald-700">
                    Đáp án đúng: <span className="font-jp">{m.correctAnswer}</span>
                  </p>
                  <p className="text-xs font-semibold text-slate-600">{m.explanation}</p>
                </div>
                <button
                  onClick={() => resolveMistake(m.id)}
                  className="btn-3d-meadow px-3.5 py-2 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Đã hiểu (+10 XP)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
