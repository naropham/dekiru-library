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
  /** Câu tiếng Nhật chuẩn JLPT có phần gạch chân */
  sentenceBefore?: string;
  sentenceTarget?: string;
  sentenceAfter?: string;
  /** Hiển thị chữ Kanji / Hán Việt lớn (dành cho câu đơn lẻ) */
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
  sentenceBefore: string;
  sentenceAfter: string;
  sentenceVi: string;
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

const JLPT_SENTENCE_FRAMES: Array<[string, string, (meaning: string) => string]> = [
  ["昨日の授業で「", "」という言葉を習いました。", (m) => `Trong giờ học hôm qua tôi đã học từ "${m}".`],
  ["次の試験では、", "の意味を正確に答えてください。", (m) => `Trong kỳ thi tới, xin hãy trả lời chính xác nghĩa của từ "${m}".`],
  ["友達と", "について詳しく話しました。", (m) => `Tôi đã nói chuyện chi tiết với bạn về "${m}".`],
  ["メモに", "と書いておいたので安心です。", (m) => `Vì đã ghi chú sẵn "${m}" vào sổ tay nên tôi rất yên tâm.`],
  ["この文章の中にある", "をよく確認しましょう。", (m) => `Hãy kiểm tra kỹ từ "${m}" có trong đoạn văn này.`],
  ["先生に", "の使い方を質問しました。", (m) => `Tôi đã hỏi thầy/cô cách dùng từ "${m}".`],
  ["日本の生活では", "をよく見かけます。", (m) => `Trong cuộc sống ở Nhật ta rất hay bắt gặp "${m}".`],
  ["テストの前に", "を何度も復習しました。", (m) => `Trước kỳ kiểm tra tôi đã ôn đi ôn lại "${m}" nhiều lần.`],
];

const KANJI_BANK_CACHE = new Map<string, KanjiBankQuestion[]>();

/**
 * Xây dựng ngân hàng CHÍNH XÁC 200 câu Trắc nghiệm Kanji chuẩn đề JLPT cho MỖI BÀI HỌC:
 * - 100 câu Chuẩn JLPT (isTricky: false)
 * - 100 câu Bẫy cực lừa (isTricky: true: bẫy trường âm/xúc âm/biến âm + bẫy Kanji anh em sinh đôi + soi lỗi sai 1 nét)
 * Phân bổ:
 * 1. 問題1: Cách đọc Kanji trong câu (60 = 30 chuẩn + 30 bẫy ngữ âm)
 * 2. 問題2: Chọn mặt chữ Kanji đúng trong câu (60 = 30 chuẩn + 30 bẫy tráo Kanji giống nét)
 * 3. Bẫy Kanji anh em sinh đôi & Soi từ viết sai (40 = 15 chuẩn + 25 bẫy cực gắt)
 * 4. Hán Việt & Âm On/Kun (40 = 25 chuẩn + 15 bẫy On/Kun)
 */
