import { BookSlug, LessonData } from "@/types/dekiru";
import { DEKIRU_BOOKS_META, BookMeta } from "@/data/booksMeta";

const lessonCache = new Map<string, LessonData>();
const bookLessonsCache = new Map<BookSlug, LessonData[]>();

export function getBookMetaBySlug(slug: string): BookMeta | undefined {
  return DEKIRU_BOOKS_META.find((b) => b.slug === slug);
}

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

async function loadLessonChunk(bookSlug: BookSlug, lessonNumber: number): Promise<LessonData[]> {
  if (bookSlug === "so-cap") {
    if (lessonNumber <= 3) return (await import("./so-cap/lessons-1-3")).SO_CAP_LESSONS_1_3;
    if (lessonNumber <= 6) return (await import("./so-cap/lessons-4-6")).SO_CAP_LESSONS_4_6;
    if (lessonNumber <= 9) return (await import("./so-cap/lessons-7-9")).SO_CAP_LESSONS_7_9;
    if (lessonNumber <= 12) return (await import("./so-cap/lessons-10-12")).SO_CAP_LESSONS_10_12;
    return (await import("./so-cap/lessons-13-15")).SO_CAP_LESSONS_13_15;
  }

  if (bookSlug === "so-trung-cap") {
    if (lessonNumber <= 3) return (await import("./so-trung-cap/lessons-1-3")).SO_TRUNG_CAP_LESSONS_1_3;
    if (lessonNumber <= 6) return (await import("./so-trung-cap/lessons-4-6")).SO_TRUNG_CAP_LESSONS_4_6;
    if (lessonNumber <= 9) return (await import("./so-trung-cap/lessons-7-9")).SO_TRUNG_CAP_LESSONS_7_9;
    if (lessonNumber <= 12) return (await import("./so-trung-cap/lessons-10-12")).SO_TRUNG_CAP_LESSONS_10_12;
    return (await import("./so-trung-cap/lessons-13-15")).SO_TRUNG_CAP_LESSONS_13_15;
  }

  return buildPlaceholderLessons("trung-cap", 15, "Trung cấp");
}

export function getCachedLesson(bookSlug: string, lessonNumber: number): LessonData | undefined {
  return lessonCache.get(`${bookSlug}:${lessonNumber}`);
}

export function getCachedBookLessons(bookSlug: string): LessonData[] | undefined {
  return bookLessonsCache.get(bookSlug as BookSlug);
}

/**
 * Returns any already-loaded earlier lessons (`lessonNumber < currentLesson`) from memory cache
 * without importing the full 30-lesson static bundle (`@/data/books`).
 */
export function getCachedEarlierLessons(bookSlug: BookSlug, lessonNumber: number): LessonData[] {
  const fromBook = bookLessonsCache.get(bookSlug);
  if (fromBook) {
    return fromBook.filter((l) => l.lessonNumber < lessonNumber);
  }
  const out: LessonData[] = [];
  for (let n = 1; n < lessonNumber; n += 1) {
    const cached = lessonCache.get(`${bookSlug}:${n}`);
    if (cached) out.push(cached);
  }
  return out;
}

/**
 * Dynamically loads ONLY the 3-lesson chunk containing the requested lesson
 * (~90% smaller bundle than importing all 30 lessons at once).
 */
export async function loadLessonBySlug(
  bookSlug: string,
  lessonNumber: number
): Promise<LessonData | undefined> {
  const meta = getBookMetaBySlug(bookSlug);
  if (!meta || !Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > meta.totalLessons) {
    return undefined;
  }

  const cacheKey = `${bookSlug}:${lessonNumber}`;
  const cached = lessonCache.get(cacheKey);
  if (cached) return cached;

  const chunk = await loadLessonChunk(meta.slug, lessonNumber);
  for (const l of chunk) {
    lessonCache.set(`${meta.slug}:${l.lessonNumber}`, l);
  }
  return lessonCache.get(cacheKey);
}

/**
 * Dynamically loads ONLY the lessons of the selected book (instead of all 3 books).
 */
export async function loadBookLessons(bookSlug: string): Promise<LessonData[]> {
  const meta = getBookMetaBySlug(bookSlug);
  if (!meta) return [];

  const cached = bookLessonsCache.get(meta.slug);
  if (cached) return cached;

  let lessons: LessonData[];
  if (meta.slug === "so-cap") {
    const [c1, c2, c3, c4, c5] = await Promise.all([
      import("./so-cap/lessons-1-3"),
      import("./so-cap/lessons-4-6"),
      import("./so-cap/lessons-7-9"),
      import("./so-cap/lessons-10-12"),
      import("./so-cap/lessons-13-15"),
    ]);
    lessons = [
      ...c1.SO_CAP_LESSONS_1_3,
      ...c2.SO_CAP_LESSONS_4_6,
      ...c3.SO_CAP_LESSONS_7_9,
      ...c4.SO_CAP_LESSONS_10_12,
      ...c5.SO_CAP_LESSONS_13_15,
    ];
  } else if (meta.slug === "so-trung-cap") {
    const [c1, c2, c3, c4, c5] = await Promise.all([
      import("./so-trung-cap/lessons-1-3"),
      import("./so-trung-cap/lessons-4-6"),
      import("./so-trung-cap/lessons-7-9"),
      import("./so-trung-cap/lessons-10-12"),
      import("./so-trung-cap/lessons-13-15"),
    ]);
    lessons = [
      ...c1.SO_TRUNG_CAP_LESSONS_1_3,
      ...c2.SO_TRUNG_CAP_LESSONS_4_6,
      ...c3.SO_TRUNG_CAP_LESSONS_7_9,
      ...c4.SO_TRUNG_CAP_LESSONS_10_12,
      ...c5.SO_TRUNG_CAP_LESSONS_13_15,
    ];
  } else {
    lessons = buildPlaceholderLessons("trung-cap", 15, "Trung cấp");
  }

  bookLessonsCache.set(meta.slug, lessons);
  for (const l of lessons) {
    lessonCache.set(`${meta.slug}:${l.lessonNumber}`, l);
  }
  return lessons;
}
