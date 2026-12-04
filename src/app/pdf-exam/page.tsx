import { PdfExamStudio } from "@/components/pdf/PdfExamStudio";

export default function PdfExamPage() {
  return (
    <div className="space-y-3.5">
      <div className="card-3d flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-black text-zinc-900 sm:text-base">
            Xuất Đề Kiểm Tra PDF Tự Luận
          </h1>
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-700">
            N5 → N2 • Khổ A4
          </span>
        </div>
        <span className="text-xs font-semibold text-zinc-500">
          Gộp bài • Trộn mã đề • Có ô ly viết & đáp án
        </span>
      </div>

      <PdfExamStudio defaultBookSlug="so-cap" defaultLessonNumbers={[1, 2, 3]} />
    </div>
  );
}
