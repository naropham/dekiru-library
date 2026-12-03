import { PdfExamStudio } from "@/components/pdf/PdfExamStudio";

export default function PdfExamPage() {
  return (
    <div className="space-y-6">
      <div className="card-3d p-6 print:hidden">
        <span className="text-xs font-black uppercase tracking-wider text-rose-500">
          Trình tạo đề thi tự luận thông minh
        </span>
        <h1 className="mt-1 text-2xl font-black text-slate-800 sm:text-3xl">
          Xuất Đề Kiểm Tra PDF Full Tự Luận (N5 → N2)
        </h1>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          Chọn 1 hoặc gộp nhiều bài học trong bộ Dekiru, tùy chỉnh mức độ{" "}
          <strong>Dễ / Trung bình / Khó</strong>, trộn mã đề ngẫu nhiên và xuất bản PDF chuẩn
          khổ A4 có ô ly tập viết chữ Nhật + đáp án chi tiết.
        </p>
      </div>

      <PdfExamStudio defaultBookSlug="so-cap" defaultLessonNumbers={[1, 2, 3]} />
    </div>
  );
}
