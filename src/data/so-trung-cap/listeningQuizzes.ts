// Curated per-track Listening Comprehension MCQs & Fill-in-the-blank Cloze exercises
// for Dekiru Nihongo So trung cap (Lessons 1-15), keyed by lessonNumber -> trackIndex (0 = Hoi thoai 1).

export interface ListeningMcqItem {
  id: string;
  question: string;
  questionJp?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ListeningClozeItem {
  id: string;
  sentenceBefore: string;
  sentenceAfter: string;
  meaningVi: string;
  acceptedAnswers: string[]; // Kanji, Hiragana, or accepted variants
  hint?: string;
  explanation: string;
}

export interface TrackListeningExercise {
  topicHint?: string;
  mcqs: ListeningMcqItem[];
  clozes: ListeningClozeItem[];
}

export const SO_TRUNG_CAP_LISTENING_QUIZZES: Record<
  number,
  Record<number, TrackListeningExercise>
> = {};
