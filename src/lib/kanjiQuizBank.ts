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
import { KANJI_REAL_SENTENCES } from "@/data/kanjiRealSentences";

export type KanjiQuestionType =
  | "mondai2_writing"
  | "mondai3_kanji_cloze"
  | "mondai1_reading"
  | "lookalike_trap";

export interface KanjiBankQuestion {
  id: string;
  type: KanjiQuestionType;
  typeLabel: string;
  badge: string;
  isTricky: boolean;
  trapNote?: string;
  prompt: string;
  /** Câu tiếng Nhật tự nhiên có phần gạch chân hoặc chỗ trống（　　　） */
  sentenceBefore?: string;
  sentenceTarget?: string;
  sentenceAfter?: string;
  /** Hiển thị chữ Kanji / từ trọng tâm lớn (chỉ dùng khi không có câu) */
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
  mondai2_writing: {
    label: "問題2 • Chọn chữ Hán trong câu",
    shortLabel: "問題2 Chọn Kanji",
    color: "bg-rose-100 text-rose-900 border-rose-200",
  },
  mondai3_kanji_cloze: {
    label: "問題3 • Điền chữ Hán vào câu",
    shortLabel: "問題3 Điền Kanji",
    color: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  mondai1_reading: {
    label: "問題1 • Đọc Kanji trong câu",
    shortLabel: "問題1 Đọc Kanji",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  lookalike_trap: {
    label: "Soi chữ Hán giống nét",
    shortLabel: "Soi giống nét",
    color: "bg-amber-100 text-amber-950 border-amber-300",
  },
};

export const ALL_KANJI_QUESTION_TYPES: KanjiQuestionType[] = [
  "mondai2_writing",
  "mondai3_kanji_cloze",
  "mondai1_reading",
  "lookalike_trap",
];

interface WordSeed {
  word: string;
  reading: string;
  meaning: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  sentenceVi?: string;
  /** Đuôi hiragana / loại hình thái giúp chọn đáp án nhiễu cùng từ loại cho 問題3 */
  morphKind: "i_adj" | "verb" | "noun";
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

function detectMorphKind(word: string, reading: string): "i_adj" | "verb" | "noun" {
  if (
    word.endsWith("ます") ||
    word.endsWith("る") ||
    word.endsWith("く") ||
    word.endsWith("ぐ") ||
    word.endsWith("す") ||
    word.endsWith("つ") ||
    word.endsWith("む") ||
    word.endsWith("ぶ") ||
    word.endsWith("う")
  ) {
    if (word.length >= 2 && /[ぁ-ん]$/.test(word)) return "verb";
  }
  if (word.endsWith("い") && reading.endsWith("い") && word.length >= 2 && /[ぁ-ん]$/.test(word)) {
    return "i_adj";
  }
  return "noun";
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
 * Xây dựng ngân hàng câu hỏi Trắc nghiệm Kanji CHUẨN ĐỀ THI JLPT — KHOANH VÙNG NGHIÊM NGẶT THEO BÀI HỌC:
 * - BỎ HOÀN TOÀN câu hỏi Onyomi / Kunyomi (không có trong đề thi JLPT)!
 * - ƯU TIÊN CAO NHẤT:
 *   1. 問題2 • Chọn chữ Hán tương thích trong câu tiếng Nhật (gạch chân Hiragana → chọn 1/4 chữ Hán)
 *   2. 問題3 • Điền chữ Hán phù hợp ngữ cảnh vào chỗ trống（　　　）trong câu toàn tiếng Nhật
 *   3. 問題1 • Đọc Kanji trong câu (bẫy trường âm / xúc âm / biến âm)
 *   4. Soi chữ Hán giống nét (tìm từ ghép viết sai 1 nét & chọn chữ từ 4 anh em sinh đôi)
 * - 100% chữ & từ thuộc ĐÚNG bài học hiện tại (KHÔNG trộn N3, KHÔNG trộn bài khác, KHÔNG lộ gợi ý).
 */
export function getKanjiQuestionBank(lesson: LessonData): KanjiBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-k402`;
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

  // Priority 1: Hand-crafted natural sentence specifically written for THIS EXACT word in KANJI_REAL_SENTENCES
  // Priority 2: Real sentence inside THIS lesson (with Kanji-boundary check so 1-char Kanji is never sliced out of a compound!)
  const findBoundedIndex = (sentence: string, target: string): number => {
    let from = 0;
    while (from < sentence.length) {
      const idx = sentence.indexOf(target, from);
      if (idx === -1) return -1;
      if (target.length === 1 && hasKanji(target)) {
        const prev = idx > 0 ? sentence[idx - 1] : "";
        const next = idx + 1 < sentence.length ? sentence[idx + 1] : "";
        if (hasKanji(prev) || hasKanji(next)) {
          from = idx + 1;
          continue;
        }
      }
      return idx;
    }
    return -1;
  };

  const findRealSentenceForLessonWord = (
    target: string
  ): { before: string; after: string; vi: string } | null => {
    if (!target || (target.length < 2 && !hasKanji(target))) return null;

    const dictSent = KANJI_REAL_SENTENCES[target];
    if (dictSent) {
      return {
        before: dictSent.before,
        after: dictSent.after,
        vi: dictSent.translationVi,
      };
    }

    for (const v of lessonVocab) {
      if (v.exampleJp) {
        const idx = findBoundedIndex(v.exampleJp, target);
        if (idx !== -1) {
          return {
            before: v.exampleJp.slice(0, idx),
            after: v.exampleJp.slice(idx + target.length),
            vi: v.exampleVi || "",
          };
        }
      }
    }
    for (const g of lesson.grammar) {
      for (const ex of g.examples) {
        if (ex.jp) {
          const idx = findBoundedIndex(ex.jp, target);
          if (idx !== -1) {
            return {
              before: ex.jp.slice(0, idx),
              after: ex.jp.slice(idx + target.length),
              vi: ex.vi || "",
            };
          }
        }
      }
    }
    for (const d of lesson.dialogues ?? []) {
      for (const l of d.lines) {
        if (l.jp) {
          const idx = findBoundedIndex(l.jp, target);
          if (idx !== -1) {
            return {
              before: l.jp.slice(0, idx),
              after: l.jp.slice(idx + target.length),
              vi: l.vi || "",
            };
          }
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
    const sent = findRealSentenceForLessonWord(word);
    wordSeedMap.set(word, {
      word,
      reading,
      meaning,
      sentenceBefore: sent?.before,
      sentenceAfter: sent?.after,
      sentenceVi: sent?.vi,
      morphKind: detectMorphKind(word, reading),
    });
  };

  const lessonKanjiCharSet = new Set(lessonKanji.map((k) => k.char));
  const soCapBook = lesson.bookSlug === "so-trung-cap" ? getBookBySlug("so-cap") : undefined;
  const taughtKanjiSet = new Set([
    ...lessonKanjiCharSet,
    ...earlierLessonsKanji.map((k) => k.char),
    ...(soCapBook ? soCapBook.lessons.flatMap((l) => l.kanji.map((k) => k.char)) : []),
  ]);

  for (const k of lessonKanji) {
    for (const c of k.compounds) {
      addWordSeed(c.word, c.reading, c.meaning);
    }
  }
  // CHỈ thêm từ vựng của bài vào kho Kanji nếu từ đó THỰC SỰ chứa chữ Hán của `lesson.kanji` bài này
  // và không chứa chữ Hán vượt cấp chưa học!
  for (const v of lessonVocab) {
    const cleaned = cleanSurface(v.kanji);
    const chars = Array.from(cleaned).filter((ch) => /[\u4e00-\u9faf]/.test(ch));
    if (
      chars.length > 0 &&
      chars.some((ch) => lessonKanjiCharSet.has(ch)) &&
      chars.every((ch) => taughtKanjiSet.has(ch))
    ) {
      addWordSeed(v.kanji, v.kana, v.meaning);
    }
  }

  const lessonWordSeeds = Array.from(wordSeedMap.values());
  const lessonWordSet = new Set(lessonWordSeeds.map((w) => w.word));
  // Prioritize words that have a natural full Japanese sentence!
  const sentenceReadySeeds = lessonWordSeeds.filter(
    (w) => w.sentenceBefore !== undefined && w.sentenceAfter !== undefined
  );
  const directOnlySeeds = lessonWordSeeds.filter(
    (w) => w.sentenceBefore === undefined || w.sentenceAfter === undefined
  );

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

  const lessonWordsPool = Array.from(
    new Set(lessonWordSeeds.map((w) => w.word).filter((w) => hasKanji(w)))
  );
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

  // =========================================================================
  // 1. 問題2: CHỌN CHỮ HÁN TRONG CÂU (表記) — ƯU TIÊN #1 (CHUẨN + BẪY MẶT CHỮ)
  // =========================================================================
  const makeM2Question = (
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
        badge: "問題2 • Bẫy chữ Hán trong câu",
        isTricky: true,
        trapNote: "3 đáp án nhiễu có chữ Kanji gần giống nét — soi kỹ bộ thủ!",
        prompt: "＿＿＿の ことばは かんじで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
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
              ? { option: opt, isCorrect: true, reading: matchedAuth.reading, reason: `Mặt chữ Hán chuẩn cho "${matchedAuth.meaningVi}" (${anatomySummary}).` }
              : { option: opt, isCorrect: false, reason: diagnoseKanjiWordTrapError(matchedAuth.word, opt, lessonKanji) }
          ),
        },
      };
    }

    const compoundTraps = isTricky
      ? generateCompoundKanjiTraps(item.word, rng, distractorKanjiChars)
      : [];
    const sameMorphOthers = seededShuffle(
      lessonWordSeeds
        .filter((w) => w.word !== item.word && w.morphKind === item.morphKind)
        .map((w) => w.word),
      rng
    );
    const lessonOthers = seededShuffle(lessonWordsPool.filter((w) => w !== item.word), rng);
    const fallbackOthers = seededShuffle(fallbackWordsPool.filter((w) => w !== item.word), rng);
    const distractors = isTricky
      ? [...compoundTraps, ...sameMorphOthers, ...lessonOthers, ...fallbackOthers]
      : [...sameMorphOthers, ...lessonOthers, ...fallbackOthers];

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
      badge: isTricky ? "問題2 • Bẫy tráo mặt chữ" : "問題2 • Chọn chữ Hán",
      isTricky,
      trapNote: isTricky
        ? "3 đáp án nhiễu bị tráo 1 chữ Kanji giống nét — nhìn kỹ từng bộ thủ!"
        : undefined,
      prompt: hasRealSent
        ? "＿＿＿の ことばは かんじで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。"
        : "つぎの ことばは かんじで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
      sentenceBefore: hasRealSent ? item.sentenceBefore : undefined,
      sentenceTarget: hasRealSent ? item.reading : undefined,
      sentenceAfter: hasRealSent ? item.sentenceAfter : undefined,
      heroMain: hasRealSent ? undefined : item.reading,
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
              reason: `Mặt chữ Hán chuẩn xác cho nghĩa "${item.meaning}" (${anatomySummary}).`,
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

  let m2Counter = 0;
  const orderedForM2 = [...seededShuffle(sentenceReadySeeds, rng), ...seededShuffle(directOnlySeeds, rng)];
  const m2StdCount = Math.min(24, Math.ceil(orderedForM2.length / 2));
  for (const ws of orderedForM2.slice(0, m2StdCount)) {
    m2Counter += 1;
    bank.push(makeM2Question(ws, false, m2Counter));
  }
  const m2TrickyPool =
    orderedForM2.length - m2StdCount >= 12
      ? orderedForM2.slice(m2StdCount, m2StdCount + 24)
      : orderedForM2.slice(0, Math.min(24, orderedForM2.length));
  for (const ws of m2TrickyPool) {
    m2Counter += 1;
    bank.push(makeM2Question(ws, true, m2Counter));
  }

  // =========================================================================
  // 2. 問題3: ĐIỀN CHỮ HÁN PHÙ HỢP VÀO CÂU TIẾNG NHẬT — ƯU TIÊN #2 (THAY THẾ HOÀN TOÀN ON/KUN!)
  // Cho câu toàn tiếng Nhật có chỗ trống（　　　）→ chọn 1 trong 4 chữ Hán của bài khớp ngữ cảnh!
  // =========================================================================
  const makeM3KanjiClozeQuestion = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
    const targetKanjiChars = new Set(extractUniqueKanji(item.word));
    // Tricky distractors: prioritize words from THIS lesson that share a Kanji char OR have same morphKind (e.g. 頭痛 vs 腹痛 vs 病気 vs 病院)
    const sameMorphLesson = lessonWordSeeds.filter(
      (w) => w.word !== item.word && w.morphKind === item.morphKind
    );
    const sharedKanjiPeers = sameMorphLesson.filter((w) =>
      extractUniqueKanji(w.word).some((ch) => targetKanjiChars.has(ch))
    );
    const otherSameMorph = sameMorphLesson.filter(
      (w) => !extractUniqueKanji(w.word).some((ch) => targetKanjiChars.has(ch))
    );
    const anyLessonOther = lessonWordSeeds.filter((w) => w.word !== item.word);

    const distractorCandidates = isTricky
      ? [
          ...seededShuffle(sharedKanjiPeers, rng).map((w) => w.word),
          ...seededShuffle(otherSameMorph, rng).map((w) => w.word),
          ...seededShuffle(anyLessonOther, rng).map((w) => w.word),
          ...seededShuffle(fallbackWordsPool.filter((w) => w !== item.word), rng),
        ]
      : [
          ...seededShuffle(otherSameMorph, rng).map((w) => w.word),
          ...seededShuffle(anyLessonOther, rng).map((w) => w.word),
          ...seededShuffle(fallbackWordsPool.filter((w) => w !== item.word), rng),
        ];

    const { options, correctIndex } = buildShuffledOptions(item.word, distractorCandidates, rng);
    const anatomySummary = getBookWordKanjiAnatomy(item.word, item.meaning, lessonKanji)
      .map((a) => `${a.char}(${a.hanViet})`)
      .join(" + ");
    const fullJp = `${item.sentenceBefore ?? ""}${item.word}${item.sentenceAfter ?? ""}`;

    return {
      id: `${cacheKey}-m3-${idxNum}`,
      type: "mondai3_kanji_cloze",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai3_kanji_cloze.label,
      badge: isTricky ? "問題3 • Bẫy điền chữ Hán" : "問題3 • Điền chữ Hán vào câu",
      isTricky,
      trapNote: isTricky
        ? "Cả 4 phương án đều là từ Kanji trong bài cùng loại/gần nghĩa — đọc kỹ toàn câu tiếng Nhật!"
        : undefined,
      prompt: "（　　　）に はいる ただしい かんじを、１・２・３・４から ひとつ えらんで ください。",
      sentenceBefore: item.sentenceBefore ?? "",
      sentenceTarget: "（　　　）",
      sentenceAfter: item.sentenceAfter ?? "",
      speakText: fullJp,
      options,
      correctIndex,
      focusKanjiWord: item.word,
      explanation: `Câu hoàn chỉnh: 「${fullJp}」 (${item.sentenceVi || item.meaning}) → Chọn 「${item.word}」(${item.reading} • ${anatomySummary} = ${item.meaning}).`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word}（${item.reading}）• ${anatomySummary}`,
        sentenceMeaningVi: item.sentenceVi || undefined,
        coreReason: `Ngữ cảnh câu "${item.sentenceVi || item.meaning}" cần từ 「${item.word}」(${item.reading} = ${item.meaning}), nên chọn 「${item.word}」.`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return {
              option: opt,
              isCorrect: true,
              reading: item.reading,
              reason: `Nghĩa là "${item.meaning}" (${anatomySummary}) — lắp vào chỗ trống khớp chính xác ngữ nghĩa và ngữ pháp của câu.`,
            };
          }
          const other = seedByWord.get(opt);
          const otherAn = getBookWordKanjiAnatomy(opt, undefined, lessonKanji)
            .map((a) => `${a.char}(${a.hanViet})`)
            .join("+");
          return {
            option: opt,
            isCorrect: false,
            reading: other?.reading,
            reason: other
              ? `Nghĩa là "${other.meaning}" (${otherAn}) — không phù hợp với ngữ cảnh của câu.`
              : `Chữ Hán (${otherAn}) không hợp nghĩa với ngữ cảnh câu.`,
          };
        }),
      },
    };
  };

  let m3Counter = 0;
  const clozeEligible = seededShuffle(sentenceReadySeeds, rng);
  const m3Half = Math.min(20, Math.ceil(clozeEligible.length / 2));
  for (const ws of clozeEligible.slice(0, m3Half)) {
    m3Counter += 1;
    bank.push(makeM3KanjiClozeQuestion(ws, false, m3Counter));
  }
  const m3TrickyPool =
    clozeEligible.length - m3Half >= 10
      ? clozeEligible.slice(m3Half, m3Half + 20)
      : clozeEligible.slice(0, Math.min(20, clozeEligible.length));
  for (const ws of m3TrickyPool) {
    m3Counter += 1;
    bank.push(makeM3KanjiClozeQuestion(ws, true, m3Counter));
  }

  // =========================================================================
  // 3. 問題1: CÁCH ĐỌC KANJI TRONG CÂU (漢字読み) — CHUẨN + BẪY NGỮ ÂM
  // =========================================================================
  const makeM1Question = (
    item: WordSeed,
    isTricky: boolean,
    idxNum: number
  ): KanjiBankQuestion => {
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
        badge: "問題1 • Bẫy đọc Kanji trong câu",
        isTricky: true,
        trapNote: "Bẫy trường âm, xúc âm và biến âm chuẩn JLPT 問題1!",
        prompt: "＿＿＿の ことばは ひらがなで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。",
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
      badge: isTricky ? "問題1 • Bẫy trường âm / xúc âm" : "問題1 • Đọc Kanji trong câu",
      isTricky,
      trapNote: isTricky
        ? "Bẫy kinh điển JLPT 問題1: thêm/bớt trường âm う・い, xúc âm っ, ảo âm ゃゅょ hoặc biến âm!"
        : undefined,
      prompt: hasRealSent
        ? "＿＿＿の ことばは ひらがなで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。"
        : "つぎの かんじの よみかたとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。",
      sentenceBefore: hasRealSent ? item.sentenceBefore : undefined,
      sentenceTarget: hasRealSent ? item.word : undefined,
      sentenceAfter: hasRealSent ? item.sentenceAfter : undefined,
      heroMain: hasRealSent ? undefined : item.word,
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

  let m1Counter = 0;
  for (const p of lesson.practice.filter((item) => item.type === "kanji")) {
    m1Counter += 1;
    const allKanjiMatches = Array.from(p.prompt.matchAll(/「([^」]+)」/g)).map((m) => m[1]);
    const kanjiDisplay = allKanjiMatches.join("・") || lessonKanji[0]?.char || "";
    const kanjiMatch = allKanjiMatches[0] ?? lessonKanji[0]?.char ?? "";
    const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(p.prompt);
    const isKanaReadingQuestion = p.options.every((o) =>
      /^[\u3040-\u309f\u30a0-\u30ffー・\s（）()]+$/.test(o.trim())
    );
    const isKanjiWritingQuestion = p.options.some((o) => hasKanji(o));

    let finalPrompt = p.prompt;
    if (hasVietnamese && kanjiDisplay) {
      if (isKanaReadingQuestion) {
        finalPrompt =
          "つぎの かんじの よみかたとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。";
      } else if (isKanjiWritingQuestion) {
        finalPrompt =
          "つぎの ことばは かんじで どう かきますか。１・２・３・４から いちばん いい ものを ひとつ えらんで ください。";
      } else {
        finalPrompt =
          "つぎの かんじの いみとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。";
      }
    }

    bank.push({
      id: `${cacheKey}-m1-${m1Counter}`,
      type: "mondai1_reading",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
      badge: "問題1 • Bài tập trọng tâm bài",
      isTricky: false,
      prompt: finalPrompt,
      heroMain: hasVietnamese && kanjiDisplay ? kanjiDisplay : undefined,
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

  const orderedForM1 = [...seededShuffle(sentenceReadySeeds, rng), ...seededShuffle(directOnlySeeds, rng)];
  const m1StdCount = Math.min(18, Math.ceil(orderedForM1.length / 2));
  for (const ws of orderedForM1.slice(0, m1StdCount)) {
    m1Counter += 1;
    bank.push(makeM1Question(ws, false, m1Counter));
  }
  const m1TrickyPool =
    orderedForM1.length - m1StdCount >= 10
      ? orderedForM1.slice(m1StdCount, m1StdCount + 18)
      : orderedForM1.slice(0, Math.min(18, orderedForM1.length));
  for (const ws of m1TrickyPool) {
    m1Counter += 1;
    bank.push(makeM1Question(ws, true, m1Counter));
  }

  // =========================================================================
  // 4. SOI CHỮ HÁN GIỐNG NÉT — SOI TỪ VIẾT SAI & BẪY ANH EM SINH ĐÔI (KHÔNG GỢI Ý)
  // =========================================================================
  const lessonSingleChars = Array.from(new Set(lessonKanji.map((k) => k.char)));
  const lessonCompoundSeeds = lessonWordSeeds.filter((w) => extractUniqueKanji(w.word).length >= 2);
  let laCounter = 0;

  // 4A. Soi từ ghép bị viết SAI 1 nét (100% 4 từ ghép thuộc bài học này)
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
        trapNote: "4 từ đều từ bài học này, nhưng có ĐÚNG 1 từ bị tráo 1 chữ Kanji giống nét!",
        prompt: "つぎの ４つの なかで、かんじの かきかたが まちがっている ものを ひとつ えらんで ください。",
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

  // 4B. Chọn chữ Hán chuẩn từ 4 chữ anh em giống nét (chỉ hiện tên Hán Việt, KHÔNG lộ gợi ý)
  for (const ch of seededShuffle(lessonSingleChars, rng).slice(0, 12)) {
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    if (!anatomy) continue;
    laCounter += 1;
    const kItem = kanjiItemMap.get(ch);
    const twins = getLookAlikeKanji(ch, rng, distractorKanjiChars);
    const { options, correctIndex } = buildShuffledOptions(ch, twins, rng);

    bank.push({
      id: `${cacheKey}-la-${laCounter}`,
      type: "lookalike_trap",
      typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
      badge: "⚡ Bẫy 4 chữ giống nét",
      isTricky: true,
      trapNote: "4 chữ Kanji nhìn gần giống hệt nhau — phân biệt qua từng nét bộ thủ!",
      prompt: "つぎの いみに あう ただしい かんじを、１・２・３・４から ひとつ えらんで ください。",
      heroMain: anatomy.hanViet,
      options,
      correctIndex,
      focusKanjiWord: ch,
      explanation: `Đáp án đúng là 「${ch}」 (${anatomy.hanViet}${kItem ? ` — ${kItem.meaning}` : ""}): ${anatomy.components}. ${anatomy.mnemonic}`,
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

  KANJI_BANK_CACHE.set(cacheKey, bank);
  return bank;
}

/**
 * Rút gói câu hỏi Kanji cân bằng theo dạng JLPT & độ khó — ƯU TIÊN CAO NHẤT 問題2 (Chọn Kanji trong câu) & 問題3 (Điền Kanji vào câu).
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

  // Weighted priority: ~65% 問題2 Chọn Kanji + 問題3 Điền Kanji vào câu tiếng Nhật!
  const weightedSchedule: KanjiQuestionType[] = [
    "mondai2_writing",
    "mondai3_kanji_cloze",
    "mondai1_reading",
    "mondai2_writing",
    "mondai3_kanji_cloze",
    "lookalike_trap",
  ];

  const drawn: KanjiBankQuestion[] = [];
  let cursor = 0;

  while (drawn.length < targetSize) {
    let picked = false;
    for (let step = 0; step < weightedSchedule.length && drawn.length < targetSize; step += 1) {
      const t = weightedSchedule[(cursor + step) % weightedSchedule.length];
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
