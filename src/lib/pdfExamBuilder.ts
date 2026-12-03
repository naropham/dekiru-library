import { DifficultyLevel, EssayPromptItem, LessonData } from "@/types/dekiru";

export interface ExamConfig {
  bookTitle: string;
  lessons: LessonData[];
  difficulty: DifficultyLevel;
  includeVocab: boolean;
  includeKanji: boolean;
  includeGrammar: boolean;
  includeWriting: boolean;
  includeAnswerKey: boolean;
  shuffleSeed: number;
}

export interface GeneratedEssaySection {
  title: string;
  subtitle: string;
  items: EssayPromptItem[];
}

export interface GeneratedEssayExam {
  examCode: string;
  bookTitle: string;
  lessonSummary: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  durationMinutes: number;
  totalPoints: number;
  furiganaPolicy: string;
  sections: GeneratedEssaySection[];
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildEssayExam(config: ExamConfig): GeneratedEssayExam {
  const { lessons, difficulty, shuffleSeed } = config;
  const activeLessons = lessons.filter(
    (l) => l.vocab.length > 0 || l.kanji.length > 0 || l.grammar.length > 0 || l.essayBank.length > 0
  );

  const allVocab = seededShuffle(activeLessons.flatMap((l) => l.vocab), shuffleSeed + 1);
  const allKanji = seededShuffle(activeLessons.flatMap((l) => l.kanji), shuffleSeed + 2);
  const allGrammar = seededShuffle(activeLessons.flatMap((l) => l.grammar), shuffleSeed + 3);
  const allEssays = seededShuffle(activeLessons.flatMap((l) => l.essayBank), shuffleSeed + 4);

  const sections: GeneratedEssaySection[] = [];

  // 1. Vocabulary Essay Section
  if (config.includeVocab && allVocab.length > 0) {
    const items: EssayPromptItem[] = [];
    const pickCount = difficulty === "easy" ? 5 : difficulty === "medium" ? 6 : 8;
    const slice = allVocab.slice(0, pickCount);

    if (difficulty === "easy") {
      items.push({
        id: "auto-v-easy",
        category: "vocab",
        difficulty: "easy",
        question: `Viết cách đọc Hiragana và nghĩa tiếng Việt cho các từ vựng sau:\n${slice
          .map((v, i) => `(${i + 1}) ${v.kanji} [${v.pos}]`)
          .join("    ")}`,
        hint: "Có gợi ý loại từ đi kèm.",
        answer: slice.map((v, i) => `(${i + 1}) ${v.kana} — ${v.meaning}`).join(" | "),
        points: 20,
      });
    } else if (difficulty === "medium") {
      items.push({
        id: "auto-v-med",
        category: "vocab",
        difficulty: "medium",
        question: `Viết từ tiếng Nhật (Kanji + Hiragana) tương ứng với nghĩa tiếng Việt và đặt 1 câu ngắn cho 2 từ bất kỳ:\n${slice
          .map((v, i) => `(${i + 1}) ${v.meaning}`)
          .join("    ")}`,
        answer: slice.map((v, i) => `(${i + 1}) ${v.kanji} (${v.kana})`).join(" | "),
        points: 25,
        gridBoxes: 20,
      });
    } else {
      items.push({
        id: "auto-v-hard",
        category: "vocab",
        difficulty: "hard",
        question: `Không dùng Furigana, chuyển hoàn toàn các nghĩa sau sang tiếng Nhật chuẩn và viết 3 câu ví dụ hoàn chỉnh:\n${slice
          .map((v, i) => `(${i + 1}) ${v.meaning} (${v.pos})`)
          .join("    ")}`,
        answer: slice
          .map((v, i) => `(${i + 1}) ${v.kanji} (${v.kana}) — VD: ${v.exampleJp}`)
          .join("\n"),
        points: 25,
        gridBoxes: 28,
      });
    }

    sections.push({
      title: "PHẦN I. TỪ VỰNG (語彙)",
      subtitle: "Kiểm tra khả năng ghi nhớ cách đọc, chữ viết và vận dụng từ vựng trong ngữ cảnh.",
      items,
    });
  }

  // 2. Kanji Essay Section
  if (config.includeKanji && allKanji.length > 0) {
    const pick = allKanji.slice(0, difficulty === "easy" ? 4 : 6);
    const items: EssayPromptItem[] = [
      {
        id: "auto-k-1",
        category: "kanji",
        difficulty,
        question:
          difficulty === "easy"
            ? `Ghi âm Hán Việt, âm đọc và nghĩa của các chữ Kanji sau:\n${pick
                .map((k, i) => `(${i + 1}) ${k.char}`)
                .join("      ")}`
            : `Tự viết chữ Kanji chuẩn vào ô ly bên dưới và ghi kèm 1 từ ghép cho mỗi chữ:\n${pick
                .map((k, i) => `(${i + 1}) ${k.hanViet} (${k.meaning})`)
                .join("    ")}`,
        answer: pick
          .map(
            (k, i) =>
              `(${i + 1}) ${k.char} [${k.hanViet}] — On: ${k.onyomi.join(", ") || "-"} / Kun: ${
                k.kunyomi.join(", ") || "-"
              } — Từ ghép: ${k.compounds[0]?.word ?? ""}(${k.compounds[0]?.reading ?? ""})`
          )
          .join("\n"),
        points: 25,
        gridBoxes: difficulty === "easy" ? 10 : 20,
      },
    ];

    sections.push({
      title: "PHẦN II. HÁN TỰ (漢字)",
      subtitle: "Tập viết Kanji chuẩn nét trên khung ô ly Genkouyoushi và ghép từ vựng.",
      items,
    });
  }

  // 3. Grammar & Translation Section
  if (config.includeGrammar && (allGrammar.length > 0 || allEssays.length > 0)) {
    const items: EssayPromptItem[] = [];
    const matchingGrammarEssays = allEssays.filter(
      (e) =>
        (e.category === "grammar" || e.category === "translation") &&
        (difficulty === "hard" || e.difficulty !== "hard")
    );

    if (matchingGrammarEssays.length > 0) {
      items.push(...matchingGrammarEssays.slice(0, 2));
    }

    allGrammar.slice(0, difficulty === "hard" ? 3 : 2).forEach((g, idx) => {
      items.push({
        id: `auto-g-${idx}`,
        category: "grammar",
        difficulty,
        question:
          difficulty === "easy"
            ? `Đặt 1 câu tiếng Nhật sử dụng mẫu ngữ pháp 「${g.pattern}」 (${g.meaning}).`
            : `Giải thích ngắn sắc thái và đặt 2 câu tiếng Nhật hoàn chỉnh (khẳng định & phủ định/nghi vấn) với mẫu 「${g.pattern}」.`,
        hint: difficulty === "easy" ? `Cấu trúc: ${g.formation}` : undefined,
        answer: g.examples.map((ex) => `${ex.jp} (${ex.vi})`).join("\n"),
        points: 15,
        gridBoxes: 20,
      });
    });

    sections.push({
      title: "PHẦN III. NGỮ PHÁP & DỊCH CÂU (文法・翻訳)",
      subtitle: "Vận dụng các mẫu câu giao tiếp thực tế theo giáo trình Dekiru Nihongo.",
      items,
    });
  }

  // 4. Writing / Sakubun Section
  if (config.includeWriting) {
    const writingFromBank = allEssays.filter((e) => e.category === "writing");
    const items: EssayPromptItem[] = writingFromBank.length
      ? writingFromBank.slice(0, 1)
      : [
          {
            id: "auto-w-1",
            category: "writing",
            difficulty,
            question:
              difficulty === "easy"
                ? "Viết 3–4 câu tiếng Nhật ngắn theo chủ đề bài học đã chọn (có thể viết bằng Hiragana hoặc Kanji đã học)."
                : difficulty === "medium"
                ? "Viết một đoạn hội thoại hoặc đoạn văn 5–6 câu tiếng Nhật sử dụng ít nhất 3 từ vựng và 2 mẫu ngữ pháp trong phạm vi ôn tập."
                : "Viết bài tiểu luận ngắn (作文 — 8 đến 10 câu, không dùng Furigana) trình bày quan điểm cá nhân liên quan đến chủ đề các bài học đã chọn.",
            answer:
              "Bài viết tự luận chấm theo tiêu chí: Đúng ngữ pháp (40%), Dùng từ vựng & Kanji chuẩn (30%), Mạch lạc tự nhiên (30%).",
            points: 25,
            gridBoxes: difficulty === "hard" ? 60 : 40,
          },
        ];

    sections.push({
      title: "PHẦN IV. TỰ LUẬN VIẾT ĐOẠN (作文)",
      subtitle: "Viết vào khung ô ly tiếng Nhật chuẩn (mỗi ô 1 ký tự, kể cả dấu chấm 「。」 và dấu phẩy 「、」).",
      items,
    });
  }

  const totalPoints = sections.reduce(
    (sum, s) => sum + s.items.reduce((acc, item) => acc + item.points, 0),
    0
  );

  const difficultyMeta: Record<
    DifficultyLevel,
    { label: string; duration: number; furigana: string }
  > = {
    easy: {
      label: "Cơ bản (Dễ — Có gợi ý & Furigana)",
      duration: 30,
      furigana: "Hiển thị đầy đủ gợi ý & cấu trúc mẫu",
    },
    medium: {
      label: "Chuẩn Dekiru (Trung bình — Tự luận cân bằng)",
      duration: 45,
      furigana: "Ẩn Furigana ở từ vựng đã học",
    },
    hard: {
      label: "Nâng cao (Khó — Full Tự luận chuẩn JLPT/Sakubun)",
      duration: 60,
      furigana: "Không Furigana, yêu cầu viết Kanji chuẩn & viết đoạn",
    },
  };

  const lessonNums = lessons.map((l) => `Bài ${l.lessonNumber}`).join(", ");
  const code = `DK-${difficulty.slice(0, 1).toUpperCase()}${String(shuffleSeed % 900 + 100)}`;

  return {
    examCode: code,
    bookTitle: config.bookTitle,
    lessonSummary: lessonNums || "Chưa chọn bài",
    difficulty,
    difficultyLabel: difficultyMeta[difficulty].label,
    durationMinutes: difficultyMeta[difficulty].duration,
    totalPoints: totalPoints || 100,
    furiganaPolicy: difficultyMeta[difficulty].furigana,
    sections,
  };
}
