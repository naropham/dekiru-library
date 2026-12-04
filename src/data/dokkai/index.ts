import { BookSlug } from "@/types/dekiru";
import { SO_CAP_DOKKAI } from "./soCapDokkai";
import { SO_TRUNG_CAP_DOKKAI } from "./soTrungCapDokkai";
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
