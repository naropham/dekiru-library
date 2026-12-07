import { BookSlug } from "@/types/dekiru";
import { SO_CAP_DOKKAI } from "./soCapDokkai";
import { SO_CAP_DOKKAI_EXTRA } from "./soCapDokkaiExtra";
import { SO_TRUNG_CAP_DOKKAI } from "./soTrungCapDokkai";
import { SO_TRUNG_CAP_DOKKAI_EXTRA } from "./soTrungCapDokkaiExtra";
import { DokkaiPassage } from "./types";

export * from "./types";

export function getLessonDokkai(
  bookSlug: BookSlug,
  lessonNumber: number
): DokkaiPassage | undefined {
  if (bookSlug === "so-cap") {
    return SO_CAP_DOKKAI.find((p) => p.lessonNumber === lessonNumber);
  }
  if (bookSlug === "so-trung-cap") {
    return SO_TRUNG_CAP_DOKKAI.find((p) => p.lessonNumber === lessonNumber);
  }
  return undefined;
}

/** Trả về tất cả các bài đọc hiểu JLPT của bài học (Bài đọc 1 + Bài đọc 2 mới bổ sung) */
export function getLessonDokkaiList(
  bookSlug: BookSlug,
  lessonNumber: number
): DokkaiPassage[] {
  if (bookSlug === "so-cap") {
    return [
      ...SO_CAP_DOKKAI.filter((p) => p.lessonNumber === lessonNumber),
      ...SO_CAP_DOKKAI_EXTRA.filter((p) => p.lessonNumber === lessonNumber),
    ];
  }
  if (bookSlug === "so-trung-cap") {
    return [
      ...SO_TRUNG_CAP_DOKKAI.filter((p) => p.lessonNumber === lessonNumber),
      ...SO_TRUNG_CAP_DOKKAI_EXTRA.filter((p) => p.lessonNumber === lessonNumber),
    ];
  }
  return [];
}
