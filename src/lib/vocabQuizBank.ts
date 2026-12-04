import { LessonData, VocabItem } from "@/types/dekiru";

export type VocabQuestionType =
  | "sentence_meaning"
  | "same_category"
  | "passage_cloze"
  | "vocab_match";

export interface VocabQuizQuestion {
  id: string;
  type: VocabQuestionType;
  typeLabel: string;
  badge: string;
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
  sentence_meaning: {
    label: "Nghĩa của câu",
    shortLabel: "Nghĩa câu",
    color: "bg-sky-100 text-sky-800 border-sky-200",
  },
  same_category: {
    label: "Từ cùng loại",
    shortLabel: "Cùng loại",
    color: "bg-violet-100 text-violet-800 border-violet-200",
  },
  passage_cloze: {
    label: "Điền đoạn văn",
    shortLabel: "Đoạn văn",
    color: "bg-amber-100 text-amber-800 border-amber-200",
  },
  vocab_match: {
    label: "Từ vựng & Cách đọc",
    shortLabel: "Từ & Đọc",
    color: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};

export const ALL_VOCAB_QUESTION_TYPES: VocabQuestionType[] = [
  "sentence_meaning",
  "same_category",
  "passage_cloze",
  "vocab_match",
];

// Deterministic PRNG for building a consistent 50-question bank per lesson
function createSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function cryptoRandomShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanSurface(raw: string): string {
  return raw
    .replace(/［[^］]*］/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/（な）/g, "")
    .replace(/\(な\)/g, "")
    .replace(/・する/g, "する")
    .replace(/・します/g, "します")
    .replace(/[（）()]/g, "")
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

function buildOptions(
  correct: string,
  distractorPool: string[],
  rng: () => number
): { options: string[]; correctIndex: number } {
  const uniqueDistractors: string[] = [];
  const seen = new Set<string>([correct.trim()]);
  for (const d of seededShuffle(distractorPool, rng)) {
    const trimmed = d.trim();
    if (trimmed && !seen.has(trimmed)) {
      uniqueDistractors.push(trimmed);
      seen.add(trimmed);
      if (uniqueDistractors.length === 3) break;
    }
  }
  // Safety fallback if pool is tiny
  while (uniqueDistractors.length < 3) {
    uniqueDistractors.push(`Đáp án khác ${uniqueDistractors.length + 1}`);
  }
  const combined = seededShuffle([correct, ...uniqueDistractors], rng);
  return {
    options: combined,
    correctIndex: combined.indexOf(correct),
  };
}

// Cache the pre-built 50-question bank per lesson so repeated visits are instant
const BANK_CACHE = new Map<string, VocabQuizQuestion[]>();

/**
 * Builds a complete, balanced 50-question pre-built vocabulary quiz bank for any lesson:
 * - 14 Sentence Meaning questions (Nghĩa của câu)
 * - 12 Same-Category / Odd-One-Out questions (Từ cùng loại)
 * - 12 Contextual Passage Cloze questions (Điền vào đoạn văn)
 * - 12 Vocabulary & Reading Match questions (Từ vựng & Cách đọc)
 */
export function getVocabQuestionBank(lesson: LessonData): VocabQuizQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}`;
  const cached = BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const vocab = lesson.vocab;
  if (!vocab.length) return [];

  const seed =
    lesson.lessonNumber * 7919 +
    (lesson.bookSlug === "so-cap" ? 101 : lesson.bookSlug === "so-trung-cap" ? 211 : 307);
  const rng = createSeededRng(seed);

  const bank: VocabQuizQuestion[] = [];

  // =========================================================================
  // 1. SENTENCE MEANING (14 questions) — Nghĩa của câu
  // =========================================================================
  const sentenceItems: Array<{ jp: string; vi: string; hintWord?: string; audio: string }> = [];

  // Real sentences from grammar examples
  for (const g of lesson.grammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi) {
        sentenceItems.push({
          jp: ex.jp,
          vi: ex.vi,
          hintWord: g.pattern,
          audio: ex.jp,
        });
      }
    }
  }

  // Real sentences from vocab examples
  for (const v of vocab) {
    if (v.exampleJp && v.exampleVi) {
      sentenceItems.push({
        jp: v.exampleJp,
        vi: v.exampleVi,
        hintWord: `${v.kanji} (${v.meaning})`,
        audio: v.exampleJp,
      });
    }
  }

  // Natural contextual Japanese sentences using lesson vocabulary to reach 14 distinct items
  const shuffledVocabForSentences = seededShuffle(vocab, rng);
  for (const v of shuffledVocabForSentences) {
    if (sentenceItems.length >= 16) break;
    const surf = cleanSurface(v.kanji);
    const kind = detectWordKind(v);
    if (kind === "verb") {
      const polite = surf.endsWith("ます") ? surf : surf;
      sentenceItems.push({
        jp: `この場面では「${polite}」と言います。`,
        vi: `Trong tình huống này, người ta nói "${v.meaning}".`,
        hintWord: `${v.kanji} (${v.kana}): ${v.meaning}`,
        audio: `この場面では、${v.kana}と言います。`,
      });
    } else if (kind === "adj") {
      sentenceItems.push({
        jp: `これは日本語で「${surf}」という意味です。`,
        vi: `Cái này trong tiếng Nhật có nghĩa là "${v.meaning}".`,
        hintWord: `${v.kanji} (${v.kana}): ${v.meaning}`,
        audio: `これは日本語で、${v.kana}という意味です。`,
      });
    } else {
      sentenceItems.push({
        jp: `「${lesson.titleJp}」の会話で「${surf}」を使います。`,
        vi: `Trong hội thoại chủ đề "${lesson.titleVi}", ta dùng từ "${v.meaning}".`,
        hintWord: `${v.kanji} (${v.kana}): ${v.meaning}`,
        audio: `${lesson.titleJp}の会話で、${v.kana}を使います。`,
      });
    }
  }

  const allViMeanings = [
    ...sentenceItems.map((s) => s.vi),
    ...vocab.map((v) => `Trong bài học này, từ đó mang nghĩa là "${v.meaning}".`),
  ];

  const chosenSentences = seededShuffle(sentenceItems, rng).slice(0, 14);
  chosenSentences.forEach((s, idx) => {
    const distractors = allViMeanings.filter((m) => m !== s.vi);
    const { options, correctIndex } = buildOptions(s.vi, distractors, rng);
    bank.push({
      id: `${cacheKey}-sm-${idx + 1}`,
      type: "sentence_meaning",
      typeLabel: VOCAB_QUESTION_TYPE_META.sentence_meaning.label,
      badge: "Nghĩa của câu",
      prompt: "Câu tiếng Nhật sau có nghĩa là gì?",
      passageJp: s.jp,
      audioText: s.audio,
      options,
      correctIndex,
      explanation: `「${s.jp}」 = "${s.vi}"${s.hintWord ? ` • Trọng tâm: ${s.hintWord}` : ""}`,
    });
  });

  // =========================================================================
  // 2. SAME CATEGORY / WORD CLASS (12 questions) — Từ cùng loại / Cùng nhóm
  // =========================================================================
  const topicGroups = new Map<string, VocabItem[]>();
  for (const v of vocab) {
    const key = v.pos?.trim() || "Chung";
    const arr = topicGroups.get(key) ?? [];
    arr.push(v);
    topicGroups.set(key, arr);
  }
  const validTopics = Array.from(topicGroups.entries()).filter(([, items]) => items.length >= 2);

  const kindGroups = new Map<"verb" | "adj" | "noun", VocabItem[]>();
  for (const v of vocab) {
    const k = detectWordKind(v);
    const arr = kindGroups.get(k) ?? [];
    arr.push(v);
    kindGroups.set(k, arr);
  }

  let sameCatCount = 0;

  // Sub-format A (6 questions): "Chọn từ CÙNG nhóm chủ đề với X"
  if (validTopics.length >= 2) {
    const topicPairs = seededShuffle(validTopics, rng);
    for (let i = 0; i < 6; i += 1) {
      const [topicName, members] = topicPairs[i % topicPairs.length];
      const shuffledMembers = seededShuffle(members, rng);
      const anchor = shuffledMembers[0];
      const partner = shuffledMembers[1];
      if (!anchor || !partner) continue;

      const outsiders = vocab
        .filter((v) => (v.pos?.trim() || "Chung") !== topicName)
        .map((v) => displayWord(v));

      if (outsiders.length < 3) continue;

      const { options, correctIndex } = buildOptions(displayWord(partner), outsiders, rng);
      sameCatCount += 1;
      bank.push({
        id: `${cacheKey}-sc-${sameCatCount}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: "Từ cùng nhóm",
        prompt: `Chọn từ CÙNG nhóm chủ đề「${topicName}」với từ「${displayWord(anchor)}」(${anchor.meaning}):`,
        audioText: anchor.kana,
        options,
        correctIndex,
        explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều thuộc nhóm「${topicName}」.`,
      });
    }

    // Sub-format B (6 questions): "Chọn từ KHÁC NHÓM (không cùng loại) trong 4 từ sau"
    const richTopics = validTopics.filter(([, items]) => items.length >= 3);
    if (richTopics.length >= 1) {
      for (let i = 0; i < 6 && sameCatCount < 12; i += 1) {
        const [topicName, members] = richTopics[i % richTopics.length];
        const threeSame = seededShuffle(members, rng).slice(0, 3);
        const outsiderCandidates = seededShuffle(
          vocab.filter((v) => (v.pos?.trim() || "Chung") !== topicName),
          rng
        );
        const oddOne = outsiderCandidates[0];
        if (!oddOne || threeSame.length < 3) continue;

        const { options, correctIndex } = buildOptions(
          displayWord(oddOne),
          threeSame.map((v) => displayWord(v)),
          rng
        );
        sameCatCount += 1;
        bank.push({
          id: `${cacheKey}-sc-${sameCatCount}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "Tìm từ khác loại",
          prompt: "Trong 4 từ sau, từ nào KHÔNG cùng nhóm chủ đề với 3 từ còn lại?",
          options,
          correctIndex,
          explanation: `「${oddOne.kanji}」(${oddOne.meaning}) thuộc nhóm「${oddOne.pos}」, còn 3 từ kia đều thuộc nhóm「${topicName}」.`,
        });
      }
    }
  }

  // Fallback / top-up by grammatical word class (Động từ / Tính từ / Danh từ) if < 12
  const validKinds = Array.from(kindGroups.entries()).filter(([, items]) => items.length >= 2);
  let kindGuard = 0;
  while (sameCatCount < 12 && validKinds.length >= 2 && kindGuard < 24) {
    kindGuard += 1;
    const [kindKey, members] = validKinds[kindGuard % validKinds.length];
    const shuffledMembers = seededShuffle(members, rng);
    const anchor = shuffledMembers[0];
    const partner = shuffledMembers[1];
    const outsiders = vocab
      .filter((v) => detectWordKind(v) !== kindKey)
      .map((v) => displayWord(v));

    if (!anchor || !partner || outsiders.length < 3) continue;

    const { options, correctIndex } = buildOptions(displayWord(partner), outsiders, rng);
    sameCatCount += 1;
    bank.push({
      id: `${cacheKey}-sc-${sameCatCount}`,
      type: "same_category",
      typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
      badge: "Từ cùng loại từ",
      prompt: `Chọn từ CÙNG loại (${kindLabelVi(kindKey)}) với「${displayWord(anchor)}」(${anchor.meaning}):`,
      audioText: anchor.kana,
      options,
      correctIndex,
      explanation: `Cả 「${anchor.kanji}」 và 「${partner.kanji}」(${partner.meaning}) đều là ${kindLabelVi(kindKey)}.`,
    });
  }

  // =========================================================================
  // 3. PASSAGE CLOZE (12 questions) — Điền từ vào đoạn văn / hội thoại
  // =========================================================================
  const clozePool: Array<{
    passageJp: string;
    passageHint: string;
    answer: VocabItem;
    audioText: string;
  }> = [];

  // First harvest real example sentences containing a lesson vocab word
  for (const v of vocab) {
    const surf = cleanSurface(v.kanji);
    if (!surf || surf.length < 1) continue;

    if (v.exampleJp && v.exampleJp.includes(surf)) {
      const blanked = v.exampleJp.replace(surf, "（　　　）");
      clozePool.push({
        passageJp: `【${lesson.titleJp}】\n${blanked}`,
        passageHint: `Ngữ cảnh đoạn văn: "${v.exampleVi}" (từ cần điền: ${v.meaning})`,
        answer: v,
        audioText: v.exampleJp,
      });
    } else {
      // Check grammar examples for natural containment
      for (const g of lesson.grammar) {
        const matchedEx = g.examples.find((ex) => surf.length >= 2 && ex.jp.includes(surf));
        if (matchedEx) {
          const blanked = matchedEx.jp.replace(surf, "（　　　）");
          clozePool.push({
            passageJp: `【${lesson.titleJp}】\n${blanked}`,
            passageHint: `Ý nghĩa câu: "${matchedEx.vi}"`,
            answer: v,
            audioText: matchedEx.jp,
          });
          break;
        }
      }
    }
  }

  // Supplement with natural Japanese mini-passages tailored to lesson topic & word class
  const clozeVocabCandidates = seededShuffle(vocab, rng);
  const usedAnswerIds = new Set(clozePool.map((c) => c.answer.id));

  for (const v of clozeVocabCandidates) {
    if (clozePool.length >= 16) break;
    if (usedAnswerIds.has(v.id)) continue;
    usedAnswerIds.add(v.id);

    const kind = detectWordKind(v);
    const topicText = v.pos || lesson.titleVi;
    let passageJp = "";
    let fullAudio = "";

    if (kind === "verb") {
      passageJp =
        `先生：「今日のテーマは『${lesson.titleJp}』です。この場面では、どう言いますか。」\n` +
        `学生：「日本語で（　　　）と言います。」`;
      fullAudio = `今日のテーマは${lesson.titleJp}です。日本語で${v.kana}と言います。`;
    } else if (kind === "adj") {
      passageJp =
        `A：「『${lesson.titleJp}』の会話で、状態や感想を伝える表現は何ですか。」\n` +
        `B：「そのときは（　　　）という言葉を使います。」`;
      fullAudio = `そのときは${v.kana}という言葉を使います。`;
    } else {
      passageJp =
        `【メモ：${lesson.titleJp}】\n` +
        `「${topicText}」の場面では、（　　　）という言葉がよく使われます。しっかり覚えましょう。`;
      fullAudio = `この場面では、${v.kana}という言葉がよく使われます。`;
    }

    clozePool.push({
      passageJp,
      passageHint: `Điền từ tiếng Nhật có nghĩa là "${v.meaning}" vào chỗ trống.`,
      answer: v,
      audioText: fullAudio,
    });
  }

  const chosenCloze = seededShuffle(clozePool, rng).slice(0, 12);
  chosenCloze.forEach((item, idx) => {
    const ansText = displayWord(item.answer);
    const sameKindDistractors = vocab
      .filter(
        (other) =>
          other.id !== item.answer.id &&
          detectWordKind(other) === detectWordKind(item.answer)
      )
      .map((other) => displayWord(other));
    const fallbackDistractors = vocab
      .filter((other) => other.id !== item.answer.id)
      .map((other) => displayWord(other));

    const pool = sameKindDistractors.length >= 3 ? sameKindDistractors : fallbackDistractors;
    const { options, correctIndex } = buildOptions(ansText, pool, rng);

    bank.push({
      id: `${cacheKey}-pc-${idx + 1}`,
      type: "passage_cloze",
      typeLabel: VOCAB_QUESTION_TYPE_META.passage_cloze.label,
      badge: "Điền đoạn văn",
      prompt: "Đọc đoạn văn ngắn sau và chọn từ thích hợp nhất điền vào chỗ trống（　　　）:",
      passageJp: item.passageJp,
      passageHint: item.passageHint,
      audioText: item.audioText,
      options,
      correctIndex,
      explanation: `Từ đúng điền vào chỗ trống là 「${item.answer.kanji}」(${item.answer.kana}) — nghĩa là "${item.answer.meaning}".`,
    });
  });

  // =========================================================================
  // 4. VOCABULARY & READING MATCH (12 questions) — Nhật→Việt, Việt→Nhật, Đọc Kanji
  // =========================================================================
  const vocabForMatch = seededShuffle(vocab, rng);
  const kanjiWords = vocabForMatch.filter(
    (v) => v.kanji !== v.kana && /[\u4e00-\u9faf]/.test(v.kanji)
  );

  let matchIdx = 0;

  // 4a. Kanji -> Hiragana reading (up to 4 questions)
  for (const v of kanjiWords.slice(0, 4)) {
    const distractors = vocab
      .filter((o) => o.id !== v.id && o.kana !== v.kana)
      .map((o) => o.kana);
    const { options, correctIndex } = buildOptions(v.kana, distractors, rng);
    matchIdx += 1;
    bank.push({
      id: `${cacheKey}-vm-${matchIdx}`,
      type: "vocab_match",
      typeLabel: VOCAB_QUESTION_TYPE_META.vocab_match.label,
      badge: "Cách đọc Kana",
      prompt: `Cách đọc Hiragana đúng của từ「${v.kanji}」là gì?`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」đọc là「${v.kana}」— nghĩa là "${v.meaning}".`,
    });
  }

  // 4b. Japanese -> Vietnamese meaning (4 questions)
  for (const v of vocabForMatch.slice(0, 4)) {
    const distractors = vocab
      .filter((o) => o.id !== v.id && o.meaning !== v.meaning)
      .map((o) => o.meaning);
    const { options, correctIndex } = buildOptions(v.meaning, distractors, rng);
    matchIdx += 1;
    bank.push({
      id: `${cacheKey}-vm-${matchIdx}`,
      type: "vocab_match",
      typeLabel: VOCAB_QUESTION_TYPE_META.vocab_match.label,
      badge: "Nhật → Việt",
      prompt: `Từ「${displayWord(v)}」có nghĩa tiếng Việt là gì?`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」(${v.kana}) = ${v.meaning} (${v.pos}).`,
    });
  }

  // 4c. Vietnamese -> Japanese word (fill remaining up to 50 total in bank!)
  let viCursor = 4;
  while (bank.length < 50 && viCursor < vocabForMatch.length * 2) {
    const v = vocabForMatch[viCursor % vocabForMatch.length];
    viCursor += 1;
    const distractors = vocab
      .filter((o) => o.id !== v.id)
      .map((o) => displayWord(o));
    const { options, correctIndex } = buildOptions(displayWord(v), distractors, rng);
    matchIdx += 1;
    bank.push({
      id: `${cacheKey}-vm-${matchIdx}`,
      type: "vocab_match",
      typeLabel: VOCAB_QUESTION_TYPE_META.vocab_match.label,
      badge: "Việt → Nhật",
      prompt: `Từ tiếng Nhật nào có nghĩa là「${v.meaning}」?`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `"${v.meaning}" trong tiếng Nhật là「${v.kanji}」(${v.kana}).`,
    });
  }

  const finalBank = bank.slice(0, 50);
  BANK_CACHE.set(cacheKey, finalBank);
  return finalBank;
}

