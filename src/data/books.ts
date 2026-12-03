import { BookData, BookSlug, LessonData } from "@/types/dekiru";
import { SO_CAP_LESSONS_1_3 } from "./so-cap/lessons-1-3";
import { SO_CAP_LESSONS_4_6 } from "./so-cap/lessons-4-6";
import { SO_CAP_LESSONS_7_9 } from "./so-cap/lessons-7-9";
import { SO_CAP_LESSONS_10_12 } from "./so-cap/lessons-10-12";
import { SO_CAP_LESSONS_13_15 } from "./so-cap/lessons-13-15";
import { SO_TRUNG_CAP_LESSONS_1_3 } from "./so-trung-cap/lessons-1-3";
import { SO_TRUNG_CAP_LESSONS_4_6 } from "./so-trung-cap/lessons-4-6";
import { SO_TRUNG_CAP_LESSONS_7_9 } from "./so-trung-cap/lessons-7-9";
import { SO_TRUNG_CAP_LESSONS_10_12 } from "./so-trung-cap/lessons-10-12";
import { SO_TRUNG_CAP_LESSONS_13_15 } from "./so-trung-cap/lessons-13-15";

const SO_CAP_ALL_15_LESSONS: LessonData[] = [
  ...SO_CAP_LESSONS_1_3,
  ...SO_CAP_LESSONS_4_6,
  ...SO_CAP_LESSONS_7_9,
  ...SO_CAP_LESSONS_10_12,
  ...SO_CAP_LESSONS_13_15,
];

const SO_TRUNG_CAP_ALL_15_LESSONS: LessonData[] = [
  ...SO_TRUNG_CAP_LESSONS_1_3,
  ...SO_TRUNG_CAP_LESSONS_4_6,
  ...SO_TRUNG_CAP_LESSONS_7_9,
  ...SO_TRUNG_CAP_LESSONS_10_12,
  ...SO_TRUNG_CAP_LESSONS_13_15,
];

function buildPlaceholderLessons(bookSlug: BookSlug, count: number, prefix: string): LessonData[] {
  return Array.from({ length: count }, (_, idx) => ({
    bookSlug,
    lessonNumber: idx + 1,
    titleJp: `第${idx + 1}課`,
    titleVi: `${prefix} — Bài ${idx + 1}`,
    theme: "Sẵn sàng nạp từ tài liệu Dekiru của bạn",
    canDo: "Sẽ tự động ánh xạ Từ vựng, Kanji, Ngữ pháp & Bài tập khi nạp sách vào thư mục data_sources.",
    isImported: false,
    vocab: [],
    kanji: [],
    grammar: [],
    practice: [],
    essayBank: [],
  }));
}

export const DEKIRU_BOOKS: BookData[] = [
  {
    slug: "so-cap",
    order: 1,
    title: "Dekiru Nihongo Sơ cấp",
    subtitle: "できる日本語 初級",
    jlptRange: "N5 → N4",
    totalLessons: 15,
    accentColor: "#10B981",
    badgeColor: "bg-emerald-500",
    islandTheme: "meadow",
    description:
      "Tương đương JLPT N4 sau khi hoàn thành: giao tiếp tự tin các chủ đề hằng ngày như giới thiệu bản thân, mua sắm, đi lại, sở thích, lịch trình và kể lại trải nghiệm cơ bản.",
    lessons: SO_CAP_ALL_15_LESSONS,
  },
  {
    slug: "so-trung-cap",
    order: 2,
    title: "Dekiru Nihongo Sơ trung cấp",
    subtitle: "できる日本語 初中級",
    jlptRange: "N4 → N3",
    totalLessons: 15,
    accentColor: "#F472B6",
    badgeColor: "bg-pink-500",
    islandTheme: "sakura",
    description:
      "Tương đương JLPT N3 sau khi hoàn thành: xử lý tốt các tình huống thực tế như xin việc làm thêm, dùng kính ngữ cơ bản, chỉ đường, mô tả sự cố, sức khỏe và thuyết trình ngắn.",
    lessons: SO_TRUNG_CAP_ALL_15_LESSONS,
  },
  {
    slug: "trung-cap",
    order: 3,
    title: "Dekiru Nihongo Trung cấp",
    subtitle: "できる日本語 中級",
    jlptRange: "N3 → N2",
    totalLessons: 15,
    accentColor: "#0EA5E9",
    badgeColor: "bg-sky-500",
    islandTheme: "fuji",
    description:
      "Tương đương JLPT N2 sau khi hoàn thành: thảo luận và nêu quan điểm về các chủ đề xã hội, văn hóa, công việc; đọc hiểu văn bản dài và diễn đạt sắc thái tự nhiên.",
    lessons: buildPlaceholderLessons("trung-cap", 15, "Trung cấp"),
  },
];

export function getBookBySlug(slug: string): BookData | undefined {
  return DEKIRU_BOOKS.find((b) => b.slug === slug);
}

export function getLesson(bookSlug: string, lessonNumber: number): LessonData | undefined {
  const book = getBookBySlug(bookSlug);
  return book?.lessons.find((l) => l.lessonNumber === lessonNumber);
}
