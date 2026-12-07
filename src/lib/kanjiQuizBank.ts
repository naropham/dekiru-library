import type { KanjiItem, LessonData } from "@/types/dekiru";
import { getBookBySlug } from "@/data/books";
import {
  buildShuffledOptions,
  cleanReadingBase,
  createSeededRng,
  generateCompoundKanjiTraps,
  generatePhoneticTraps,
  getLookAlikeKanji,
  randomShuffle,
  seededShuffle,
} from "@/lib/jlptTrapEngine";
import { extractUniqueKanji, getBookWordKanjiAnatomy, hasKanji } from "@/data/kanjiAnatomy";
import type { QuizDifficultyFilter } from "@/lib/vocabQuizBank";
import {
  type StructuredExplanation,
  diagnoseKanjiWordTrapError,
  diagnosePhoneticTrapError,
} from "@/lib/quizExplanation";
import {
  N5N4_KANJI_SENTENCES,
  type AuthenticKanjiSentenceItem,
} from "@/data/jlpt/n5n4AuthenticBank";
import { N3_KANJI_TIERED_EXAM_BANK } from "@/data/jlpt/n3KanjiExamBank";
import type { N3KanjiSentenceQuestion } from "@/data/jlpt/types";

export type KanjiQuestionType =
  | "mondai1_reading"
  | "mondai2_writing"
  | "lookalike_trap"
  | "onyomi_meaning";

export interface KanjiBankQuestion {
  id: string;
  type: KanjiQuestionType;
  typeLabel: string;
  badge: string;
  isTricky: boolean;
  trapNote?: string;
  prompt: string;
  /** Câu tiếng Nhật chuẩn JLPT có phần gạch chân (chỉ dùng câu thật, KHÔNG ghép bậy) */
  sentenceBefore?: string;
  sentenceTarget?: string;
  sentenceAfter?: string;
  /** Hiển thị chữ Kanji / Hán Việt lớn (khi câu hỏi kiểm tra trực tiếp từ/chữ đơn lẻ) */
  heroMain?: string;
  heroSub?: string;
  speakText?: string;
  options: string[];
  correctIndex: number;
  /** Từ/chữ trọng tâm để hiển thị cấu tạo Kanji sau khi trả lời */
  focusKanjiWord: string;
  explanation: string;
  explanationDetail?: StructuredExplanation;
}

export const KANJI_QUESTION_TYPE_META: Record<
  KanjiQuestionType,
  { label: string; shortLabel: string; color: string }
