import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { getBookMetaBySlug, loadLessonBySlug } from "@/data/booksLoader";
import { LessonWorkspaceClient } from "@/components/study/lesson/LessonWorkspaceClient";

interface LessonPageProps {
  params: Promise<{
    bookSlug: string;
    lessonNumber: string;
  }>;
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { bookSlug, lessonNumber } = await params;
  const lessonNum = Number(lessonNumber);
  const book = getBookMetaBySlug(bookSlug);
  const lesson = book ? await loadLessonBySlug(book.slug, lessonNum) : undefined;

  if (!book || !lesson) {
    return {
      title: "Không tìm thấy bài học — Dekiru 3D",
    };
  }

  return {
    title: `Bài ${lesson.lessonNumber}: ${lesson.titleVi} — ${book.title}`,
    description: lesson.canDo || `${lesson.titleJp} — ${lesson.titleVi} (${book.title})`,
  };
}

export default async function LessonStudioPage({ params }: LessonPageProps) {
  const { bookSlug, lessonNumber } = await params;
  const lessonNum = Number(lessonNumber);
  const book = getBookMetaBySlug(bookSlug);
  const lesson = book ? await loadLessonBySlug(book.slug, lessonNum) : undefined;

  if (!book || !lesson) {
    return (
      <div className="card-3d p-10 text-center">
        <p className="text-lg font-bold text-stone-900">Không tìm thấy bài học.</p>
        <p className="mt-1 text-xs text-stone-500">
          Vui lòng quay lại danh sách 3 quyển giáo trình Dekiru Nihongo để chọn bài học hợp lệ.
        </p>
        <div className="mt-5">
          <Link href="/books" className="btn-3d-torii text-xs">
            Quay lại 3 quyển sách
          </Link>
        </div>
      </div>
    );
  }

  if (!lesson.isImported) {
    const bookAccent =
      book.slug === "so-cap"
        ? "#B83B3E"
        : book.slug === "so-trung-cap"
          ? "#1F4B73"
          : "#2E5D4B";

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD3] pb-3.5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <Link
                href={`/books/${book.slug}`}
                title={`Quay lại ${book.title}`}
                className="inline-flex items-center gap-1 font-medium text-stone-500 transition-colors hover:text-stone-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {book.title.replace("Dekiru Nihongo ", "")}
              </Link>
              <span className="text-stone-300">/</span>
              <span className="font-jp font-semibold" style={{ color: bookAccent }}>
                第{lesson.lessonNumber}課
              </span>
            </div>
            <h1 className="font-jp text-lg font-bold tracking-tight text-stone-900 sm:text-xl">
              {lesson.titleJp}{" "}
              <span className="font-sans font-medium text-stone-500">— {lesson.titleVi}</span>
            </h1>
          </div>
        </div>

        <div className="card-3d p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] text-stone-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            Bài {lesson.lessonNumber} chưa được nạp dữ liệu
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-stone-600">
            Đặt tài liệu quyển <strong>{book.title}</strong> vào thư mục{" "}
            <code className="rounded bg-[#F3EEE4] px-1.5 py-0.5 text-xs text-stone-800">
              data_sources/
            </code>{" "}
            để hệ thống ánh xạ Từ vựng, Kanji, Ngữ pháp và Luyện tập cho Bài {lesson.lessonNumber}.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/books/so-cap/lessons/1" className="btn-3d-torii text-xs">
              Mở Bài 1 Sơ cấp
            </Link>
            <Link href={`/books/${book.slug}`} className="btn-3d-white text-xs">
              Quay lại mục lục
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <LessonWorkspaceClient book={book} lesson={lesson} />;
}
