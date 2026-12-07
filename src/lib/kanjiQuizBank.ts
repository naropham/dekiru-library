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
  /** Câu tiếng Nhật thật thuộc bài học có phần gạch chân (KHÔNG ghép câu giả) */
  sentenceBefore?: string;
  sentenceTarget?: string;
  sentenceAfter?: string;
  /** Hiển thị chữ Kanji / từ trọng tâm lớn (khi hỏi trực tiếp từ/chữ của bài) */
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

const KANJI_BANK_CACHE = new Map<string, KanjiBankQuestion[]>();

/**
 * Xây dựng ngân hàng câu hỏi Trắc nghiệm Kanji KHOANH VÙNG NGHIÊM NGẶT THEO ĐÚNG BÀI HỌC HIỆN TẠI:
 * - 100% chữ Kanji & từ ghép Kanji đều lấy từ `lesson.kanji` và `lesson.vocab` của ĐÚNG BÀI NÀY!
 * - KHÔNG trộn kho đề JLPT N3, KHÔNG lấy Kanji bài khác làm câu hỏi mục tiêu!
 * - Chỉ ghép câu chuẩn viết tay nếu từ Kanji đó THỰC SỰ CÓ MẶT trong bài học hiện tại.
 */
export function getKanjiQuestionBank(lesson: LessonData): KanjiBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-k300`;
  const cached = KANJI_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonKanji = lesson.kanji;
  const lessonVocab = lesson.vocab;
  if (!lessonKanji.length && !lessonVocab.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  // ONLY earlier lessons of the SAME book may supply fallback distractors when current lesson has < 4 items
  const earlierLessonsKanji: KanjiItem[] = book
    ? book.lessons
        .filter((l) => l.lessonNumber < lesson.lessonNumber)
        .flatMap((l) => l.kanji)
    : [];
  const distractorKanjiPool: KanjiItem[] = [...lessonKanji, ...earlierLessonsKanji];
  const lessonKanjiChars = Array.from(new Set(lessonKanji.map((k) => k.char)));
  const distractorKanjiChars = Array.from(new Set(distractorKanjiPool.map((k) => k.char)));

  const kanjiItemMap = new Map<string, KanjiItem>();
  for (const k of distractorKanjiPool) {
    if (!kanjiItemMap.has(k.char)) kanjiItemMap.set(k.char, k);
  }
  for (const k of lessonKanji) {
    kanjiItemMap.set(k.char, k);
  }

  const seed =
    lesson.lessonNumber * 19381 +
    (lesson.bookSlug === "so-cap" ? 313 : lesson.bookSlug === "so-trung-cap" ? 617 : 911);
  const rng = createSeededRng(seed);

  // Search ONLY real sentences belonging to THIS EXACT LESSON
  const findRealSentenceInLesson = (target: string): [string, string, string] | null => {
    if (!target || (target.length < 2 && !hasKanji(target))) return null;
    for (const v of lessonVocab) {
      if (v.exampleJp && v.exampleJp.includes(target)) {
        const idx = v.exampleJp.indexOf(target);
        return [
          v.exampleJp.slice(0, idx),
          v.exampleJp.slice(idx + target.length),
          v.exampleVi || "",
        ];
      }
    }
    for (const g of lesson.grammar) {
      for (const ex of g.examples) {
        if (ex.jp && ex.jp.includes(target)) {
          const idx = ex.jp.indexOf(target);
          return [ex.jp.slice(0, idx), ex.jp.slice(idx + target.length), ex.vi || ""];
        }
      }
    }
    for (const d of lesson.dialogues ?? []) {
      for (const l of d.lines) {
        if (l.jp && l.jp.includes(target)) {
          const idx = l.jp.indexOf(target);
          return [l.jp.slice(0, idx), l.jp.slice(idx + target.length), l.vi || ""];
        }
      }
    }
    return null;
  };

  // Build unique WordSeeds STRICTLY from THIS LESSON's kanji compounds + Kanji-bearing vocab
  const wordSeedMap = new Map<string, WordSeed>();
  const addWordSeed = (rawWord: string, rawReading: string, meaning: string) => {
    const word = cleanSurface(rawWord);
    const reading = cleanReadingBase(rawReading);
    if (!word || !reading || !hasKanji(word) || word === reading) return;
    if (wordSeedMap.has(word)) return;
    const split = findRealSentenceInLesson(word);
    wordSeedMap.set(word, {
      word,
      reading,
      meaning,
      sentenceBefore: split ? split[0] : undefined,
      sentenceAfter: split ? split[1] : undefined,
      sentenceVi: split && split[2] ? split[2] : undefined,
    });
  };

  // Priority 1: Compounds of THIS lesson's Kanji
  for (const k of lessonKanji) {
    for (const c of k.compounds) {
      addWordSeed(c.word, c.reading, c.meaning);
    }
  }
  // Priority 2: Kanji-bearing vocabulary of THIS lesson
  for (const v of lessonVocab) {
    addWordSeed(v.kanji, v.kana, v.meaning);
  }

  const lessonWordSeeds = Array.from(wordSeedMap.values());
  const lessonWordSet = new Set(lessonWordSeeds.map((w) => w.word));

  const seedByReading = new Map<string, WordSeed>();
  const seedByWord = new Map<string, WordSeed>();
  for (const ws of lessonWordSeeds) {
    if (!seedByReading.has(ws.reading)) seedByReading.set(ws.reading, ws);
    if (!seedByWord.has(ws.word)) seedByWord.set(ws.word, ws);
  }

  const lessonReadingsPool = Array.from(
    new Set(lessonWordSeeds.map((w) => w.reading).filter((r) => r.length >= 2))
  );
  const fallbackReadingsPool = Array.from(
    new Set([
      ...lessonReadingsPool,
      ...earlierLessonsKanji.flatMap((k) => k.compounds.map((c) => cleanReadingBase(c.reading))),
    ])
  ).filter((r) => r.length >= 2);

  const lessonWordsPool = Array.from(new Set(lessonWordSeeds.map((w) => w.word).filter((w) => hasKanji(w))));
  const fallbackWordsPool = Array.from(
    new Set([
      ...lessonWordsPool,
      ...earlierLessonsKanji.flatMap((k) => k.compounds.map((c) => cleanSurface(c.word))),
    ])
  ).filter((w) => hasKanji(w));

  // Hand-written N5/N4 Kanji sentences ONLY IF `q.word` is ACTUALLY in THIS lesson!
  const matchedN5N4M1ByWord = new Map<string, AuthenticKanjiSentenceItem>();
  const matchedN5N4M2ByWord = new Map<string, AuthenticKanjiSentenceItem>();
  for (const q of N5N4_KANJI_SENTENCES) {
    if (!lessonWordSet.has(q.word)) continue;
    if (q.mondai === 1 && !matchedN5N4M1ByWord.has(q.word)) matchedN5N4M1ByWord.set(q.word, q);
    if (q.mondai === 2 && !matchedN5N4M2ByWord.has(q.word)) matchedN5N4M2ByWord.set(q.word, q);
  }

  const bank: KanjiBankQuestion[] = [];

  const makeSeedM1Question = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    // If we have a hand-written authentic JLPT sentence for THIS EXACT lesson word, upgrade to it!
    const matchedAuth = isTricky ? matchedN5N4M1ByWord.get(item.word) : undefined;
    if (matchedAuth) {
      const { shuffled, indexMap } = shuffleWithIndexMap([...matchedAuth.options], rng);
      const newCorrectIdx = indexMap.indexOf(matchedAuth.correctIndex);
      const fullJp = `${matchedAuth.before}${matchedAuth.target}${matchedAuth.after}`;
      const anatomySummary = getBookWordKanjiAnatomy(matchedAuth.word, matchedAuth.meaningVi, lessonKanji)
        .map((a) => `${a.char}(${a.hanViet})`)
        .join(" + ");

      return {
        id: `${cacheKey}-m1-${idxNum}`,
        type: "mondai1_reading",
        typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
        badge: "問題1 • Bẫy đọc JLPT (từ bài học)",
        isTricky: true,
        trapNote: "Bẫy chuẩn JLPT 問題1 cho từ Kanji nằm trong chính bài học này!",
        prompt: "Chọn cách đọc CHÍNH XÁC của từ Kanji gạch chân trong câu:",
        sentenceBefore: matchedAuth.before,
        sentenceTarget: matchedAuth.target,
        sentenceAfter: matchedAuth.after,
        speakText: matchedAuth.reading,
        options: shuffled,
        correctIndex: newCorrectIdx,
        focusKanjiWord: matchedAuth.word,
        explanation: `「${matchedAuth.word}」(${anatomySummary}) đọc là 「${matchedAuth.reading}」 (${matchedAuth.meaningVi}). ${matchedAuth.explanation}`,
        explanationDetail: {
          fullSentenceJp: fullJp,
          readingGuide: `${matchedAuth.word} → ${matchedAuth.reading} (${anatomySummary})`,
          sentenceMeaningVi: matchedAuth.translationVi,
          coreReason: matchedAuth.explanation,
          optionAnalyses: shuffled.map((opt, idx) =>
            idx === newCorrectIdx
              ? { option: opt, isCorrect: true, reason: `Cách đọc chuẩn của 「${matchedAuth.word}」 (${matchedAuth.meaningVi}).` }
              : { option: opt, isCorrect: false, reason: diagnosePhoneticTrapError(matchedAuth.reading, opt) }
          ),
        },
      };
    }

    const distractors = isTricky
      ? [
          ...generatePhoneticTraps(item.reading, rng),
          ...seededShuffle(lessonReadingsPool.filter((r) => r !== item.reading), rng),
          ...seededShuffle(fallbackReadingsPool.filter((r) => r !== item.reading), rng),
        ]
      : [
          ...seededShuffle(lessonReadingsPool.filter((r) => r !== item.reading), rng),
          ...seededShuffle(fallbackReadingsPool.filter((r) => r !== item.reading), rng),
        ];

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
        ? "Bẫy kinh điển JLPT 問題1: thêm/bớt trường âm う・い, xúc âm っ, ảo âm ゃゅょ hoặc biến âm!"
        : undefined,
      prompt: hasRealSent
        ? isTricky
          ? "Chọn cách đọc CHÍNH XÁC của phần gạch chân (cẩn thận bẫy trường âm・xúc âm・biến âm):"
          : "Chọn cách đọc Hiragana đúng của từ Kanji được gạch chân:"
        : isTricky
          ? "Chọn cách đọc CHÍNH XÁC của từ Kanji trong bài dưới đây (cẩn thận bẫy ngữ âm):"
          : "Chọn cách đọc Hiragana đúng của từ Kanji trong bài dưới đây:",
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
            return { option: opt, isCorrect: true, reason: `Cách đọc chuẩn xác của 「${item.word}」 (${item.meaning}).` };
          }
          const other = seedByReading.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason:
              other && other.word !== item.word
                ? `Là cách đọc của từ khác trong bài 「${other.word}」 (${other.meaning}), không phải 「${item.word}」.`
                : diagnosePhoneticTrapError(item.reading, opt),
          };
        }),
      },
    };
  };

  const makeSeedM2Question = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const matchedAuth = isTricky ? matchedN5N4M2ByWord.get(item.word) : undefined;
    if (matchedAuth) {
      const { shuffled, indexMap } = shuffleWithIndexMap([...matchedAuth.options], rng);
      const newCorrectIdx = indexMap.indexOf(matchedAuth.correctIndex);
      const fullJp = `${matchedAuth.before}${matchedAuth.word}${matchedAuth.after}`;
      const anatomySummary = getBookWordKanjiAnatomy(matchedAuth.word, matchedAuth.meaningVi, lessonKanji)
        .map((a) => `${a.char}(${a.hanViet})`)
        .join(" + ");

      return {
        id: `${cacheKey}-m2-${idxNum}`,
        type: "mondai2_writing",
        typeLabel: KANJI_QUESTION_TYPE_META.mondai2_writing.label,
        badge: "問題2 • Bẫy mặt chữ JLPT (từ bài học)",
        isTricky: true,
        trapNote: "Bẫy chuẩn JLPT 問題2 cho từ Kanji thuộc chính bài học này!",
        prompt: `Chọn chữ Kanji viết ĐÚNG cho phần gạch chân 「${matchedAuth.target}」:`,
        sentenceBefore: matchedAuth.before,
        sentenceTarget: matchedAuth.target,
        sentenceAfter: matchedAuth.after,
        speakText: matchedAuth.reading,
        options: shuffled,
        correctIndex: newCorrectIdx,
        focusKanjiWord: matchedAuth.word,
        explanation: `「${matchedAuth.target}」(${matchedAuth.meaningVi}) viết đúng là 「${matchedAuth.word}」 (${anatomySummary}). ${matchedAuth.explanation}`,
        explanationDetail: {
          fullSentenceJp: fullJp,
          readingGuide: `${matchedAuth.word}（${matchedAuth.reading}）= ${anatomySummary}`,
          sentenceMeaningVi: matchedAuth.translationVi,
          coreReason: matchedAuth.explanation,
          optionAnalyses: shuffled.map((opt, idx) =>
            idx === newCorrectIdx
              ? { option: opt, isCorrect: true, reading: matchedAuth.reading, reason: `Mặt chữ Kanji chuẩn cho "${matchedAuth.meaningVi}" (${anatomySummary}).` }
              : { option: opt, isCorrect: false, reason: diagnoseKanjiWordTrapError(matchedAuth.word, opt, lessonKanji) }
          ),
        },
      };
    }

    const compoundTraps = isTricky
      ? generateCompoundKanjiTraps(item.word, rng, distractorKanjiChars)
      : [];
    const lessonOthers = seededShuffle(lessonWordsPool.filter((w) => w !== item.word), rng);
    const fallbackOthers = seededShuffle(fallbackWordsPool.filter((w) => w !== item.word), rng);
    const distractors = isTricky
      ? [...compoundTraps, ...lessonOthers, ...fallbackOthers]
      : [...lessonOthers, ...fallbackOthers];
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
          ? `Chọn chữ Kanji viết ĐÚNG cho từ trong bài dưới đây (bẫy mặt chữ gần nét):`
          : `Chọn chữ Kanji đúng tương ứng với từ trong bài dưới đây:`,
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
                ? `Là từ khác trong bài mang nghĩa "${realOther.meaning}" (${realOther.reading}), không khớp 「${item.reading}」.`
                : diagnoseKanjiWordTrapError(item.word, opt, lessonKanji),
          };
        }),
      },
    };
  };

  // =========================================================================
  // 1. 問題1: CÁCH ĐỌC KANJI — 100% TỪ KANJI CỦA BÀI NÀY (CHIA ĐỀU CHUẨN + BẪY)
  // =========================================================================
  let m1Counter = 0;

  // Include lesson.practice Kanji items (100% authored for this lesson)
  for (const p of lesson.practice.filter((item) => item.type === "kanji")) {
    m1Counter += 1;
    const kanjiMatch = p.prompt.match(/「([^」]+)」/)?.[1] ?? lessonKanji[0]?.char ?? "";
    bank.push({
      id: `${cacheKey}-m1-${m1Counter}`,
      type: "mondai1_reading",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
      badge: "問題1 • Bài tập trọng tâm bài",
      isTricky: false,
      prompt: p.prompt,
      options: p.options,
      correctIndex: p.correctIndex,
      focusKanjiWord: kanjiMatch,
      explanation: p.explanation,
      explanationDetail: {
        coreReason: p.explanation,
        optionAnalyses: p.options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === p.correctIndex,
          reason: idx === p.correctIndex ? `Đúng — ${p.explanation}` : `Không khớp đáp án chuẩn của bài.`,
        })),
      },
    });
  }

  const m1Pool = seededShuffle(lessonWordSeeds, rng);
  const m1Half = Math.min(22, Math.ceil(m1Pool.length / 2));
  const m1StdWords = m1Pool.slice(0, m1Half);
  const m1TrickyWords = m1Pool.slice(m1Half, m1Half + 22);

  for (const ws of m1StdWords) {
    m1Counter += 1;
    bank.push(makeSeedM1Question(ws, false, m1Counter));
  }
  // If lesson has few words, allow remaining lesson words for Tricky M1 (distinct trap mode: phonetic traps!)
  const finalM1Tricky = m1TrickyWords.length >= 10 ? m1TrickyWords : m1Pool.slice(0, Math.min(20, m1Pool.length));
  for (const ws of finalM1Tricky) {
    m1Counter += 1;
    bank.push(makeSeedM1Question(ws, true, m1Counter));
  }

  // =========================================================================
  // 2. 問題2: CHỌN MẶT CHỮ KANJI — 100% TỪ KANJI CỦA BÀI NÀY (CHIA ĐỀU CHUẨN + BẪY)
  // =========================================================================
  let m2Counter = 0;
  const m2Pool = seededShuffle(lessonWordSeeds, rng);
  const m2Half = Math.min(22, Math.ceil(m2Pool.length / 2));
  const m2StdWords = m2Pool.slice(0, m2Half);
  const m2TrickyWords = m2Pool.slice(m2Half, m2Half + 22);

  for (const ws of m2StdWords) {
    m2Counter += 1;
    bank.push(makeSeedM2Question(ws, false, m2Counter));
  }
  const finalM2Tricky = m2TrickyWords.length >= 10 ? m2TrickyWords : m2Pool.slice(0, Math.min(20, m2Pool.length));
  for (const ws of finalM2Tricky) {
    m2Counter += 1;
    bank.push(makeSeedM2Question(ws, true, m2Counter));
  }

  // =========================================================================
  // 3. BẪY KANJI ANH EM SINH ĐÔI & SOI LỖI VIẾT SAI — 100% CHỮ & TỪ GHÉP CỦA BÀI NÀY!
  // =========================================================================
  const lessonSingleChars = Array.from(new Set(lessonKanji.map((k) => k.char)));
  const lessonCompoundSeeds = lessonWordSeeds.filter((w) => extractUniqueKanji(w.word).length >= 2);

  let laCounter = 0;

  // 3A. Standard: Nhận diện bộ thủ cho MỖI chữ Kanji của bài
  for (const ch of seededShuffle(lessonSingleChars, rng)) {
    laCounter += 1;
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    const kItem = kanjiItemMap.get(ch);
    const distractors = [
      ...seededShuffle(lessonKanjiChars.filter((c) => c !== ch), rng),
      ...seededShuffle(distractorKanjiChars.filter((c) => c !== ch), rng),
    ];
    const { options, correctIndex } = buildShuffledOptions(ch, distractors, rng);

    bank.push({
      id: `${cacheKey}-la-${laCounter}`,
      type: "lookalike_trap",
      typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
      badge: "Nhận diện bộ thủ Kanji",
      isTricky: false,
      prompt: "Chữ Kanji nào trong bài khớp với cấu tạo bộ thủ & âm Hán Việt dưới đây?",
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
            reading: an?.hanViet,
            reason: !an
              ? `Không khớp bộ thủ của chữ 「${ch}」.`
              : idx === correctIndex
                ? `Khớp bộ thủ: ${an.components}${ki ? ` (${ki.meaning})` : ""}.`
                : `Chữ này là ${an.hanViet}${ki ? ` (${ki.meaning})` : ""} — cấu tạo: ${an.components}.`,
          };
        }),
      },
    });
  }

  // 3B. Tricky — Bẫy 4 chữ giống nét cho MỖI chữ Kanji của bài
  for (const ch of seededShuffle(lessonSingleChars, rng)) {
    laCounter += 1;
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    const kItem = kanjiItemMap.get(ch);
    const twins = getLookAlikeKanji(ch, rng, distractorKanjiChars);
    const { options, correctIndex } = buildShuffledOptions(ch, twins, rng);

    bank.push({
      id: `${cacheKey}-la-${laCounter}`,
      type: "lookalike_trap",
      typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
      badge: "⚡ Bẫy 4 chữ giống nét",
      isTricky: true,
      trapNote: "4 chữ Kanji nhìn gần giống hệt nhau — phân biệt qua bộ thủ bên trái/phải!",
      prompt: "Chọn ĐÚNG chữ Kanji trong bài (cẩn thận 3 chữ anh em sinh đôi cực giống nhau):",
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
            reading: an?.hanViet,
            reason: !an
              ? `Không phải chữ 「${ch}」.`
              : idx === correctIndex
                ? `ĐÚNG — ${an.components}. ${an.mnemonic}`
                : `Loại vì chữ này là ${an.hanViet}${ki ? ` (${ki.meaning})` : ""}: ${an.components}.`,
          };
        }),
      },
    });
  }

  // 3C. Tricky — Soi từ Kanji bị viết SAI (100% 4 từ ghép đều là từ của bài này!)
  if (lessonCompoundSeeds.length >= 4) {
    for (const victim of seededShuffle(lessonCompoundSeeds, rng).slice(0, 12)) {
      const fakeMutant = generateCompoundKanjiTraps(victim.word, rng, distractorKanjiChars)[0];
      if (!fakeMutant || fakeMutant === victim.word) continue;

      const threeReal = seededShuffle(
        lessonCompoundSeeds.filter((w) => w.word !== victim.word),
        rng
      )
        .slice(0, 3)
        .map((p) => p.word);
      if (threeReal.length < 3) continue;

      laCounter += 1;
      const { options, correctIndex } = buildShuffledOptions(fakeMutant, threeReal, rng);

      bank.push({
        id: `${cacheKey}-la-${laCounter}`,
        type: "lookalike_trap",
        typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
        badge: "⚡ Soi từ Kanji bị viết SAI",
        isTricky: true,
        trapNote: "4 từ ghép đều từ bài học này, nhưng có ĐÚNG 1 từ bị tráo 1 chữ Kanji giống nét!",
        prompt: "Trong 4 từ ghép của bài sau, từ nào bị VIẾT SAI mặt chữ Kanji?",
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
    }
  }

  // =========================================================================
  // 4. HÁN VIỆT & ÂM ON / KUN — 100% CÁC CHỮ KANJI CỦA BÀI HỌC NÀY!
  // =========================================================================
  const lessonHanVietMeanings = Array.from(
    new Set(lessonKanji.map((k) => `${k.hanViet} — ${k.meaning}`))
  );
  const fallbackHanVietMeanings = Array.from(
    new Set(distractorKanjiPool.map((k) => `${k.hanViet} — ${k.meaning}`))
  );
  const kanjiByHvDesc = new Map<string, KanjiItem>();
  for (const bk of distractorKanjiPool) {
    const desc = `${bk.hanViet} — ${bk.meaning}`;
    if (!kanjiByHvDesc.has(desc)) kanjiByHvDesc.set(desc, bk);
  }
  const allOnyomi = Array.from(new Set(distractorKanjiPool.flatMap((k) => k.onyomi).filter(Boolean)));
  const allKunyomi = Array.from(new Set(distractorKanjiPool.flatMap((k) => k.kunyomi).filter(Boolean)));

  let onCounter = 0;

  // 4A. Standard: Kanji của bài → Hán Việt & Nghĩa
  for (const k of seededShuffle(lessonKanji, rng)) {
    onCounter += 1;
    const anatomy = getBookWordKanjiAnatomy(k.char, k.meaning, lessonKanji)[0];
    const correct = `${k.hanViet} — ${k.meaning}`;
    const distractors = [
      ...seededShuffle(lessonHanVietMeanings.filter((s) => s !== correct), rng),
      ...seededShuffle(fallbackHanVietMeanings.filter((s) => s !== correct), rng),
    ];
    const { options, correctIndex } = buildShuffledOptions(correct, distractors, rng);

    bank.push({
      id: `${cacheKey}-on-${onCounter}`,
      type: "onyomi_meaning",
      typeLabel: KANJI_QUESTION_TYPE_META.onyomi_meaning.label,
      badge: "Kanji → Hán Việt & Nghĩa",
      isTricky: false,
      prompt: "Chọn âm Hán Việt và nghĩa tiếng Việt đúng của chữ Kanji trong bài sau:",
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

  // 4B. Tricky: Bẫy âm On / âm Kun / Hán Việt chữ na ná cho MỖI chữ Kanji của bài
  seededShuffle(lessonKanji, rng).forEach((k, idx) => {
    onCounter += 1;
    const anatomy = getBookWordKanjiAnatomy(k.char, k.meaning, lessonKanji)[0];
    const hasOn = k.onyomi.length > 0;
    const hasKun = k.kunyomi.length > 0;

    if (idx % 2 === 0 && hasOn) {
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
          optionAnalyses: options.map((opt, optIdx) => {
            if (optIdx === correctIndex) {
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
          optionAnalyses: options.map((opt, optIdx) =>
            optIdx === correctIndex
              ? { option: opt, isCorrect: true, reason: `Âm Kun chính xác của 「${k.char}」.` }
              : { option: opt, isCorrect: false, reason: diagnosePhoneticTrapError(cleanKun, opt) }
          ),
        },
      });
    } else {
      const twins = getLookAlikeKanji(k.char, rng, distractorKanjiChars);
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
        [...twinDescriptions, ...seededShuffle(fallbackHanVietMeanings.filter((s) => s !== correct), rng)],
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
          optionAnalyses: options.map((opt, optIdx) => {
            if (optIdx === correctIndex) {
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
  });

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

  const trickyPool = pool.filter((q) => q.isTricky);
  const standardPool = pool.filter((q) => !q.isTricky);
  let trickyCount = Math.min(Math.ceil(targetSize / 2), trickyPool.length);
  let standardCount = Math.min(targetSize - trickyCount, standardPool.length);
  if (trickyCount + standardCount < targetSize) {
    trickyCount = Math.min(targetSize - standardCount, trickyPool.length);
  }

  const trickyPart = drawBalancedKanjiByType(trickyPool, trickyCount, filterType);
  const standardPart = drawBalancedKanjiByType(standardPool, standardCount, filterType);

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
