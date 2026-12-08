export type ListeningSpeaker = "narrator" | "M" | "F";

export interface ListeningScriptLine {
  /** Vai đọc để gán giọng Nam (M), Nữ (F) hoặc Người dẫn đề JLPT (narrator) */
  speaker: ListeningSpeaker;
  /** Tên hiển thị trong Script (VD: ミン, 佐藤, 店員, 男の人, 女の人) */
  speakerName: string;
  jp: string;
  kana: string;
  vi: string;
}

export interface KaiwaKeyExpression {
  jp: string;
  reading: string;
  vi: string;
}

export interface KaiwaTrack {
  id: string;
  trackNumber: 1 | 2;
  titleJp: string;
  titleVi: string;
  situation: string;
  /** Đường dẫn MP3 chuẩn hóa trong public/ (ưu tiên phát tự động nếu có file) */
  audioPath: string;
  lines: ListeningScriptLine[];
  keyExpressions: KaiwaKeyExpression[];
}

export type JlptListeningMondai =
  | "mondai1_task"
  | "mondai2_point"
  | "mondai4_response";

export interface JlptListeningExercise {
  id: string;
  mondai: JlptListeningMondai;
  mondaiLabel: string;
  jlptLevel: "N5" | "N4" | "N3";
  /** Đường dẫn MP3 chuẩn hóa trong public/ (ưu tiên phát tự động nếu có file) */
  audioPath: string;
  /** Lời dẫn tình huống mở đầu của Narrator chuẩn phòng thi JLPT */
  narratorIntroJp: string;
  narratorIntroVi: string;
  /** Câu hỏi chính (問題1 & 問題2 hiện câu hỏi; 問題4 là câu hỏi phản xạ) */
  promptJp: string;
  promptVi: string;
  /** True ở 問題2 (ポイント理解): thí sinh đọc trước câu hỏi trước khi nghe */
  preReadQuestion: boolean;
  /** Kịch bản hội thoại (問題1 & 問題2: 4–6 lượt thoại có bẫy nhiễu; 問題4: 1 câu thoại ngắn) */
  dialogueLines: ListeningScriptLine[];
  /** Câu Narrator lặp lại câu hỏi cuối bài (問題1 & 問題2) hoặc không cần ở 問題4 */
  narratorRepeatJp?: string;
  /** Các phương án trả lời (4 phương án cho 問題1 & 2; 3 phương án cho 問題4 即時応答) */
  options: string[];
  optionsVi: string[];
  /** True ở 問題4 (即時応答): 3 đáp án được đọc thành tiếng (1・2・3) và ẩn mặt chữ lúc đang thi */
  spokenOptions?: boolean;
  correctIndex: number;
  /** Trích dẫn nguyên văn từ dialogueLines để tô sáng dẫn chứng sau khi nộp bài */
  evidenceQuote: string;
  /** Chỉ rõ điểm bẫy nhiễu của câu nghe JLPT */
  trapNote: string;
  explanationVi: string;
}

export interface LessonListeningPack {
  bookSlug: "so-cap" | "so-trung-cap";
  lessonNumber: number;
  jlptLevel: "N5" | "N4" | "N3";
  themeVi: string;
  kaiwa: [KaiwaTrack, KaiwaTrack];
  exercises: [JlptListeningExercise, JlptListeningExercise, JlptListeningExercise];
}

export const JLPT_MONDAI_META: Record<
  JlptListeningMondai,
  {
    code: string;
    title: string;
    shortTitle: string;
    description: string;
    badgeClass: string;
  }
> = {
  mondai1_task: {
    code: "問題1 • 課題理解",
    title: "Nghe hiểu nhiệm vụ (Làm gì tiếp theo?)",
    shortTitle: "問題1 課題理解",
    description:
      "Nghe hội thoại thực tế có yếu tố thay đổi ý định/bẫy nhiễu để chọn chính xác hành động sẽ làm.",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
  },
  mondai2_point: {
    code: "問題2 • ポイント理解",
    title: "Nghe hiểu điểm chính (Lý do / Chi tiết)",
    shortTitle: "問題2 ポイント",
    description:
      "Đọc trước câu hỏi như phòng thi JLPT, sau đó nghe hội thoại và chốt đúng thông tin trọng tâm.",
    badgeClass: "bg-amber-100 text-amber-950 border-amber-300",
  },
  mondai4_response: {
    code: "問題4 • 即時応答",
    title: "Phản xạ ứng đáp nhanh (Chọn câu đáp tự nhiên)",
    shortTitle: "問題4 即時応答",
    description:
      "Nghe 1 câu nói mở đầu rồi nghe 3 câu đáp 1・2・3 (ẩn chữ như thi thật) và chọn câu đối đáp đúng ngữ cảnh.",
    badgeClass: "bg-rose-100 text-rose-900 border-rose-200",
  },
};
