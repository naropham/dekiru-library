import type { LessonData } from "@/types/dekiru";
import { getLessonDokkaiList } from "@/data/dokkai";
import { getLessonListeningPack } from "@/data/listening";
import { createSeededRng, randomShuffle, seededShuffle } from "@/lib/jlptTrapEngine";

export type SpeakingItemKind = "read_sentence" | "read_passage" | "vi_to_jp";
export type SpeakingDrawMode = "balanced" | "read_only" | "translate_only";

export interface SpeakingBankItem {
  id: string;
  kind: SpeakingItemKind;
  kindLabel: string;
  /** Câu/đoạn tiếng Nhật chuẩn mẫu */
  expectedJp: string;
  /** Cách đọc Hiragana (hỗ trợ hiển thị sau khi chấm hoặc bật Furigana ở bài Đọc to) */
  expectedKana?: string;
  /** Nghĩa tiếng Việt (hiển thị làm ĐỀ BÀI ở dạng Dịch nói Việt → Nhật) */
  vietnamese: string;
  /** Nhãn cấu trúc ngữ pháp của bài học liên quan */
  targetGrammar?: string;
  /** Các từ vựng / Kanji / mẫu ngữ pháp trọng tâm của bài cần nói trúng */
  focusKeywords: string[];
  /** Các cách diễn đạt tiếng Nhật khác cũng được tính đúng (cho Dịch nói Việt → Nhật) */
  acceptedVariants: string[];
  /** Lời mở đầu của AI Sensei trước khi học viên nói */
  aiSenseiPromptJp: string;
  aiSenseiPromptVi: string;
  /** Câu phản hồi hội thoại tự nhiên của AI Sensei sau khi học viên nói đạt yêu cầu */
  aiReplyJp: string;
  aiReplyVi: string;
}

export const SPEAKING_KIND_META: Record<
  SpeakingItemKind,
  { label: string; shortLabel: string; badgeClass: string; instructionVi: string }
> = {
  read_sentence: {
    label: "Đọc to câu chuẩn ngữ pháp",
    shortLabel: "Đọc câu",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
    instructionVi: "Đọc to, rõ ràng câu tiếng Nhật dưới đây để AI chấm phát âm và ngữ điệu:",
  },
  read_passage: {
    label: "Đọc to đoạn văn ngắn",
    shortLabel: "Đọc đoạn văn",
    badgeClass: "bg-violet-100 text-violet-900 border-violet-200",
    instructionVi: "Đọc trôi chảy đoạn văn ngắn sử dụng từ vựng, Kanji & ngữ pháp của bài:",
  },
  vi_to_jp: {
    label: "Dịch nói Việt → Nhật",
    shortLabel: "Dịch nói",
    badgeClass: "bg-rose-100 text-rose-900 border-rose-200",
    instructionVi: "Nhìn câu tiếng Việt dưới đây và NÓI TO bằng tiếng Nhật cho AI chấm điểm:",
  },
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cleanJpText(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/^[A-Za-zＡ-Ｚ][:：]\s*/, "")
    .trim();
}

function cleanViText(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/^[A-Za-z][:：]\s*/, "")
    .trim();
}

/** Nếu câu ví dụ là cặp hỏi-đáp có dấu "—" thì tách lấy câu đầy đủ và tự nhiên nhất */
function pickSingleCleanSentence(jp: string, kana: string, vi: string): {
  jp: string;
  kana: string;
  vi: string;
} {
  if (jp.includes("—") || jp.includes("―")) {
    const jpParts = jp.split(/[—―]/).map((s) => s.trim()).filter(Boolean);
    const kanaParts = kana.split(/[—―]/).map((s) => s.trim()).filter(Boolean);
    const viParts = vi.split(/[—―]/).map((s) => s.trim()).filter(Boolean);
    // Ưu tiên lấy vế dài hơn và rõ nghĩa hơn (nhưng không quá 45 ký tự)
    let bestIdx = 0;
    jpParts.forEach((p, idx) => {
      if (p.length > jpParts[bestIdx].length && p.length <= 50) {
        bestIdx = idx;
      }
    });
    return {
      jp: cleanJpText(jpParts[bestIdx] ?? jp),
      kana: cleanJpText(kanaParts[bestIdx] ?? kana),
      vi: cleanViText(viParts[bestIdx] ?? vi),
    };
  }
  return {
    jp: cleanJpText(jp),
    kana: cleanJpText(kana),
    vi: cleanViText(vi),
  };
}

