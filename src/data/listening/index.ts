import { BookSlug } from "@/types/dekiru";
import { SO_CAP_LISTENING_1_5 } from "./soCapListening1to5";
import { SO_CAP_LISTENING_6_10 } from "./soCapListening6to10";
import { SO_CAP_LISTENING_11_15 } from "./soCapListening11to15";
import { SO_TRUNG_CAP_LISTENING_1_5 } from "./soTrungCapListening1to5";
import { SO_TRUNG_CAP_LISTENING_6_10 } from "./soTrungCapListening6to10";
import { SO_TRUNG_CAP_LISTENING_11_15 } from "./soTrungCapListening11to15";
import { LessonListeningPack } from "./types";

export * from "./types";

export const SO_CAP_LISTENING_ALL: LessonListeningPack[] = [
  ...SO_CAP_LISTENING_1_5,
  ...SO_CAP_LISTENING_6_10,
  ...SO_CAP_LISTENING_11_15,
];

export const SO_TRUNG_CAP_LISTENING_ALL: LessonListeningPack[] = [
  ...SO_TRUNG_CAP_LISTENING_1_5,
  ...SO_TRUNG_CAP_LISTENING_6_10,
  ...SO_TRUNG_CAP_LISTENING_11_15,
];

export const ALL_LISTENING_PACKS: LessonListeningPack[] = [
  ...SO_CAP_LISTENING_ALL,
  ...SO_TRUNG_CAP_LISTENING_ALL,
];

export function getLessonListeningPack(
  bookSlug: BookSlug,
  lessonNumber: number
): LessonListeningPack | undefined {
  if (bookSlug === "so-cap") {
    return SO_CAP_LISTENING_ALL.find((p) => p.lessonNumber === lessonNumber);
  }
  if (bookSlug === "so-trung-cap") {
    return SO_TRUNG_CAP_LISTENING_ALL.find((p) => p.lessonNumber === lessonNumber);
  }
  return undefined;
}
