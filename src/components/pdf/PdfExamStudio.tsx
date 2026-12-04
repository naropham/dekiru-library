"use client";

import React, { useMemo, useState } from "react";
import {
  FileDown,
  Printer,
  Shuffle,
  CheckCircle2,
  BookOpen,
} from "lucide-react";
import { DEKIRU_BOOKS } from "@/data/books";
import { BookSlug, DifficultyLevel } from "@/types/dekiru";
import { buildEssayExam } from "@/lib/pdfExamBuilder";
import { SeraSpinner } from "@/components/ui/SeraSpinner";

interface PdfExamStudioProps {
  defaultBookSlug?: BookSlug;
  defaultLessonNumbers?: number[];
  compact?: boolean;
  showPageHeader?: boolean;
}

export function PdfExamStudio({
  defaultBookSlug = "so-cap",
  defaultLessonNumbers = [1],
  compact = false,
  showPageHeader = false,
}: PdfExamStudioProps) {
  const [bookSlug, setBookSlug] = useState<BookSlug>(defaultBookSlug);
  const [selectedLessons, setSelectedLessons] = useState<number[]>(defaultLessonNumbers);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("medium");
  const [includeVocab, setIncludeVocab] = useState(true);
  const [includeKanji, setIncludeKanji] = useState(true);
  const [includeGrammar, setIncludeGrammar] = useState(true);
  const [includeWriting, setIncludeWriting] = useState(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(101);
  const [exporting, setExporting] = useState(false);

  const book = DEKIRU_BOOKS.find((b) => b.slug === bookSlug) ?? DEKIRU_BOOKS[0];

  const chosenLessonData = useMemo(() => {
    const matched = book.lessons.filter((l) => selectedLessons.includes(l.lessonNumber));
    return matched.length ? matched : book.lessons.slice(0, 1);
  }, [book, selectedLessons]);

  const exam = useMemo(
    () =>
      buildEssayExam({
        bookTitle: book.title,
        lessons: chosenLessonData,
        difficulty,
        includeVocab,
        includeKanji,
        includeGrammar,
        includeWriting,
        includeAnswerKey,
        shuffleSeed,
      }),
    [
      book,
      chosenLessonData,
      difficulty,
      includeVocab,
      includeKanji,
      includeGrammar,
      includeWriting,
      includeAnswerKey,
      shuffleSeed,
    ]
  );

  const toggleLesson = (num: number) => {
    setSelectedLessons((prev) =>
      prev.includes(num)
        ? prev.length > 1
          ? prev.filter((n) => n !== num)
          : prev
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleDownloadReactPdf = async () => {
    setExporting(true);
    try {
      const [{ pdf }, { PdfExamDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/pdf/PdfExamDocument"),
      ]);
      const blob = await pdf(
        <PdfExamDocument exam={exam} includeAnswerKey={includeAnswerKey} />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `De_Tu_Luan_${exam.examCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF download fallback to print:", err);
      window.print();
    } finally {
      setExporting(false);
    }
  };

  const handlePrintA4 = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {showPageHeader && (
        <div className="card-3d flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm font-black text-zinc-900 sm:text-base">
              Xuất Đề Kiểm Tra PDF Tự Luận
            </h1>
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-700">
              Khổ A4
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 37)}
            className="btn-3d-sun px-3.5 py-1.5 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Trộn mã đề mới ({exam.examCode})
          </button>
        </div>
      )}

      {/* Config Panel */}
      <div className="card-3d p-6 print:hidden">
        {/* Book & Lesson Selector (hidden in compact lesson mode) */}
        {!compact && (
          <div className="mb-5 space-y-4">
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                <span className="sera-aurora-text font-mono">01</span>
                <span className="sera-aurora-text">Chọn quyển sách Dekiru</span>
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {DEKIRU_BOOKS.map((b) => (
                  <button
                    key={b.slug}
                    type="button"
                    onClick={() => {
                      setBookSlug(b.slug);
                      setSelectedLessons([1]);
                    }}
                    className={`flex items-center gap-2 rounded-2xl border-2 p-3 text-left transition-all ${
                      bookSlug === b.slug
                        ? "border-sky-400 bg-sky-50 text-sky-900 shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-sky-500" />
                    <div>
                      <p className="text-sm font-black">{b.title}</p>
                      <p className="text-xs font-semibold text-slate-500">
                        Quyển {b.order} • {b.totalLessons} bài
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                <span className="sera-aurora-text font-mono">02</span>
                <span className="sera-aurora-text">Chọn phạm vi bài học</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {book.lessons.map((l) => {
                  const selected = selectedLessons.includes(l.lessonNumber);
                  return (
                    <button
                      key={l.lessonNumber}
                      type="button"
                      onClick={() => toggleLesson(l.lessonNumber)}
                      className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                        selected
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                          : l.isImported
                          ? "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                          : "border-dashed border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      Bài {l.lessonNumber} {!l.isImported && "• Chờ nạp"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Difficulty Selector */}
        <div className="mb-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
              <span className="sera-aurora-text font-mono">{compact ? "01" : "03"}</span>
              <span className="sera-aurora-text">Chọn độ khó đề tự luận</span>
            </label>
            {!showPageHeader && (
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 37)}
                className="btn-3d-sun px-3 py-1.5 text-xs"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Trộn mã đề mới ({exam.examCode})
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                {
                  id: "easy",
                  title: "Dễ (Cơ bản)",
                  desc: "30 phút • Có gợi ý cấu trúc, tập đọc & đặt câu ngắn",
                  active: "border-emerald-500 bg-emerald-50 text-emerald-900",
                },
                {
                  id: "medium",
                  title: "Trung bình (Chuẩn)",
                  desc: "45 phút • Ẩn Furigana, viết Kanji ô ly, hoàn thành hội thoại",
                  active: "border-sky-500 bg-sky-50 text-sky-900",
                },
                {
                  id: "hard",
                  title: "Khó (Nâng cao)",
                  desc: "60 phút • Không Furigana, dịch Việt → Nhật & viết Sakubun",
                  active: "border-rose-500 bg-rose-50 text-rose-900",
                },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  difficulty === d.id
                    ? d.active
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <p className="font-black">{d.title}</p>
                <p className="mt-1 text-xs font-semibold opacity-80">{d.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Section Toggles */}
        <div className="mb-6 flex flex-wrap gap-2.5">
          {[
            { label: "Từ vựng", checked: includeVocab, set: setIncludeVocab },
            { label: "Kanji ô ly", checked: includeKanji, set: setIncludeKanji },
            { label: "Ngữ pháp & Dịch", checked: includeGrammar, set: setIncludeGrammar },
            { label: "Viết đoạn (Sakubun)", checked: includeWriting, set: setIncludeWriting },
            { label: "Kèm trang Đáp án", checked: includeAnswerKey, set: setIncludeAnswerKey },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => opt.set(!opt.checked)}
              className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all ${
                opt.checked
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {opt.label}
            </button>
          ))}
        </div>

        {/* Export Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadReactPdf}
            className="btn-3d-torii text-sm"
          >
            {exporting ? (
              <>
                <SeraSpinner className="w-4 text-orange-400" />
                Đang tạo file PDF...
              </>
            ) : (
              <>
                <FileDown className="h-4 w-4" />
                Tải ngay File PDF Tự luận
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handlePrintA4}
            className="btn-3d-sky text-sm"
          >
            <Printer className="h-4 w-4" />
            In / Lưu PDF chuẩn A4 sắc nét
          </button>
        </div>
      </div>

      {/* Live A4 Printable Preview */}
      <div className="mx-auto max-w-4xl rounded-3xl border-2 border-slate-300 bg-white p-8 shadow-xl print:border-0 print:p-0 print:shadow-none">
        {/* Sheet Header */}
        <div className="mb-6 rounded-2xl border-2 border-slate-800 p-5">
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-rose-600">
              Dekiru 3D • Đề Kiểm Tra Tự Luận Chuẩn In A4
            </p>
            <h3 className="mt-1 text-2xl font-black text-slate-900">
              ĐỀ KIỂM TRA TIẾNG NHẬT TỰ LUẬN
            </h3>
            <p className="mt-1 text-sm font-bold text-slate-600">
              {exam.bookTitle} — Phạm vi: {exam.lessonSummary}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-xs font-bold text-slate-700 sm:grid-cols-4">
            <span>Mã đề: {exam.examCode}</span>
            <span>Độ khó: {exam.difficulty.toUpperCase()}</span>
            <span>Thời gian: {exam.durationMinutes} phút</span>
            <span>Tổng điểm: {exam.totalPoints}</span>
          </div>

          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>Họ và tên: ....................................................</span>
            <span>Ngày: ...../...../2026</span>
            <span>Điểm số: ......../{exam.totalPoints}</span>
          </div>
        </div>

        {/* Exam Sections */}
        <div className="space-y-6">
          {exam.sections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-4">
              <div className="rounded-xl border-l-4 border-[#FF5A4E] bg-slate-50 px-4 py-2">
                <h4 className="sera-aurora-text font-jp text-base font-black print:bg-none print:text-slate-900">
                  {section.title}
                </h4>
                <p className="text-xs font-semibold text-slate-500">{section.subtitle}</p>
              </div>

              {section.items.map((item, qIdx) => (
                <div key={item.id} className="space-y-2 pl-1">
                  <p className="font-jp whitespace-pre-line text-sm font-bold text-slate-800">
                    Câu {qIdx + 1} ({item.points} điểm): {item.question}
                  </p>
                  {item.hint && (
                    <p className="text-xs font-semibold text-sky-700">💡 Gợi ý: {item.hint}</p>
                  )}

                  {item.gridBoxes ? (
                    <div className="flex flex-wrap gap-y-2 pt-2">
                      {Array.from({ length: item.gridBoxes }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-9 w-9 border border-slate-400 bg-[linear-gradient(to_right,transparent_49%,#e2e8f0_50%,transparent_51%),linear-gradient(to_bottom,transparent_49%,#e2e8f0_50%,transparent_51%)]"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-5 pt-3">
                      <div className="border-b border-dashed border-slate-400" />
                      <div className="border-b border-dashed border-slate-400" />
                      <div className="border-b border-dashed border-slate-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Answer Key Preview */}
        {includeAnswerKey && (
          <div className="mt-10 border-t-2 border-dashed border-slate-300 pt-6">
            <h4 className="mb-3 text-base font-black text-emerald-700">
              ĐÁP ÁN & HƯỚNG DẪN CHẤM — MÃ ĐỀ {exam.examCode}
            </h4>
            <div className="space-y-3 text-sm">
              {exam.sections.map((section, sIdx) => (
                <div key={sIdx} className="rounded-2xl bg-emerald-50/70 p-4">
                  <p className="font-black text-emerald-900">{section.title}</p>
                  {section.items.map((item, qIdx) => (
                    <p
                      key={item.id}
                      className="font-jp mt-1.5 whitespace-pre-line text-xs font-semibold text-slate-700"
                    >
                      • Câu {qIdx + 1}: {item.answer}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
