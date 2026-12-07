import { LessonData, VocabItem } from "@/types/dekiru";
import { getBookBySlug } from "@/data/books";
import {
  buildShuffledOptions,
  cleanReadingBase,
  createSeededRng,
  generateCompoundKanjiTraps,
  generatePhoneticTraps,
  randomShuffle,
  seededShuffle,
} from "@/lib/jlptTrapEngine";
import { hasKanji } from "@/data/kanjiAnatomy";

export type VocabQuestionType =
  | "jlpt_context"
  | "jlpt_reading_trap"
  | "jlpt_synonym"
  | "jlpt_usage"
  | "same_category";

export type QuizDifficultyFilter = "balanced" | "tricky" | "standard";

export interface VocabQuizQuestion {
  id: string;
  type: VocabQuestionType;
  typeLabel: string;
  badge: string;
  isTricky: boolean;
  trapNote?: string;
  prompt: string;
  passageJp?: string;
  passageHint?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const VOCAB_QUESTION_TYPE_META: Record<
  VocabQuestionType,
  { label: string; shortLabel: string; color: string }
> = {
  jlpt_context: {
    label: "問題3 • Điền từ ngữ cảnh",
    shortLabel: "問題3 Ngữ cảnh",
    color: "bg-amber-100 text-amber-900 border-amber-200",
  },
  jlpt_reading_trap: {
    label: "問題1/2 • Đọc & Mặt chữ",
    shortLabel: "Đọc & Mặt chữ",
    color: "bg-rose-100 text-rose-900 border-rose-200",
  },
  jlpt_synonym: {
    label: "問題4 • Nghĩa & Diễn đạt",
    shortLabel: "問題4 Nghĩa câu",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  jlpt_usage: {
    label: "問題5 • Cách dùng từ",
    shortLabel: "問題5 Cách dùng",
    color: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  same_category: {
    label: "Phân loại & Lạc nhóm",
    shortLabel: "Phân loại",
    color: "bg-violet-100 text-violet-900 border-violet-200",
  },
};

export const ALL_VOCAB_QUESTION_TYPES: VocabQuestionType[] = [
  "jlpt_context",
  "jlpt_reading_trap",
  "jlpt_synonym",
  "jlpt_usage",
  "same_category",
];

export const cryptoRandomShuffle = randomShuffle;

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

function detectWordKind(v: VocabItem): "verb" | "adj" | "noun" {
  const k = v.kanji.trim();
  const m = v.meaning.toLowerCase();
  if (
    k.includes("［") ||
    k.endsWith("ます") ||
    k.endsWith("・する") ||
    k.endsWith("する") ||
    m.includes("(nhóm 1)") ||
    m.includes("(nhóm 2)") ||
    m.includes("(nhóm 3)")
  ) {
    return "verb";
  }
  if (k.includes("（な）") || k.includes("(な)")) {
    return "adj";
  }
  if (
    k.endsWith("い") &&
    v.kana.endsWith("い") &&
    k.length <= 5 &&
    !k.endsWith("かい") &&
    !k.endsWith("さい") &&
    !k.endsWith("だい") &&
    !k.endsWith("せい") &&
    !k.endsWith("けい") &&
    !k.endsWith("てい") &&
    !k.endsWith("れい") &&
    !k.endsWith("めい") &&
    !k.endsWith("たい") &&
    !k.endsWith("がい")
  ) {
    return "adj";
  }
  return "noun";
}

function kindLabelVi(kind: "verb" | "adj" | "noun"): string {
  if (kind === "verb") return "Động từ";
  if (kind === "adj") return "Tính từ";
  return "Danh từ / Cụm từ";
}

function displayWord(v: VocabItem): string {
  const clean = cleanSurface(v.kanji);
  if (v.kana && v.kana !== v.kanji && v.kana !== clean) {
    return `${v.kanji}（${v.kana}）`;
  }
  return v.kanji;
}

const CONTEXT_TEMPLATES: Record<"verb" | "adj" | "noun", Array<(topic: string) => string>> = {
  verb: [
    () => `毎日、忘れないように（　　　）のが大事です。`,
    () => `次の休みに友達と一緒に（　　　）つもりです。`,
    () => `先生に「気をつけて（　　　）」と言われました。`,
    (t) => `【${t}】この場面では、まず（　　　）ことが必要です。`,
    () => `時間がなかったので、急いで（　　　）ことにしました。`,
    () => `日本へ来てから、よく（　　　）ようになりました。`,
  ],
  adj: [
    () => `この町はとても（　　　）ので、みんなに人気があります。`,
    () => `思ったより（　　　）から、少し驚きました。`,
    () => `ここは少し（　　　）ですが、慣れれば大丈夫です。`,
    (t) => `【${t}】実際に見てみたら、とても（　　　）と感じました。`,
    () => `昨日はずいぶん（　　　）一日でした。`,
  ],
  noun: [
    () => `この（　　　）について、もう少し詳しく教えてください。`,
    () => `旅行の前に、必要な（　　　）を全部確認しておきました。`,
    () => `駅の前で友達と（　　　）の話をしました。`,
    (t) => `【${t}】日本の生活では、この（　　　）をよく見かけます。`,
    () => `明日の授業で使う（　　　）を忘れないでください。`,
    () => `初めての体験でしたが、（　　　）がとても印象に残りました。`,
  ],
};

const BANK_CACHE = new Map<string, VocabQuizQuestion[]>();

/**
 * Xây dựng ngân hàng CHÍNH XÁC 200 câu Trắc nghiệm Từ vựng chuẩn JLPT cho MỖI BÀI HỌC:
 * - 100 câu Chuẩn JLPT (isTricky: false)
 * - 100 câu Bẫy JLPT lắt léo (isTricky: true)
 * Chia đều 5 dạng chuẩn đề thi JLPT (40 câu/dạng = 20 chuẩn + 20 bẫy):
 * 1. 問題3: Điền từ ngữ cảnh (40)
 * 2. 問題1/2: Đọc & Mặt chữ từ vựng (40)
 * 3. 問題4: Nghĩa & Diễn đạt tương đương (40)
 * 4. 問題5: Cách dùng từ đúng trong câu (40)
 * 5. Phân loại từ & Tìm từ lạc nhóm (40)
 */
export function getVocabQuestionBank(lesson: LessonData): VocabQuizQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-v200`;
  const cached = BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const vocab = lesson.vocab;
  if (!vocab.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  const siblingVocab: VocabItem[] = book
    ? book.lessons
        .filter((l) => l.lessonNumber !== lesson.lessonNumber && l.vocab.length > 0)
        .flatMap((l) => l.vocab)
    : [];
  const allBookVocab = [...vocab, ...siblingVocab];
  const lessonKanjiPool = Array.from(
    new Set([
      ...lesson.kanji.map((k) => k.char),
      ...vocab.flatMap((v) => Array.from(v.kanji).filter((c) => hasKanji(c))),
    ])
  );

  const seed =
    lesson.lessonNumber * 12547 +
    (lesson.bookSlug === "so-cap" ? 131 : lesson.bookSlug === "so-trung-cap" ? 277 : 409);
  const rng = createSeededRng(seed);

  const bank: VocabQuizQuestion[] = [];
  const rotatedVocab = (offset: number) => {
    const out: VocabItem[] = [];
    for (let i = 0; i < vocab.length; i += 1) {
      out.push(vocab[(i + offset) % vocab.length]);
    }
    return seededShuffle(out, rng);
  };

  // Helper: same-POS + same-topic distractors for tricky questions
  const getSameKindDistractors = (target: VocabItem, useSurface = true): string[] => {
    const tKind = detectWordKind(target);
    const sameTopicSameKind = vocab.filter(
      (v) => v.id !== target.id && v.pos === target.pos && detectWordKind(v) === tKind
    );
    const sameKindLesson = vocab.filter(
      (v) => v.id !== target.id && v.pos !== target.pos && detectWordKind(v) === tKind
    );
    const sameKindBook = siblingVocab.filter(
      (v) => v.kanji !== target.kanji && detectWordKind(v) === tKind
    );
    const ordered = [
      ...seededShuffle(sameTopicSameKind, rng),
      ...seededShuffle(sameKindLesson, rng),
      ...seededShuffle(sameKindBook, rng).slice(0, 20),
      ...seededShuffle(vocab.filter((v) => v.id !== target.id), rng),
    ];
    return ordered.map((v) => (useSurface ? cleanSurface(v.kanji) : displayWord(v)));
  };

  // =========================================================================
  // 1. 問題3: ĐIỀN TỪ NGỮ CẢNH (40 CÂU = 20 CHUẨN + 20 BẪY)
  // =========================================================================
  const realClozeSources: Array<{
    passageJp: string;
    hint: string;
    answer: VocabItem;
    audio: string;
  }> = [];

  for (const v of vocab) {
    const surf = cleanSurface(v.kanji);
    if (!surf) continue;
    if (v.exampleJp && v.exampleJp.includes(surf)) {
      realClozeSources.push({
        passageJp: v.exampleJp.replace(surf, "（　　　）"),
        hint: `Dịch câu: "${v.exampleVi}"`,
        answer: v,
        audio: v.exampleJp,
      });
    }
    for (const g of lesson.grammar) {
      for (const ex of g.examples) {
        if (surf.length >= 2 && ex.jp.includes(surf)) {
          realClozeSources.push({
            passageJp: ex.jp.replace(surf, "（　　　）"),
            hint: `Dịch câu: "${ex.vi}"`,
            answer: v,
            audio: ex.jp,
          });
        }
      }
    }
    for (const dlg of lesson.dialogues ?? []) {
      for (const line of dlg.lines) {
        if (surf.length >= 2 && line.jp.includes(surf)) {
          realClozeSources.push({
            passageJp: `${line.speaker}：「${line.jp.replace(surf, "（　　　）")}」`,
            hint: `Hội thoại: "${line.vi}"`,
            answer: v,
            audio: line.jp,
          });
        }
      }
    }
  }

  const shuffledClozeReal = seededShuffle(realClozeSources, rng);
  const vocabForCloze = rotatedVocab(3);

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;
    const realItem = i < shuffledClozeReal.length ? shuffledClozeReal[i] : null;
    const v = realItem ? realItem.answer : vocabForCloze[i % vocabForCloze.length];
    const surf = cleanSurface(v.kanji);
    const kind = detectWordKind(v);
    const templates = CONTEXT_TEMPLATES[kind];
    const passageJp = realItem
      ? realItem.passageJp
      : templates[(i + v.id.length) % templates.length](v.pos || lesson.titleVi);

    const distractorList = isTricky
      ? getSameKindDistractors(v, true)
      : seededShuffle(
          allBookVocab.filter((o) => o.id !== v.id && cleanSurface(o.kanji) !== surf),
          rng
        )
          .slice(0, 12)
          .map((o) => cleanSurface(o.kanji));

    const { options, correctIndex } = buildShuffledOptions(surf, distractorList, rng);

    bank.push({
      id: `${cacheKey}-ctx-${i + 1}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: isTricky ? "問題3 • Bẫy cùng từ loại" : "問題3 • Điền ngữ cảnh",
      isTricky,
      trapNote: isTricky
        ? "Cả 4 đáp án đều CÙNG từ loại/nhóm chủ đề — phải đọc kỹ ngữ cảnh thay vì đoán theo loại từ."
        : undefined,
      prompt: isTricky
        ? "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）(cẩn thận 4 từ cùng loại dễ nhầm):"
        : "Chọn từ vựng phù hợp nhất để điền vào chỗ trống（　　　）:",
      passageJp,
      passageHint: isTricky
        ? `Gợi ý ngữ nghĩa: cần từ chỉ "${v.meaning}" (${kindLabelVi(kind)})`
        : realItem?.hint ?? `Ý nghĩa cần điền: "${v.meaning}"`,
      audioText: realItem?.audio ?? v.kana,
      options,
      correctIndex,
      explanation: `Đáp án đúng là 「${v.kanji}」(${v.kana}) = "${v.meaning}".${
        isTricky ? " Các đáp án nhiễu cùng từ loại nhưng lệch nghĩa trong ngữ cảnh câu." : ""
      }`,
    });
  }

  // =========================================================================
  // 2. 問題1/2: ĐỌC & MẶT CHỮ TỪ VỰNG (40 CÂU = 20 CHUẨN + 20 BẪY CỰC LỪA)
  // =========================================================================
  const kanjiVocab = vocab.filter((v) => hasKanji(v.kanji) && cleanReadingBase(v.kana).length >= 2);
  const readingPool = kanjiVocab.length > 0 ? kanjiVocab : vocab;
  const shuffledReading = seededShuffle(readingPool, rng);
  const allKanaInBook = Array.from(
    new Set(allBookVocab.map((v) => cleanReadingBase(v.kana)).filter((k) => k.length >= 2))
  );

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;
    const v = shuffledReading[i % shuffledReading.length];
    const surf = cleanSurface(v.kanji);
    const cleanKana = cleanReadingBase(v.kana) || v.kana;

    if (!isTricky) {
      // Standard: Reading match or Meaning match
      if (i % 2 === 0 && hasKanji(surf)) {
        const distractors = seededShuffle(
          allKanaInBook.filter((k) => k !== cleanKana),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(cleanKana, distractors, rng);
        bank.push({
          id: `${cacheKey}-rd-${i + 1}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "問題1 • Cách đọc từ",
          isTricky: false,
          prompt: `Cách đọc Hiragana đúng của từ 「${surf}」 là gì?`,
          passageJp: v.exampleJp || `この言葉は「${surf}」（${v.meaning}）です。`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `「${surf}」 đọc là 「${cleanKana}」, nghĩa là "${v.meaning}".`,
        });
      } else {
        const distractors = seededShuffle(
          allBookVocab.filter((o) => o.id !== v.id && o.meaning !== v.meaning),
          rng
        )
          .slice(0, 12)
          .map((o) => o.meaning);
        const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);
        bank.push({
          id: `${cacheKey}-rd-${i + 1}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "Từ vựng → Nghĩa",
          isTricky: false,
          prompt: `Từ 「${displayWord(v)}」 có nghĩa tiếng Việt là gì?`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `「${v.kanji}」(${v.kana}) = "${v.meaning}".`,
        });
      }
    } else {
      // Tricky (20 questions): Alternates Phonetic Traps (trường âm / xúc âm / biến âm) & Look-alike Kanji Compound Traps
      const useKanjiTrap = i % 2 === 1 && hasKanji(surf);
      if (useKanjiTrap) {
        const compoundTraps = generateCompoundKanjiTraps(surf, rng, lessonKanjiPool);
        const fallbackSurfs = seededShuffle(
          allBookVocab
            .filter((o) => o.id !== v.id && hasKanji(o.kanji))
            .map((o) => cleanSurface(o.kanji)),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(
          surf,
          [...compoundTraps, ...fallbackSurfs],
          rng
        );
        bank.push({
          id: `${cacheKey}-rd-${i + 1}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "問題2 • Bẫy mặt chữ Kanji",
          isTricky: true,
          trapNote: "Các đáp án nhiễu cố tình đổi 1 chữ Kanji giống nét — soi kỹ từng bộ thủ!",
          prompt: `Chọn chữ viết Kanji ĐÚNG cho từ 「${cleanKana}」(${v.meaning}):`,
          passageJp: v.exampleJp
            ? v.exampleJp.replace(surf, `【${cleanKana}】`)
            : `会話で【${cleanKana}】（${v.meaning}）を使います。`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `Viết đúng là 「${surf}」(${cleanKana} = ${v.meaning}). Cẩn thận các chữ Kanji na ná nét trong 3 đáp án nhiễu!`,
        });
      } else {
        const phoneticTraps = generatePhoneticTraps(cleanKana, rng);
        const fallbackKana = seededShuffle(
          allKanaInBook.filter((k) => k !== cleanKana),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(
          cleanKana,
          [...phoneticTraps, ...fallbackKana],
          rng
        );
        bank.push({
          id: `${cacheKey}-rd-${i + 1}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "問題1 • Bẫy trường âm / xúc âm",
          isTricky: true,
          trapNote: "Bẫy chuẩn JLPT: thêm/bớt trường âm う・い, xúc âm っ hoặc biến âm đục!",
          prompt: `Chọn cách đọc CHÍNH XÁC của 「${surf}」 (chú ý trường âm, xúc âm và biến âm):`,
          passageJp: v.exampleJp || `「${surf}」の正しい読み方を選んでください。`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `「${surf}」 đọc chuẩn là 「${cleanKana}」 (${v.meaning}). Đừng bị lừa bởi trường âm/xúc âm giả trong các phương án còn lại.`,
        });
      }
    }
  }

  // =========================================================================
  // 3. 問題4: NGHĨA CÂU & DIỄN ĐẠT TƯƠNG ĐƯƠNG (40 CÂU = 20 CHUẨN + 20 BẪY)
  // =========================================================================
  const realSentences: Array<{ jp: string; vi: string; focus: string; audio: string }> = [];
  for (const g of lesson.grammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi) {
        realSentences.push({ jp: ex.jp, vi: ex.vi, focus: g.pattern, audio: ex.jp });
      }
    }
  }
  for (const v of vocab) {
    if (v.exampleJp && v.exampleVi) {
      realSentences.push({
        jp: v.exampleJp,
        vi: v.exampleVi,
        focus: `${v.kanji} (${v.meaning})`,
        audio: v.exampleJp,
      });
    }
  }
  for (const dlg of lesson.dialogues ?? []) {
    for (const line of dlg.lines) {
      if (line.jp && line.vi) {
        realSentences.push({
          jp: line.jp,
          vi: line.vi,
          focus: dlg.title,
          audio: line.jp,
        });
      }
    }
  }

  const vocabForMeaning = rotatedVocab(11);
  const allViPool = Array.from(
    new Set([
      ...realSentences.map((s) => s.vi),
      ...allBookVocab.map((v) => v.meaning),
    ])
  );

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;
    if (!isTricky && i < realSentences.length) {
      const s = realSentences[i];
      const distractors = seededShuffle(
        allViPool.filter((m) => m !== s.vi),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(s.vi, distractors, rng);
      bank.push({
        id: `${cacheKey}-syn-${i + 1}`,
        type: "jlpt_synonym",
        typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
        badge: "問題4 • Nghĩa của câu",
        isTricky: false,
        prompt: "Câu tiếng Nhật dưới đây có nghĩa sát nhất là gì?",
        passageJp: s.jp,
        audioText: s.audio,
        options,
        correctIndex,
        explanation: `「${s.jp}」 = "${s.vi}" • Trọng tâm: ${s.focus}.`,
      });
    } else {
      const v = vocabForMeaning[i % vocabForMeaning.length];
      const surf = cleanSurface(v.kanji);
      const sameTopicPeers = vocab.filter((o) => o.id !== v.id && o.pos === v.pos);
      const peerMeanings = sameTopicPeers.map((o) => o.meaning);
      const otherMeanings = seededShuffle(
        allBookVocab.filter((o) => o.id !== v.id && o.meaning !== v.meaning),
        rng
      )
        .slice(0, 15)
        .map((o) => o.meaning);

      if (isTricky) {
        // Tricky: 3 distractors from the EXACT SAME topic group so meanings look dangerously close!
        const distractors = [...seededShuffle(peerMeanings, rng), ...otherMeanings];
        const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);
        bank.push({
          id: `${cacheKey}-syn-${i + 1}`,
          type: "jlpt_synonym",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
          badge: "問題4 • Bẫy nghĩa cận chủ đề",
          isTricky: true,
          trapNote: "4 nghĩa đều nằm trong cùng chủ đề của bài — rất dễ nhầm cặp từ đi cạnh nhau!",
          prompt: `Trong ngữ cảnh chủ đề「${v.pos}」, từ gạch chân「${surf}」có nghĩa CHÍNH XÁC nào?`,
          passageJp: v.exampleJp || `この場面では【${surf}】という言葉を使います。`,
          audioText: v.exampleJp || v.kana,
          options,
          correctIndex,
          explanation: `「${v.kanji}」(${v.kana}) mang nghĩa "${v.meaning}". Hãy phân biệt rõ với các từ cùng nhóm「${v.pos}」trong bài.`,
        });
      } else {
        const distractors = otherMeanings;
        const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);
        bank.push({
          id: `${cacheKey}-syn-${i + 1}`,
          type: "jlpt_synonym",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
          badge: "問題4 • Nghĩa từ trong câu",
          isTricky: false,
          prompt: `Từ【${surf}】trong câu sau mang nghĩa nào?`,
          passageJp: `「${lesson.titleJp}」の会話で【${surf}】をよく使います。`,
          audioText: v.kana,
          options,
          correctIndex,
          explanation: `「${v.kanji}」(${v.kana}) = "${v.meaning}".`,
        });
      }
    }
  }

  // =========================================================================
  // 4. 問題5: CÁCH DÙNG TỪ TRONG CÂU (40 CÂU = 20 CHUẨN + 20 BẪY NGỮ PHÁP/SẮC THÁI)
  // =========================================================================
  const vocabForUsage = rotatedVocab(19);
  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;
    const v = vocabForUsage[i % vocabForUsage.length];
    const surf = cleanSurface(v.kanji);
    const kind = detectWordKind(v);

    let correctSentence = v.exampleJp && v.exampleJp.includes(surf) ? v.exampleJp : "";
    if (!correctSentence) {
      if (kind === "verb") {
        correctSentence = `今度、時間があるときに「${surf}」つもりです。`;
      } else if (kind === "adj") {
        correctSentence = `この場所はとても「${surf}」ので、みんな気に入っています。`;
      } else {
        correctSentence = `日本の「${surf}」について、友達にいろいろ質問しました。`;
      }
    }

    let wrongSentences: string[];
    if (isTricky) {
      // Deceptive JLPT Mondai 5 traps: wrong syntactic slot / wrong collocation / wrong particle
      if (kind === "verb") {
        wrongSentences = [
          `とても「${surf}」天気だったので、散歩に出かけました。`,
          `かばんの中に大切な「${surf}」を3つ入れました。`,
          `昨日の試験は思ったより「${surf}」かったです。`,
        ];
      } else if (kind === "adj") {
        wrongSentences = [
          `駅まで歩いて「${surf}」を買いに行きました。`,
          `先生に「${surf}」ていただきました。`,
          `毎朝7時に起きて「${surf}」をします。`,
        ];
      } else {
        wrongSentences = [
          `昨日はとても「${surf}」かったので、早く寝ました。`,
          `急いでいたから、駅まで「${surf}」て行きました。`,
          `この部屋は少し「${surf}」すぎますね。`,
        ];
      }
    } else {
      wrongSentences =
        kind === "verb"
          ? [
              `テーブルの上に青い「${surf}」が置いてあります。`,
              `この料理は少し「${surf}」いですね。`,
              `妹は「${surf}」の専門の会社で働いています。`,
            ]
          : kind === "adj"
            ? [
                `スーパーで新鮮な「${surf}」を2キロ買いました。`,
                `友達から誕生日に「${surf}」をもらいました。`,
                `駅のホームで電車を「${surf}」ました。`,
              ]
            : [
                `雨が降ってきたので、急いで「${surf}」ました。`,
                `この問題は難しくて、なかなか「${surf}」ません。`,
                `夏はとても「${surf}」いので、エアコンをつけます。`,
              ];
    }

    const { options, correctIndex } = buildShuffledOptions(correctSentence, wrongSentences, rng);
    bank.push({
      id: `${cacheKey}-usg-${i + 1}`,
      type: "jlpt_usage",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_usage.label,
      badge: isTricky ? "問題5 • Bẫy cách dùng từ" : "問題5 • Cách dùng từ",
      isTricky,
      trapNote: isTricky
        ? "Đề 問題5 chuẩn JLPT: 3 câu sai cố tình ghép sai từ loại/trợ từ/cách chia thể!"
        : undefined,
      prompt: `Chọn câu sử dụng ĐÚNG từ「${surf}」(${v.kana} — ${v.meaning}) theo chuẩn JLPT 問題5:`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `「${surf}」 là ${kindLabelVi(kind)} (${v.meaning}), dùng tự nhiên nhất trong câu: 「${correctSentence}」. 3 câu còn lại sai về loại từ hoặc cách kết hợp ngữ pháp.`,
    });
  }

  // =========================================================================
  // 5. PHÂN LOẠI TỪ & TÌM TỪ LẠC NHÓM (40 CÂU = 20 CHUẨN + 20 BẪY)
  // =========================================================================
  const topicGroups = new Map<string, VocabItem[]>();
  for (const v of vocab) {
    const key = v.pos?.trim() || "Chung";
    const arr = topicGroups.get(key) ?? [];
    arr.push(v);
    topicGroups.set(key, arr);
  }
  const validTopics = Array.from(topicGroups.entries()).filter(([, items]) => items.length >= 2);
  const richTopics = validTopics.filter(([, items]) => items.length >= 3);

  const kindGroups = new Map<"verb" | "adj" | "noun", VocabItem[]>();
  for (const v of vocab) {
    const k = detectWordKind(v);
    const arr = kindGroups.get(k) ?? [];
    arr.push(v);
    kindGroups.set(k, arr);
  }
  const validKinds = Array.from(kindGroups.entries()).filter(([, items]) => items.length >= 2);

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;

    if (!isTricky && validTopics.length >= 2) {
      const [topicName, members] = validTopics[i % validTopics.length];
      const sh = seededShuffle(members, rng);
      const anchor = sh[0];
      const partner = sh[1];
      const outsiders = seededShuffle(
        vocab.filter((v) => (v.pos?.trim() || "Chung") !== topicName),
        rng
      ).map((v) => displayWord(v));

      const { options, correctIndex } = buildShuffledOptions(displayWord(partner), outsiders, rng);
      bank.push({
        id: `${cacheKey}-cat-${i + 1}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: "Từ cùng nhóm chủ đề",
        isTricky: false,
        prompt: `Chọn từ CÙNG nhóm「${topicName}」với「${displayWord(anchor)}」(${anchor.meaning}):`,
        audioText: anchor.kana,
        options,
        correctIndex,
        explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều thuộc nhóm「${topicName}」.`,
      });
    } else if (isTricky && richTopics.length >= 1) {
      // Tricky: Odd-one-out without furigana/meaning hint, mixing 3 same-topic words + 1 outsider of SAME word kind!
      const [topicName, members] = richTopics[i % richTopics.length];
      const threeSame = seededShuffle(members, rng).slice(0, 3);
      const targetKind = detectWordKind(threeSame[0]);
      const sameKindOutsiders = vocab.filter(
        (v) => (v.pos?.trim() || "Chung") !== topicName && detectWordKind(v) === targetKind
      );
      const otherOutsiders = vocab.filter((v) => (v.pos?.trim() || "Chung") !== topicName);
      const oddPool = sameKindOutsiders.length > 0 ? sameKindOutsiders : otherOutsiders;
      const oddOne = seededShuffle(oddPool, rng)[0] ?? siblingVocab[i % Math.max(1, siblingVocab.length)];

      if (oddOne) {
        const { options, correctIndex } = buildShuffledOptions(
          cleanSurface(oddOne.kanji),
          threeSame.map((v) => cleanSurface(v.kanji)),
          rng
        );
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "Bẫy tìm từ lạc nhóm",
          isTricky: true,
          trapNote: "Không hiện nghĩa gợi ý & chọn từ lạc nhóm cùng loại từ để tăng độ khó!",
          prompt: "Trong 4 từ sau, từ nào KHÔNG thuộc cùng nhóm chủ đề với 3 từ còn lại?",
          options,
          correctIndex,
          explanation: `「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) thuộc nhóm「${oddOne.pos}」, còn 3 từ kia (${threeSame
            .map((t) => `${t.kanji}: ${t.meaning}`)
            .join(", ")}) đều thuộc nhóm「${topicName}」.`,
        });
      }
    } else {
      // Fallback by grammatical kind
      const [kindKey, members] = validKinds[i % Math.max(1, validKinds.length)] ?? ["noun", vocab];
      const sh = seededShuffle(members, rng);
      const anchor = sh[0];
      const partner = sh[1] ?? sh[0];
      const outsiders = seededShuffle(
        allBookVocab.filter((v) => detectWordKind(v) !== kindKey),
        rng
      ).map((v) => (isTricky ? cleanSurface(v.kanji) : displayWord(v)));

      const { options, correctIndex } = buildShuffledOptions(
        isTricky ? cleanSurface(partner.kanji) : displayWord(partner),
        outsiders,
        rng
      );
      bank.push({
        id: `${cacheKey}-cat-${i + 1}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: isTricky ? "Bẫy phân loại từ" : "Từ cùng loại từ",
        isTricky,
        prompt: `Chọn từ CÙNG từ loại (${kindLabelVi(kindKey)}) với「${cleanSurface(anchor.kanji)}」:`,
        audioText: anchor.kana,
        options,
        correctIndex,
        explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều là ${kindLabelVi(kindKey)}.`,
      });
    }
  }

  BANK_CACHE.set(cacheKey, bank);
  return bank;
}

