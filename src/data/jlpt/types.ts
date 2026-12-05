export type JlptExamRoomLevel = "N5" | "N4" | "N3";

export interface N3KanjiEntry {
  stt: number;
  kanji: string;
  reading: string;
  meaningVi: string;
  hanViet: string;
  freq: 4 | 3 | 2 | 1;
  tip?: string;
}

export type N3KanjiTier = "top" | "mid" | "ext";

export interface N3KanjiSentenceQuestion {
  id: string;
  mondai: 1 | 2; // 1 = Đọc Kanji (漢字読み), 2 = Viết/Chọn Kanji (表記)
  tier?: N3KanjiTier;
  sourceTag?: string;
  before: string;
  target: string; // Underlined word in sentence
  after: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hanViet: string;
  meaningVi: string;
  translationVi: string;
  explanation: string;
}

export type N3GrammarGroupId =
  | "time"
  | "cause"
  | "contrast"
  | "inference"
  | "attitude"
  | "degree"
  | "relation";

export interface N3GrammarGroupMeta {
  id: N3GrammarGroupId;
  label: string;
  shortDesc: string;
}

export const N3_GRAMMAR_GROUPS: N3GrammarGroupMeta[] = [
  { id: "time", label: "Thời gian & Trạng thái", shortDesc: "うちに・最中に・たところ・ついでに・うちに" },
  { id: "cause", label: "Nguyên nhân & Kết quả", shortDesc: "おかげで・せいで・あまり・によって・ため" },
  { id: "contrast", label: "Nghịch lý & Điều kiện", shortDesc: "のに・くせに・わりに・としても・さえ～ば" },
  { id: "inference", label: "Phán đoán & Suy luận", shortDesc: "に違いない・はず・わけがない・ようだ・らしい" },
  { id: "attitude", label: "Lời khuyên, Nghĩa vụ & Cảm xúc", shortDesc: "べきだ・わけにはいかない・ことだ・ことに・ずにはいられない" },
  { id: "degree", label: "Mức độ, Giới hạn & So sánh", shortDesc: "ばかり・ほど・ば～ほど・だけ・くらい・どころか" },
  { id: "relation", label: "Đối tượng & Kính ngữ N3", shortDesc: "について・にとって・に対して・かわりに・に関して" },
];

export interface N3GrammarPattern {
  id: string;
  group: N3GrammarGroupId;
  priority: "S" | "A" | "B";
  pattern: string;
  reading: string;
  connection: string;
  meaningVi: string;
  n5Bridge: string;
  jlptTrap: string;
  exampleJp: string;
  exampleHira: string;
  exampleVi: string;
}

export interface N3GrammarMcq {
  id: string;
  tag: string;
  beforeJp: string;
  afterJp: string;
  fullHira: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  translationVi: string;
  explanation: string;
}

export interface N3StarQuestion {
  id: string;
  tag: string;
  beforeJp: string;
  afterJp: string;
  starSlot: 0 | 1 | 2 | 3; // 0-indexed position of ★ among the 4 slots (usually 1 or 2)
  choices: [string, string, string, string]; // Displayed as options 1..4
  correctOrder: [number, number, number, number]; // Indices into `choices` in correct sentence order
  fullSentenceJp: string;
  fullSentenceHira: string;
  translationVi: string;
  explanation: string;
}

export interface N3ClozeBlank {
  blankNumber: number;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface N3ClozePassage {
  id: string;
  title: string;
  introVi: string;
  segments: string[]; // Length = blanks.length + 1, interleaved with [blankNumber]
  blanks: N3ClozeBlank[];
  translationVi: string;
}

export type N3ReadingType = "short" | "medium" | "long" | "info";

export interface N3ReadingQuestion {
  id: string;
  questionJp: string;
  questionVi: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  evidenceJp: string;
  explanation: string;
}

export interface N3ReadingPassage {
  id: string;
  type: N3ReadingType;
  typeLabel: string;
  mondaiLabel: string;
  titleJp: string;
  titleVi: string;
  paragraphs: string[];
  paragraphsHira: string[];
  infoTable?: {
    headers: string[];
    rows: string[][];
    notes?: string[];
  };
  translationVi: string;
  questions: N3ReadingQuestion[];
}

export interface N3ReadingTip {
  id: string;
  step: string;
  title: string;
  summary: string;
  keywords?: string[];
  trapWarning: string;
}

export interface N3MockExamAttempt {
  id: string;
  examTitle: string;
  completedAt: string;
  durationSeconds: number;
  langCorrect: number;
  langTotal: number;
  readCorrect: number;
  readTotal: number;
  scaledLang: number; // /60
  scaledRead: number; // /60
  passed: boolean;
}
