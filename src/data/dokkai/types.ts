export type DokkaiFormat =
  | "email"
  | "notice"
  | "short_passage"
  | "medium_passage"
  | "info_search";

export interface DokkaiGlossItem {
  surface: string;
  reading: string;
  meaning: string;
  pos?: string;
}

export interface DokkaiQuestion {
  id: string;
  jlptType:
    | "Nội dung chính"
    | "Tìm thông tin"
    | "Lý do / Nguyên nhân"
    | "Ý tác giả"
    | "Nội dung đúng (内容一致)";
  promptJp: string;
  promptVi: string;
  options: string[];
  optionsVi: string[];
  correctIndex: number;
  evidenceQuote: string;
  explanationVi: string;
}

export interface DokkaiPassage {
  id: string;
  bookSlug: "so-cap" | "so-trung-cap";
  lessonNumber: number;
  jlptLevel: "N5" | "N4" | "N3";
  format: DokkaiFormat;
  formatLabel: string;
  recommendedMinutes: number;
  titleJp: string;
  titleVi: string;
  headerMeta?: {
    from?: string;
    to?: string;
    subject?: string;
    date?: string;
    place?: string;
  };
  paragraphs: string[];
  infoBox?: {
    title: string;
    rows: Array<[string, string]>;
  };
  translationVi: string[];
  glossary: DokkaiGlossItem[];
  questions: DokkaiQuestion[];
}
