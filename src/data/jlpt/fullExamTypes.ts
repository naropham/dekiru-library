import type { N3ReadingPassage } from "./types";

export type N3ExamSectionId = "vocab" | "grammar_reading" | "listening";

export interface N3ListeningLine {
  speaker: "narrator" | "M" | "F";
  text: string;
}

export interface N3FullExamQuestion {
  /** Global question number within the section (1..35, 1..39, 1..28) */
  localNum: number;
  /** Global question number across the 102-question exam (1..102) */
  globalNum: number;
  section: N3ExamSectionId;
  mondaiNum: number;
  mondaiTitle: string;
  /** Sentence with underlined or blanked segment (Kanji, Vocab M1–M4, Grammar M1) */
  promptSentence?: {
    before: string;
    highlight: string;
    kind: "underline" | "blank";
    after: string;
  };
  /** Target vocabulary word for Mondai 5 (Usage: choose correct sentence) */
  usageTargetWord?: {
    word: string;
    reading: string;
  };
  /** Star ordering prompt (Grammar Mondai 2) */
  starPrompt?: {
    before: string;
    after: string;
    starSlot: 0 | 1 | 2 | 3;
  };
  /** Passage context (Grammar Cloze Mondai 3 or Reading Mondai 4–7) */
  passageContext?: {
    title: string;
    paragraphs: string[];
    infoTable?: N3ReadingPassage["infoTable"];
    clozeSegments?: string[];
    highlightBlankNum?: number;
  };
  /** Listening audio script & scene card (Chokai Mondai 1–5) */
  listeningContext?: {
    situationVi?: string;
    situationJp?: string;
    lines: N3ListeningLine[];
    hideOptionsOnPaper?: boolean; // True for Mondai 3, 4, 5 where JLPT prints no text options
  };
  /** Specific question line above options */
  questionText?: string;
  options: string[];
  correctIndex: number;
  translationVi?: string;
  explanation: string;
}

export interface N3ExamSectionBlueprint {
  id: N3ExamSectionId;
  order: number;
  label: string;
  jpLabel: string;
  durationMinutes: number;
  maxScore: number;
  minPassScore: number;
  questions: N3FullExamQuestion[];
}

export interface N3OfficialExamPaper {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  totalMinutes: number;
  totalQuestions: number;
  sections: [
    N3ExamSectionBlueprint,
    N3ExamSectionBlueprint,
    N3ExamSectionBlueprint,
  ];
}

export interface N3FullExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  modeLabel: string;
  completedAt: string;
  durationSeconds: number;
  vocabCorrect: number;
  vocabTotal: number;
  vocabScore: number; // /60
  grCorrect: number;
  grTotal: number;
  grScore: number; // /60
  listenCorrect: number;
  listenTotal: number;
  listenScore: number; // /60
  totalScore: number; // /180 (or scaled for single-section practice)
  passed: boolean;
}
