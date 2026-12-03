export type BookSlug = "so-cap" | "so-trung-cap" | "trung-cap";

export type DifficultyLevel = "easy" | "medium" | "hard";

export type SrsRating = "again" | "hard" | "good" | "easy";

export interface KanaChar {
  char: string;
  romaji: string;
  viHint: string;
  row: string;
  group: "seion" | "dakuon" | "yoon";
  mnemonic: string;
  exampleWord: string;
  exampleReading: string;
  exampleMeaning: string;
  strokes: number;
}

export interface VocabItem {
  id: string;
  kanji: string;
  kana: string;
  romaji: string;
  meaning: string;
  pos: string;
  exampleJp: string;
  exampleKana: string;
  exampleVi: string;
  audioUrl?: string;
}

export interface KanjiItem {
  id: string;
  char: string;
  hanViet: string;
  meaning: string;
  onyomi: string[];
  kunyomi: string[];
  strokes: number;
  radicals: string;
  mnemonic: string;
  compounds: {
    word: string;
    reading: string;
    meaning: string;
  }[];
}

export interface GrammarPoint {
  id: string;
  pattern: string;
  meaning: string;
  formation: string;
  explanation: string;
  note?: string;
  examples: {
    jp: string;
    kana: string;
    vi: string;
  }[];
}

export interface PracticeQuestion {
  id: string;
  type: "vocab" | "kanji" | "grammar" | "particle" | "order";
  prompt: string;
  promptKana?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EssayPromptItem {
  id: string;
  category: "vocab" | "kanji" | "grammar" | "reading" | "translation" | "writing";
  difficulty: DifficultyLevel;
  question: string;
  hint?: string;
  answer: string;
  points: number;
  gridBoxes?: number;
}

export interface DialogueLine {
  speaker: string;
  jp: string;
  kana: string;
  vi: string;
}

export interface DialogueTrack {
  id: string;
  title: string;
  situation: string;
  lines: DialogueLine[];
}

export interface LessonData {
  bookSlug: BookSlug;
  lessonNumber: number;
  titleJp: string;
  titleVi: string;
  theme: string;
  canDo: string;
  isImported: boolean;
  vocab: VocabItem[];
  kanji: KanjiItem[];
  grammar: GrammarPoint[];
  practice: PracticeQuestion[];
  essayBank: EssayPromptItem[];
  dialogues?: DialogueTrack[];
}

export interface BookData {
  slug: BookSlug;
  order: number;
  title: string;
  subtitle: string;
  jlptRange: string;
  totalLessons: number;
  accentColor: string;
  badgeColor: string;
  islandTheme: "meadow" | "sakura" | "fuji";
  description: string;
  lessons: LessonData[];
}

export interface LessonProgressRecord {
  vocabDone: boolean;
  kanjiDone: boolean;
  grammarDone: boolean;
  practiceDone: boolean;
  testScore?: number;
  stars: number;
}

export interface SrsRecord {
  itemKey: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
}

export interface MistakeRecord {
  id: string;
  bookSlug: BookSlug;
  lessonNumber: number;
  prompt: string;
  correctAnswer: string;
  userAnswer: string;
  explanation: string;
  createdAt: string;
}
