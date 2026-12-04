# Dekiru 3D (`dekiru-library`) — Nền Tảng Học & Luyện Tập Tiếng Nhật N5 → N2

Ứng dụng web học và luyện tập tiếng Nhật toàn diện theo bộ giáo trình **Dekiru Nihongo** (từ **N5 lên N2**), xây dựng bằng **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Three.js**, **Prisma**, **Auth.js v5** và **`@react-pdf/renderer`**.

---

## Lộ trình 3 Quyển Dekiru Nihongo

| Quyển | Trình độ | Trạng thái | Mục tiêu đạt được sau khi hoàn thành |
| :--- | :---: | :---: | :--- |
| **Quyển 1: Dekiru Nihongo Sơ cấp** (`so-cap`) | `N5 → N4` | ✅ **15 / 15 bài** : giao tiếp tự tin các chủ đề hằng ngày (giới thiệu bản thân, mua sắm, đi lại, sở thích, lịch trình, kể trải nghiệm cơ bản). |
| **Quyển 2: Dekiru Nihongo Sơ trung cấp** (`so-trung-cap`) | `N4 → N3` | ✅ **15 / 15 bài** : xử lý tốt tình huống thực tế (xin việc làm thêm, kính ngữ cơ bản, chỉ đường, mô tả sự cố, sức khỏe, thuyết trình ngắn). Đầy đủ ~710 từ vựng, **180 chữ Kanji chuẩn 15 bài**, ngữ pháp & ma trận nghe hội thoại. |
| **Quyển 3: Dekiru Nihongo Trung cấp** (`trung-cap`) | `N3 → N2` | 🔜 **15 bài (sẵn sàng nạp)** : thảo luận các chủ đề xã hội, văn hóa, công việc; đọc hiểu văn bản dài và diễn đạt sắc thái tự nhiên. |

---

## Tính năng nổi bật

### 1. Giao diện & Trải nghiệm học tập
- **Trang chủ tương tác sống động**: Hình nền cố định phong cảnh **Cây hoa anh đào – Hồ nước – Núi Phú Sĩ** sắc nét HiDPI; di/click mặt hồ tạo gợn sóng nước lan tỏa, bấm tán/cành hoa rụng cánh anh đào 3D tự nhiên; tự động chuyển đổi bầu không khí theo 4 khung giờ (**Sáng / Trưa / Chiều / Tối**).
- **Không gian học tập tập trung (Các trang phụ)**: Nền giấy **Washi màu be nhám** kèm hai dải thư pháp dọc đối xứng hai bên lề, thanh menu **Aurora**, thanh chuyển mục **Sera UI DocTabs** gọn nhẹ và bố cục mở rộng tối đa diện tích hiển thị.

### 2. Bảng chữ cái Hiragana & Katakana (`/alphabet`)
- Bảng chữ đầy đủ (có bật/tắt âm đục, âm ghép), phát âm chuẩn tiếng Nhật, mẹo nhớ nhanh, khung tập viết Canvas trong cửa sổ gọn và chế độ **Phản xạ nhanh**.

### 3. Hệ thống học 5–6 trụ cột trong mỗi bài học (`/books/[bookSlug]/lessons/[lessonNumber]`)
1. **Từ vựng**:
   - Lọc theo chủ đề, tìm kiếm nhanh theo Kanji/Kana/nghĩa, phát âm chuẩn Nhật (chỉnh tốc độ `0.75x / 1x / 1.2x`), nghe thụ động cả bài.
   - **Flashcard 3D + thuật toán lặp lại ngắt quãng (SRS)**.
