# Dekiru 3D — Web Luyện Tập Tiếng Nhật N5 → N2 (Ghibli × Duolingo 3D)

Nền tảng học & luyện tập tiếng Nhật 3D hiện đại xây dựng bằng **Next.js 15 + TypeScript + Three.js (React Three Fiber) + Tailwind CSS + Prisma + Auth.js v5 + `@react-pdf/renderer`**.

## Tính năng đã tích hợp
- **Thế giới Đảo Nhật Bản 3D (Ghibli × Duolingo 3D)**: Cổng Torii, cây hoa anh đào, cánh hoa rơi, mây trôi và linh vật Daruma 3D xoay tương tác 60fps.
- **Học Bảng Chữ Cái (Hiragana & Katakana)**: Phát âm chuẩn Nhật, mẹo nhớ hình ảnh, bảng tập viết Canvas và Mini-game phản xạ.
- **Lộ trình 3 Quyển Dekiru Nihongo (N5 → N2)**:
  1. **Quyển 1 — Dekiru Sơ cấp** *(15 bài — N5 → N4)*
  2. **Quyển 2 — Dekiru Sơ trung cấp** *(20 bài — N4 → N3)*
  3. **Quyển 3 — Dekiru Trung cấp** *(15 bài — N3 → N2)*
- **5 Trụ cột trong mỗi bài học**: Từ vựng (đọc phát âm + Nghe thụ động + Flashcard 3D SRS) → Kanji (Hán Việt, On/Kun, bộ thủ, tập viết Canvas) → Ngữ pháp → Luyện tập (lưu Sổ lỗi sai) → Kiểm tra (Trắc nghiệm Online hoặc **Xuất Đề PDF Full Tự luận theo độ khó Dễ / Trung bình / Khó**).
- **Phòng tập Chia thể Động từ** (`ます`, `て`, `た`, `ない`, Khả năng) & **Dashboard Tiến độ**.
- **Sẵn sàng Tài khoản Cloud & Deploy Online (Vercel + Supabase/Neon PostgreSQL)**, đồng thời hỗ trợ **Chế độ Khách** lưu tự động ngay trên máy để dùng thử lập tức.

## Hướng dẫn chạy trên máy tính (Windows)
1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Chạy web ở chế độ phát triển:
   ```bash
   npm run dev
   ```
   Mở trình duyệt tại `http://localhost:3000`.
3. *(Tùy chọn — khi muốn bật Đăng nhập & Deploy Cloud)*:
   - Sao chép `.env.example` thành `.env`, điền `DATABASE_URL` (PostgreSQL từ Supabase hoặc Neon Free Tier) và `AUTH_SECRET`.
   - Chạy `npm run db:generate` và `npm run db:push`.
   - Đẩy lên GitHub và bấm **Import** trên [Vercel](https://vercel.com) để Deploy online miễn phí.

## Nạp 3 tài liệu quyển Sơ cấp (15 bài)
Chép 3 file (*Giáo trình, Từ vựng tổng hợp, Tài liệu Kanji theo bài*) vào thư mục `data_sources/01-so-cap/`.