/**
 * Draws a randomized exam pack of `packSize` (10..30) questions from the 50-question bank,
 * guaranteeing balanced proportional coverage across ALL 4 question types AND reshuffling
 * every question's 4 answer positions freshly each time!
 */
export function drawBalancedVocabPack(
  bank: VocabQuizQuestion[],
  packSize: number,
  filterType: VocabQuestionType | "all" = "all"
): VocabQuizQuestion[] {
  const reshuffleOptions = (q: VocabQuizQuestion): VocabQuizQuestion => {
    const correctText = q.options[q.correctIndex];
    const shuffled = cryptoRandomShuffle(q.options);
    return {
      ...q,
      options: shuffled,
      correctIndex: shuffled.indexOf(correctText),
    };
  };

  if (filterType !== "all") {
    const subset = cryptoRandomShuffle(bank.filter((q) => q.type === filterType));
    return subset.slice(0, Math.min(packSize, subset.length)).map(reshuffleOptions);
  }

  const byType: Record<VocabQuestionType, VocabQuizQuestion[]> = {
    sentence_meaning: cryptoRandomShuffle(bank.filter((q) => q.type === "sentence_meaning")),
    same_category: cryptoRandomShuffle(bank.filter((q) => q.type === "same_category")),
    passage_cloze: cryptoRandomShuffle(bank.filter((q) => q.type === "passage_cloze")),
    vocab_match: cryptoRandomShuffle(bank.filter((q) => q.type === "vocab_match")),
  };

  const targetTotal = Math.min(packSize, bank.length);
  const activeTypes = ALL_VOCAB_QUESTION_TYPES.filter((t) => byType[t].length > 0);
  if (!activeTypes.length) return [];

  const picked: VocabQuizQuestion[] = [];
  const baseQuota = Math.floor(targetTotal / activeTypes.length);
  let remainder = targetTotal - baseQuota * activeTypes.length;

  // Give each category its balanced quota first
  const randomizedTypeOrder = cryptoRandomShuffle(activeTypes);
  const pointers: Record<VocabQuestionType, number> = {
    sentence_meaning: 0,
    same_category: 0,
    passage_cloze: 0,
    vocab_match: 0,
  };

  for (const t of randomizedTypeOrder) {
    const take = Math.min(byType[t].length, baseQuota + (remainder > 0 ? 1 : 0));
    if (remainder > 0) remainder -= 1;
    picked.push(...byType[t].slice(0, take));
    pointers[t] = take;
  }

  // If any type had fewer questions than quota, top up evenly from remaining pools
  if (picked.length < targetTotal) {
    const leftovers: VocabQuizQuestion[] = [];
    for (const t of activeTypes) {
      leftovers.push(...byType[t].slice(pointers[t]));
    }
    picked.push(...cryptoRandomShuffle(leftovers).slice(0, targetTotal - picked.length));
  }

  return cryptoRandomShuffle(picked).map(reshuffleOptions);
}
