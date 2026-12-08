import type { BookSlug } from "@/types/dekiru";

export type LessonQuizCategory = "vocab" | "kanji" | "grammar" | "practice" | "listening" | "speaking";

export interface LessonQuizWrongSnapshot {
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  isTricky?: boolean;
  badge?: string;
}

export interface LessonQuizAttemptRecord {
  id: string;
  bookSlug: BookSlug;
  lessonNumber: number;
  category: LessonQuizCategory;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  trickyTotal: number;
  trickyCorrect: number;
  modeLabel: string;
  wrongItems: LessonQuizWrongSnapshot[];
}

const STORAGE_PREFIX = "dekiru-3d-lesson-quiz-history-v1";
const MAX_RECORDS_PER_USER = 120;

function getStorageKey(userScope: string): string {
  return `${STORAGE_PREFIX}:${userScope}`;
}

export function loadAllLessonQuizHistory(userScope: string): LessonQuizAttemptRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userScope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LessonQuizAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function loadLessonQuizHistory(
  userScope: string,
  bookSlug: BookSlug,
  lessonNumber: number,
  category: LessonQuizCategory
): LessonQuizAttemptRecord[] {
  return loadAllLessonQuizHistory(userScope).filter(
    (rec) =>
      rec.bookSlug === bookSlug &&
      rec.lessonNumber === lessonNumber &&
      rec.category === category
  );
}

export function saveLessonQuizAttempt(
  userScope: string,
  attempt: Omit<LessonQuizAttemptRecord, "id" | "completedAt">
): LessonQuizAttemptRecord {
  const newRecord: LessonQuizAttemptRecord = {
    ...attempt,
    id: `${attempt.bookSlug}-l${attempt.lessonNumber}-${attempt.category}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`,
    completedAt: new Date().toISOString(),
    wrongItems: attempt.wrongItems.slice(0, 35),
  };

  if (typeof window !== "undefined") {
    try {
      const existing = loadAllLessonQuizHistory(userScope);
      const updated = [newRecord, ...existing].slice(0, MAX_RECORDS_PER_USER);
      localStorage.setItem(getStorageKey(userScope), JSON.stringify(updated));
    } catch {
      // Ignore quota errors cleanly
    }
  }

  return newRecord;
}

export function deleteLessonQuizAttempt(userScope: string, attemptId: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadAllLessonQuizHistory(userScope);
    const updated = existing.filter((r) => r.id !== attemptId);
    localStorage.setItem(getStorageKey(userScope), JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function clearLessonQuizCategoryHistory(
  userScope: string,
  bookSlug: BookSlug,
  lessonNumber: number,
  category: LessonQuizCategory
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadAllLessonQuizHistory(userScope);
    const updated = existing.filter(
      (r) =>
        !(
          r.bookSlug === bookSlug &&
          r.lessonNumber === lessonNumber &&
          r.category === category
        )
    );
    localStorage.setItem(getStorageKey(userScope), JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}