2. **Kanji chuyên sâu**:
   - **Chi tiết & Tập viết**: Âm Hán Việt, âm On/Kun, số nét, câu chuyện ghi nhớ, từ ghép phát âm, **Video hoạt ảnh hướng dẫn thứ tự & chiều viết từng nét (KanjiVG)** ngay trên khung luyện viết Canvas, cùng **thẻ ảnh minh họa mở rộng từ sách *Kanji Look and Learn*** (hỗ trợ xuất lưu cố định thành ảnh tĩnh).
   - **Flashcard Kanji 3D** & **Kiểm tra trắc nghiệm toàn bộ Kanji của bài** (4 chế độ + ôn riêng chữ sai).
   - **Kiểm tra viết tự luận Kanji (20 từ)**: Tạo ma trận toàn bộ từ vựng Kanji có nghĩa của bài, cho phép xáo trộn 20 từ ngẫu nhiên hoặc tự chọn trong ma trận; viết trực tiếp trên ô ly, tự động **nhận diện & chấm độ chính xác từng nét** (hình dáng bộ thủ, số nét, thứ tự & chiều nét), báo cáo điểm cần cải thiện, đối chiếu nét viết ↔ chữ mẫu và **lưu danh sách Từ khó cần học lại**.
3. **Ngữ pháp**:
   - Tổng hợp cấu trúc, giải thích, lưu ý và ví dụ giao tiếp có phát âm.
   - **Kiểm tra độ hiểu bài**: Gồm **Trắc nghiệm (12–16 câu/bài)** và **Đánh máy trả lời tự luận (8–12 câu/bài)** tự động chấm cả Kanji & Hiragana kèm gợi ý cấu trúc.
4. **Nghe hội thoại (Quyển Sơ trung cấp)**:
   - Trình phát âm thanh trích xuất trực tiếp từ slide bài học (`0.75x / 1x / 1.25x`, lặp track) hoặc giọng đọc dự phòng.
   - **Ma trận câu hỏi nghe hiểu tích hợp sẵn cho cả 15 bài**: Tự động chọn ngẫu nhiên **5–10 câu** mỗi lượt (Trắc nghiệm nghe hiểu + Điền từ còn thiếu trong câu) với nút xáo trộn bộ câu mới và làm lại câu sai.
5. **Luyện tập tổng hợp** & **Kiểm tra / Xuất Đề PDF Tự luận**:
   - Làm bài kiểm tra trắc nghiệm trực tuyến (tự lưu lỗi sai) hoặc **Xuất Đề PDF Full Tự luận khổ A4** (`/pdf-exam`) cho phép gộp nhiều bài, chọn độ khó **Dễ / Trung bình / Khó**, trộn mã đề và tạo sẵn ô ly tập viết + trang đáp án.

### 4. Công cụ bổ trợ
- **Phòng tập Chia thể Động từ (`/conjugation`)**: Luyện phản xạ các thể `ます / て / た / ない / Khả năng / Ý chí / Điều kiện / Bị động / Sai khiến`.
- **Bảng tiến độ (`/dashboard`)**: Theo dõi `Streak` ngày học thực tế, điểm `XP`, số sao theo từng quyển, số thẻ SRS và **Sổ tay lỗi sai**.
- **Chế độ Khách & Đồng bộ Cloud**: Lưu tiến độ tự động ngay trên máy (LocalStorage) để dùng ngay không cần đăng nhập; sẵn sàng kết nối PostgreSQL + Auth.js v5 khi deploy Cloud.

---

## Công nghệ sử dụng

- **Framework**: Next.js 15 (App Router), React 18, TypeScript
- **UI & Hiệu ứng**: Tailwind CSS 3, Framer Motion, Lucide Icons, Sera UI inspired components, Three.js (`@react-three/fiber`, `@react-three/drei`)
- **PDF & Âm thanh**: `@react-pdf/renderer`, Web Speech API, trình trích xuất âm thanh PPTX thuần Node.js
- **Backend & Auth (tùy chọn)**: Prisma ORM, PostgreSQL (Supabase / Neon), NextAuth v5 (`next-auth`)

---


## Hướng dẫn cài đặt & chạy cục bộ (Windows / macOS / Linux)

1. **Clone repository & cài đặt thư viện**:
   ```bash
   git clone https://github.com/naropham/dekiru-library.git
   cd dekiru-library
   npm install
   ```

2. **Chạy ở chế độ phát triển**:
   ```bash
   npm run dev
   ```
   Mở trình duyệt tại: **http://localhost:3000**

3. **Build kiểm tra bản production**:
   ```bash
   npm run build
   npm run start
   ```