/** Sinh các biến thể tiếng Nhật hợp lệ phổ biến để chấm Dịch nói công bằng */
function generateAcceptedVariants(jp: string, kana?: string): string[] {
  const variants = new Set<string>([jp]);
  if (kana) variants.add(kana);

  // Cho phép lược bỏ chủ ngữ "私は / わたしは" trong giao tiếp tự nhiên
  const droppedSubject = jp.replace(/^(私は|わたしは|ぼくは|僕は)/, "").trim();
  if (droppedSubject.length >= 4 && droppedSubject !== jp) {
    variants.add(droppedSubject);
  }
  // Cho phép đổi qua lại じゃありません ↔ ではありません
  if (jp.includes("じゃありません")) {
    variants.add(jp.replace(/じゃありません/g, "ではありません"));
  }
  if (jp.includes("ではありません")) {
    variants.add(jp.replace(/ではありません/g, "じゃありません"));
  }
  // Cho phép đổi qua lại とても ↔ すごく
  if (jp.includes("とても")) {
    variants.add(jp.replace(/とても/g, "すごく"));
  }
  // Cho phép đổi qua lại いいえ ↔ いえ / ううん
  if (jp.startsWith("いいえ、")) {
    variants.add(jp.replace(/^いいえ、/, "いえ、"));
  }
  // Cho phép đổi qua lại あります ↔ ございます / ください ↔ お願いします
  if (jp.endsWith("ください。")) {
    variants.add(jp.replace(/ください。$/, "お願いします。"));
  }

  return Array.from(variants);
}

/** Trích các từ khóa Kanji/từ vựng của CHÍNH bài học có mặt trong câu */
function extractFocusKeywords(jp: string, lessonWords: string[]): string[] {
  const matched: string[] = [];
  const seen = new Set<string>();
  for (const w of lessonWords) {
    if (w.length >= 2 && jp.includes(w) && !seen.has(w)) {
      seen.add(w);
      matched.push(w);
      if (matched.length >= 5) break;
    }
  }
  return matched;
}

const SENSEI_REPLIES_READ: Array<{ jp: string; vi: string }> = [
  { jp: "素晴らしい発音ですね！とても聞き取りやすかったですよ。", vi: "Phát âm tuyệt vời lắm! Nghe rất rõ ràng và tự nhiên." },
  { jp: "いいリズムで読めましたね！この調子で次も頑張りましょう。", vi: "Bạn đọc rất đúng nhịp! Cứ giữ phong độ này cho câu tiếp theo nhé." },
  { jp: "とても自然なイントネーションですね。よくできました！", vi: "Ngữ điệu rất tự nhiên đấy. Làm tốt lắm!" },
  { jp: "文の意味がしっかり伝わる読み方でしたよ。完璧です！", vi: "Cách đọc truyền tải rất rõ ý nghĩa của câu. Tuyệt lắm!" },
];

const SENSEI_REPLIES_TRANSLATE: Array<{ jp: string; vi: string }> = [
  { jp: "なるほど、よく分かりました！とても自然な日本語ですね。", vi: "Ra vậy, mình hiểu ngay! Tiếng Nhật rất tự nhiên đấy." },
  { jp: "すごいですね！習った文法をすぐに会話で使えましたね。", vi: "Giỏi quá! Bạn đã vận dụng ngay được ngữ pháp vừa học vào giao tiếp." },
  { jp: "バッチリ通じましたよ！日本でもそのまま使えますね。", vi: "Truyền đạt chuẩn xác luôn! Sang Nhật nói y như vậy là người bản xứ hiểu ngay." },
  { jp: "いい表現ですね！スムーズに日本語が出てきましたね。", vi: "Cách diễn đạt hay lắm! Bạn phản xạ tiếng Nhật rất trôi chảy." },
];

