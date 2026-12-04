import { BookSlug } from "@/types/dekiru";

export interface BookMeta {
  slug: BookSlug;
  order: number;
  title: string;
  subtitle: string;
  jlptRange: string;
  totalLessons: number;
  importedCount: number;
  accentColor: string;
  badgeColor: string;
  description: string;
}

/**
 * Lightweight metadata for Home (/) and Books (/books) pages so they do NOT
 * bundle all 30 full lesson datasets (vocab, kanji, grammar, listening) upfront.
 */
export const DEKIRU_BOOKS_META: BookMeta[] = [
  {
    slug: "so-cap",
    order: 1,
    title: "Dekiru Nihongo Sơ cấp",
    subtitle: "できる日本語 初級",
    jlptRange: "N5 → N4",
    totalLessons: 15,
    importedCount: 15,
    accentColor: "#10B981",
    badgeColor: "bg-emerald-500",
    description:
      "Tương đương JLPT N4 sau khi hoàn thành: giao tiếp tự tin các chủ đề hằng ngày như giới thiệu bản thân, mua sắm, đi lại, sở thích, lịch trình và kể lại trải nghiệm cơ bản.",
  },
  {
    slug: "so-trung-cap",
    order: 2,
    title: "Dekiru Nihongo Sơ trung cấp",
    subtitle: "できる日本語 初中級",
    jlptRange: "N4 → N3",
    totalLessons: 15,
    importedCount: 15,
    accentColor: "#F472B6",
    badgeColor: "bg-pink-500",
    description:
      "Tương đương JLPT N3 sau khi hoàn thành: xử lý tốt các tình huống thực tế như xin việc làm thêm, dùng kính ngữ cơ bản, chỉ đường, mô tả sự cố, sức khỏe và thuyết trình ngắn.",
  },
  {
    slug: "trung-cap",
    order: 3,
    title: "Dekiru Nihongo Trung cấp",
    subtitle: "できる日本語 中級",
    jlptRange: "N3 → N2",
    totalLessons: 15,
    importedCount: 0,
    accentColor: "#0EA5E9",
    badgeColor: "bg-sky-500",
    description:
      "Tương đương JLPT N2 sau khi hoàn thành: thảo luận và nêu quan điểm về các chủ đề xã hội, văn hóa, công việc; đọc hiểu văn bản dài và diễn đạt sắc thái tự nhiên.",
  },
];