> = {
  mondai1_reading: {
    label: "問題1 • Cách đọc Kanji",
    shortLabel: "問題1 Đọc Kanji",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  mondai2_writing: {
    label: "問題2 • Chọn mặt chữ Kanji",
    shortLabel: "問題2 Chọn Kanji",
    color: "bg-rose-100 text-rose-900 border-rose-200",
  },
  lookalike_trap: {
    label: "Bẫy Kanji anh em sinh đôi",
    shortLabel: "Bẫy giống nét",
    color: "bg-amber-100 text-amber-950 border-amber-300",
  },
  onyomi_meaning: {
    label: "Hán Việt & Âm On / Kun",
    shortLabel: "Hán Việt & On/Kun",
    color: "bg-violet-100 text-violet-900 border-violet-200",
  },
};

export const ALL_KANJI_QUESTION_TYPES: KanjiQuestionType[] = [
  "mondai1_reading",
  "mondai2_writing",
  "lookalike_trap",
  "onyomi_meaning",
];

interface WordSeed {
  word: string;
  reading: string;
  meaning: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  sentenceVi?: string;
  fromCurrentLesson: boolean;
}

interface UnifiedAuthenticKanji {
  id: string;
  mondai: 1 | 2;
  before: string;
  target: string;
  after: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  word: string;
  reading: string;
  meaningVi: string;
  translationVi: string;
  explanation: string;
}

function cleanSurface(raw: string): string {
  return raw
    .replace(/［[^］]*］/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/（な）/g, "")
    .replace(/\(な\)/g, "")
    .replace(/・する/g, "する")
    .replace(/・します/g, "します")
    .replace(/[（）()～〜]/g, "")
    .trim();
}

function shuffleWithIndexMap<T>(
  items: T[],
  rng: () => number
): { shuffled: T[]; indexMap: number[] } {
  const indexed = items.map((item, origIdx) => ({ item, origIdx }));
  const mixed = seededShuffle(indexed, rng);
  return {
    shuffled: mixed.map((x) => x.item),
    indexMap: mixed.map((x) => x.origIdx),
  };
}

function normalizeN3Kanji(q: N3KanjiSentenceQuestion): UnifiedAuthenticKanji {
  const correctOpt = q.options[q.correctIndex];
  return {
    id: q.id,
    mondai: q.mondai,
    before: q.before,
    target: q.target,
    after: q.after,
    options: q.options,
    correctIndex: q.correctIndex,
    word: q.mondai === 1 ? q.target : correctOpt,
    reading: q.mondai === 1 ? correctOpt : q.target,
    meaningVi: q.meaningVi,
    translationVi: q.translationVi,
    explanation: q.explanation,
  };
}

function normalizeN5N4Kanji(q: AuthenticKanjiSentenceItem): UnifiedAuthenticKanji {
  return {
    id: q.id,
    mondai: q.mondai,
    before: q.before,
    target: q.target,
    after: q.after,
    options: q.options,
    correctIndex: q.correctIndex,
    word: q.word,
    reading: q.reading,
    meaningVi: q.meaningVi,
    translationVi: q.translationVi,
    explanation: q.explanation,
  };
}

const KANJI_BANK_CACHE = new Map<string, KanjiBankQuestion[]>();

/**
 * Xây dựng ngân hàng CHÍNH XÁC 200 câu Trắc nghiệm Kanji chuẩn đề JLPT cho MỖI BÀI HỌC:
 * - 100 câu Chuẩn JLPT (isTricky: false)
 * - 100 câu Bẫy cực lừa (isTricky: true)
 * - KHÔNG dùng khung câu ghép gượng ép (chỉ hiển thị câu thật từ bài/sách & đề JLPT viết tay; từ không có câu thật sẽ hỏi trực tiếp sắc nét)
 * - Chống lặp nghiêm ngặt trên toàn bộ 200 câu!
 *
 * Phân bổ:
 * 1. 問題1: Cách đọc Kanji (60 = 30 chuẩn + 30 bẫy ngữ âm)
 * 2. 問題2: Chọn mặt chữ Kanji (60 = 30 chuẩn + 30 bẫy tráo mặt chữ)
 * 3. Bẫy Kanji anh em sinh đôi & Soi từ viết sai (40 = 15 chuẩn + 25 bẫy)
 * 4. Hán Việt & Âm On/Kun (40 = 25 chuẩn + 15 bẫy)
 */
export function getKanjiQuestionBank(lesson: LessonData): KanjiBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-k202`;
  const cached = KANJI_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonKanji = lesson.kanji;
  const lessonVocab = lesson.vocab;
  if (!lessonKanji.length && !lessonVocab.length) return [];

  const isElementaryBook = lesson.bookSlug === "so-cap";
  const book = getBookBySlug(lesson.bookSlug);

  // Cumulative sibling lessons: earlier lessons (closest first), then later lessons
  const siblingLessons: LessonData[] = book
    ? [
        ...book.lessons
          .filter((l) => l.lessonNumber < lesson.lessonNumber)
          .sort((a, b) => b.lessonNumber - a.lessonNumber),
        ...book.lessons
          .filter((l) => l.lessonNumber > lesson.lessonNumber)
          .sort((a, b) => a.lessonNumber - b.lessonNumber),
      ]
    : [];

  const allLessonsOrdered: LessonData[] = [lesson, ...siblingLessons];
  const allBookKanji: KanjiItem[] = allLessonsOrdered.flatMap((l) => l.kanji);
  const allBookKanjiChars = Array.from(new Set(allBookKanji.map((k) => k.char)));

  // Deduplicated KanjiItem list (current lesson first, then cumulative book)
  const orderedUniqueKanjiItems: KanjiItem[] = [];
  const seenKChar = new Set<string>();
  for (const k of allBookKanji) {
    if (!seenKChar.has(k.char)) {
      seenKChar.add(k.char);
      orderedUniqueKanjiItems.push(k);
    }
  }

  const kanjiItemMap = new Map<string, KanjiItem>();
  for (const k of orderedUniqueKanjiItems) {
    kanjiItemMap.set(k.char, k);
  }

  const seed =
    lesson.lessonNumber * 19381 +
    (lesson.bookSlug === "so-cap" ? 313 : lesson.bookSlug === "so-trung-cap" ? 617 : 911);
  const rng = createSeededRng(seed);

  // Search ONLY real sentences in current lesson first, then sibling lessons
  const findRealSentenceSplit = (
    target: string,
    searchLessons: LessonData[]
  ): [string, string, string] | null => {
    if (target.length < 2 && !hasKanji(target)) return null;
    for (const src of searchLessons) {
      for (const v of src.vocab) {
        if (v.exampleJp && v.exampleJp.includes(target)) {
          const idx = v.exampleJp.indexOf(target);
          return [
            v.exampleJp.slice(0, idx),
            v.exampleJp.slice(idx + target.length),
            v.exampleVi || "",
          ];
        }
      }
      for (const g of src.grammar) {
        for (const ex of g.examples) {
          if (ex.jp && ex.jp.includes(target)) {
            const idx = ex.jp.indexOf(target);
            return [ex.jp.slice(0, idx), ex.jp.slice(idx + target.length), ex.vi || ""];
          }
        }
      }
      for (const d of src.dialogues ?? []) {
        for (const l of d.lines) {
          if (l.jp && l.jp.includes(target)) {
            const idx = l.jp.indexOf(target);
            return [l.jp.slice(0, idx), l.jp.slice(idx + target.length), l.vi || ""];
          }
        }
      }
    }
    return null;
  };

  // Build unique WordSeeds: current lesson first, then cumulative sibling lessons
  const wordSeedMap = new Map<string, WordSeed>();
  const addWordSeed = (
    rawWord: string,
    rawReading: string,
    meaning: string,
    fromCurrentLesson: boolean,
    searchPool: LessonData[]
  ) => {
    const word = cleanSurface(rawWord);
    const reading = cleanReadingBase(rawReading);
    if (!word || !reading || !hasKanji(word) || word === reading) return;
    if (wordSeedMap.has(word)) return;
    const split = findRealSentenceSplit(word, searchPool);
    wordSeedMap.set(word, {
      word,
      reading,
      meaning,
      sentenceBefore: split ? split[0] : undefined,
      sentenceAfter: split ? split[1] : undefined,
      sentenceVi: split && split[2] ? split[2] : undefined,
      fromCurrentLesson,
    });
  };

  // 1) Current lesson compounds & Kanji vocab
  const currentOnly = [lesson];
  const currentPlusNear = [lesson, ...siblingLessons.slice(0, 6)];
  for (const k of lessonKanji) {
    for (const c of k.compounds) {
      addWordSeed(c.word, c.reading, c.meaning, true, currentPlusNear);
    }
  }
  for (const v of lessonVocab) {
    addWordSeed(v.kanji, v.kana, v.meaning, true, currentOnly);
  }
  // 2) Cumulative sibling book compounds & Kanji vocab (up to 160 unique words total)
  for (const sl of siblingLessons) {
    if (wordSeedMap.size >= 160) break;
    for (const k of sl.kanji) {
      for (const c of k.compounds) {
        addWordSeed(c.word, c.reading, c.meaning, false, [sl]);
      }
    }
    for (const v of sl.vocab) {
      addWordSeed(v.kanji, v.kana, v.meaning, false, [sl]);
    }
  }

  const allWordSeeds = Array.from(wordSeedMap.values());
  const currentLessonWordSeeds = seededShuffle(
    allWordSeeds.filter((w) => w.fromCurrentLesson),
    rng
  );
  const siblingWordSeeds = seededShuffle(
    allWordSeeds.filter((w) => !w.fromCurrentLesson),
    rng
  );
  const orderedWordSeeds = [...currentLessonWordSeeds, ...siblingWordSeeds];

  const seedByReading = new Map<string, WordSeed>();
  const seedByWord = new Map<string, WordSeed>();
  for (const ws of allWordSeeds) {
    if (!seedByReading.has(ws.reading)) seedByReading.set(ws.reading, ws);
    if (!seedByWord.has(ws.word)) seedByWord.set(ws.word, ws);
  }
  for (const k of allBookKanji) {
    for (const c of k.compounds) {
      const r = cleanReadingBase(c.reading);
      const w = cleanSurface(c.word);
      if (r && !seedByReading.has(r)) {
        seedByReading.set(r, { word: w, reading: r, meaning: c.meaning, fromCurrentLesson: false });
      }
      if (w && !seedByWord.has(w)) {
        seedByWord.set(w, { word: w, reading: r, meaning: c.meaning, fromCurrentLesson: false });
      }
    }
  }

  const allReadingsPool = Array.from(
    new Set([
      ...allWordSeeds.map((w) => w.reading),
      ...allBookKanji.flatMap((k) => k.compounds.map((c) => cleanReadingBase(c.reading))),
    ])
  ).filter((r) => r.length >= 2);
  const allWordsPool = Array.from(
    new Set([
      ...allWordSeeds.map((w) => w.word),
      ...allBookKanji.flatMap((k) => k.compounds.map((c) => cleanSurface(c.word))),
    ])
  ).filter((w) => hasKanji(w));

  // Authentic hand-written JLPT Kanji sentences (30 N5/N4 + 84 N3 = 114 total)
  const n5n4M1 = seededShuffle(
    N5N4_KANJI_SENTENCES.filter((q) => q.mondai === 1).map(normalizeN5N4Kanji),
    rng
  );
  const n5n4M2 = seededShuffle(
    N5N4_KANJI_SENTENCES.filter((q) => q.mondai === 2).map(normalizeN5N4Kanji),
    rng
  );
  const n3M1 = seededShuffle(
    N3_KANJI_TIERED_EXAM_BANK.filter((q) => q.mondai === 1).map(normalizeN3Kanji),
    rng
  );
  const n3M2 = seededShuffle(
    N3_KANJI_TIERED_EXAM_BANK.filter((q) => q.mondai === 2).map(normalizeN3Kanji),
    rng
  );

  const authenticM1Pool = isElementaryBook ? [...n5n4M1, ...n3M1] : [...n3M1, ...n5n4M1];
  const authenticM2Pool = isElementaryBook ? [...n5n4M2, ...n3M2] : [...n3M2, ...n5n4M2];

  const bank: KanjiBankQuestion[] = [];

  // Helper: Build M1 Question from WordSeed (uses real sentence if available, otherwise clean heroMain — NEVER fake sentence frame!)
  const makeSeedM1Question = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const distractors = isTricky
      ? [
          ...generatePhoneticTraps(item.reading, rng),
          ...seededShuffle(allReadingsPool.filter((r) => r !== item.reading), rng),
        ]
      : seededShuffle(allReadingsPool.filter((r) => r !== item.reading), rng);

    const { options, correctIndex } = buildShuffledOptions(item.reading, distractors, rng);
    const anatomySummary = getBookWordKanjiAnatomy(item.word, item.meaning, lessonKanji)
      .map((a) => `${a.char}(${a.hanViet})`)
      .join(" + ");

    const hasRealSent = item.sentenceBefore !== undefined && item.sentenceAfter !== undefined;
    const fullJp = hasRealSent ? `${item.sentenceBefore}${item.word}${item.sentenceAfter}` : undefined;

    return {
      id: `${cacheKey}-m1-${idxNum}`,
      type: "mondai1_reading",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
      badge: isTricky ? "問題1 • Bẫy trường âm / xúc âm" : "問題1 • Cách đọc Kanji",
      isTricky,
      trapNote: isTricky
        ? "Bẫy kinh điển JLPT 問題1: cố tình thêm/bớt trường âm う・い, xúc âm っ, ảo âm ゃゅょ hoặc biến âm!"
        : undefined,
      prompt: hasRealSent
        ? isTricky
          ? "Chọn cách đọc CHÍNH XÁC của phần gạch chân (cẩn thận bẫy trường âm・xúc âm・biến âm):"
          : "Chọn cách đọc Hiragana đúng của từ Kanji được gạch chân:"
        : isTricky
          ? "Chọn cách đọc CHÍNH XÁC của từ Kanji dưới đây (cẩn thận trường âm・xúc âm・biến âm):"
          : "Chọn cách đọc Hiragana đúng của từ Kanji dưới đây:",
      sentenceBefore: hasRealSent ? item.sentenceBefore : undefined,
      sentenceTarget: hasRealSent ? item.word : undefined,
      sentenceAfter: hasRealSent ? item.sentenceAfter : undefined,
      heroMain: hasRealSent ? undefined : item.word,
      heroSub: hasRealSent ? undefined : `Nghĩa: ${item.meaning}`,
      speakText: item.reading,
      options,
      correctIndex,
      focusKanjiWord: item.word,
      explanation: `「${item.word}」(${anatomySummary}) đọc chuẩn là 「${item.reading}」 — nghĩa: "${item.meaning}".`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word} → ${item.reading} (${anatomySummary})`,
        sentenceMeaningVi: item.sentenceVi || undefined,
        coreReason: `Từ 「${item.word}」 (${anatomySummary}) có nghĩa là "${item.meaning}", cách đọc Hiragana chuẩn là 「${item.reading}」.`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return {
              option: opt,
              isCorrect: true,
              reason: `Cách đọc chuẩn xác của 「${item.word}」 (${item.meaning}).`,
            };
          }
          const other = seedByReading.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason:
              other && other.word !== item.word
                ? `Là cách đọc của từ khác 「${other.word}」 (${other.meaning}), không phải 「${item.word}」.`
                : diagnosePhoneticTrapError(item.reading, opt),
          };
        }),
      },
    };
  };

  const makeAuthenticM1Question = (
    item: UnifiedAuthenticKanji,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const fullJp = `${item.before}${item.target}${item.after}`;
    const anatomySummary = getBookWordKanjiAnatomy(item.word, item.meaningVi, lessonKanji)
      .map((a) => `${a.char}(${a.hanViet})`)
      .join(" + ");

    return {
      id: `${cacheKey}-m1-${idxNum}`,
      type: "mondai1_reading",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
      badge: isTricky ? "問題1 • Bẫy đọc JLPT thực chiến" : "問題1 • Đọc Kanji trong câu",
      isTricky,
      trapNote: isTricky
        ? "Câu chuẩn đề thi JLPT 問題1 — bẫy trường âm, xúc âm và biến âm thực chiến!"
        : undefined,
      prompt: isTricky
        ? "Chọn cách đọc CHÍNH XÁC của từ gạch chân trong câu (cẩn thận bẫy đề thi JLPT):"
        : "Chọn cách đọc Hiragana đúng của từ Kanji gạch chân trong câu:",
      sentenceBefore: item.before,
      sentenceTarget: item.target,
      sentenceAfter: item.after,
      speakText: item.reading,
      options: shuffled,
      correctIndex: newCorrectIdx,
      focusKanjiWord: item.word,
      explanation: `「${item.word}」(${anatomySummary}) đọc là 「${item.reading}」 (${item.meaningVi}). ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word} → ${item.reading} (${anatomySummary})`,
        sentenceMeaningVi: item.translationVi,
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, idx) =>
          idx === newCorrectIdx
            ? {
                option: opt,
                isCorrect: true,
                reason: `Cách đọc chuẩn của 「${item.word}」 (${item.meaningVi}).`,
              }
            : {
                option: opt,
                isCorrect: false,
                reason: diagnosePhoneticTrapError(item.reading, opt),
              }
        ),
      },
    };
  };

  // Helper: Build M2 Question from WordSeed (real sentence OR clean heroMain — NEVER fake sentence frame!)
  const makeSeedM2Question = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const compoundTraps = isTricky
      ? generateCompoundKanjiTraps(item.word, rng, allBookKanjiChars)
      : [];
    const standardOthers = seededShuffle(
      allWordsPool.filter((w) => w !== item.word),
      rng
    );
    const distractors = isTricky ? [...compoundTraps, ...standardOthers] : standardOthers;
    const { options, correctIndex } = buildShuffledOptions(item.word, distractors, rng);
    const anatomySummary = getBookWordKanjiAnatomy(item.word, item.meaning, lessonKanji)
      .map((a) => `${a.char}(${a.hanViet})`)
      .join(" + ");

    const hasRealSent = item.sentenceBefore !== undefined && item.sentenceAfter !== undefined;
    const fullJp = hasRealSent ? `${item.sentenceBefore}${item.word}${item.sentenceAfter}` : undefined;

    return {
      id: `${cacheKey}-m2-${idxNum}`,
      type: "mondai2_writing",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai2_writing.label,
      badge: isTricky ? "問題2 • Bẫy tráo mặt chữ" : "問題2 • Chọn chữ Kanji",
      isTricky,
      trapNote: isTricky
        ? "3 đáp án nhiễu đã bị tráo 1 chữ Kanji anh em gần giống nét — soi kỹ bộ thủ!"
        : undefined,
      prompt: hasRealSent
        ? isTricky
          ? `Chọn chữ Kanji viết ĐÚNG cho phần gạch chân 「${item.reading}」 (bẫy mặt chữ cực giống nhau):`
          : `Chọn chữ Kanji đúng tương ứng với phần gạch chân 「${item.reading}」:`
        : isTricky
          ? `Chọn chữ Kanji viết ĐÚNG cho cách đọc sau (bẫy mặt chữ cực giống nhau):`
          : `Chọn chữ Kanji đúng tương ứng với từ dưới đây:`,
      sentenceBefore: hasRealSent ? item.sentenceBefore : undefined,
      sentenceTarget: hasRealSent ? item.reading : undefined,
      sentenceAfter: hasRealSent ? item.sentenceAfter : undefined,
      heroMain: hasRealSent ? undefined : item.reading,
      heroSub: hasRealSent ? undefined : `Nghĩa: ${item.meaning}`,
      speakText: item.reading,
      options,
      correctIndex,
      focusKanjiWord: item.word,
      explanation: `「${item.reading}」(${item.meaning}) viết chuẩn là 「${item.word}」 (${anatomySummary}).`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word}（${item.reading}）= ${anatomySummary}`,
        sentenceMeaningVi: item.sentenceVi || undefined,
        coreReason: `Từ 「${item.reading}」 mang nghĩa "${item.meaning}" được viết chuẩn bằng 「${item.word}」 (${anatomySummary}).`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return {
              option: opt,
              isCorrect: true,
              reading: item.reading,
              reason: `Mặt chữ Kanji chuẩn xác cho nghĩa "${item.meaning}" (${anatomySummary}).`,
            };
          }
          const realOther = seedByWord.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reading: realOther?.reading,
            reason:
              realOther && realOther.word !== item.word
                ? `Là từ khác mang nghĩa "${realOther.meaning}" (${realOther.reading}), không khớp 「${item.reading}」.`
                : diagnoseKanjiWordTrapError(item.word, opt, lessonKanji),
          };
        }),
      },
    };
  };

  const makeAuthenticM2Question = (
    item: UnifiedAuthenticKanji,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const fullJp = `${item.before}${item.word}${item.after}`;
    const anatomySummary = getBookWordKanjiAnatomy(item.word, item.meaningVi, lessonKanji)
      .map((a) => `${a.char}(${a.hanViet})`)
      .join(" + ");

    return {
      id: `${cacheKey}-m2-${idxNum}`,
      type: "mondai2_writing",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai2_writing.label,
      badge: isTricky ? "問題2 • Bẫy mặt chữ JLPT thực chiến" : "問題2 • Viết Kanji trong câu",
      isTricky,
      trapNote: isTricky
        ? "Câu chuẩn đề thi JLPT 問題2 — 3 phương án nhiễu là chữ Kanji gần nét rất dễ sập bẫy!"
        : undefined,
      prompt: isTricky
        ? `Chọn chữ Kanji viết ĐÚNG cho phần gạch chân 「${item.target}」 (cẩn thận bẫy chữ na ná):`
        : `Chọn chữ Kanji đúng tương ứng với phần gạch chân 「${item.target}」:`,
      sentenceBefore: item.before,
      sentenceTarget: item.target,
      sentenceAfter: item.after,
      speakText: item.reading,
      options: shuffled,
      correctIndex: newCorrectIdx,
      focusKanjiWord: item.word,
      explanation: `「${item.target}」(${item.meaningVi}) viết đúng là 「${item.word}」 (${anatomySummary}). ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word}（${item.reading}）= ${anatomySummary}`,
        sentenceMeaningVi: item.translationVi,
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, idx) =>
          idx === newCorrectIdx
            ? {
                option: opt,
                isCorrect: true,
                reading: item.reading,
                reason: `Mặt chữ Kanji chuẩn xác cho nghĩa "${item.meaningVi}" (${anatomySummary}).`,
              }
            : {
                option: opt,
                isCorrect: false,
                reason: diagnoseKanjiWordTrapError(item.word, opt, lessonKanji),
              }
        ),
      },
    };
  };

  // =========================================================================
  // 1. 問題1: CÁCH ĐỌC KANJI (60 CÂU = 30 CHUẨN + 30 BẪY — KHÔNG TRÙNG TỪ!)
  // =========================================================================
  const usedM1Words = new Set<string>();
  let m1SeedCursor = 0;
  let m1AuthCursor = 0;

  const takeNextM1Seed = (): WordSeed | null => {
    while (m1SeedCursor < orderedWordSeeds.length) {
      const ws = orderedWordSeeds[m1SeedCursor++];
      if (!usedM1Words.has(ws.word)) {
        usedM1Words.add(ws.word);
        return ws;
      }
    }
    return null;
  };
  const takeNextM1Auth = (): UnifiedAuthenticKanji | null => {
    while (m1AuthCursor < authenticM1Pool.length) {
      const aq = authenticM1Pool[m1AuthCursor++];
      if (!usedM1Words.has(aq.word)) {
        usedM1Words.add(aq.word);
        return aq;
      }
    }
    return null;
  };

  let m1Counter = 0;
  // 30 Standard M1: mix current-lesson words (up to 16) + authentic JLPT sentences + sibling book words
  for (let i = 0; i < 30; i += 1) {
    m1Counter += 1;
    if (i < 16) {
      const ws = takeNextM1Seed();
      if (ws) {
        bank.push(makeSeedM1Question(ws, false, m1Counter));
        continue;
      }
    }
    const aq = takeNextM1Auth();
    if (aq) {
      bank.push(makeAuthenticM1Question(aq, false, m1Counter));
    } else {
      const ws = takeNextM1Seed();
      if (ws) bank.push(makeSeedM1Question(ws, false, m1Counter));
    }
  }

  // 30 Tricky M1: prioritize authentic JLPT M1 trap sentences (up to 20) + unique tricky phonetic traps on lesson/book words
  for (let i = 0; i < 30; i += 1) {
    m1Counter += 1;
    if (i < 20) {
      const aq = takeNextM1Auth();
      if (aq) {
        bank.push(makeAuthenticM1Question(aq, true, m1Counter));
        continue;
      }
    }
    const ws = takeNextM1Seed();
    if (ws) {
      bank.push(makeSeedM1Question(ws, true, m1Counter));
    } else {
      const aq = takeNextM1Auth();
      if (aq) bank.push(makeAuthenticM1Question(aq, true, m1Counter));
    }
  }

  // =========================================================================
  // 2. 問題2: CHỌN MẶT CHỮ KANJI (60 CÂU = 30 CHUẨN + 30 BẪY — KHÔNG TRÙNG TỪ!)
  // =========================================================================
  const usedM2Words = new Set<string>();
  const orderedM2Seeds = [
    ...seededShuffle(currentLessonWordSeeds, rng),
    ...seededShuffle(siblingWordSeeds, rng),
  ];
  let m2SeedCursor = 0;
  let m2AuthCursor = 0;

  const takeNextM2Seed = (): WordSeed | null => {
    while (m2SeedCursor < orderedM2Seeds.length) {
      const ws = orderedM2Seeds[m2SeedCursor++];
      if (!usedM2Words.has(ws.word)) {
        usedM2Words.add(ws.word);
        return ws;
      }
    }
    return null;
  };
  const takeNextM2Auth = (): UnifiedAuthenticKanji | null => {
    while (m2AuthCursor < authenticM2Pool.length) {
      const aq = authenticM2Pool[m2AuthCursor++];
      if (!usedM2Words.has(aq.word)) {
        usedM2Words.add(aq.word);
        return aq;
      }
    }
    return null;
  };

  let m2Counter = 0;
  // 30 Standard M2
  for (let i = 0; i < 30; i += 1) {
    m2Counter += 1;
    if (i < 16) {
      const ws = takeNextM2Seed();
      if (ws) {
        bank.push(makeSeedM2Question(ws, false, m2Counter));
        continue;
      }
    }
    const aq = takeNextM2Auth();
    if (aq) {
      bank.push(makeAuthenticM2Question(aq, false, m2Counter));
    } else {
      const ws = takeNextM2Seed();
      if (ws) bank.push(makeSeedM2Question(ws, false, m2Counter));
    }
  }

  // 30 Tricky M2
  for (let i = 0; i < 30; i += 1) {
    m2Counter += 1;
    if (i < 22) {
      const aq = takeNextM2Auth();
      if (aq) {
        bank.push(makeAuthenticM2Question(aq, true, m2Counter));
        continue;
      }
    }
    const ws = takeNextM2Seed();
    if (ws) {
      bank.push(makeSeedM2Question(ws, true, m2Counter));
    } else {
      const aq = takeNextM2Auth();
      if (aq) bank.push(makeAuthenticM2Question(aq, true, m2Counter));
    }
  }

  // =========================================================================
  // 3. BẪY KANJI ANH EM SINH ĐÔI & SOI LỖI VIẾT SAI (40 CÂU = 15 CHUẨN + 25 BẪY)
  // RÚT TỪ BÀI HIỆN TẠI TRƯỚC RỒI TỚI SÁCH TÍCH LŨY — KHÔNG LẶP CHỮ!
  // =========================================================================
  const orderedSingleKanjiChars = Array.from(
    new Set([
      ...seededShuffle(lessonKanji.map((k) => k.char), rng),
      ...seededShuffle(currentLessonWordSeeds.flatMap((w) => extractUniqueKanji(w.word)), rng),
      ...seededShuffle(allBookKanjiChars, rng),
    ])
  );

  const uniqueCompoundSeeds = orderedWordSeeds.filter(
    (w) => extractUniqueKanji(w.word).length >= 2
  );
  const usedSingleStd = new Set<string>();
  const usedSingleTricky = new Set<string>();
  const usedMutantVictims = new Set<string>();

  let laCounter = 0;

  // 15 Standard: 15 distinct single Kanji -> identify by HanViet & components
  for (let i = 0; i < 15; i += 1) {
    const ch =
      orderedSingleKanjiChars.find((c) => !usedSingleStd.has(c)) ??
      orderedSingleKanjiChars[i % Math.max(1, orderedSingleKanjiChars.length)];
    if (!ch) break;
    usedSingleStd.add(ch);
    laCounter += 1;
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    const kItem = kanjiItemMap.get(ch);
    const distractors = seededShuffle(
      allBookKanjiChars.filter((c) => c !== ch),
      rng
    );
    const { options, correctIndex } = buildShuffledOptions(ch, distractors, rng);

    bank.push({
      id: `${cacheKey}-la-${laCounter}`,
      type: "lookalike_trap",
      typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
      badge: "Nhận diện bộ thủ Kanji",
      isTricky: false,
      prompt: "Chữ Kanji nào khớp với cấu tạo bộ thủ & âm Hán Việt dưới đây?",
      heroMain: anatomy.hanViet,
      heroSub: `Bộ thủ: ${anatomy.components}`,
      options,
      correctIndex,
      focusKanjiWord: ch,
      explanation: `Chữ 「${ch}」 (${anatomy.hanViet}${
        kItem ? ` — ${kItem.meaning}` : ""
      }): ${anatomy.components}. Cách nhớ: ${anatomy.mnemonic}`,
      explanationDetail: {
        readingGuide: `${ch} — Hán Việt: ${anatomy.hanViet}${kItem ? ` (${kItem.meaning})` : ""}`,
        coreReason: `Chữ 「${ch}」 có cấu tạo ${anatomy.components}. Cách nhớ: ${anatomy.mnemonic}`,
        optionAnalyses: options.map((opt, idx) => {
          const an = getBookWordKanjiAnatomy(opt, undefined, lessonKanji)[0];
          const ki = kanjiItemMap.get(opt);
          return {
            option: opt,
            isCorrect: idx === correctIndex,
            reading: an.hanViet,
            reason:
              idx === correctIndex
                ? `Khớp bộ thủ: ${an.components}${ki ? ` (${ki.meaning})` : ""}.`
                : `Chữ này là ${an.hanViet}${ki ? ` (${ki.meaning})` : ""} — cấu tạo: ${an.components}.`,
          };
        }),
      },
    });
  }

  // 25 Tricky: 12 unique "Soi từ viết sai" + 13 unique "Bẫy 4 chữ giống nét"
  for (let t = 0; t < 25; t += 1) {
    laCounter += 1;
    const wantSpotError = t < 12 && uniqueCompoundSeeds.length >= 4;
    if (wantSpotError) {
      const victim = uniqueCompoundSeeds.find((w) => !usedMutantVictims.has(w.word));
      if (victim) {
        const fakeMutant = generateCompoundKanjiTraps(victim.word, rng, allBookKanjiChars)[0];
        if (fakeMutant && fakeMutant !== victim.word) {
          usedMutantVictims.add(victim.word);
          const threeReal = seededShuffle(
            uniqueCompoundSeeds.filter((w) => w.word !== victim.word),
            rng
          )
            .slice(0, 3)
            .map((p) => p.word);
          const { options, correctIndex } = buildShuffledOptions(fakeMutant, threeReal, rng);

          bank.push({
            id: `${cacheKey}-la-${laCounter}`,
            type: "lookalike_trap",
            typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
            badge: "⚡ Soi từ Kanji bị viết SAI",
            isTricky: true,
            trapNote: "Có ĐÚNG 1 từ bị tráo 1 chữ Kanji anh em sinh đôi — đọc kỹ từng nét!",
            prompt: "Trong 4 từ ghép sau, từ nào bị VIẾT SAI mặt chữ Kanji?",
            options,
            correctIndex,
            focusKanjiWord: victim.word,
            explanation: `Từ viết SAI là 「${fakeMutant}」! Viết đúng phải là 「${victim.word}」 (${victim.reading} — ${victim.meaning}).`,
            explanationDetail: {
              readingGuide: `Từ viết đúng phải là: ${victim.word}（${victim.reading}）= ${victim.meaning}`,
              coreReason: `「${fakeMutant}」 bị tráo sai 1 chữ Kanji từ từ gốc 「${victim.word}」(${victim.reading} = ${victim.meaning}). ${diagnoseKanjiWordTrapError(
                victim.word,
                fakeMutant,
                lessonKanji
              )}`,
              optionAnalyses: options.map((opt, idx) => {
                if (idx === correctIndex) {
                  return {
                    option: opt,
                    isCorrect: true,
                    reason: `VIẾT SAI! ${diagnoseKanjiWordTrapError(victim.word, opt, lessonKanji)} (đúng là 「${victim.word}」).`,
                  };
                }
                const real = seedByWord.get(opt);
                return {
                  option: opt,
                  isCorrect: false,
                  reading: real?.reading,
                  reason: real
                    ? `Viết ĐÚNG chuẩn: 「${real.word}」(${real.reading}) = "${real.meaning}".`
                    : `Từ viết đúng chuẩn Kanji.`,
                };
              }),
            },
          });
          continue;
        }
      }
    }

    // Distinct 4-lookalike-twins trap
    const ch =
      orderedSingleKanjiChars.find((c) => !usedSingleTricky.has(c)) ??
      orderedSingleKanjiChars[t % Math.max(1, orderedSingleKanjiChars.length)];
    if (!ch) break;
    usedSingleTricky.add(ch);
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    const kItem = kanjiItemMap.get(ch);
    const twins = getLookAlikeKanji(ch, rng, allBookKanjiChars);
    const { options, correctIndex } = buildShuffledOptions(ch, twins, rng);

    bank.push({
      id: `${cacheKey}-la-${laCounter}`,
      type: "lookalike_trap",
      typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
      badge: "⚡ Bẫy 4 chữ giống nét",
      isTricky: true,
      trapNote: "4 chữ Kanji nhìn gần giống hệt nhau — phân biệt qua bộ thủ bên trái/phải!",
      prompt: "Chọn ĐÚNG chữ Kanji tương ứng (cẩn thận 3 chữ anh em sinh đôi cực giống nhau):",
      heroMain: anatomy.hanViet,
      heroSub: kItem ? `Nghĩa: ${kItem.meaning}` : anatomy.mnemonic,
      options,
      correctIndex,
      focusKanjiWord: ch,
      explanation: `Đáp án đúng là 「${ch}」 (${anatomy.hanViet}): ${anatomy.components} — ${anatomy.mnemonic}`,
      explanationDetail: {
        readingGuide: `${ch} — ${anatomy.hanViet}${kItem ? ` (${kItem.meaning})` : ""}`,
        coreReason: `Chữ 「${ch}」 (${anatomy.hanViet}) phân biệt rõ nhờ bộ thủ: ${anatomy.components}.`,
        optionAnalyses: options.map((opt, idx) => {
          const an = getBookWordKanjiAnatomy(opt, undefined, lessonKanji)[0];
          const ki = kanjiItemMap.get(opt);
          return {
            option: opt,
            isCorrect: idx === correctIndex,
            reading: an.hanViet,
            reason:
              idx === correctIndex
                ? `ĐÚNG — ${an.components}. ${an.mnemonic}`
                : `Loại vì chữ này là ${an.hanViet}${ki ? ` (${ki.meaning})` : ""}: ${an.components}.`,
          };
        }),
      },
    });
  }

  // =========================================================================
  // 4. HÁN VIỆT & ÂM ON / KUN (40 CÂU = 25 CHUẨN + 15 BẪY — KHÔNG LẶP CHỮ!)
  // =========================================================================
  const kanjiTargetsOrdered = [
    ...seededShuffle(lessonKanji, rng),
    ...seededShuffle(
      orderedUniqueKanjiItems.filter((k) => !lessonKanji.some((lk) => lk.char === k.char)),
      rng
    ),
  ];

  const allHanVietMeanings = Array.from(
    new Set(orderedUniqueKanjiItems.map((k) => `${k.hanViet} — ${k.meaning}`))
  );
  const kanjiByHvDesc = new Map<string, KanjiItem>();
  for (const bk of orderedUniqueKanjiItems) {
    const desc = `${bk.hanViet} — ${bk.meaning}`;
    if (!kanjiByHvDesc.has(desc)) kanjiByHvDesc.set(desc, bk);
  }
  const allOnyomi = Array.from(
    new Set(orderedUniqueKanjiItems.flatMap((k) => k.onyomi).filter(Boolean))
  );
  const allKunyomi = Array.from(
    new Set(orderedUniqueKanjiItems.flatMap((k) => k.kunyomi).filter(Boolean))
  );

  const usedOnStdChars = new Set<string>();
  const usedOnTrickyChars = new Set<string>();
  let onCounter = 0;

  // 25 Standard: 25 distinct Kanji -> HanViet & Meaning
  for (let i = 0; i < 25; i += 1) {
    const k =
      kanjiTargetsOrdered.find((item) => !usedOnStdChars.has(item.char)) ??
      kanjiTargetsOrdered[i % Math.max(1, kanjiTargetsOrdered.length)];
    if (!k) break;
    usedOnStdChars.add(k.char);
    onCounter += 1;

    const anatomy = getBookWordKanjiAnatomy(k.char, k.meaning, lessonKanji)[0];
    const correct = `${k.hanViet} — ${k.meaning}`;
    const distractors = seededShuffle(
      allHanVietMeanings.filter((s) => s !== correct),
      rng
    );
    const { options, correctIndex } = buildShuffledOptions(correct, distractors, rng);

    bank.push({
      id: `${cacheKey}-on-${onCounter}`,
      type: "onyomi_meaning",
      typeLabel: KANJI_QUESTION_TYPE_META.onyomi_meaning.label,
      badge: "Kanji → Hán Việt & Nghĩa",
      isTricky: false,
      prompt: "Chọn âm Hán Việt và nghĩa tiếng Việt đúng của chữ Kanji sau:",
      heroMain: k.char,
      heroSub: `${k.strokes} nét`,
      speakText: k.compounds[0]?.reading || k.kunyomi[0]?.replace(/[()]/g, ""),
      options,
      correctIndex,
      focusKanjiWord: k.char,
      explanation: `「${k.char}」 = ${k.hanViet} (${k.meaning}). Cấu tạo: ${anatomy.components}. ${anatomy.mnemonic}`,
      explanationDetail: {
        readingGuide: `${k.char} (${k.hanViet}) • On: ${k.onyomi.join("・") || "—"} | Kun: ${k.kunyomi.join("・") || "—"}`,
        coreReason: `Chữ 「${k.char}」 mang âm Hán Việt 「${k.hanViet}」 (${k.meaning}), gồm ${anatomy.components}.`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return { option: opt, isCorrect: true, reason: `Đúng Hán Việt và nghĩa của 「${k.char}」.` };
          }
          const other = kanjiByHvDesc.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason: other
              ? `Đây là Hán Việt & nghĩa của chữ 「${other.char}」, không phải 「${k.char}」.`
              : `Không phải nghĩa của 「${k.char}」.`,
          };
        }),
      },
    });
  }

  // 15 Tricky: 15 distinct Kanji -> Onyomi / Kunyomi / Lookalike HanViet traps
  for (let t = 0; t < 15; t += 1) {
    const k =
      kanjiTargetsOrdered.find((item) => !usedOnTrickyChars.has(item.char)) ??
      kanjiTargetsOrdered[t % Math.max(1, kanjiTargetsOrdered.length)];
    if (!k) break;
    usedOnTrickyChars.add(k.char);
    onCounter += 1;

    const anatomy = getBookWordKanjiAnatomy(k.char, k.meaning, lessonKanji)[0];
    const hasOn = k.onyomi.length > 0;
    const hasKun = k.kunyomi.length > 0;

    if (t % 2 === 0 && hasOn) {
      const targetOn = k.onyomi[0];
      const hira = targetOn.replace(/[\u30a1-\u30f6]/g, (c) =>
        String.fromCharCode(c.charCodeAt(0) - 0x60)
      );
      const kataTraps = generatePhoneticTraps(hira, rng)
        .map((h) => h.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)))
        .filter((o) => !k.onyomi.includes(o));
      const { options, correctIndex } = buildShuffledOptions(
        targetOn,
        [...kataTraps, ...seededShuffle(allOnyomi.filter((o) => !k.onyomi.includes(o)), rng)],
        rng
      );
      const sampleComp = k.compounds[0];

      bank.push({
        id: `${cacheKey}-on-${onCounter}`,
        type: "onyomi_meaning",
        typeLabel: KANJI_QUESTION_TYPE_META.onyomi_meaning.label,
        badge: "⚡ Bẫy âm On (Onyomi)",
        isTricky: true,
        trapNote: "Các âm On nhiễu chỉ lệch trường âm hoặc dấu đục — cực dễ nhầm!",
        prompt: `Chọn âm ON (Onyomi) ĐÚNG của chữ Kanji 「${k.char}」 (${k.hanViet} — ${k.meaning}):`,
        heroMain: k.char,
        heroSub: `${k.hanViet} • ${k.meaning}`,
        options,
        correctIndex,
        focusKanjiWord: k.char,
        explanation: `「${k.char}」(${k.hanViet}) có âm On: ${k.onyomi.join("・")}${
          hasKun ? ` | âm Kun: ${k.kunyomi.join("・")}` : ""
        }.`,
        explanationDetail: {
          readingGuide: `${k.char} (${k.hanViet}) → On: ${k.onyomi.join("・")}${
            sampleComp ? ` (VD: ${sampleComp.word}・${sampleComp.reading} = ${sampleComp.meaning})` : ""
          }`,
          coreReason: `Âm On chuẩn của 「${k.char}」 (${k.hanViet}) là 「${k.onyomi.join("・")}」.`,
          optionAnalyses: options.map((opt, idx) => {
            if (idx === correctIndex) {
              return { option: opt, isCorrect: true, reason: `Âm On chính xác của chữ 「${k.char}」.` };
            }
            const optHira = opt.replace(/[\u30a1-\u30f6]/g, (c) =>
              String.fromCharCode(c.charCodeAt(0) - 0x60)
            );
            return {
              option: opt,
              isCorrect: false,
              reason: diagnosePhoneticTrapError(hira, optHira),
            };
          }),
        },
      });
    } else if (hasKun) {
      const targetKun = k.kunyomi[0];
      const cleanKun = targetKun.replace(/[()]/g, "");
      const validKunSet = new Set(k.kunyomi.map((x) => x.replace(/[()]/g, "")));
      const kunTraps = generatePhoneticTraps(cleanKun, rng).filter((x) => !validKunSet.has(x));
      const { options, correctIndex } = buildShuffledOptions(
        cleanKun,
        [
          ...kunTraps,
          ...seededShuffle(
            allKunyomi.map((x) => x.replace(/[()]/g, "")).filter((x) => !validKunSet.has(x)),
            rng
          ),
        ],
        rng
      );

      bank.push({
        id: `${cacheKey}-on-${onCounter}`,
        type: "onyomi_meaning",
        typeLabel: KANJI_QUESTION_TYPE_META.onyomi_meaning.label,
        badge: "⚡ Bẫy âm Kun (Kunyomi)",
        isTricky: true,
        trapNote: "Cẩn thận bẫy biến âm và âm đọc thuần Nhật gần giống!",
        prompt: `Chọn âm KUN (thuần Nhật) ĐÚNG của chữ 「${k.char}」 (${k.hanViet} — ${k.meaning}):`,
        heroMain: k.char,
        heroSub: `${k.hanViet} • ${k.meaning}`,
        speakText: cleanKun,
        options,
        correctIndex,
        focusKanjiWord: k.char,
        explanation: `「${k.char}」(${k.hanViet}) đọc âm Kun là 「${k.kunyomi.join("・")}」${
          hasOn ? ` | âm On: ${k.onyomi.join("・")}` : ""
        }.`,
        explanationDetail: {
          readingGuide: `${k.char} (${k.hanViet}) → Kun: ${k.kunyomi.join("・")}`,
          coreReason: `Âm thuần Nhật (Kunyomi) của 「${k.char}」 (${k.meaning}) là 「${k.kunyomi.join("・")}」.`,
          optionAnalyses: options.map((opt, idx) =>
            idx === correctIndex
              ? { option: opt, isCorrect: true, reason: `Âm Kun chính xác của 「${k.char}」.` }
              : { option: opt, isCorrect: false, reason: diagnosePhoneticTrapError(cleanKun, opt) }
          ),
        },
      });
    } else {
      const twins = getLookAlikeKanji(k.char, rng, allBookKanjiChars);
      const twinDescToChar = new Map<string, string>();
      const twinDescriptions = twins
        .map((tw) => {
          const tk = kanjiItemMap.get(tw);
          const desc = tk
            ? `${tk.hanViet} — ${tk.meaning}`
            : (() => {
                const ta = getBookWordKanjiAnatomy(tw)[0];
                return ta && ta.hanViet !== "KANJI" ? `${ta.hanViet} — ${ta.components}` : "";
              })();
          if (desc) twinDescToChar.set(desc, tw);
          return desc;
        })
        .filter(Boolean);
      const correct = `${k.hanViet} — ${k.meaning}`;
      const { options, correctIndex } = buildShuffledOptions(
        correct,
        [...twinDescriptions, ...seededShuffle(allHanVietMeanings.filter((s) => s !== correct), rng)],
        rng
      );

      bank.push({
        id: `${cacheKey}-on-${onCounter}`,
        type: "onyomi_meaning",
        typeLabel: KANJI_QUESTION_TYPE_META.onyomi_meaning.label,
        badge: "⚡ Bẫy Hán Việt chữ na ná",
        isTricky: true,
        trapNote: "Đáp án nhiễu lấy từ các chữ Kanji có mặt chữ gần giống!",
        prompt: "Chọn đúng Hán Việt & Nghĩa của chữ Kanji sau (cẩn thận nhầm với chữ giống nét):",
        heroMain: k.char,
        heroSub: `${k.strokes} nét`,
        options,
        correctIndex,
        focusKanjiWord: k.char,
        explanation: `「${k.char}」 = ${k.hanViet} (${k.meaning}). ${anatomy.components}.`,
        explanationDetail: {
          readingGuide: `${k.char} — ${k.hanViet} (${k.meaning})`,
          coreReason: `Chữ 「${k.char}」 có âm Hán Việt 「${k.hanViet}」 (${k.meaning}), cấu tạo: ${anatomy.components}.`,
          optionAnalyses: options.map((opt, idx) => {
            if (idx === correctIndex) {
              return { option: opt, isCorrect: true, reason: `Khớp đúng chữ 「${k.char}」.` };
            }
            const twinChar = twinDescToChar.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: twinChar
                ? `Là nghĩa của chữ anh em 「${twinChar}」, không phải 「${k.char}」.`
                : `Không phải Hán Việt của 「${k.char}」.`,
            };
          }),
        },
      });
    }
  }

  KANJI_BANK_CACHE.set(cacheKey, bank);
  return bank;
}

/**
 * Rút gói câu hỏi Kanji cân bằng theo dạng JLPT & độ khó (mặc định 50% Chuẩn + 50% Bẫy cực gắt).
 */
export function drawBalancedKanjiPack(
  bank: KanjiBankQuestion[],
  packSize: number,
  filterType: KanjiQuestionType | "all" = "all",
  difficulty: QuizDifficultyFilter = "balanced"
): KanjiBankQuestion[] {
  if (!bank.length) return [];

  const typeFiltered = filterType === "all" ? bank : bank.filter((q) => q.type === filterType);
  const pool =
    difficulty === "tricky"
      ? typeFiltered.filter((q) => q.isTricky)
      : difficulty === "standard"
        ? typeFiltered.filter((q) => !q.isTricky)
        : typeFiltered;

  const targetSize = Math.min(Math.max(1, packSize), pool.length);

  if (difficulty !== "balanced") {
    return drawBalancedKanjiByType(pool, targetSize, filterType);
  }

  const trickyCount = Math.ceil(targetSize / 2);
  const standardCount = targetSize - trickyCount;

  const trickyPart = drawBalancedKanjiByType(
    pool.filter((q) => q.isTricky),
    trickyCount,
    filterType
  );
  const standardPart = drawBalancedKanjiByType(
    pool.filter((q) => !q.isTricky),
    standardCount,
    filterType
  );

  return randomShuffle([...trickyPart, ...standardPart]);
}

function drawBalancedKanjiByType(
  pool: KanjiBankQuestion[],
  targetSize: number,
  filterType: KanjiQuestionType | "all"
): KanjiBankQuestion[] {
  if (filterType !== "all") {
    return randomShuffle(pool).slice(0, targetSize);
  }

  const buckets = new Map<KanjiQuestionType, KanjiBankQuestion[]>();
  for (const t of ALL_KANJI_QUESTION_TYPES) {
    buckets.set(
      t,
      randomShuffle(pool.filter((q) => q.type === t))
    );
  }

  const drawn: KanjiBankQuestion[] = [];
  const types = randomShuffle([...ALL_KANJI_QUESTION_TYPES]);
  let cursor = 0;

  while (drawn.length < targetSize) {
    let picked = false;
    for (let step = 0; step < types.length && drawn.length < targetSize; step += 1) {
      const t = types[(cursor + step) % types.length];
      const b = buckets.get(t);
      if (b && b.length > 0) {
        drawn.push(b.pop()!);
        picked = true;
      }
    }
    cursor += 1;
    if (!picked) break;
  }

  return randomShuffle(drawn);
}