interface RawCandidate {
  jp: string;
  kana: string;
  vi: string;
  targetGrammar?: string;
  isPassage: boolean;
  priority: number;
}

const SPEAKING_BANK_CACHE = new Map<string, SpeakingBankItem[]>();

/**
 * Xây dựng ngân hàng ĐÚNG 20 CÂU Luyện Nói AI cho mỗi bài học:
 * - 7 câu Đọc to chuẩn ngữ pháp + từ vựng + Kanji của bài (`read_sentence`)
 * - 3 đoạn văn ngắn 2–3 câu chuẩn bài học (`read_passage`)
 * - 10 câu Dịch nói Việt → Nhật (`vi_to_jp`)
 * 100% khóa chặt trong nội dung của CHÍNH bài học đang mở.
 */
export function getLessonSpeakingBank20(lesson: LessonData): SpeakingBankItem[] {
  const cacheKey = `${lesson.bookSlug}-L${lesson.lessonNumber}-speaking20-v1`;
  const cached = SPEAKING_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const rng = createSeededRng(hashSeed(cacheKey));

  const lessonWords = Array.from(
    new Set([
      ...lesson.vocab.map((v) => (v.kanji || v.kana).replace(/[（(][^）)]*[）)]/g, "").trim()),
      ...lesson.kanji.flatMap((k) => k.compounds.map((c) => c.word.trim())),
    ])
  ).filter((w) => w.length >= 2);

  // Sắp xếp từ dài trước để ưu tiên ghép từ ghép Kanji chuẩn
  lessonWords.sort((a, b) => b.length - a.length);

  const dokkaiList = getLessonDokkaiList(lesson.bookSlug, lesson.lessonNumber);
  const listeningPack = getLessonListeningPack(lesson.bookSlug, lesson.lessonNumber);

  const usedJp = new Set<string>();
  const passagePool: RawCandidate[] = [];
  const sentencePool: RawCandidate[] = [];

  // 1. Gom đoạn văn ngắn (2–3 câu) từ 2 bài đọc hiểu JLPT của CHÍNH bài học
  for (const passage of dokkaiList) {
    passage.paragraphs.forEach((para, idx) => {
      const jp = cleanJpText(para);
      const vi = cleanViText(passage.translationVi[idx] ?? "");
      if (jp.length >= 28 && jp.length <= 145 && vi.length >= 12) {
        passagePool.push({
          jp,
          kana: "",
          vi,
          targetGrammar: passage.titleVi,
          isPassage: true,
          priority: 10,
        });
      }
      // Đồng thời tách câu đơn chất lượng cao làm kho dự phòng câu đọc/dịch
      const rawJpSents = jp.split(/(?<=。)/).map((s) => s.trim()).filter(Boolean);
      const viSents = vi.split(/(?<=[.!?])/).map((s) => s.trim()).filter(Boolean);
      if (rawJpSents.length === viSents.length && rawJpSents.length > 1) {
        rawJpSents.forEach((sJp, sIdx) => {
          if (sJp.length >= 10 && sJp.length <= 46) {
            sentencePool.push({
              jp: sJp,
              kana: "",
              vi: viSents[sIdx],
              targetGrammar: `Bài ${lesson.lessonNumber} • ${lesson.titleVi}`,
              isPassage: false,
              priority: 4,
            });
          }
        });
      }
    });
  }

  // 2. Gom câu ví dụ ngữ pháp chuẩn của bài (ưu tiên cao nhất cho cả Đọc câu & Dịch nói!)
  for (const g of lesson.grammar) {
    for (const ex of g.examples) {
      const cleaned = pickSingleCleanSentence(ex.jp, ex.kana, ex.vi);
      if (cleaned.jp.length >= 6 && cleaned.vi.length >= 4) {
        sentencePool.push({
          jp: cleaned.jp,
          kana: cleaned.kana,
          vi: cleaned.vi,
          targetGrammar: g.pattern,
          isPassage: false,
          priority: 10,
        });
      }
    }
  }

  // 3. Gom câu hội thoại thực tế từ 2 bài Kaiwa của CHÍNH bài học
  if (listeningPack) {
    for (const k of listeningPack.kaiwa) {
      for (const line of k.lines) {
        const jp = cleanJpText(line.jp);
        const vi = cleanViText(line.vi);
        if (jp.length >= 10 && jp.length <= 54 && vi.length >= 6) {
          sentencePool.push({
            jp,
            kana: cleanJpText(line.kana),
            vi,
            targetGrammar: k.titleVi,
            isPassage: false,
            priority: 8,
          });
        }
      }
    }
  }

  // 4. Gom câu ví dụ từ bảng Từ vựng của bài (bảo đảm luôn thừa câu cho mọi bài kể cả Trung cấp)
  for (const v of lesson.vocab) {
    const jp = cleanJpText(v.exampleJp);
    const vi = cleanViText(v.exampleVi);
    if (jp.length >= 8 && jp.length <= 52 && vi.length >= 5) {
      sentencePool.push({
        jp,
        kana: cleanJpText(v.exampleKana),
        vi,
        targetGrammar: v.kanji ? `${v.kanji}（${v.kana}）` : v.kana,
        isPassage: false,
        priority: 6,
      });
    }
  }

  // 5. Fallback đoạn văn nếu bài chưa có Dokkai (ghép 2 câu Kaiwa/dialogue thành đoạn ngắn)
  if (passagePool.length < 3 && listeningPack) {
    for (const k of listeningPack.kaiwa) {
      if (k.lines.length >= 2) {
        const jp = `${k.lines[0].jp} ${k.lines[1].jp}`;
        const kana = `${k.lines[0].kana} ${k.lines[1].kana}`;
        const vi = `${k.lines[0].vi} ${k.lines[1].vi}`;
        passagePool.push({
          jp,
          kana,
          vi,
          targetGrammar: k.titleVi,
          isPassage: true,
          priority: 7,
        });
      }
    }
  }

  // Lọc trùng theo nội dung jp và ưu tiên đa dạng độ ưu tiên
  const dedupedPassages: RawCandidate[] = [];
  for (const p of seededShuffle(passagePool, rng)) {
    if (!usedJp.has(p.jp)) {
      usedJp.add(p.jp);
      dedupedPassages.push(p);
    }
  }

  // Xếp sentencePool theo nhóm priority (10 -> 8 -> 6 -> 4) với trộn ngẫu nhiên trong từng nhóm
  const groupedSentences: RawCandidate[] = [
    ...seededShuffle(sentencePool.filter((s) => s.priority >= 10), rng),
    ...seededShuffle(sentencePool.filter((s) => s.priority === 8), rng),
    ...seededShuffle(sentencePool.filter((s) => s.priority === 6), rng),
    ...seededShuffle(sentencePool.filter((s) => s.priority <= 4), rng),
  ];

  const dedupedSentences: RawCandidate[] = [];
  for (const s of groupedSentences) {
    if (!usedJp.has(s.jp)) {
      usedJp.add(s.jp);
      dedupedSentences.push(s);
    }
  }

  const bank: SpeakingBankItem[] = [];

  // A. Chọn 3 ĐOẠN VĂN NGẮN (`read_passage`)
  const chosenPassages = dedupedPassages.slice(0, 3);
  chosenPassages.forEach((p, idx) => {
    const reply = SENSEI_REPLIES_READ[idx % SENSEI_REPLIES_READ.length];
    bank.push({
      id: `${cacheKey}-psg-${idx + 1}`,
      kind: "read_passage",
      kindLabel: SPEAKING_KIND_META.read_passage.label,
      expectedJp: p.jp,
      expectedKana: p.kana || undefined,
      vietnamese: p.vi,
      targetGrammar: p.targetGrammar,
      focusKeywords: extractFocusKeywords(p.jp, lessonWords),
      acceptedVariants: generateAcceptedVariants(p.jp, p.kana || undefined),
      aiSenseiPromptJp: "この短い文章を自然なスピードで読んでみてください。",
      aiSenseiPromptVi: "Hãy đọc đoạn văn ngắn này với tốc độ tự nhiên nhé.",
      aiReplyJp: reply.jp,
      aiReplyVi: reply.vi,
    });
  });

  // B. Chọn 7 CÂU ĐỌC TO (`read_sentence`) — xen kẽ ngữ pháp + hội thoại
  const neededReadSentences = 10 - bank.length; // chuẩn 7 câu (hoặc bù nếu < 3 đoạn văn)
  const readSentenceCandidates = dedupedSentences.slice(0, neededReadSentences);
  readSentenceCandidates.forEach((s, idx) => {
    const reply = SENSEI_REPLIES_READ[(idx + 1) % SENSEI_REPLIES_READ.length];
    bank.push({
      id: `${cacheKey}-rd-${idx + 1}`,
      kind: "read_sentence",
      kindLabel: SPEAKING_KIND_META.read_sentence.label,
      expectedJp: s.jp,
      expectedKana: s.kana || undefined,
      vietnamese: s.vi,
      targetGrammar: s.targetGrammar,
      focusKeywords: extractFocusKeywords(s.jp, lessonWords),
      acceptedVariants: generateAcceptedVariants(s.jp, s.kana || undefined),
      aiSenseiPromptJp: "次の文を声に出して読んでみてください。",
      aiSenseiPromptVi: "Hãy đọc to câu tiếng Nhật sau đây cho Sensei nghe nhé.",
      aiReplyJp: reply.jp,
      aiReplyVi: reply.vi,
    });
  });

  // C. Chọn 10 CÂU DỊCH NÓI VIỆT → NHẬT (`vi_to_jp`) — KHÔNG trùng với 10 câu Đọc to ở trên!
  const remainingForTranslate = dedupedSentences.slice(neededReadSentences);
  // Ưu tiên câu có độ dài vừa phải (8–42 ký tự) để tự nhiên khi dịch nói
  const sortedForTranslate = [
    ...remainingForTranslate.filter((s) => s.jp.length >= 8 && s.jp.length <= 42),
    ...remainingForTranslate.filter((s) => s.jp.length < 8 || s.jp.length > 42),
  ];

  const chosenTranslates = sortedForTranslate.slice(0, 10);
  chosenTranslates.forEach((s, idx) => {
    const reply = SENSEI_REPLIES_TRANSLATE[idx % SENSEI_REPLIES_TRANSLATE.length];
    bank.push({
      id: `${cacheKey}-tr-${idx + 1}`,
      kind: "vi_to_jp",
      kindLabel: SPEAKING_KIND_META.vi_to_jp.label,
      expectedJp: s.jp,
      expectedKana: s.kana || undefined,
      vietnamese: s.vi,
      targetGrammar: s.targetGrammar,
      focusKeywords: extractFocusKeywords(s.jp, lessonWords),
      acceptedVariants: generateAcceptedVariants(s.jp, s.kana || undefined),
      aiSenseiPromptJp: "次のベトナム語を日本語で言ってみてください。",
      aiSenseiPromptVi: "Hãy dịch và nói to câu tiếng Việt này sang tiếng Nhật nhé.",
      aiReplyJp: reply.jp,
      aiReplyVi: reply.vi,
    });
  });

  // Bảo đảm luôn đủ đúng 20 câu ngay cả với bài học rất ngắn (tạo thêm câu dịch từ vựng chính của bài)
  let padIdx = 0;
  while (bank.length < 20 && padIdx < lesson.vocab.length) {
    const v = lesson.vocab[padIdx];
    padIdx += 1;
    const jp = cleanJpText(v.exampleJp || `${v.kanji || v.kana}です。`);
    const vi = cleanViText(v.exampleVi || v.meaning);
    if (!jp || !vi || bank.some((b) => b.expectedJp === jp)) continue;
    const reply = SENSEI_REPLIES_TRANSLATE[bank.length % SENSEI_REPLIES_TRANSLATE.length];
    bank.push({
      id: `${cacheKey}-pad-${bank.length + 1}`,
      kind: "vi_to_jp",
      kindLabel: SPEAKING_KIND_META.vi_to_jp.label,
      expectedJp: jp,
      expectedKana: v.exampleKana || v.kana,
      vietnamese: vi,
      targetGrammar: v.kanji ? `${v.kanji}（${v.kana}）` : v.kana,
      focusKeywords: extractFocusKeywords(jp, lessonWords),
      acceptedVariants: generateAcceptedVariants(jp, v.exampleKana || v.kana),
      aiSenseiPromptJp: "次のベトナム語を日本語で言ってみてください。",
      aiSenseiPromptVi: "Hãy dịch và nói to câu tiếng Việt này sang tiếng Nhật nhé.",
      aiReplyJp: reply.jp,
      aiReplyVi: reply.vi,
    });
  }

  const finalBank = bank.slice(0, 20);
  SPEAKING_BANK_CACHE.set(cacheKey, finalBank);
  return finalBank;
}

