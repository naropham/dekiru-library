# Dekiru 3D (`dekiru-library`)

### Nền tảng Học tập và Đánh giá Năng lực Tiếng Nhật Ứng dụng Công nghệ (CALL) theo Giáo trình *Dekiru Nihongo* (JLPT N5 → N2)

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.3-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Auth.js](https://img.shields.io/badge/Auth.js-v5-7C3AED?style=flat-square)](https://authjs.dev/)

---

## 1. Tóm tắt Tổng quan (Abstract)

**Dekiru 3D** là hệ thống web học tập tiếng Nhật tích hợp theo định hướng **CALL** (*Computer-Assisted Language Learning*), được thiết kế bám sát cấu trúc sư phạm của bộ giáo trình ***Dekiru Nihongo*** từ trình độ sơ cấp (**JLPT N5 / CEFR A1**) đến trung cấp (**JLPT N2 / CEFR B2**).

Thay vì dừng lại ở mô hình trình chiếu học liệu tĩnh, hệ thống tập trung giải quyết bốn bài toán cốt lõi trong tự học ngoại ngữ:

1. **Ràng buộc phạm vi kiến thức nghiêm ngặt (*Strict Lesson-Scope Enforcement*)**: Toàn bộ ngân hàng câu hỏi trắc nghiệm (Từ vựng, Kanji, Ngữ pháp và Đề tổng hợp 30 câu) được kiểm soát ở tầng dữ liệu để đảm bảo 100% mục tiêu kiểm tra nằm trong phạm vi bài học hiện tại, ngăn ngừa rò rỉ chữ Hán hoặc cấu trúc ngữ pháp vượt cấp.
2. **Mô phỏng cơ chế gây nhiễu chuẩn khảo thí JLPT (*Psychometric Distractor Generation*)**: Thuật toán sinh đáp án nhiễu có kiểm soát (`jlptTrapEngine`) tái tạo các bẫy điển hình của kỳ thi JLPT như biến đổi trường âm/xúc âm/âm đục, ma trận chữ Hán tương đồng hình tự (*orthographic look-alikes*) và họ cấu trúc ngữ pháp dễ nhầm lẫn theo cấp độ.
3. **Đào tạo đồng bộ 4 kỹ năng (*Integrated Four-Skills Training*)**: Kết hợp lặp lại ngắt quãng (SM-2 SRS), chấm nét viết tay Hán tự trên Canvas, tổng hợp hội thoại đa diễn viên bản xứ qua **VOICEVOX**, đọc hiểu song ngữ chuẩn JLPT và chấm điểm luyện nói theo thời gian thực có hỗ trợ AI (**Gemini API** kèm bộ đánh giá dự phòng cục bộ).
4. **Hiệu năng và khả năng tiếp cận đa môi trường**: Áp dụng cơ chế nạp động theo cụm bài học (*dynamic chunk loading*), lưu trữ tiến độ song song trên trình duyệt và cơ sở dữ liệu quan hệ PostgreSQL thông qua Prisma ORM.

---

## 2. Phạm vi Chương trình & Học liệu (Curriculum & Corpus Matrix)

| Quyển giáo trình | Mã định danh | Quy đổi JLPT / CEFR | Tiến độ số hóa | Quy mô học liệu & chuẩn đầu ra (*Can-Do*) |
| :--- | :---: | :---: | :---: | :--- |
| **Quyển 1: Dekiru Nihongo Sơ cấp** | `so-cap` | `N5 → N4` (`A1–A2`) | **15 / 15 bài** | Giao tiếp tình huống đời sống thường nhật, mua sắm, di chuyển, sở thích, diễn đạt trải nghiệm và quy tắc cơ bản. |
| **Quyển 2: Dekiru Nihongo Sơ trung cấp** | `so-trung-cap` | `N4 → N3` (`A2–B1`) | **15 / 15 bài** | Xử lý tình huống xã hội và công việc (~710 từ vựng, 180 chữ Kanji chuẩn 15 bài, kính ngữ cơ bản, trình bày ngắn và giải quyết sự cố). |
| **Quyển 3: Dekiru Nihongo Trung cấp** | `trung-cap` | `N3 → N2` (`B1–B2`) | **Khung 15 bài** | Kiến trúc mở rộng sẵn sàng nạp dữ liệu đọc hiểu chuyên sâu, thảo luận xã hội – văn hóa và sắc thái diễn đạt nâng cao. |

### Thống kê học liệu tích hợp (30 bài học hoạt động)

| Phân hệ học liệu | Quy mô hiện có | Đặc tả sư phạm |
| :--- | :--- | :--- |
| **Ngân hàng Trắc nghiệm Từ vựng** | ~105–115 câu / bài | 4 dạng chuẩn JLPT (`問題3` Ngữ cảnh, `問題1/2` Đọc & Mặt chữ, `問題4` Nghĩa & Chọn từ, `問題5` Cách dùng); cân bằng 50% Chuẩn / 50% Bẫy. |
| **Ngân hàng Đọc hiểu (`Dokkai`)** | **60 bài đọc** (2 bài / bài) | Văn bản chuẩn JLPT kèm chú giải tương tác, dịch song ngữ từng đoạn và hệ thống câu hỏi đọc hiểu. |
| **Ngân hàng Nghe hiểu & Hội thoại** | **150 kịch bản** (5 track / bài) | Hỗ trợ âm thanh phòng thu **VOICEVOX** 5 giọng bản xứ (tự động nhận `.mp3`/`.wav`), kiểm soát tốc độ và bài tập nghe hiểu. |
| **Ngân hàng Luyện nói AI (`Speaking`)** | **600 bài tập** (20 mục / bài) | Gồm 3 dạng (Đọc câu, Đọc đoạn văn, Dịch nói Việt → Nhật); rút ngẫu nhiên 5 câu / lượt thi chấm điểm 3 tiêu chí. |
| **Đề Luyện tập Tổng hợp JLPT** | **30 câu / bài** (7 phần) | Độc lập 100% với các kho ôn tập nhỏ; bao phủ từ `問題1` đến `文法2 ★` và khóa cứng theo nội dung bài học. |

---

## 3. Kiến trúc Hệ thống (System Architecture)

```mermaid
flowchart TB
    subgraph Client["Tầng Giao diện & Tương tác (Next.js 15 App Router • React 18)"]
        UI["Không gian học 8 phân hệ + 6 mô-đun độc lập"]
        Scene["Cảnh quan 3D tương tác (Three.js / Canvas HiDPI)"]
        Speech["Web Speech API (STT/TTS) & Trình phát Audio VOICEVOX"]
        Canvas["Canvas Luyện viết & Nhận diện nét chữ KanjiVG"]
    end

    subgraph Domain["Tầng Nghiệp vụ & Khảo thí (src/lib/*)"]
        Loader["Dynamic Chunk Loader (~90% giảm dung lượng bundle)"]
        Trap["JLPT Trap Engine (Âm vị • Hình tự • Ngữ pháp)"]
        Banks["Vocab / Kanji / Grammar Quiz Banks & Practice Exam 30"]
        SpeakEval["Hybrid Speaking Evaluator (Gemini LLM + Local Scorer)"]
        Pdf["PDF A4 Essay Generator (@react-pdf/renderer)"]
    end

    subgraph Data["Tầng Dữ liệu, Bảo mật & Lưu trữ"]
        Auth["Auth.js v5 (Credentials bcrypt + Google OAuth)"]
        Sec["API Security (Rate Limiter • Same-Origin • Permissions-Policy)"]
        DB["Prisma ORM → PostgreSQL (Supabase / Neon) / Local Fallback"]
    end

    UI --> Loader
    UI --> Banks
    UI --> Speech
    UI --> Canvas
    UI --> Pdf
    Banks --> Trap
    Speech --> SpeakEval
    SpeakEval --> Sec
    UI --> Auth
    Auth --> DB
```

### Các nguyên tắc thiết kế kỹ thuật cốt lõi
- **Nạp dữ liệu phân mảnh (*Dynamic Chunking*)**: Dữ liệu bài học được chia thành các cụm 3 bài (`lessons-1-3` … `lessons-13-15`) và chỉ nạp bất đồng bộ khi người học truy cập thông qua [`booksLoader.ts`](src/data/booksLoader.ts), giúp giảm ~90% kích thước gói JavaScript khởi tạo.
- **Cô lập phạm vi bài học (*Scope Isolation*)**: Bộ kiểm tra liên kết dữ liệu bảo đảm câu hỏi Kanji chỉ lấy từ `lesson.kanji` (cùng trần Kanji đã học tới bài hiện tại), câu hỏi Từ vựng chỉ lấy từ `lesson.vocab` (không kéo từ ngoài từ chú giải bài đọc), và câu hỏi Ngữ pháp chỉ kích hoạt khi khớp chính xác `lesson.grammar.pattern`.
- **An toàn giao diện & API**: Cấu hình tiêu đề HTTP bảo mật trong [`next.config.mjs`](next.config.mjs) và [`src/middleware.ts`](src/middleware.ts) (`Permissions-Policy: microphone=(self)` cho phép nhận diện giọng nói nội miền), giới hạn tần suất gọi API (`authRateLimit.ts`), xác thực nguồn gọi (`verifySameOrigin`) và băm mật khẩu bằng `bcryptjs`.

---

## 4. Phân hệ Học tập & Tính năng Chi tiết

### 4.1. Không gian Bài học 8 Trụ cột (`/books/[bookSlug]/lessons/[lessonNumber]`)

1. **Từ vựng (`Vocab`)**: Tra cứu theo chủ đề, phát âm điều chỉnh tốc độ (`0.75x / 1x / 1.2x`), chế độ nghe thụ động, **Flashcard 3D tích hợp thuật toán SM-2 SRS** và **Vocab Quiz Studio** gồm 4 dạng chuẩn JLPT với thống kê lịch sử làm bài.
2. **Kanji chuyên sâu (`Kanji`)**:
   - Hiển thị âm Hán Việt, âm On/Kun, phân tích cấu tạo bộ thủ (`KanjiAnatomyHover`), câu chuyện gợi nhớ, từ ghép có phát âm, hoạt ảnh thứ tự nét **KanjiVG** và thẻ minh họa *Kanji Look and Learn*.
   - **Trắc nghiệm Kanji chuẩn JLPT** (4 dạng thực chiến: `問題2` Hira→Kanji, `問題3` Điền ngữ cảnh, `問題1` Đọc Kanji, Soi lỗi chữ gần giống nét — loại bỏ hoàn toàn câu hỏi hỏi thuộc lòng On/Kun đơn lẻ).
   - **Kiểm tra viết tự luận Kanji (20 từ)**: Viết trực tiếp trên ô ly, tự động đánh giá hình dáng, số nét, thứ tự và chiều nét; đối chiếu trực quan với chữ mẫu và lưu danh sách từ khó.
3. **Ngữ pháp (`Grammar`)**: Tổng hợp công thức kết hợp, sắc thái sử dụng, ví dụ có âm thanh; đi kèm **Grammar Check Studio** hỗ trợ cả Trắc nghiệm (`問題1`, `問題2 ★`, kết hợp) và **Đánh máy tự luận** tự động chấm đồng thời Kanji lẫn Hiragana.
4. **Nghe hiểu & Hội thoại (`Listening Studio`)**: Tích hợp 150 kịch bản cho cả 30 bài học, tự động phát file âm thanh phòng thu **VOICEVOX** (5 nhân vật lồng tiếng khác biệt vai diễn) với cơ chế dự phòng Web Speech API, ẩn/hiện lời thoại song ngữ và câu hỏi kiểm tra nghe hiểu.
5. **Đọc hiểu (`Dokkai Studio`)**: 2 bài đọc hiểu chuẩn JLPT cho mỗi bài học (Bài đọc 1 & Bài đọc 2), hỗ trợ tra nghĩa tức thì từ chú giải, đối chiếu bản dịch từng đoạn và phân tích đáp án chi tiết.
6. **Luyện nói cùng AI (`Speaking Studio`)**: Rút ngẫu nhiên 5 câu từ ngân hàng 20 câu của bài (đọc câu, đọc đoạn văn, dịch nói Việt → Nhật); tích hợp hộp thoại tự động xin cấp quyền micro, thu âm chuyển văn bản tiếng Nhật (STT) và chấm điểm theo 3 trục **Phát âm • Ngữ pháp • Độ tự nhiên** kèm lời hồi đáp bằng tiếng Nhật của *AI Sensei*.
7. **Luyện tập chuẩn JLPT 30 câu (`LessonPracticeExam30`)**: Đề mô phỏng 30 câu chia thành 7 phần (`問題1 → 問題4`, `漢字比較`, `文法1`, `文法2 ★`) sử dụng ngữ liệu mới, không lặp lại các bài tập ở các tab thành phần và có bảng phân tích lý do đúng/sai cho từng phương án.
8. **Kiểm tra nhanh & Sổ tay lỗi sai (`Test`)**: Tổng kết kiến thức trọng tâm của bài, đồng bộ điểm `XP`, số sao và tự động ghi nhận câu sai vào kho ôn tập cá nhân.

### 4.2. Các Mô-đun Luyện tập Độc lập

| Đường dẫn | Mô-đun | Chức năng chính |
| :--- | :--- | :--- |
| `/alphabet` | **Bảng chữ cái Kana** | Học Hiragana & Katakana (âm đục, âm ghép), phát âm, tập viết Canvas và luyện phản xạ nhanh. |
| `/conjugation` | **Phòng tập Chia thể** | Rèn luyện phản xạ các thể động từ (`ます / て / た / ない / Khả năng / Ý chí / Điều kiện / Bị động / Sai khiến`) ở cả dạng đánh máy và điền câu. |
| `/topics` | **Chuyên đề Ngữ pháp** | Ôn luyện tập trung các điểm ngữ pháp dễ nhầm: Trợ từ, Tự động từ – Tha động từ, Kính ngữ và Cặp cấu trúc tương cận. |
| `/jlpt` | **Phòng thi thử JLPT** | Tổ hợp đề thi mô phỏng cấu trúc JLPT chính thức (Từ vựng – Kanji – Ngữ pháp – Đọc hiểu – Nghe hiểu). |
| `/pdf-exam` | **Xuất Đề PDF Tự luận A4** | Trộn đề từ nhiều bài học tùy chọn theo 3 mức độ (*Dễ / Trung bình / Khó*), tự động dàn trang A4 có ô ly luyện viết và phụ lục đáp án. |
| `/dashboard` | **Bảng điều khiển Tiến độ** | Theo dõi chuỗi ngày học (`Streak`), tổng điểm `XP`, tiến độ từng quyển, thẻ SRS đến hạn và quản lý **Sổ tay lỗi sai**. |

---

## 5. Ngăn xếp Công nghệ (Technology Stack)

| Hạng mục | Công nghệ & Phiên bản | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| **Core Framework** | `Next.js 15.5` (App Router), `React 18.3`, `TypeScript 5.7` | Kiến trúc full-stack SSR/CSR, định tuyến phân hệ và kiểm tra kiểu tĩnh nghiêm ngặt (`strict: true`). |
| **Styling & Motion** | `Tailwind CSS 3.4`, `Framer Motion 11`, `Lucide React` | Hệ thống thiết kế phong cách giấy Washi, điều hướng Aurora, hoạt ảnh thẻ 3D và trạng thái chuyển tiếp. |
| **3D & Đồ họa** | `Three.js 0.170`, `@react-three/fiber`, `@react-three/drei`, HTML5 Canvas | Cảnh quan tương tác mặt hồ – hoa anh đào 4 khung giờ và bộ chấm nét chữ viết tay Kanji. |
| **Xuất tài liệu** | `@react-pdf/renderer 4.1` | Biên dịch đề kiểm tra tự luận khổ A4 chuẩn in ấn kèm font tiếng Nhật/Việt. |
| **Xác thực & CSDL** | `NextAuth v5` (`@auth/prisma-adapter`), `Prisma 5.22`, `PostgreSQL`, `bcryptjs` | Quản lý phiên đăng nhập (Credentials + Google OAuth) và lưu trữ dữ liệu học tập quan hệ. |
| **AI & Tổng hợp Giọng nói** | **Gemini API** (tùy chọn), **VOICEVOX Engine** (Python pipeline), Web Speech API | Đánh giá bài nói tự động và sản xuất tệp âm thanh hội thoại đa diễn viên bản xứ. |

---

## 6. Cấu trúc Thư mục Dự án (Repository Structure)

```text
dekiru-library/
├── prisma/
│   └── schema.prisma                  # Lược đồ 8 bảng dữ liệu (User, Account, Session, UserProgress, SrsCard, QuizAttempt, MistakeItem...)
├── public/
│   └── audio/listening/               # Kho âm thanh hội thoại VOICEVOX / TTS theo từng quyển và bài học
├── scripts/
│   ├── export-listening-manifest.mjs  # Xuất danh mục 150 kịch bản nghe hiểu sang JSON
│   └── generate-listening-mp3.py      # Pipeline tổng hợp âm thanh đa diễn viên (VOICEVOX / Edge TTS)
└── src/
    ├── app/                           # Định tuyến Next.js App Router (pages & API routes)
    │   ├── api/
    │   │   ├── auth/                  # Xác thực Auth.js v5 & đăng ký tài khoản
    │   │   ├── speaking/evaluate/     # Endpoint chấm điểm nói AI (Gemini + Local Evaluator)
    │   │   └── user/                  # Đồng bộ tiến độ học tập, SRS và sổ tay lỗi sai
    │   ├── alphabet/                  # Bảng chữ cái Hiragana & Katakana
    │   ├── books/[bookSlug]/lessons/  # Không gian học tập 8 phân hệ theo từng bài
    │   ├── conjugation/               # Phòng tập chia thể động từ
    │   ├── dashboard/                 # Thống kê tiến độ & SRS
    │   ├── jlpt/                      # Phòng thi thử JLPT
    │   ├── pdf-exam/                  # Studio tạo đề PDF tự luận A4
    │   └── topics/                    # Luyện tập chuyên đề ngữ pháp
    ├── components/                    # Các thành phần giao diện phân tách theo miền (study/, jlpt/, pdf/, layout/, scene/, ui/)
    ├── data/                          # Kho học liệu chuẩn hóa (so-cap/, so-trung-cap/, dokkai/, listening/, jlpt/, lessonPracticeCorpus.ts)
    ├── lib/                           # Động cơ khảo thí & nghiệp vụ (vocabQuizBank, kanjiQuizBank, grammarQuizBank, lessonPracticeExam30, jlptTrapEngine, speakingEvaluator, pdfExamBuilder)
    ├── types/                         # Định nghĩa kiểu dữ liệu TypeScript trung tâm (dekiru.ts)
    └── middleware.ts                  # Kiểm soát phiên truy cập & HTTP security headers
```

---

## 7. Mô hình Dữ liệu Quan hệ (Database Schema)

Lược đồ cơ sở dữ liệu định nghĩa trong [`prisma/schema.prisma`](prisma/schema.prisma) bao gồm 8 thực thể chuẩn hóa:
- **Định danh & Phiên**: `User` (`xp`, `streak`, `lastStudyDate`, `passwordHash`), `Account`, `Session`, `VerificationToken`.
- **Tiến độ & Khảo thí**:
  - `UserProgress`: Ghi nhận trạng thái hoàn thành từng kỹ năng (`vocabDone`, `kanjiDone`, `grammarDone`, `practiceDone`), điểm kiểm tra (`testScore`) và số sao (`stars`) theo khóa duy nhất `(userId, bookSlug, lessonNumber)`.
  - `SrsCard`: Lưu tham số thuật toán lặp lại ngắt quãng SM-2 (`easeFactor`, `intervalDays`, `repetitions`, `nextReviewAt`) theo khóa `(userId, itemKey)`.
  - `QuizAttempt` & `MistakeItem`: Lưu lịch sử điểm số, kinh nghiệm nhận được và sổ tay câu sai để ôn luyện lại có chủ đích.

---

## 8. Hướng dẫn Cài đặt & Vận hành (Installation & Deployment)

### 8.1. Yêu cầu môi trường (Prerequisites)
- **Node.js** `>= 18.18` (khuyến nghị `20 LTS`) và `npm`.
- **PostgreSQL** *(tùy chọn)* — ví dụ Supabase hoặc Neon; nếu để trống khi chạy cục bộ, hệ thống tự động vận hành với kho cục bộ mã hóa bằng `bcryptjs`.
- **Python 3.10+** & **VOICEVOX** *(chỉ cần khi muốn tự xuất lại kho âm thanh hội thoại bản xứ)*.

### 8.2. Thiết lập mã nguồn & biến môi trường

1. **Sao chép mã nguồn và cài đặt thư viện**:
   ```bash
   git clone https://github.com/naropham/dekiru-library.git
   cd dekiru-library
   npm install
   ```

2. **Cấu hình biến môi trường**: Tạo tệp `.env.local` dựa trên mẫu [`.env.example`](.env.example):

   | Biến môi trường | Bắt buộc | Mô tả |
   | :--- | :---: | :--- |
   | `AUTH_SECRET` | Có | Chuỗi bí mật ngẫu nhiên `>= 32` ký tự cho Auth.js v5 (`openssl rand -hex 32`). |
   | `AUTH_URL` / `AUTH_TRUST_HOST` | Có | URL gốc ứng dụng (mặc định cục bộ `http://localhost:3000`). |
   | `DATABASE_URL` | Tùy chọn | Chuỗi kết nối PostgreSQL cho Prisma ORM (để trống để dùng chế độ cục bộ). |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Tùy chọn | Thông tin ứng dụng Google OAuth cho đăng nhập một chạm. |
   | `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` | Tùy chọn | Tài khoản quản trị viên (khuyến nghị sử dụng chuỗi băm `bcrypt`). |
   | `GEMINI_API_KEY` | Tùy chọn | Khóa API Google Gemini để bật chấm điểm nói bằng LLM (nếu không cấu hình, hệ thống tự động dùng bộ chấm điểm nội bộ). |

3. **Khởi tạo cơ sở dữ liệu** *(nếu cấu hình PostgreSQL)*:
   ```bash
   npm run db:generate
   npm run db:push
   ```

4. **Chạy môi trường phát triển & kiểm tra biên dịch**:
   ```bash
   npm run dev          # Khởi chạy server phát triển tại http://localhost:3000
   npx tsc --noEmit     # Kiểm tra nghiêm ngặt kiểu dữ liệu TypeScript
   npm run build        # Biên dịch bản production
   npm run start        # Khởi chạy bản production
   ```

### 8.3. Tổng hợp Âm thanh Hội thoại Bản xứ bằng VOICEVOX *(Tùy chọn)*

Mở ứng dụng **VOICEVOX** ở chế độ nền (`http://127.0.0.1:50021`), sau đó chạy lệnh sau để xuất âm thanh 5 diễn viên lồng tiếng cho từng bài hoặc toàn bộ giáo trình:

```bash
# Xuất manifest kịch bản (khi có cập nhật nội dung hội thoại)
node scripts/export-listening-manifest.mjs

# Tổng hợp âm thanh cho 1 bài học cụ thể
python scripts/generate-listening-mp3.py --engine voicevox --book so-cap --lesson 1 --overwrite

# Tổng hợp âm thanh cho toàn bộ một quyển giáo trình
python scripts/generate-listening-mp3.py --engine voicevox --book so-cap
```

---

## 9. Định hướng Phát triển (Roadmap)

- [ ] Hoàn thiện số hóa 15 bài học **Quyển 3: Dekiru Nihongo Trung cấp (`N3 → N2`)**.
- [ ] Bổ sung biểu đồ phân tích năng lực đa chiều (*Skill Radar Chart*) theo 5 kỹ năng trên `/dashboard`.
- [ ] Mở rộng bộ đề thi thử chuẩn cấu trúc thời gian thực cho cả 3 cấp độ **JLPT N5, N4 và N3**.
- [ ] Tích hợp xuất gói thẻ Anki (`.apkg`) từ danh sách từ khó và sổ tay lỗi sai.

---

## 10. Ghi nhận Nguồn học liệu & Tuyên bố Học thuật (Acknowledgements)

- Chương trình học tập được cấu trúc tham chiếu theo tiến trình sư phạm của bộ giáo trình ***Dekiru Nihongo (できる日本語)***.
- Dữ liệu nét chữ Hán tự sử dụng tiêu chuẩn đường dẫn vector từ dự án mã nguồn mở **[KanjiVG](https://kanjivg.tagaini.net/)** (CC BY-SA 3.0).
- Âm thanh hội thoại bản xứ hỗ trợ tổng hợp thông qua **[VOICEVOX](https://voicevox.hiroshiba.jp/)**.
- Dự án được xây dựng phục vụ mục đích nghiên cứu, học thuật và tự học tiếng Nhật phi thương mại.