/**
 * Rút gói câu hỏi cân bằng theo dạng bài VÀ độ khó:
 * - "balanced": đúng tỷ lệ 50% câu Chuẩn + 50% câu Bẫy JLPT
 * - "tricky": 100% câu Bẫy JLPT
 * - "standard": 100% câu Chuẩn JLPT
 */
export function drawBalancedVocabPack(
  bank: VocabQuizQuestion[],
  packSize: number,
  filterType: VocabQuestionType | "all" = "all",
  difficulty: QuizDifficultyFilter = "balanced"
): VocabQuizQuestion[] {
  if (!bank.length) return [];

  const typeFiltered = filterType === "all" ? bank : bank.filter((q) => q.type === filterType);

  let pool: VocabQuizQuestion[];
  if (difficulty === "tricky") {
    pool = typeFiltered.filter((q) => q.isTricky);
  } else if (difficulty === "standard") {
    pool = typeFiltered.filter((q) => !q.isTricky);
  } else {
    pool = typeFiltered;
  }

  const targetSize = Math.min(Math.max(1, packSize), pool.length);

  if (difficulty !== "balanced") {
    return drawBalancedByCategory(pool, targetSize, filterType);
  }

  // Exact 50/50 split between Tricky and Standard!
  const trickyCount = Math.ceil(targetSize / 2);
  const standardCount = targetSize - trickyCount;

  const trickyPart = drawBalancedByCategory(
    pool.filter((q) => q.isTricky),
    trickyCount,
    filterType
  );
  const standardPart = drawBalancedByCategory(
    pool.filter((q) => !q.isTricky),
    standardCount,
    filterType
  );

  return randomShuffle([...trickyPart, ...standardPart]);
}

function drawBalancedByCategory(
  pool: VocabQuizQuestion[],
  targetSize: number,
  filterType: VocabQuestionType | "all"
): VocabQuizQuestion[] {
  if (filterType !== "all") {
    return randomShuffle(pool).slice(0, targetSize);
  }

  const buckets = new Map<VocabQuestionType, VocabQuizQuestion[]>();
  for (const t of ALL_VOCAB_QUESTION_TYPES) {
    buckets.set(
      t,
      randomShuffle(pool.filter((q) => q.type === t))
    );
  }

  const drawn: VocabQuizQuestion[] = [];
  const activeTypes = randomShuffle([...ALL_VOCAB_QUESTION_TYPES]);
  let cursor = 0;

  while (drawn.length < targetSize) {
    let pickedAny = false;
    for (let step = 0; step < activeTypes.length && drawn.length < targetSize; step += 1) {
      const t = activeTypes[(cursor + step) % activeTypes.length];
      const bucket = buckets.get(t);
      if (bucket && bucket.length > 0) {
        drawn.push(bucket.pop()!);
        pickedAny = true;
      }
    }
    cursor += 1;
    if (!pickedAny) break;
  }

  return randomShuffle(drawn);
}