export function getKanjiQuestionBank(lesson: LessonData): KanjiBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-k201`;
  const cached = KANJI_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonKanji = lesson.kanji;
  const lessonVocab = lesson.vocab;
  if (!lessonKanji.length && !lessonVocab.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  const allBookKanji: KanjiItem[] = book
    ? book.lessons.flatMap((l) => l.kanji)
    : lessonKanji;
  const allBookKanjiChars = Array.from(new Set(allBookKanji.map((k) => k.char)));

  const seed =
    lesson.lessonNumber * 19381 +
    (lesson.bookSlug === "so-cap" ? 313 : lesson.bookSlug === "so-trung-cap" ? 617 : 911);
  const rng = createSeededRng(seed);

  // Build rich word seeds from lesson.kanji.compounds + Kanji-bearing lesson.vocab
  const wordSeedMap = new Map<string, WordSeed>();

  const findRealSentenceSplit = (target: string): [string, string, string] | null => {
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

  let frameCounter = 0;
  const addWordSeed = (rawWord: string, rawReading: string, meaning: string) => {
    const word = cleanSurface(rawWord);
    const reading = cleanReadingBase(rawReading);
    if (!word || !reading || !hasKanji(word) || word === reading) return;
    const key = `${word}::${reading}`;
    if (wordSeedMap.has(key)) return;
    const split = findRealSentenceSplit(word);
    const fallbackFrame = JLPT_SENTENCE_FRAMES[frameCounter % JLPT_SENTENCE_FRAMES.length];
    frameCounter += 1;
    wordSeedMap.set(key, {
      word,
      reading,
      meaning,
      sentenceBefore: split ? split[0] : fallbackFrame[0],
      sentenceAfter: split ? split[1] : fallbackFrame[1],
      sentenceVi: split && split[2] ? split[2] : fallbackFrame[2](meaning),
    });
  };

  // Priority 1: Compounds from lesson Kanji
  for (const k of lessonKanji) {
    for (const c of k.compounds) {
      addWordSeed(c.word, c.reading, c.meaning);
    }
  }
  // Priority 2: Kanji-bearing vocabulary words from the lesson
  for (const v of lessonVocab) {
    addWordSeed(v.kanji, v.kana, v.meaning);
  }
  // Priority 3: If lesson still has very few words, add single kanji kunyomi
  for (const k of lessonKanji) {
    const kun = k.kunyomi[0]?.replace(/[()]/g, "");
    if (kun) addWordSeed(k.char, kun, k.meaning);
  }

  const wordSeeds = seededShuffle(Array.from(wordSeedMap.values()), rng);
  const seedByReading = new Map<string, WordSeed>();
  const seedByWord = new Map<string, WordSeed>();
  for (const ws of wordSeeds) {
    if (!seedByReading.has(ws.reading)) seedByReading.set(ws.reading, ws);
    if (!seedByWord.has(ws.word)) seedByWord.set(ws.word, ws);
  }
  for (const k of allBookKanji) {
    for (const c of k.compounds) {
      const r = cleanReadingBase(c.reading);
      const w = cleanSurface(c.word);
      if (r && !seedByReading.has(r)) {
        seedByReading.set(r, { word: w, reading: r, meaning: c.meaning, sentenceBefore: "", sentenceAfter: "", sentenceVi: "" });
      }
      if (w && !seedByWord.has(w)) {
        seedByWord.set(w, { word: w, reading: r, meaning: c.meaning, sentenceBefore: "", sentenceAfter: "", sentenceVi: "" });
      }
    }
  }
  const allReadingsPool = Array.from(
    new Set([
      ...wordSeeds.map((w) => w.reading),
      ...allBookKanji.flatMap((k) => k.compounds.map((c) => cleanReadingBase(c.reading))),
    ])
  ).filter((r) => r.length >= 2);
  const allWordsPool = Array.from(
    new Set([
      ...wordSeeds.map((w) => w.word),
      ...allBookKanji.flatMap((k) => k.compounds.map((c) => cleanSurface(c.word))),
    ])
  ).filter((w) => hasKanji(w));

  const bank: KanjiBankQuestion[] = [];

  // Build unified single-kanji pool for this lesson (lesson.kanji + unique kanji from vocab)
  const lessonSingleKanjiChars = Array.from(
    new Set([
      ...lessonKanji.map((k) => k.char),
      ...wordSeeds.flatMap((w) => extractUniqueKanji(w.word)),
    ])
  );
  const kanjiItemMap = new Map<string, KanjiItem>();
  for (const k of allBookKanji) {
    if (!kanjiItemMap.has(k.char)) kanjiItemMap.set(k.char, k);
  }
  for (const k of lessonKanji) {
    kanjiItemMap.set(k.char, k);
  }

  // =========================================================================
  // 1. 問題1: CÁCH ĐỌC KANJI TRONG CÂU (60 CÂU = 30 CHUẨN + 30 BẪY NGỮ ÂM CỰC GẮT)
  // =========================================================================
  for (let i = 0; i < 60; i += 1) {
    const isTricky = i >= 30;
    const item = wordSeeds[i % Math.max(1, wordSeeds.length)];
    if (!item) break;

    // Vary the framing sentence slightly on repeat passes so each question feels fresh
    const altFrame =
      i >= wordSeeds.length
        ? JLPT_SENTENCE_FRAMES[(i + 3) % JLPT_SENTENCE_FRAMES.length]
        : null;
    const before = altFrame ? altFrame[0] : item.sentenceBefore;
    const after = altFrame ? altFrame[1] : item.sentenceAfter;
    const sentVi = altFrame ? altFrame[2](item.meaning) : item.sentenceVi;
    const fullJp = `${before}${item.word}${after}`;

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

    bank.push({
      id: `${cacheKey}-m1-${i + 1}`,
      type: "mondai1_reading",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai1_reading.label,
      badge: isTricky ? "問題1 • Bẫy trường âm / xúc âm" : "問題1 • Cách đọc Kanji",
      isTricky,
      trapNote: isTricky
        ? "Bẫy kinh điển JLPT 問題1: cố tình thêm/bớt trường âm う・い, xúc âm っ, ảo âm ゃゅょ hoặc biến âm!"
        : undefined,
      prompt: isTricky
        ? "Chọn cách đọc CHÍNH XÁC của phần gạch chân (cẩn thận bẫy trường âm・xúc âm・biến âm):"
        : "Chọn cách đọc Hiragana đúng của từ Kanji được gạch chân:",
      sentenceBefore: before,
      sentenceTarget: item.word,
      sentenceAfter: after,
      speakText: item.reading,
      options,
      correctIndex,
      focusKanjiWord: item.word,
      explanation: `「${item.word}」(${anatomySummary}) đọc chuẩn là 「${item.reading}」 — nghĩa: "${item.meaning}".`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word} → ${item.reading} (${anatomySummary})`,
        sentenceMeaningVi: sentVi,
        coreReason: `Từ gạch chân 「${item.word}」 (${anatomySummary}) có nghĩa là "${item.meaning}", cách đọc Hiragana chuẩn là 「${item.reading}」.`,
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
    });
  }

  // =========================================================================
  // 2. 問題2: CHỌN MẶT CHỮ KANJI ĐÚNG TRONG CÂU (60 CÂU = 30 CHUẨN + 30 BẪY ANH EM)
  // =========================================================================
  const shuffledForM2 = seededShuffle(wordSeeds, rng);
  for (let i = 0; i < 60; i += 1) {
    const isTricky = i >= 30;
    const item = shuffledForM2[i % Math.max(1, shuffledForM2.length)];
    if (!item) break;

    const altFrame =
      i >= shuffledForM2.length
        ? JLPT_SENTENCE_FRAMES[(i + 5) % JLPT_SENTENCE_FRAMES.length]
        : null;
    const before = altFrame ? altFrame[0] : item.sentenceBefore;
    const after = altFrame ? altFrame[1] : item.sentenceAfter;
    const sentVi = altFrame ? altFrame[2](item.meaning) : item.sentenceVi;
    const fullJp = `${before}${item.word}${after}`;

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

    bank.push({
      id: `${cacheKey}-m2-${i + 1}`,
      type: "mondai2_writing",
      typeLabel: KANJI_QUESTION_TYPE_META.mondai2_writing.label,
      badge: isTricky ? "問題2 • Bẫy tráo mặt chữ" : "問題2 • Chọn chữ Kanji",
      isTricky,
      trapNote: isTricky
        ? "3 đáp án nhiễu đã bị tráo đúng 1 chữ Kanji anh em gần giống nét — soi kỹ bộ thủ!"
        : undefined,
      prompt: isTricky
        ? `Chọn chữ Kanji viết ĐÚNG cho phần gạch chân 「${item.reading}」 (bẫy mặt chữ cực giống nhau):`
        : `Chọn chữ Kanji đúng tương ứng với phần gạch chân 「${item.reading}」:`,
      sentenceBefore: before,
      sentenceTarget: item.reading,
      sentenceAfter: after,
      speakText: item.reading,
      options,
      correctIndex,
      focusKanjiWord: item.word,
      explanation: `「${item.reading}」(${item.meaning}) viết chuẩn là 「${item.word}」 (${anatomySummary}).`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: `${item.word}（${item.reading}）= ${anatomySummary}`,
        sentenceMeaningVi: sentVi,
        coreReason: `Từ gạch chân 「${item.reading}」 mang nghĩa "${item.meaning}" được viết chuẩn bằng 「${item.word}」 (${anatomySummary}).`,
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
    });
  }

  // =========================================================================
  // 3. BẪY KANJI ANH EM SINH ĐÔI & SOI LỖI VIẾT SAI (40 CÂU = 15 CHUẨN + 25 BẪY CỰC GẮT)
  // =========================================================================
  const shuffledSingles = seededShuffle(lessonSingleKanjiChars, rng);
  const compoundSeeds = wordSeeds.filter((w) => extractUniqueKanji(w.word).length >= 2);

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 15;
    const ch = shuffledSingles[i % Math.max(1, shuffledSingles.length)];
    if (!ch) break;
    const anatomy = getBookWordKanjiAnatomy(ch, undefined, lessonKanji)[0];
    const kItem = kanjiItemMap.get(ch);

    if (!isTricky) {
      // Standard (15): Identify single Kanji by its components/mnemonic
      const distractors = seededShuffle(
        allBookKanjiChars.filter((c) => c !== ch),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(ch, distractors, rng);
      bank.push({
        id: `${cacheKey}-la-${i + 1}`,
        type: "lookalike_trap",
        typeLabel: KANJI_QUESTION_TYPE_META.lookalike_trap.label,
        badge: "Nhận diện bộ thủ Kanji",
        isTricky: false,
        prompt: "Chữ Kanji nào khớp với cấu tạo bộ thủ & cách nhớ dưới đây?",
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
    } else if (i % 2 === 1 && compoundSeeds.length >= 4) {
      const picked4 = seededShuffle(compoundSeeds, rng).slice(0, 4);
      const victim = picked4[0];
      const fakeMutant = generateCompoundKanjiTraps(victim.word, rng, allBookKanjiChars)[0];

      if (fakeMutant && fakeMutant !== victim.word) {
        const threeReal = picked4.slice(1).map((p) => p.word);
        const { options, correctIndex } = buildShuffledOptions(fakeMutant, threeReal, rng);
        bank.push({
          id: `${cacheKey}-la-${i + 1}`,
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

    if (isTricky) {
      const twins = getLookAlikeKanji(ch, rng, allBookKanjiChars);
      const { options, correctIndex } = buildShuffledOptions(ch, twins, rng);
      bank.push({
        id: `${cacheKey}-la-${i + 1}`,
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
  }

  // =========================================================================
  // 4. HÁN VIỆT & ÂM ON / KUN (40 CÂU = 25 CHUẨN + 15 BẪY ON/KUN)
  // =========================================================================
  const kanjiTargets = lessonKanji.length > 0 ? lessonKanji : allBookKanji.slice(0, 15);
  const shuffledKanjiTargets = seededShuffle(kanjiTargets, rng);
  const allHanVietMeanings = Array.from(
    new Set(allBookKanji.map((k) => `${k.hanViet} — ${k.meaning}`))
  );
  const allOnyomi = Array.from(new Set(allBookKanji.flatMap((k) => k.onyomi).filter(Boolean)));
  const allKunyomi = Array.from(new Set(allBookKanji.flatMap((k) => k.kunyomi).filter(Boolean)));

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 25;
    const k = shuffledKanjiTargets[i % Math.max(1, shuffledKanjiTargets.length)];
    if (!k) break;
    const anatomy = getBookWordKanjiAnatomy(k.char, k.meaning, lessonKanji)[0];

    if (!isTricky) {
      // Standard (25): Kanji -> HanViet & Meaning
      const correct = `${k.hanViet} — ${k.meaning}`;
      const distractors = seededShuffle(
        allHanVietMeanings.filter((s) => s !== correct),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(correct, distractors, rng);
      const kanjiByHvDesc = new Map<string, KanjiItem>();
      for (const bk of allBookKanji) {
        const desc = `${bk.hanViet} — ${bk.meaning}`;
        if (!kanjiByHvDesc.has(desc)) kanjiByHvDesc.set(desc, bk);
      }

      bank.push({
        id: `${cacheKey}-on-${i + 1}`,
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
    } else {
      const hasOn = k.onyomi.length > 0;
      const hasKun = k.kunyomi.length > 0;

      if (i % 2 === 0 && hasOn) {
        const targetOn = k.onyomi[0];
        const hira = targetOn.replace(/[\u30a1-\u30f6]/g, (c) =>
          String.fromCharCode(c.charCodeAt(0) - 0x60)
        );
        const kataTraps = generatePhoneticTraps(hira, rng).map((h) =>
          h.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
        );
        const { options, correctIndex } = buildShuffledOptions(
          targetOn,
          [...kataTraps, ...seededShuffle(allOnyomi.filter((o) => !k.onyomi.includes(o)), rng)],
          rng
        );
        const sampleComp = k.compounds[0];
        bank.push({
          id: `${cacheKey}-on-${i + 1}`,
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
        const kunTraps = generatePhoneticTraps(cleanKun, rng);
        const { options, correctIndex } = buildShuffledOptions(
          cleanKun,
          [...kunTraps, ...seededShuffle(allKunyomi.map((x) => x.replace(/[()]/g, "")).filter((x) => x !== cleanKun), rng)],
          rng
        );
        bank.push({
          id: `${cacheKey}-on-${i + 1}`,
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
          .map((t) => {
            const tk = kanjiItemMap.get(t);
            const desc = tk
              ? `${tk.hanViet} — ${tk.meaning}`
              : (() => {
                  const ta = getBookWordKanjiAnatomy(t)[0];
                  return ta && ta.hanViet !== "KANJI" ? `${ta.hanViet} — ${ta.components}` : "";
                })();
            if (desc) twinDescToChar.set(desc, t);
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
          id: `${cacheKey}-on-${i + 1}`,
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
    return drawByKanjiBucket(pool, targetSize, filterType);
  }

  const trickyTarget = Math.ceil(targetSize / 2);
  const stdTarget = targetSize - trickyTarget;

  return randomShuffle([
    ...drawByKanjiBucket(pool.filter((q) => q.isTricky), trickyTarget, filterType),
    ...drawByKanjiBucket(pool.filter((q) => !q.isTricky), stdTarget, filterType),
  ]);
}

function drawByKanjiBucket(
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
  const active = randomShuffle([...ALL_KANJI_QUESTION_TYPES]);
  let cursor = 0;

  while (drawn.length < targetSize) {
    let picked = false;
    for (let step = 0; step < active.length && drawn.length < targetSize; step += 1) {
      const t = active[(cursor + step) % active.length];
      const bucket = buckets.get(t);
      if (bucket && bucket.length > 0) {
        drawn.push(bucket.pop()!);
        picked = true;
      }
    }
    cursor += 1;
    if (!picked) break;
  }

  return randomShuffle(drawn);
}