/**
 * Rút ngẫu nhiên đúng 5 câu từ ngân hàng 20 câu của bài học:
 * - "balanced": 2 câu đọc đơn + 1 đoạn văn ngắn + 2 câu dịch nói Việt → Nhật
 * - "read_only": 5 câu Đọc to (gồm cả câu đơn & đoạn văn)
 * - "translate_only": 5 câu Dịch nói Việt → Nhật
 * Tự tránh các câu vừa luyện ở lượt trước (`excludeIds`).
 */
export function drawRandom5SpeakingPack(
  bank: SpeakingBankItem[],
  mode: SpeakingDrawMode = "balanced",
  excludeIds: string[] = []
): SpeakingBankItem[] {
  const excluded = new Set(excludeIds);
  const pickFrom = (pool: SpeakingBankItem[], count: number): SpeakingBankItem[] => {
    const fresh = randomShuffle(pool.filter((item) => !excluded.has(item.id)));
    const fallback = randomShuffle(pool.filter((item) => excluded.has(item.id)));
    return [...fresh, ...fallback].slice(0, count);
  };

  if (mode === "read_only") {
    const readPool = bank.filter((b) => b.kind === "read_sentence" || b.kind === "read_passage");
    return pickFrom(readPool, Math.min(5, readPool.length));
  }

  if (mode === "translate_only") {
    const trPool = bank.filter((b) => b.kind === "vi_to_jp");
    return pickFrom(trPool, Math.min(5, trPool.length));
  }

  // Balanced: 2 câu đọc + 1 đoạn văn ngắn + 2 câu dịch nói = đúng 5 câu
  const sentences = pickFrom(
    bank.filter((b) => b.kind === "read_sentence"),
    2
  );
  const passages = pickFrom(
    bank.filter((b) => b.kind === "read_passage"),
    1
  );
  const translates = pickFrom(
    bank.filter((b) => b.kind === "vi_to_jp"),
    2
  );

  const combined = [...sentences, ...passages, ...translates];
  if (combined.length < 5) {
    const chosenIds = new Set(combined.map((c) => c.id));
    const extras = pickFrom(
      bank.filter((b) => !chosenIds.has(b.id)),
      5 - combined.length
    );
    combined.push(...extras);
  }

  return randomShuffle(combined).slice(0, Math.min(5, bank.length));
}
