import { SrsRating, SrsRecord } from "@/types/dekiru";

export function calculateNextSrs(
  prev: SrsRecord | undefined,
  itemKey: string,
  rating: SrsRating
): SrsRecord {
  let easeFactor = prev?.easeFactor ?? 2.5;
  let intervalDays = prev?.intervalDays ?? 0;
  let repetitions = prev?.repetitions ?? 0;

  if (rating === "again") {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === "hard") {
    repetitions += 1;
    intervalDays = Math.max(1, Math.round((intervalDays || 1) * 1.2));
    easeFactor = Math.max(1.3, easeFactor - 0.15);
  } else if (rating === "good") {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
  } else if (rating === "easy") {
    repetitions += 1;
    intervalDays = Math.max(4, Math.round((intervalDays || 3) * easeFactor * 1.3));
    easeFactor = Math.min(3.0, easeFactor + 0.15);
  }

  const next = new Date();
  next.setDate(next.getDate() + intervalDays);

  return {
    itemKey,
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt: next.toISOString(),
  };
}
