import type { LessonData } from "@/types/dekiru";
import { getBookBySlug } from "@/data/books";
import { getLessonDokkaiList, type DokkaiPassage } from "@/data/dokkai";
import {
  PRACTICE_FRESH_GRAMMAR_MCQS,
  PRACTICE_FRESH_GRAMMAR_STARS,
  PRACTICE_FRESH_KANJI_COMPARISONS,
  PRACTICE_FRESH_SENTENCES,
  PRACTICE_FRESH_SYNONYMS,
} from "@/data/lessonPracticeCorpus";
import {
  buildShuffledOptions,
  cleanReadingBase,
  createSeededRng,
  generateCompoundKanjiTraps,
  generatePhoneticTraps,
  getConfusableGrammarDistractors,
  getLookAlikeKanji,
  seededShuffle,
} from "@/lib/jlptTrapEngine";
import { getBookWordKanjiAnatomy, hasKanji } from "@/data/kanjiAnatomy";
import {
  diagnoseKanjiWordTrapError,
  diagnosePhoneticTrapError,
  type OptionAnalysisItem,
  type StructuredExplanation,
} from "@/lib/quizExplanation";

// =========================================================================
// TYPES & SECTION METADATA (7 PHẦN CHUẨN JLPT — ĐÚNG 30 CÂU / BÀI)
// =========================================================================

export type PracticeExamSection =
  | "p1_kanji_to_hira"
  | "p2_hira_to_kanji"
  | "p3_kanji_compare"
  | "p4_vocab_context"
  | "p5_synonym"
  | "p6_grammar_mcq"
  | "p7_grammar_star";

export interface PracticeExamSectionMeta {
  id: PracticeExamSection;
  order: number;
  targetCount: number;
  mondaiCode: string;
  title: string;
  shortTitle: string;
  color: string;
}

export const PRACTICE_EXAM_SECTION_META: Record<PracticeExamSection, PracticeExamSectionMeta> = {
  p1_kanji_to_hira: {
    id: "p1_kanji_to_hira",
    order: 1,
    targetCount: 4,
    mondaiCode: "問題1",
    title: "Đọc Kanji → Hiragana",
    shortTitle: "Kanji→Hira",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  p2_hira_to_kanji: {
    id: "p2_hira_to_kanji",
    order: 2,
    targetCount: 5,
    mondaiCode: "問題2",
    title: "Hiragana → Chọn chữ Hán",
    shortTitle: "Hira→Kanji",
    color: "bg-rose-100 text-rose-900 border-rose-200",
  },
  p3_kanji_compare: {
    id: "p3_kanji_compare",
    order: 3,
    targetCount: 4,
    mondaiCode: "漢字比較",
    title: "So sánh & Phân biệt chữ Hán",
    shortTitle: "So sánh Kanji",
    color: "bg-amber-100 text-amber-950 border-amber-300",
  },
  p4_vocab_context: {
    id: "p4_vocab_context",
    order: 4,
    targetCount: 5,
    mondaiCode: "問題3",
    title: "Từ vựng theo ngữ cảnh",
    shortTitle: "Từ vựng",
    color: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  p5_synonym: {
    id: "p5_synonym",
    order: 5,
    targetCount: 4,
    mondaiCode: "問題4",
    title: "Từ cùng nghĩa / Diễn đạt tương đương",
    shortTitle: "Cùng nghĩa",
    color: "bg-violet-100 text-violet-900 border-violet-200",
  },
  p6_grammar_mcq: {
    id: "p6_grammar_mcq",
    order: 6,
    targetCount: 5,
    mondaiCode: "文法1",
    title: "Ngữ pháp & Chia thể",
    shortTitle: "Ngữ pháp",
    color: "bg-indigo-100 text-indigo-900 border-indigo-200",
  },
  p7_grammar_star: {
    id: "p7_grammar_star",
    order: 7,
    targetCount: 3,
    mondaiCode: "文法2 ★",
    title: "Sắp xếp câu tìm dấu ★",
    shortTitle: "Sắp xếp ★",
    color: "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200",
  },
};

export const ALL_PRACTICE_EXAM_SECTIONS: PracticeExamSection[] = [
  "p1_kanji_to_hira",
  "p2_hira_to_kanji",
  "p3_kanji_compare",
  "p4_vocab_context",
  "p5_synonym",
  "p6_grammar_mcq",
  "p7_grammar_star",
];

export interface PracticeExamQuestion {
  id: string;
  number: number;
  section: PracticeExamSection;
  badge: string;
  prompt: string;
  /** Câu tiếng Nhật (dạng gạch chân hoặc chỗ trống) — KHÔNG chứa gợi ý đáp án */
  sentenceBefore?: string;
  /** Từ gạch chân trong câu (問題1, 問題2, 問題4) */
  sentenceTarget?: string;
  sentenceAfter?: string;
  /** True khi câu có chỗ trống （　　　） (問題3, So sánh Kanji, Ngữ pháp 問題1) */
  isBlank?: boolean;
  /** True khi là dạng sắp xếp câu ＿＿ ＿＿ ★ ＿＿ (Ngữ pháp 問題2) */
  isStarOrder?: boolean;
  starSlot?: 0 | 1 | 2 | 3;
  /** Từ hiển thị đơn (chỉ khi không có câu, KHÔNG hiển thị gợi ý kèm theo) */
  heroMain?: string;
  speakText?: string;
  focusKanjiWord?: string;
  options: string[];
  correctIndex: number;
  isTricky?: boolean;
  trapNote?: string;
  explanation: string;
  explanationDetail: StructuredExplanation;
}

// =========================================================================
// INTERNAL HELPERS (ZERO REUSE FROM OLD QUIZ BANKS)
// =========================================================================

const CJK_RE = /[\u4e00-\u9faf]/;
const KANA_ONLY_RE = /^[\u3040-\u309f\u30a0-\u30ffー・\s]+$/;

function cleanSurface(raw: string): string {
  return raw
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/［[^］]*］/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/・(します|する)$/g, "")
    .replace(/^[～〜]+|[～〜]+$/g, "")
    .trim();
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Tìm vị trí từ mục tiêu trong câu sao cho không cắt nhầm chữ Hán đơn khỏi từ ghép dài hơn
 * (VD: không cắt "水" bên trong "水曜日", không cắt "手" bên trong "上手").
 */
function findBoundedIndex(sentence: string, target: string): number {
  if (!target) return -1;
  const targetChars = Array.from(target);
  const firstIsKanji = CJK_RE.test(targetChars[0]);
  const lastIsKanji = CJK_RE.test(targetChars[targetChars.length - 1]);
  let from = 0;
  while (from <= sentence.length - target.length) {
    const idx = sentence.indexOf(target, from);
    if (idx === -1) return -1;
    const prev = idx > 0 ? sentence[idx - 1] : "";
    const next = idx + target.length < sentence.length ? sentence[idx + target.length] : "";
    const badBefore = firstIsKanji && targetChars.length === 1 && prev !== "" && CJK_RE.test(prev);
    const badAfter = lastIsKanji && targetChars.length === 1 && next !== "" && CJK_RE.test(next);
    if (!badBefore && !badAfter) return idx;
    from = idx + 1;
  }
  return -1;
}

type MorphKind = "verb" | "i_adj" | "noun";

function detectMorphKind(word: string, reading: string): MorphKind {
  const r = cleanReadingBase(reading);
  if (/(ます|ません|ました|て|ない|る|う|く|ぐ|す|つ|ぬ|ぶ|む)$/.test(r) && (word.endsWith("ます") || word.endsWith("る") || word.endsWith("う") || word.endsWith("く") || word.endsWith("す") || word.endsWith("つ"))) {
    if (!word.endsWith("い") || word.endsWith("ます")) return "verb";
  }
  if (word.endsWith("い") && r.endsWith("い") && word.length >= 2 && !word.endsWith("きらい") && !word.endsWith("きれい")) {
    return "i_adj";
  }
  return "noun";
}

interface LessonWordEntry {
  word: string;
  reading: string;
  meaning: string;
  morphKind: MorphKind;
  hasKanji: boolean;
}

interface DokkaiSentenceEntry {
  jp: string;
  vi: string;
  passageId: string;
}

/** Tách toàn bộ câu hoàn chỉnh từ 2 bài đọc hiểu JLPT của CHÍNH bài học này */
function extractDokkaiSentences(passages: DokkaiPassage[]): DokkaiSentenceEntry[] {
  const out: DokkaiSentenceEntry[] = [];
  const seen = new Set<string>();

  for (const p of passages) {
    p.paragraphs.forEach((para, idx) => {
      const viPara = p.translationVi[idx] ?? "";
      const jpSentences = para
        .split(/(?<=。)/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 8 && s.endsWith("。"));
      const viSentences = viPara
        .split(/(?<=[.!?])/)
        .map((s) => s.trim())
        .filter(Boolean);

      jpSentences.forEach((jp, sIdx) => {
        if (seen.has(jp)) return;
        seen.add(jp);
        const vi =
          jpSentences.length === viSentences.length
            ? viSentences[sIdx]
            : viPara || p.titleVi;
        out.push({ jp, vi, passageId: p.id });
      });
    });
  }
  return out;
}

/**
 * Gom 2 kho tách biệt NGHIÊM NGẶT thuộc DUY NHẤT bài học hiện tại (KHÔNG kéo glossary Dokkai):
 * - strictLessonVocab: 100% từ bảng `lesson.vocab` (dùng cho Phần 4 & Phần 5 Từ vựng).
 * - strictLessonKanjiWords: CHỈ gồm từ ghép trong `lesson.kanji.compounds` và từ trong `lesson.vocab`
 *   có chứa ít nhất 1 chữ Hán thuộc `lesson.kanji` (và mọi chữ Hán đều đã học tính đến bài này).
 */
function collectStrictLessonPools(
  lesson: LessonData,
  taughtKanjiUpToHere: Set<string>
): {
  strictLessonVocab: LessonWordEntry[];
  strictLessonKanjiWords: LessonWordEntry[];
} {
  const strictLessonKanjiSet = new Set(lesson.kanji.map((k) => k.char));
  const vocabMap = new Map<string, LessonWordEntry>();
  const kanjiWordMap = new Map<string, LessonWordEntry & { allKanjiTaught: boolean }>();

  const registerVocab = (rawWord: string, rawReading: string, meaning: string) => {
    const word = cleanSurface(rawWord);
    const reading = cleanReadingBase(rawReading);
    if (!word || !reading || word.length > 14 || reading.length > 16) return;
    if (vocabMap.has(word)) return;
    vocabMap.set(word, {
      word,
      reading,
      meaning: meaning.trim(),
      morphKind: detectMorphKind(word, reading),
      hasKanji: hasKanji(word),
    });
  };

  const registerKanjiWord = (
    rawWord: string,
    rawReading: string,
    meaning: string,
    requireAllTaught: boolean
  ) => {
    const word = cleanSurface(rawWord);
    const reading = cleanReadingBase(rawReading);
    if (!word || !reading || word.length > 14 || reading.length > 16) return;
    if (!hasKanji(word) || KANA_ONLY_RE.test(word)) return;
    const kanjiChars = Array.from(word).filter((ch) => CJK_RE.test(ch));
    if (kanjiChars.length === 0) return;
    // BẮT BUỘC phải chứa ít nhất 1 chữ Hán thuộc chính `lesson.kanji` của bài này
    if (!kanjiChars.some((ch) => strictLessonKanjiSet.has(ch))) return;
    const allKanjiTaught = kanjiChars.every((ch) => taughtKanjiUpToHere.has(ch));
    if (requireAllTaught && !allKanjiTaught) return;
    if (kanjiWordMap.has(word)) return;
    kanjiWordMap.set(word, {
      word,
      reading,
      meaning: meaning.trim(),
      morphKind: detectMorphKind(word, reading),
      hasKanji: true,
      allKanjiTaught,
    });
  };

  // 1. Từ vựng chính thức của bài (`lesson.vocab`)
  for (const v of lesson.vocab) {
    const surface = v.kanji ? cleanSurface(v.kanji) : cleanSurface(v.kana);
    registerVocab(surface, v.kana, v.meaning);
    // Chỉ cho vào kho Kanji nếu từ thực sự chứa Kanji của bài VÀ không chứa chữ Hán vượt cấp
    if (v.kanji) {
      registerKanjiWord(v.kanji, v.kana, v.meaning, true);
    }
  }

  // 2. Từ ghép trong bảng Kanji chính thức của bài (`lesson.kanji.compounds`)
  for (const k of lesson.kanji) {
    for (const ex of k.compounds) {
      registerKanjiWord(ex.word, ex.reading, ex.meaning, false);
    }
  }

  // Ưu tiên từ có 100% chữ Hán đã học lên đầu
  const strictLessonKanjiWords = Array.from(kanjiWordMap.values())
    .sort((a, b) => Number(b.allKanjiTaught) - Number(a.allKanjiTaught))
    .map(({ allKanjiTaught: _unused, ...entry }) => entry);

  return {
    strictLessonVocab: Array.from(vocabMap.values()),
    strictLessonKanjiWords,
  };
}

/** Bảng đồng nghĩa tiếng Nhật chuẩn JLPT 問題4 dùng bổ trợ khi bài học cần thêm câu 問題4 */
const FRESH_JP_SYNONYM_MAP: Record<
  string,
  { correct: string; distractors: [string, string, string]; note: string }
> = {
  有名: { correct: "よく知られている", distractors: ["めずらしい", "むずかしい", "あたらしい"], note: "「有名（ゆうめい）」＝ nổi tiếng / được nhiều người biết đến (よく知られている)." },
  便利: { correct: "つかいやすい", distractors: ["きけんである", "ふべんである", "たかい"], note: "「便利（べんり）」＝ tiện lợi / dễ sử dụng (つかいやすい)." },
  休み: { correct: "きゅうじつ", distractors: ["しごと", "じゅぎょう", "かいぎ"], note: "「休み（やすみ）」＝ ngày nghỉ, đồng nghĩa với 「きゅうじつ（休日）」." },
  時間: { correct: "じこく", distractors: ["ばしょ", "きせつ", "きょり"], note: "「時間（じかん）」trong ngữ cảnh giờ giấc gần nghĩa nhất với 「じこく（時刻）」." },
  家族: { correct: "りょうしんやきょうだい", distractors: ["ともだちやせんぱい", "きんじょのひと", "かいしゃのひと"], note: "「家族（かぞく）」＝ gia đình (cha mẹ, anh chị em)." },
  仕事: { correct: "しょくぎょう", distractors: ["しゅみ", "やすみ", "りょこう"], note: "「仕事（しごと）」＝ công việc, gần nghĩa với 「しょくぎょう（職業）」." },
  食事: { correct: "ごはんをたべること", distractors: ["そうじをすること", "うんどうすること", "かいものすること"], note: "「食事（しょくじ）」＝ bữa ăn / việc ăn uống (ごはんをたべること)." },
  旅行: { correct: "とおいところへあそびにいくこと", distractors: ["いえでゆっくりねること", "がっこうでべんきょうすること", "びょういんへいくこと"], note: "「旅行（りょこう）」＝ đi du lịch tới nơi xa." },
  病気: { correct: "からだのぐあいがわるいこと", distractors: ["とてもげんきなこと", "おなかがすいていること", "ねむくなっていること"], note: "「病気（びょうき）」＝ bệnh tật / cơ thể không khỏe." },
  病院: { correct: "いしゃにみてもらうところ", distractors: ["ほんをかりるところ", "おかねをおろすところ", "きっぷをかうところ"], note: "「病院（びょういん）」＝ bệnh viện (nơi bác sĩ khám bệnh)." },
  図書館: { correct: "ほんをかりてよめるところ", distractors: ["えいがをみるところ", "りょうりをたべるところ", "くすりをかうところ"], note: "「図書館（としょかん）」＝ thư viện (nơi mượn và đọc sách)." },
  銀行: { correct: "おかねをあずけたりおろしたりするところ", distractors: ["てがみをだすところ", "でんしゃにのるところ", "やさいをかうところ"], note: "「銀行（ぎんこう）」＝ ngân hàng (nơi gửi và rút tiền)." },
  郵便局: { correct: "てがみやにもつをおくるところ", distractors: ["ほんをかえるところ", "ひこうきにのるところ", "えをみるところ"], note: "「郵便局（ゆうびんきょく）」＝ bưu điện (nơi gửi thư và bưu kiện)." },
  準備: { correct: "まえもってよういすること", distractors: ["あとでかたづけること", "とちゅうであきらめること", "わすれてしまうこと"], note: "「準備（じゅんび）」＝ chuẩn bị trước (まえもってよういすること)." },
  予約: { correct: "まえもってたのんでおくこと", distractors: ["あとではらうこと", "すぐにやめること", "ひとにきくこと"], note: "「予約（よやく）」＝ đặt trước (まえもってたのんでおくこと)." },
  練習: { correct: "じょうずになるためにくりかえすこと", distractors: ["いちどだけみること", "すぐにやすむこと", "ひとにたのむこと"], note: "「練習（れんしゅう）」＝ luyện tập lặp đi lặp lại để giỏi hơn." },
  経験: { correct: "じっさいにやったこと", distractors: ["まだしらないこと", "ゆめでみたこと", "ほんにかいてあること"], note: "「経験（けいけん）」＝ kinh nghiệm thực tế đã trải qua." },
  心配: { correct: "ふあんにおもうこと", distractors: ["あんしんすること", "うれしくおもうこと", "おこること"], note: "「心配（しんぱい）」＝ lo lắng, bất an (ふあんにおもうこと)." },
  約束: { correct: "きめたことをまもるとちかうこと", distractors: ["うそをつくこと", "じかんにおくれること", "なにものぞまないこと"], note: "「約束（やくそく）」＝ lời hứa / cuộc hẹn đã định." },
  安全: { correct: "きけんがないこと", distractors: ["とてもあぶないこと", "ふべんなこと", "うるさいこと"], note: "「安全（あんぜん）」＝ an toàn, không có nguy hiểm (きけんがないこと)." },
  危険: { correct: "あぶない", distractors: ["あんぜんだ", "しずかだ", "やさしい"], note: "「危険（きけん）」＝ nguy hiểm, đồng nghĩa với 「あぶない」." },
  大切: { correct: "だいじ", distractors: ["ふよう", "かんたん", "ざんねん"], note: "「大切（たいせつ）」＝ quan trọng / quý giá, đồng nghĩa với 「だいじ（大事）」." },
  簡単: { correct: "やさしい", distractors: ["むずかしい", "ふくざつだ", "きびしい"], note: "「簡単（かんたん）」＝ đơn giản, dễ dàng (やさしい)." },
  複雑: { correct: "わかりにくい", distractors: ["かんたんだ", "あかるい", "みじかい"], note: "「複雑（ふくざつ）」＝ phức tạp, khó hiểu (わかりにくい)." },
  親切: { correct: "やさしい", distractors: ["つめたい", "こわい", "いそがしい"], note: "「親切（しんせつ）」＝ tốt bụng, tử tế (やさしい)." },
  静か: { correct: "おとがなくておちついている", distractors: ["とてもにぎやかだ", "うるさくてねむれない", "あかるすぎる"], note: "「静か（しずか）」＝ yên tĩnh, không ồn ào." },
  元気: { correct: "けんこうでちからがある", distractors: ["つかれてねむい", "かぜをひいている", "かなしい"], note: "「元気（げんき）」＝ khỏe mạnh, tràn đầy năng lượng." },
  最近: { correct: "このごろ", distractors: ["むかし", "らいねん", "さらいしゅう"], note: "「最近（さいきん）」＝ gần đây, đồng nghĩa với 「このごろ」." },
  すぐ: { correct: "もうすぐ・はやく", distractors: ["ゆっくり", "たまに", "まったく"], note: "「すぐ」＝ ngay lập tức / nhanh chóng." },
  たくさん: { correct: "おおく", distractors: ["すこし", "ぜんぜん", "めったに"], note: "「たくさん」＝ nhiều, đồng nghĩa với 「おおく（多く）」." },
  とても: { correct: "たいへん", distractors: ["あまり", "すこしも", "ほとんど"], note: "「とても」＝ rất, đồng nghĩa với 「たいへん（大変）」." },
  毎日: { correct: "まいにちかかさず", distractors: ["ときどき", "いちどだけ", "しゅうまつだけ"], note: "「毎日（まいにち）」＝ mỗi ngày đều đặn." },
  運動: { correct: "からだをうごかすこと", distractors: ["ずっとすわっていること", "本をよむこと", "てがみをかくこと"], note: "「運動（うんどう）」＝ vận động cơ thể." },
  料理: { correct: "たべものをつくること", distractors: ["ふくをあらうこと", "へやをそうじすること", "でんしゃにのること"], note: "「料理（りょうり）」＝ nấu ăn / chế biến món ăn." },
  天気: { correct: "はれやあめなどのそらのようす", distractors: ["まちのにぎやかさ", "でんしゃのじかん", "みちのひろさ"], note: "「天気（てんき）」＝ thời tiết (tình trạng bầu trời nắng mưa)." },
  荷物: { correct: "もってはこぶもの", distractors: ["たべるもの", "のむもの", "よむもの"], note: "「荷物（にもつ）」＝ hành lý / đồ đạc mang theo." },
  辞書: { correct: "ことばのいみをしらべるほん", distractors: ["りょこうのしゃしんしゅう", "おんがくをきくきかい", "みちをしらべるちず"], note: "「辞書（じしょ）」＝ từ điển (sách tra nghĩa và cách đọc từ)." },
  地図: { correct: "みちやばしょをかいたず", distractors: ["じかんをかいたひょう", "ねだんをかいたかみ", "なまえをかいたカード"], note: "「地図（ちず）」＝ bản đồ chỉ đường và vị trí." },
  写真: { correct: "カメラでとったえ", distractors: ["てでかいた手紙", "おとだけのデータ", "ほんのひょうし"], note: "「写真（しゃしん）」＝ ảnh chụp bằng máy ảnh." },
  電車: { correct: "せんろをはしるのりもの", distractors: ["そらをとぶのりもの", "うみをすすむのりもの", "じぶんでこぐのりもの"], note: "「電車（でんしゃ）」＝ tàu điện chạy trên đường ray." },
  自転車: { correct: "あしでペダルをこぐのりもの", distractors: ["そらをとぶのりもの", "せんろをはしるのりもの", "ガソリンではしるおおきなくるま"], note: "「自転車（じてんしゃ）」＝ xe đạp (phương tiện tự đạp bằng chân)." },
  地下鉄: { correct: "ちかをはしるでんしゃ", distractors: ["そらをとぶひこうき", "やまをのぼるバス", "うみをわたるふね"], note: "「地下鉄（ちかてつ）」＝ tàu điện ngầm chạy dưới lòng đất." },
  空港: { correct: "ひこうきにのったりおりたりするところ", distractors: ["ふねがとまるところ", "バスだけをまつところ", "じてんしゃをとめるところ"], note: "「空港（くうこう）」＝ sân bay (nơi máy bay cất/hạ cánh)." },
  入り口: { correct: "なかへはいるところ", distractors: ["そとへでるところ", "くるまをとめるところ", "やすむところ"], note: "「入り口（いりぐち）」＝ lối vào bên trong." },
  出口: { correct: "そとへでるところ", distractors: ["なかへはいるところ", "にもつをあずけるところ", "きっぷをかうところ"], note: "「出口（でぐち）」＝ lối ra bên ngoài." },
  意見: { correct: "じぶんのかんがえ", distractors: ["ひとのうわさ", "まちがったじょうほう", "わすれたこと"], note: "「意見（いけん）」＝ ý kiến / suy nghĩ của bản thân." },
  理由: { correct: "わけ", distractors: ["けっか", "もくてき", "ほうほう"], note: "「理由（りゆう）」＝ lý do, đồng nghĩa với 「わけ」." },
  説明: { correct: "わかりやすくはなしてつたえること", distractors: ["なにもいわないこと", "しつもんだけをすること", "メモをすてること"], note: "「説明（せつめい）」＝ giải thích rõ ràng cho người nghe hiểu." },
  確認: { correct: "まちがいがないかたしかめること", distractors: ["しらべずにきめること", "あとまわしにすること", "キャンセルすること"], note: "「確認（かくにん）」＝ xác nhận, kiểm tra lại cho chắc chắn (たしかめる)." },
  連絡: { correct: "でんわやメールでつたえること", distractors: ["だれにもいわないこと", "ひとりできめること", "わすれてしまうこと"], note: "「連絡（れんらく）」＝ liên lạc báo tin qua điện thoại, email..." },
  参加: { correct: "いっしょにくわわること", distractors: ["やすむこと", "ちゅうしすること", "ことわること"], note: "「参加（さんか）」＝ tham gia vào hoạt động/sự kiện." },
  相談: { correct: "どうしたらいいかひとにはなしてきくこと", distractors: ["ひとりでだまっていること", "めいれいすること", "おこること"], note: "「相談（そうだん）」＝ bàn bạc, hỏi ý kiến người khác." },
  注意: { correct: "きをつけること", distractors: ["わすれること", "あんしんすること", "いそぐこと"], note: "「注意（ちゅうい）」＝ chú ý, cẩn thận (きをつけること)." },
  規則: { correct: "みんながまもるルール", distractors: ["じゆうなきぼう", "こじんのしゅみ", "やすみのよてい"], note: "「規則（きそく）」＝ quy tắc, nội quy chung mọi người phải tuân theo." },
  習慣: { correct: "まいにちあたりまえにしていること", distractors: ["いちどだけのたいけん", "めずらしいじけん", "しょうらいのゆめ"], note: "「習慣（しゅうかん）」＝ thói quen lặp lại thường ngày." },
  健康: { correct: "びょうきがなくげんきなこと", distractors: ["いつもつかれていること", "くすりをのんでいること", "けがをしていること"], note: "「健康（けんこう）」＝ khỏe mạnh, không bệnh tật." },
  栄養: { correct: "からだをつくるたいせつなせいぶん", distractors: ["たべもののねだん", "りょうりのじかん", "さらのおおきさ"], note: "「栄養（えいよう）」＝ chất dinh dưỡng nuôi cơ thể." },
  節約: { correct: "むだづかいをへらすこと", distractors: ["たくさんお金をつかうこと", "ものをすてること", "たかいものばかりかうこと"], note: "「節約（せつやく）」＝ tiết kiệm, giảm chi tiêu lãng phí." },
  出発: { correct: "でかけること", distractors: ["とうちゃくすること", "もどってくること", "とまること"], note: "「出発（しゅっぱつ）」＝ xuất phát, khởi hành (でかけること)." },
  到着: { correct: "もくてきちにつくこと", distractors: ["いえをでること", "みちにまようこと", "ひきかえすこと"], note: "「到着（とうちゃく）」＝ tới nơi / đến đích (つくこと)." },
  失敗: { correct: "うまくいかないこと", distractors: ["せいこうすること", "じょうずになること", "かつこと"], note: "「失敗（しっぱい）」＝ thất bại, không suôn sẻ." },
  成功: { correct: "うまくいくこと", distractors: ["しっぱいすること", "まちがえること", "あきらめること"], note: "「成功（せいこう）」＝ thành công, đạt được kết quả tốt." },
};

/** Danh sách mẫu ngữ pháp hay gặp trong các bài đọc hiểu để trích câu Ngữ pháp 問題1 — CHỈ kích hoạt khi khớp đúng `lesson.grammar.pattern` của bài */
const DOKKAI_GRAMMAR_TARGETS: Array<{
  pattern: string;
  lessonKeywords: string[];
  distractors: [string, string, string];
  note: string;
}> = [
  { pattern: "なければなりません", lessonKeywords: ["なければなりません", "なければならない"], distractors: ["なくてもいいです", "てはいけません", "てもいいです"], note: "「〜なければなりません」diễn tả nghĩa vụ bắt buộc phải làm." },
  { pattern: "なくてもいいです", lessonKeywords: ["なくてもいい"], distractors: ["なければなりません", "てはいけません", "てもいいです"], note: "「〜なくてもいいです」＝ không cần phải làm cũng được." },
  { pattern: "てはいけません", lessonKeywords: ["てはいけません", "てはいけない"], distractors: ["てもいいです", "てください", "ています"], note: "「〜てはいけません」diễn tả sự cấm đoán (không được phép làm)." },
  { pattern: "てもいいです", lessonKeywords: ["てもいい"], distractors: ["てはいけません", "てください", "ています"], note: "「〜てもいいです」diễn tả sự cho phép (có thể / được phép làm)." },
  { pattern: "ことができます", lessonKeywords: ["ことができます", "ことができる"], distractors: ["ことがあります", "てください", "ています"], note: "「Vる＋ことができます」diễn tả năng lực hoặc khả năng thực hiện." },
  { pattern: "たことがあります", lessonKeywords: ["たことがあります", "たことがある"], distractors: ["ことができます", "てはいけません", "ています"], note: "「Vた＋ことがあります」diễn tả kinh nghiệm đã từng làm gì." },
  { pattern: "たほうがいいです", lessonKeywords: ["たほうがいい"], distractors: ["てはいけません", "ことができます", "てもいいです"], note: "「Vた＋ほうがいいです」dùng để đưa ra lời khuyên nên làm gì." },
  { pattern: "ようにしています", lessonKeywords: ["ようにしています", "ようにする"], distractors: ["ようになりました", "てしまいました", "ておきます"], note: "「〜ようにしています」diễn tả thói quen cố gắng duy trì hàng ngày." },
  { pattern: "ようになりました", lessonKeywords: ["ようになりました", "ようになる"], distractors: ["ようにしています", "ておきました", "てみました"], note: "「〜ようになりました」diễn tả sự biến đổi trạng thái / năng lực (đã trở nên có thể)." },
  { pattern: "てしまいます", lessonKeywords: ["てしまいます", "てしまう"], distractors: ["ておきます", "てみます", "てあります"], note: "「〜てしまいます」diễn tả hành động hoàn tất hoàn toàn hoặc sự tiếc nuối." },
  { pattern: "てしまいました", lessonKeywords: ["てしまいます", "てしまう"], distractors: ["ておきました", "てみました", "てありました"], note: "「〜てしまいました」diễn tả việc lỡ xảy ra đáng tiếc hoặc đã xong hẳn." },
  { pattern: "ておきます", lessonKeywords: ["ておきます", "ておく"], distractors: ["てしまいます", "てみます", "てあります"], note: "「〜ておきます」diễn tả việc chuẩn bị sẵn trước một việc gì đó." },
  { pattern: "ておきました", lessonKeywords: ["ておきます", "ておく"], distractors: ["てしまいました", "てみました", "てありました"], note: "「〜ておきました」＝ đã làm sẵn từ trước để chuẩn bị." },
  { pattern: "てみます", lessonKeywords: ["てみます", "てみる"], distractors: ["ておきます", "てしまいます", "てあります"], note: "「〜てみます」＝ làm thử xem sao." },
  { pattern: "てみました", lessonKeywords: ["てみます", "てみる"], distractors: ["ておきました", "てしまいました", "てありました"], note: "「〜てみました」＝ đã thử làm xem sao." },
  { pattern: "かもしれません", lessonKeywords: ["かもしれません", "かもしれない"], distractors: ["はずです", "つもりです", "でしょう"], note: "「〜かもしれません」diễn tả suy đoán có khả năng xảy ra (có lẽ)." },
  { pattern: "はずです", lessonKeywords: ["はずです", "はずだ"], distractors: ["かもしれません", "つもりです", "そうです"], note: "「〜はずです」diễn tả sự suy đoán chắc chắn có cơ sở (chắc chắn là)." },
  { pattern: "つもりです", lessonKeywords: ["つもりです", "つもり"], distractors: ["かもしれません", "はずです", "そうです"], note: "「Vる＋つもりです」diễn tả dự định đã quyết tâm làm." },
  { pattern: "と思います", lessonKeywords: ["と思います", "と思う"], distractors: ["と言います", "となります", "とします"], note: "「〜と思います」dùng để nêu ý kiến / suy nghĩ của bản thân." },
  { pattern: "ために", lessonKeywords: ["ために"], distractors: ["のに", "ながら", "ので"], note: "「〜ために」diễn tả mục đích (để làm gì) hoặc nguyên nhân." },
  { pattern: "ように", lessonKeywords: ["ように"], distractors: ["のに", "ながら", "ので"], note: "「〜ように」diễn tả mục tiêu trạng thái (sao cho / để có thể)." },
  { pattern: "ながら", lessonKeywords: ["ながら"], distractors: ["ので", "のに", "たら"], note: "「Vます＋ながら」diễn tả 2 hành động làm song song cùng lúc." },
  { pattern: "によって", lessonKeywords: ["によって"], distractors: ["について", "にとって", "として"], note: "「〜によって」＝ tùy theo / nhờ vào / bởi." },
  { pattern: "について", lessonKeywords: ["について"], distractors: ["にとって", "によって", "として"], note: "「〜について」＝ về chủ đề / liên quan tới." },
  { pattern: "によると", lessonKeywords: ["によると"], distractors: ["について", "によって", "として"], note: "「〜によると」＝ theo nguồn tin từ..." },
  { pattern: "にとって", lessonKeywords: ["にとって"], distractors: ["について", "によって", "によると"], note: "「〜にとって」＝ đối với (lập trường của ai đó)." },
  { pattern: "ので、", lessonKeywords: ["ので"], distractors: ["のに、", "ながら、", "たり、"], note: "「〜ので、」nối nguyên nhân – kết quả tự nhiên, lịch sự." },
  { pattern: "のに、", lessonKeywords: ["のに"], distractors: ["ので、", "から、", "ながら、"], note: "「〜のに、」diễn tả sự tương phản trái với kỳ vọng (mặc dù... vậy mà)." },
  { pattern: "から、", lessonKeywords: ["から"], distractors: ["が、", "と、", "や、"], note: "「〜から、」nêu lý do, nguyên nhân cho vế sau." },
  { pattern: "ても、", lessonKeywords: ["ても"], distractors: ["ので、", "から、", "たら、"], note: "「〜ても、」diễn tả giả định nhượng bộ (dù... đi nữa cũng)." },
  { pattern: "たら、", lessonKeywords: ["たら"], distractors: ["のに、", "ながら、", "ても、"], note: "「〜たら、」diễn tả điều kiện giả định hoặc mốc sau khi hoàn thành (nếu / hễ... thì)." },
  { pattern: "なら、", lessonKeywords: ["なら"], distractors: ["のに、", "ても、", "ながら、"], note: "「〜なら、」đưa ra điều kiện hoặc lời khuyên dựa trên chủ đề người kia nhắc tới." },
  { pattern: "ています", lessonKeywords: ["ています", "ている"], distractors: ["ていません", "ました", "ません"], note: "「〜ています」diễn tả trạng thái đang diễn ra hoặc thói quen duy trì." },
  { pattern: "ていました", lessonKeywords: ["ています", "ている"], distractors: ["ていませんでした", "ています", "ませんでした"], note: "「〜ていました」diễn tả trạng thái đang diễn ra trong quá khứ." },
  { pattern: "てくれました", lessonKeywords: ["てくれます", "てくれる"], distractors: ["てあげました", "てもらいました", "ておきました"], note: "「〜てくれました」＝ ai đó đã làm giúp cho mình (chủ ngữ là người làm)." },
  { pattern: "てもらいました", lessonKeywords: ["てもらいます", "てもらう"], distractors: ["てあげました", "てくれました", "ておきました"], note: "「〜てもらいました」＝ mình nhận được việc ai đó làm giúp." },
  { pattern: "てあげました", lessonKeywords: ["てあげます", "てあげる"], distractors: ["てくれました", "てもらいました", "てしまいました"], note: "「〜てあげました」＝ mình đã làm giúp cho ai đó." },
  { pattern: "てから、", lessonKeywords: ["てから"], distractors: ["て、", "から、", "と、"], note: "「Vて＋から、」diễn tả trình tự thời gian (sau khi làm A rồi mới làm B)." },
  { pattern: "前に、", lessonKeywords: ["前に", "まえに"], distractors: ["あとで、", "から、", "まで、"], note: "「〜前に、」diễn tả thời điểm trước khi thực hiện hành động." },
  { pattern: "あとで、", lessonKeywords: ["あとで", "後で"], distractors: ["前に、", "から、", "まで、"], note: "「〜あとで、」diễn tả thời điểm sau khi hoàn thành hành động." },
  { pattern: "たり、", lessonKeywords: ["たり"], distractors: ["て、", "から、", "と、"], note: "「〜たり、〜たりします」liệt kê các hành động tiêu biểu." },
  { pattern: "そうです", lessonKeywords: ["そうです", "そうだ"], distractors: ["つもりです", "はずです", "ながら"], note: "「〜そうです」diễn tả phỏng đoán qua vẻ ngoài hoặc truyền đạt lại thông tin." },
  { pattern: "みたいです", lessonKeywords: ["みたいです", "みたいだ"], distractors: ["つもりです", "はずです", "そうです"], note: "「〜みたいです」diễn tả sự phỏng đoán hoặc ví von (trông có vẻ như)." },
  { pattern: "やすいです", lessonKeywords: ["やすい"], distractors: ["にくいです", "すぎます", "たいです"], note: "「Vます＋やすいです」＝ dễ làm gì đó." },
  { pattern: "にくいです", lessonKeywords: ["にくい"], distractors: ["やすいです", "すぎます", "たいです"], note: "「Vます＋にくいです」＝ khó làm gì đó." },
  { pattern: "すぎます", lessonKeywords: ["すぎます", "すぎる"], distractors: ["やすいです", "にくいです", "たいです"], note: "「〜すぎます」＝ quá mức cho phép." },
  { pattern: "ませんか。", lessonKeywords: ["ませんか"], distractors: ["ましょうか。", "ています。", "ませんでした。"], note: "「〜ませんか。」dùng để rủ rê lịch sự (bạn có muốn cùng... không?)." },
  { pattern: "ましょう。", lessonKeywords: ["ましょう"], distractors: ["ません。", "ましたか。", "ませんでした。"], note: "「〜ましょう。」dùng để đề nghị cùng làm gì đó." },
  { pattern: "ください。", lessonKeywords: ["てください", "ください"], distractors: ["ませんか。", "ましょう。", "ませんでした。"], note: "「Vて＋ください。」dùng để yêu cầu / hướng dẫn lịch sự." },
  { pattern: "たいです。", lessonKeywords: ["たいです", "たい"], distractors: ["ています。", "ました。", "ませんか。"], note: "「Vます＋たいです。」diễn tả mong muốn của bản thân." },
  { pattern: "ではありません", lessonKeywords: ["ではありません", "じゃありません", "です"], distractors: ["です", "でした", "ですか"], note: "「〜ではありません」là dạng phủ định lịch sự của 「〜です」." },
  { pattern: "じゃありません", lessonKeywords: ["じゃありません", "ではありません", "です"], distractors: ["です", "でした", "ですか"], note: "「〜じゃありません」là dạng phủ định lịch sự trong giao tiếp hằng ngày." },
  { pattern: "でした。", lessonKeywords: ["でした"], distractors: ["です。", "ではありません。", "ます。"], note: "「〜でした。」diễn tả thì quá khứ khẳng định của danh từ / tính từ đuôi な." },
];

function isGrammarTargetInLesson(lessonKeywords: string[], normalizedGrammarPatterns: string): boolean {
  // Loại bỏ tạm chuỗi dài dễ gây trùng con (VD: 「なくてもいい」 không được kích hoạt 「てもいい」/「ても」; 「ようにしています/ようになりました」 không kích hoạt 「ように」 riêng lẻ)
  const withoutNakutemo = normalizedGrammarPatterns.replace(/なくてもいい/g, "");
  const withoutYouniLong = normalizedGrammarPatterns.replace(/ように(しています|する|なりました|なる)/g, "");
  const withoutTekara = normalizedGrammarPatterns.replace(/てから/g, "");

  return lessonKeywords.some((rawKw) => {
    const kw = rawKw.replace(/[～〜・\s]/g, "");
    if (!kw) return false;
    if (kw === "てもいい" || kw === "ても") return withoutNakutemo.includes(kw);
    if (kw === "ように") return withoutYouniLong.includes(kw);
    if (kw === "から") return withoutTekara.includes(kw);
    return normalizedGrammarPatterns.includes(kw);
  });
}

/** Tách một câu Dokkai tự nhiên thành (before, 4 cụm bunsetsu, after) để tạo câu sắp xếp ★ chuẩn JLPT */
function splitSentenceIntoStarChunks(sentence: string): {
  before: string;
  orderedChunks: [string, string, string, string];
  after: string;
} | null {
  const clean = sentence.trim();
  if (clean.length < 15 || clean.length > 48 || !clean.endsWith("。")) return null;
  // Tránh câu có ngoặc kép phức tạp dễ tách vỡ nghĩa
  if (/[「」『』（）()？！?!]/.test(clean)) return null;

  // Tách bunsetsu theo ranh giới trợ từ / dấu phẩy phổ biến
  const boundaryRe = /([^、。]+?(?:、|は|が|を|に|で|へ|と|から|まで|も|の|て))/g;
  const rawTokens: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = boundaryRe.exec(clean);
  while (match !== null) {
    if (match.index > lastIndex) {
      rawTokens.push(clean.slice(lastIndex, match.index));
    }
    rawTokens.push(match[1]);
    lastIndex = boundaryRe.lastIndex;
    match = boundaryRe.exec(clean);
  }
  if (lastIndex < clean.length) {
    rawTokens.push(clean.slice(lastIndex));
  }

  // Gộp các mảnh quá ngắn (<2 ký tự) vào mảnh trước đó
  const merged: string[] = [];
  for (const tok of rawTokens) {
    const t = tok.trim();
    if (!t) continue;
    if (merged.length > 0 && (t.length <= 1 || /^[、。]$/.test(t))) {
      merged[merged.length - 1] += t;
    } else {
      merged.push(t);
    }
  }

  if (merged.length < 5) return null;

  // Lấy 4 cụm liên tiếp ở giữa câu làm 4 mảnh ghép ★, giữ phần đầu làm before và phần đuôi làm after
  const startIdx = merged.length >= 6 ? 1 : 0;
  const endIdx = startIdx + 4;
  if (endIdx > merged.length) return null;

  const chunks = merged.slice(startIdx, endIdx);
  // Đảm bảo 4 cụm khác nhau hoàn toàn và độ dài hợp lý (2–11 ký tự)
  const uniqueChunks = new Set(chunks);
  if (uniqueChunks.size !== 4) return null;
  if (chunks.some((c) => c.length < 2 || c.length > 12)) return null;

  const before = merged.slice(0, startIdx).join("");
  const after = merged.slice(endIdx).join("");
  // Cần ít nhất phần đầu hoặc phần đuôi làm neo câu
  if (!before && !after) return null;

  return {
    before,
    orderedChunks: [chunks[0], chunks[1], chunks[2], chunks[3]],
    after,
  };
}

function buildKanjiReadingDetail(
  fullSentenceJp: string | undefined,
  word: string,
  reading: string,
  meaning: string,
  translationVi: string | undefined,
  options: string[],
  correctIndex: number
): StructuredExplanation {
  const optionAnalyses: OptionAnalysisItem[] = options.map((opt, idx) =>
    idx === correctIndex
      ? {
          option: opt,
          isCorrect: true,
          reason: `Cách đọc chuẩn của 「${word}」 (${meaning}).`,
        }
      : {
          option: opt,
          isCorrect: false,
          reason: diagnosePhoneticTrapError(reading, opt),
        }
  );
  return {
    fullSentenceJp,
    readingGuide: `${word} ＝ ${reading}`,
    sentenceMeaningVi: translationVi,
    coreReason: `「${word}」 đọc đúng là 「${reading}」 (${meaning}).`,
    optionAnalyses,
  };
}

function buildKanjiWritingDetail(
  fullSentenceJp: string | undefined,
  word: string,
  reading: string,
  meaning: string,
  translationVi: string | undefined,
  options: string[],
  correctIndex: number,
  lesson: LessonData
): StructuredExplanation {
  const optionAnalyses: OptionAnalysisItem[] = options.map((opt, idx) =>
    idx === correctIndex
      ? {
          option: opt,
          isCorrect: true,
          reading,
          reason: `Chữ Hán viết chuẩn cho 「${reading}」 (${meaning}).`,
        }
      : {
          option: opt,
          isCorrect: false,
          reason: diagnoseKanjiWordTrapError(word, opt, lesson.kanji),
        }
  );
  return {
    fullSentenceJp,
    readingGuide: `${word}（${reading}）`,
    sentenceMeaningVi: translationVi,
    coreReason: `「${reading}」 (${meaning}) viết chuẩn bằng Kanji là 「${word}」.`,
    optionAnalyses,
  };
}

// =========================================================================
// MAIN BUILDER: ĐÚNG 30 CÂU CHUẨN JLPT CHO MỖI BÀI HỌC (0% TRÙNG KHO CŨ)
// =========================================================================

const EXAM_CACHE = new Map<string, PracticeExamQuestion[]>();

export function getLessonPracticeExam30(lesson: LessonData): PracticeExamQuestion[] {
  const cacheKey = `${lesson.bookSlug}-L${lesson.lessonNumber}-practice30-v2`;
  const cached = EXAM_CACHE.get(cacheKey);
  if (cached) return cached;

  const rng = createSeededRng(hashSeed(cacheKey));
  const passages = getLessonDokkaiList(lesson.bookSlug, lesson.lessonNumber);
  const dokkaiSentences = extractDokkaiSentences(passages);

  // Trần Kanji đã học tính đến đúng bài hiện tại (KHÔNG bao giờ kéo Kanji bài sau hay ngoài chương trình)
  const book = getBookBySlug(lesson.bookSlug);
  const soCapBook = lesson.bookSlug === "so-trung-cap" ? getBookBySlug("so-cap") : undefined;
  const taughtKanjiUpToHere = new Set<string>([
    ...(soCapBook ? soCapBook.lessons.flatMap((l) => l.kanji.map((k) => k.char)) : []),
    ...(book
      ? book.lessons
          .filter((l) => l.lessonNumber <= lesson.lessonNumber)
          .flatMap((l) => l.kanji.map((k) => k.char))
      : lesson.kanji.map((k) => k.char)),
  ]);

  const { strictLessonVocab, strictLessonKanjiWords } = collectStrictLessonPools(
    lesson,
    taughtKanjiUpToHere
  );
  const strictVocabWordSet = new Set(strictLessonVocab.map((w) => w.word));
  // KHOÁ CHẶT: chỉ dùng danh sách chữ Hán được dạy chính thức trong `lesson.kanji` của bài này!
  const lessonKanjiChars = Array.from(new Set(lesson.kanji.map((k) => k.char)));
  const strictLessonKanjiSet = new Set(lessonKanjiChars);
  // KHOÁ CHẶT: chỉ so khớp theo `g.pattern` (tuyệt đối không khớp `g.explanation` hay `g.meaning`)
  const strictGrammarPatterns = lesson.grammar
    .map((g) => g.pattern.replace(/[～〜・\s]/g, ""))
    .join(" | ");
  const dialogueLines = (lesson.dialogues ?? []).flatMap((track) => track.lines);

  const usedWords = new Set<string>();
  const usedSentences = new Set<string>();
  const allQuestions: PracticeExamQuestion[] = [];

  /** Tìm 1 câu MỚI chưa dùng cho từ `word` (ưu tiên PRACTICE_FRESH_SENTENCES → Dokkai của chính bài học) */
  const findFreshSentenceForWord = (
    word: string
  ): { before: string; after: string; translationVi: string; fullJp: string } | null => {
    const fresh = PRACTICE_FRESH_SENTENCES[word];
    if (fresh) {
      const fullJp = `${fresh.before}${word}${fresh.after}`;
      if (!usedSentences.has(fullJp)) {
        return {
          before: fresh.before,
          after: fresh.after,
          translationVi: fresh.translationVi,
          fullJp,
        };
      }
    }
    for (const ds of dokkaiSentences) {
      if (usedSentences.has(ds.jp)) continue;
      const idx = findBoundedIndex(ds.jp, word);
      if (idx !== -1) {
        return {
          before: ds.jp.slice(0, idx),
          after: ds.jp.slice(idx + word.length),
          translationVi: ds.vi,
          fullJp: ds.jp,
        };
      }
    }
    if (dialogueLines.length > 0) {
      for (const line of dialogueLines) {
        if (usedSentences.has(line.jp)) continue;
        const idx = findBoundedIndex(line.jp, word);
        if (idx !== -1) {
          return {
            before: line.jp.slice(0, idx),
            after: line.jp.slice(idx + word.length),
            translationVi: line.vi,
            fullJp: line.jp,
          };
        }
      }
    }
    return null;
  };

  // Danh sách từ có Kanji + cách đọc chuẩn THUỘC CHÍNH BẢNG KANJI CỦA BÀI NÀY
  const kanjiWords = seededShuffle(
    strictLessonKanjiWords.filter((w) => w.hasKanji && !KANA_ONLY_RE.test(w.word) && w.reading.length >= 2),
    rng
  );
  // Ưu tiên từ có sẵn câu mới trong PRACTICE_FRESH_SENTENCES hoặc Dokkai
  kanjiWords.sort((a, b) => {
    const aHas = PRACTICE_FRESH_SENTENCES[a.word] ? 2 : dokkaiSentences.some((s) => findBoundedIndex(s.jp, a.word) !== -1) ? 1 : 0;
    const bHas = PRACTICE_FRESH_SENTENCES[b.word] ? 2 : dokkaiSentences.some((s) => findBoundedIndex(s.jp, b.word) !== -1) ? 1 : 0;
    return bHas - aHas;
  });

  // =========================================================================
  // PHẦN 1: 問題1 • ĐỌC KANJI → HIRAGANA (4 CÂU)
  // =========================================================================
  const p1Questions: PracticeExamQuestion[] = [];
  const lessonReadingsPool = Array.from(
    new Set(
      [...strictLessonKanjiWords, ...strictLessonVocab]
        .map((w) => w.reading)
        .filter((r) => r.length >= 2)
    )
  );

  for (const entry of kanjiWords) {
    if (p1Questions.length >= 4) break;
    if (usedWords.has(entry.word)) continue;

    const traps = generatePhoneticTraps(entry.reading, rng);
    const distractors = [
      ...traps,
      ...seededShuffle(
        lessonReadingsPool.filter((r) => r !== entry.reading && Math.abs(r.length - entry.reading.length) <= 2),
        rng
      ),
    ];
    const { options, correctIndex } = buildShuffledOptions(entry.reading, distractors, rng);
    const sent = findFreshSentenceForWord(entry.word);

    usedWords.add(entry.word);
    if (sent) usedSentences.add(sent.fullJp);

    const detail = buildKanjiReadingDetail(
      sent?.fullJp,
      entry.word,
      entry.reading,
      entry.meaning,
      sent?.translationVi,
      options,
      correctIndex
    );

    p1Questions.push({
      id: `${cacheKey}-p1-${p1Questions.length + 1}`,
      number: 0,
      section: "p1_kanji_to_hira",
      badge: "問題1 • Đọc Kanji → Hiragana",
      prompt: sent
        ? "Chọn cách đọc Hiragana ĐÚNG của từ gạch chân trong câu sau:"
        : "Chọn cách đọc Hiragana ĐÚNG của từ sau:",
      sentenceBefore: sent?.before,
      sentenceTarget: sent ? entry.word : undefined,
      sentenceAfter: sent?.after,
      heroMain: sent ? undefined : entry.word,
      speakText: sent ? sent.fullJp : entry.word,
      focusKanjiWord: entry.word,
      options,
      correctIndex,
      isTricky: traps.length >= 2,
      trapNote: traps.length >= 2 ? "Cẩn thận bẫy trường âm, xúc âm 「っ」 và biến âm đục/bán đục." : undefined,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // Fallback bổ sung P1 nếu bài quá ít từ ghép Kanji (lấy từ Kanji đơn trong bài)
  if (p1Questions.length < 4) {
    for (const k of seededShuffle(lesson.kanji, rng)) {
      if (p1Questions.length >= 4) break;
      const rawFirstReading = (k.kunyomi[0] || k.onyomi[0] || "").split(/[、,／/]/)[0]?.replace(/\./g, "") ?? "";
      const reading = cleanReadingBase(rawFirstReading);
      if (!reading || reading.length < 2 || usedWords.has(k.char)) continue;
      const traps = generatePhoneticTraps(reading, rng);
      const { options, correctIndex } = buildShuffledOptions(reading, [...traps, ...lessonReadingsPool], rng);
      usedWords.add(k.char);
      const detail = buildKanjiReadingDetail(undefined, k.char, reading, k.meaning, undefined, options, correctIndex);
      p1Questions.push({
        id: `${cacheKey}-p1-k-${p1Questions.length + 1}`,
        number: 0,
        section: "p1_kanji_to_hira",
        badge: "問題1 • Đọc Kanji → Hiragana",
        prompt: "Chọn cách đọc Hiragana ĐÚNG của chữ Hán sau:",
        heroMain: k.char,
        speakText: reading,
        focusKanjiWord: k.char,
        options,
        correctIndex,
        explanation: detail.coreReason,
        explanationDetail: detail,
      });
    }
  }

  // =========================================================================
  // PHẦN 2: 問題2 • HIRAGANA → CHỌN CHỮ HÁN (5 CÂU)
  // =========================================================================
  const p2Questions: PracticeExamQuestion[] = [];
  const p2UsedWords = new Set<string>();
  const addP2Question = (entry: LessonWordEntry, allowCrossSectionReuse: boolean): boolean => {
    if (p2UsedWords.has(entry.word)) return false;
    if (!allowCrossSectionReuse && usedWords.has(entry.word)) return false;

    const traps = generateCompoundKanjiTraps(entry.word, rng, lessonKanjiChars);
    const sameLengthFallback = strictLessonKanjiWords
      .filter((w) => w.hasKanji && w.word !== entry.word && w.reading !== entry.reading)
      .map((w) => w.word);
    const { options, correctIndex } = buildShuffledOptions(entry.word, [...traps, ...sameLengthFallback], rng);
    const sent = findFreshSentenceForWord(entry.word);

    usedWords.add(entry.word);
    p2UsedWords.add(entry.word);
    if (sent) usedSentences.add(sent.fullJp);

    const detail = buildKanjiWritingDetail(
      sent?.fullJp,
      entry.word,
      entry.reading,
      entry.meaning,
      sent?.translationVi,
      options,
      correctIndex,
      lesson
    );

    p2Questions.push({
      id: `${cacheKey}-p2-${p2Questions.length + 1}`,
      number: 0,
      section: "p2_hira_to_kanji",
      badge: "問題2 • Hiragana → Chữ Hán",
      prompt: sent
        ? "Chọn chữ Hán viết ĐÚNG cho phần gạch chân trong câu sau:"
        : "Chọn chữ Hán viết ĐÚNG cho cách đọc sau:",
      sentenceBefore: sent?.before,
      sentenceTarget: sent ? entry.reading : undefined,
      sentenceAfter: sent?.after,
      heroMain: sent ? undefined : entry.reading,
      speakText: sent ? sent.fullJp : entry.reading,
      focusKanjiWord: entry.word,
      options,
      correctIndex,
      isTricky: traps.length >= 2,
      trapNote: traps.length >= 2 ? "Soi kỹ từng nét và bộ thủ để tránh bẫy chữ Hán gần giống." : undefined,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
    return true;
  };

  for (const entry of kanjiWords) {
    if (p2Questions.length >= 5) break;
    addP2Question(entry, false);
  }
  if (p2Questions.length < 5) {
    for (const entry of kanjiWords) {
      if (p2Questions.length >= 5) break;
      addP2Question(entry, true);
    }
  }

  // =========================================================================
  // PHẦN 3: SO SÁNH & PHÂN BIỆT CHỮ HÁN GẦN GIỐNG NÉT (4 CÂU)
  // =========================================================================
  const p3Questions: PracticeExamQuestion[] = [];

  // Priority 1: Câu so sánh Kanji thiết kế riêng — CHỈ lấy khi ĐÁP ÁN ĐÚNG thực sự thuộc `lesson.kanji` của bài này!
  const matchedComparisons = seededShuffle(
    PRACTICE_FRESH_KANJI_COMPARISONS.filter((item) => {
      const answerKanji = item.options[item.correctIndex];
      return (
        strictLessonKanjiSet.has(answerKanji) &&
        item.matchKanji.some((k) => strictLessonKanjiSet.has(k))
      );
    }),
    rng
  );

  for (const item of matchedComparisons) {
    if (p3Questions.length >= 4) break;
    const correctBlank = item.options[item.correctIndex];
    const fullJp = `${item.before}${correctBlank}${item.after}`;
    if (usedSentences.has(fullJp)) continue;

    // Trộn lại 4 phương án cùng với 4 lý do tương ứng
    const indexed = item.options.map((opt, idx) => ({
      opt,
      reason: item.optionReasons[idx],
      isCorrect: idx === item.correctIndex,
    }));
    const shuffled = seededShuffle(indexed, rng);
    const options = shuffled.map((x) => x.opt);
    const correctIndex = shuffled.findIndex((x) => x.isCorrect);

    usedSentences.add(fullJp);
    usedWords.add(item.targetWord);

    const detail: StructuredExplanation = {
      fullSentenceJp: fullJp,
      readingGuide: `${item.targetWord}（${item.reading}）`,
      sentenceMeaningVi: item.translationVi,
      coreReason: item.compareNote,
      optionAnalyses: shuffled.map((x) => ({
        option: x.opt,
        isCorrect: x.isCorrect,
        reason: x.reason,
      })),
    };

    p3Questions.push({
      id: `${cacheKey}-p3-c-${item.id}`,
      number: 0,
      section: "p3_kanji_compare",
      badge: "So sánh chữ Hán gần giống nét",
      prompt: "So sánh kỹ các chữ Hán gần giống nét và chọn từ ĐÚNG điền vào chỗ trống:",
      sentenceBefore: item.before,
      sentenceAfter: item.after,
      isBlank: true,
      speakText: fullJp,
      focusKanjiWord: item.targetWord,
      options,
      correctIndex,
      isTricky: true,
      trapNote: "4 phương án có bộ thủ và nét viết rất dễ nhầm — cần đối chiếu đúng ngữ cảnh câu.",
      explanation: item.compareNote,
      explanationDetail: detail,
    });
  }

  // Priority 2: Tạo câu so sánh mặt chữ từ câu mới/Dokkai của CHÍNH bài học (điền chỗ trống + 3 bẫy gần giống nét)
  for (const entry of kanjiWords) {
    if (p3Questions.length >= 4) break;
    if (usedWords.has(entry.word)) continue;
    const sent = findFreshSentenceForWord(entry.word);
    if (!sent) continue;

    const traps = generateCompoundKanjiTraps(entry.word, rng, lessonKanjiChars);
    if (traps.length < 3) continue;

    const { options, correctIndex } = buildShuffledOptions(entry.word, traps, rng);
    usedWords.add(entry.word);
    usedSentences.add(sent.fullJp);

    const detail = buildKanjiWritingDetail(
      sent.fullJp,
      entry.word,
      entry.reading,
      entry.meaning,
      sent.translationVi,
      options,
      correctIndex,
      lesson
    );

    p3Questions.push({
      id: `${cacheKey}-p3-s-${p3Questions.length + 1}`,
      number: 0,
      section: "p3_kanji_compare",
      badge: "So sánh chữ Hán gần giống nét",
      prompt: "So sánh kỹ mặt chữ gần giống nét và chọn chữ Hán ĐÚNG điền vào chỗ trống:",
      sentenceBefore: sent.before,
      sentenceAfter: sent.after,
      isBlank: true,
      speakText: sent.fullJp,
      focusKanjiWord: entry.word,
      options,
      correctIndex,
      isTricky: true,
      trapNote: "Các phương án sai đã bị tráo 1 chữ Hán gần giống nét.",
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // Priority 3: So sánh trực tiếp 4 chữ Hán đơn gần giống nét từ bảng Kanji của bài (KHÔNG gợi ý bộ thủ)
  for (const k of seededShuffle(lesson.kanji, rng)) {
    if (p3Questions.length >= 4) break;
    if (usedWords.has(k.char)) continue;
    const lookAlikes = getLookAlikeKanji(k.char, rng, lessonKanjiChars);
    if (lookAlikes.length < 3) continue;
    const { options, correctIndex } = buildShuffledOptions(k.char, lookAlikes, rng);
    usedWords.add(k.char);

    const optionAnalyses: OptionAnalysisItem[] = options.map((opt, idx) => {
      if (idx === correctIndex) {
        return {
          option: opt,
          isCorrect: true,
          reading: `${k.hanViet} — ${k.meaning}`,
          reason: `Đáp án đúng: chữ 「${k.char}」 (${k.hanViet}) mang nghĩa "${k.meaning}".`,
        };
      }
      const an = getBookWordKanjiAnatomy(opt, undefined, lesson.kanji)[0];
      return {
        option: opt,
        isCorrect: false,
        reading: an && an.hanViet !== "KANJI" ? `${an.hanViet} — ${an.meaning}` : undefined,
        reason:
          an && an.hanViet !== "KANJI"
            ? `Chữ 「${opt}」 là ${an.hanViet} (${an.meaning}), chỉ giống nét bên ngoài với 「${k.char}」.`
            : `Chữ 「${opt}」 khác nét/bộ thủ và khác nghĩa với 「${k.char}」.`,
      };
    });

    const detail: StructuredExplanation = {
      readingGuide: `${k.char}（${k.hanViet}）`,
      coreReason: `Trong 4 chữ gần giống nét, 「${k.char}」 (${k.hanViet}) mang nghĩa "${k.meaning}".`,
      optionAnalyses,
    };

    p3Questions.push({
      id: `${cacheKey}-p3-k-${p3Questions.length + 1}`,
      number: 0,
      section: "p3_kanji_compare",
      badge: "So sánh chữ Hán gần giống nét",
      prompt: `So sánh 4 chữ Hán gần giống nét dưới đây và chọn chữ mang nghĩa 「${k.meaning}」:`,
      focusKanjiWord: k.char,
      options,
      correctIndex,
      isTricky: true,
      trapNote: "Phân biệt chính xác nét viết của 4 chữ Kanji dễ nhìn nhầm.",
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // =========================================================================
  // PHẦN 4: 問題3 • TỪ VỰNG THEO NGỮ CẢNH (5 CÂU — 100% TỪ `lesson.vocab`)
  // =========================================================================
  const p4Questions: PracticeExamQuestion[] = [];
  const vocabCandidates = seededShuffle(strictLessonVocab, rng);
  vocabCandidates.sort((a, b) => {
    const aHas = PRACTICE_FRESH_SENTENCES[a.word] ? 2 : dokkaiSentences.some((s) => findBoundedIndex(s.jp, a.word) !== -1) ? 1 : 0;
    const bHas = PRACTICE_FRESH_SENTENCES[b.word] ? 2 : dokkaiSentences.some((s) => findBoundedIndex(s.jp, b.word) !== -1) ? 1 : 0;
    return bHas - aHas;
  });

  const addVocabContextQuestion = (entry: LessonWordEntry, allowReuseWord: boolean): boolean => {
    if (!allowReuseWord && usedWords.has(entry.word)) return false;
    const sent = findFreshSentenceForWord(entry.word);
    if (!sent) return false;

    const sameKindDistractors = seededShuffle(
      strictLessonVocab
        .filter((w) => w.word !== entry.word && w.reading !== entry.reading && w.morphKind === entry.morphKind)
        .map((w) => w.word),
      rng
    );
    const otherDistractors = seededShuffle(
      strictLessonVocab
        .filter((w) => w.word !== entry.word && w.reading !== entry.reading)
        .map((w) => w.word),
      rng
    );

    const pool = [...sameKindDistractors, ...otherDistractors];
    if (pool.length < 3) return false;

    const { options, correctIndex } = buildShuffledOptions(entry.word, pool, rng);
    usedWords.add(entry.word);
    usedSentences.add(sent.fullJp);

    const wordMap = new Map(strictLessonVocab.map((w) => [w.word, w]));
    const optionAnalyses: OptionAnalysisItem[] = options.map((opt, idx) => {
      const meta = wordMap.get(opt);
      if (idx === correctIndex) {
        return {
          option: opt,
          isCorrect: true,
          reading: entry.reading,
          reason: `Hợp ngữ cảnh nhất: 「${entry.word}」 (${entry.meaning}).`,
        };
      }
      return {
        option: opt,
        isCorrect: false,
        reading: meta?.reading,
        reason: meta
          ? `「${opt}」 nghĩa là "${meta.meaning}", không khớp với ngữ cảnh câu.`
          : `Không phù hợp với ngữ cảnh của câu.`,
      };
    });

    const detail: StructuredExplanation = {
      fullSentenceJp: sent.fullJp,
      readingGuide: `${entry.word}（${entry.reading}）`,
      sentenceMeaningVi: sent.translationVi,
      coreReason: `Điền 「${entry.word}」 (${entry.meaning}) mới hợp logic ngữ cảnh câu.`,
      optionAnalyses,
    };

    p4Questions.push({
      id: `${cacheKey}-p4-${p4Questions.length + 1}`,
      number: 0,
      section: "p4_vocab_context",
      badge: "問題3 • Điền từ theo ngữ cảnh",
      prompt: "Chọn từ vựng thích hợp nhất để điền vào chỗ trống （　　　）:",
      sentenceBefore: sent.before,
      sentenceAfter: sent.after,
      isBlank: true,
      speakText: sent.fullJp,
      focusKanjiWord: entry.hasKanji ? entry.word : undefined,
      options,
      correctIndex,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
    return true;
  };

  for (const entry of vocabCandidates) {
    if (p4Questions.length >= 5) break;
    addVocabContextQuestion(entry, false);
  }
  if (p4Questions.length < 5) {
    for (const entry of vocabCandidates) {
      if (p4Questions.length >= 5) break;
      addVocabContextQuestion(entry, true);
    }
  }

  // =========================================================================
  // PHẦN 5: 問題4 • TỪ CÙNG NGHĨA / DIỄN ĐẠT TƯƠNG ĐƯƠNG (4 CÂU — 100% TỪ `lesson.vocab`)
  // =========================================================================
  const p5Questions: PracticeExamQuestion[] = [];
  const p5UsedWords = new Set<string>();

  // Priority 1: Câu đồng nghĩa mới toanh — CHỈ khớp trực tiếp với từ mục tiêu thuộc `lesson.vocab` của bài
  const matchedSynonyms = seededShuffle(
    PRACTICE_FRESH_SYNONYMS.filter((item) =>
      item.matchWords.some((mw) => strictVocabWordSet.has(mw))
    ),
    rng
  );

  for (const item of matchedSynonyms) {
    if (p5Questions.length >= 4) break;
    const fullJp = `${item.before}${item.target}${item.after}`;
    if (usedSentences.has(fullJp) || p5UsedWords.has(item.target)) continue;

    const indexed = item.options.map((opt, idx) => ({
      opt,
      isCorrect: idx === item.correctIndex,
    }));
    const shuffled = seededShuffle(indexed, rng);
    const options = shuffled.map((x) => x.opt);
    const correctIndex = shuffled.findIndex((x) => x.isCorrect);

    usedSentences.add(fullJp);
    p5UsedWords.add(item.target);

    const detail: StructuredExplanation = {
      fullSentenceJp: fullJp,
      sentenceMeaningVi: item.translationVi,
      coreReason: item.explanation,
      optionAnalyses: shuffled.map((x) => ({
        option: x.opt,
        isCorrect: x.isCorrect,
        reason: x.isCorrect
          ? `Cách diễn đạt đồng nghĩa chính xác với 「${item.target}」.`
          : `「${x.opt}」 mang sắc thái/ý nghĩa khác với 「${item.target}」 trong câu này.`,
      })),
    };

    p5Questions.push({
      id: `${cacheKey}-p5-syn-${item.id}`,
      number: 0,
      section: "p5_synonym",
      badge: "問題4 • Từ cùng nghĩa",
      prompt: "Chọn từ/cụm từ có nghĩa GẦN NHẤT với phần gạch chân trong câu sau:",
      sentenceBefore: item.before,
      sentenceTarget: item.target,
      sentenceAfter: item.after,
      speakText: fullJp,
      focusKanjiWord: hasKanji(item.target) ? item.target : undefined,
      options,
      correctIndex,
      explanation: item.explanation,
      explanationDetail: detail,
    });
  }

  // Priority 2: Ghép câu mới/Dokkai của bài + FRESH_JP_SYNONYM_MAP (100% tiếng Nhật ↔ tiếng Nhật)
  for (const entry of vocabCandidates) {
    if (p5Questions.length >= 4) break;
    if (p5UsedWords.has(entry.word)) continue;
    const synSpec = FRESH_JP_SYNONYM_MAP[entry.word];
    if (!synSpec) continue;
    const sent = findFreshSentenceForWord(entry.word);
    if (!sent) continue;

    const { options, correctIndex } = buildShuffledOptions(
      synSpec.correct,
      synSpec.distractors,
      rng
    );
    usedSentences.add(sent.fullJp);
    p5UsedWords.add(entry.word);

    const detail: StructuredExplanation = {
      fullSentenceJp: sent.fullJp,
      readingGuide: `${entry.word}（${entry.reading}）`,
      sentenceMeaningVi: sent.translationVi,
      coreReason: synSpec.note,
      optionAnalyses: options.map((opt, idx) => ({
        option: opt,
        isCorrect: idx === correctIndex,
        reason:
          idx === correctIndex
            ? `Gần nghĩa nhất với 「${entry.word}」 (${entry.meaning}).`
            : `Không đồng nghĩa với 「${entry.word}」.`,
      })),
    };

    p5Questions.push({
      id: `${cacheKey}-p5-jp-${p5Questions.length + 1}`,
      number: 0,
      section: "p5_synonym",
      badge: "問題4 • Từ cùng nghĩa",
      prompt: "Chọn cách diễn đạt tiếng Nhật có nghĩa GẦN NHẤT với phần gạch chân:",
      sentenceBefore: sent.before,
      sentenceTarget: entry.word,
      sentenceAfter: sent.after,
      speakText: sent.fullJp,
      focusKanjiWord: entry.hasKanji ? entry.word : undefined,
      options,
      correctIndex,
      explanation: synSpec.note,
      explanationDetail: detail,
    });
  }

  // Priority 3: Nếu vẫn thiếu đủ 4 câu đồng nghĩa, lấy câu Dokkai/mới của CHÍNH bài học để chọn cách diễn đạt nghĩa đúng
  for (const entry of vocabCandidates) {
    if (p5Questions.length >= 4) break;
    if (p5UsedWords.has(entry.word)) continue;
    if (!entry.meaning || entry.meaning.length < 2) continue;
    const sent = findFreshSentenceForWord(entry.word);
    const otherMeanings = seededShuffle(
      strictLessonVocab
        .filter((w) => w.word !== entry.word && w.meaning !== entry.meaning && w.meaning.length >= 2)
        .map((w) => w.meaning),
      rng
    );
    if (otherMeanings.length < 3) continue;
    const { options, correctIndex } = buildShuffledOptions(entry.meaning, otherMeanings, rng);
    p5UsedWords.add(entry.word);
    if (sent) usedSentences.add(sent.fullJp);

    const detail: StructuredExplanation = {
      fullSentenceJp: sent?.fullJp,
      readingGuide: `${entry.word}（${entry.reading}）`,
      sentenceMeaningVi: sent?.translationVi,
      coreReason: `Trong câu này, 「${entry.word}」 (${entry.reading}) mang nghĩa tương đương với "${entry.meaning}".`,
      optionAnalyses: options.map((opt, idx) => ({
        option: opt,
        isCorrect: idx === correctIndex,
        reason:
          idx === correctIndex
            ? `Đúng nghĩa của 「${entry.word}」.`
            : `Đây là nghĩa của từ khác trong bài, không phải của 「${entry.word}」.`,
      })),
    };

    p5Questions.push({
      id: `${cacheKey}-p5-ctx-${p5Questions.length + 1}`,
      number: 0,
      section: "p5_synonym",
      badge: "問題4 • Diễn đạt tương đương",
      prompt: sent
        ? "Chọn cách diễn đạt nghĩa GẦN NHẤT với phần gạch chân trong câu sau:"
        : "Chọn cách diễn đạt nghĩa ĐÚNG của từ sau:",
      sentenceBefore: sent?.before,
      sentenceTarget: sent ? entry.word : undefined,
      sentenceAfter: sent?.after,
      heroMain: sent ? undefined : entry.word,
      speakText: sent ? sent.fullJp : entry.word,
      focusKanjiWord: entry.hasKanji ? entry.word : undefined,
      options,
      correctIndex,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // =========================================================================
  // PHẦN 6: NGỮ PHÁP 問題1 • CHỌN DẠNG NGỮ PHÁP & CHIA THỂ (5 CÂU)
  // =========================================================================
  const p6Questions: PracticeExamQuestion[] = [];

  // Priority 1: Câu ngữ pháp mới toanh trong PRACTICE_FRESH_GRAMMAR_MCQS — CHỈ khớp `lesson.grammar.pattern`
  const matchedGrammarMcqs = seededShuffle(
    PRACTICE_FRESH_GRAMMAR_MCQS.filter((item) =>
      isGrammarTargetInLesson(item.matchKeywords, strictGrammarPatterns)
    ),
    rng
  );

  for (const item of matchedGrammarMcqs) {
    if (p6Questions.length >= 5) break;
    const correctAns = item.options[item.correctIndex];
    const fullJp = `${item.before}${correctAns}${item.after}`;
    if (usedSentences.has(fullJp)) continue;

    const { options, correctIndex } = buildShuffledOptions(
      correctAns,
      item.options.filter((_, idx) => idx !== item.correctIndex),
      rng
    );
    usedSentences.add(fullJp);

    const detail: StructuredExplanation = {
      fullSentenceJp: fullJp,
      sentenceMeaningVi: item.translationVi,
      coreReason: item.explanation,
      optionAnalyses: options.map((opt, idx) => ({
        option: opt,
        isCorrect: idx === correctIndex,
        reason:
          idx === correctIndex
            ? `Đúng cấu trúc ngữ pháp của câu: ${item.explanation}`
            : `「${opt}」 không phù hợp về chia thể hoặc ý nghĩa liên kết trong câu này.`,
      })),
    };

    p6Questions.push({
      id: `${cacheKey}-p6-g-${item.id}`,
      number: 0,
      section: "p6_grammar_mcq",
      badge: "Ngữ pháp 問題1 • Chọn dạng ngữ pháp",
      prompt: "Chọn mẫu ngữ pháp / dạng chia thể ĐÚNG điền vào chỗ trống （　　　）:",
      sentenceBefore: item.before,
      sentenceAfter: item.after,
      isBlank: true,
      speakText: fullJp,
      options,
      correctIndex,
      isTricky: true,
      explanation: item.explanation,
      explanationDetail: detail,
    });
  }

  // Priority 2: Trích câu ngữ pháp trực tiếp từ Dokkai / hội thoại của CHÍNH bài học — CHỈ khớp mẫu có trong `lesson.grammar`
  const usedGrammarPatterns = new Set<string>();
  const lessonSentencePool: Array<{ jp: string; vi: string }> = [
    ...seededShuffle(dokkaiSentences, rng).map((d) => ({ jp: d.jp, vi: d.vi })),
    ...seededShuffle(dialogueLines, rng).map((d) => ({ jp: d.jp, vi: d.vi })),
  ];
  for (const ds of lessonSentencePool) {
    if (p6Questions.length >= 5) break;
    if (usedSentences.has(ds.jp)) continue;

    let matchedTarget: (typeof DOKKAI_GRAMMAR_TARGETS)[number] | null = null;
    for (const target of DOKKAI_GRAMMAR_TARGETS) {
      if (usedGrammarPatterns.has(target.pattern)) continue;
      if (!isGrammarTargetInLesson(target.lessonKeywords, strictGrammarPatterns)) continue;
      const idx = ds.jp.indexOf(target.pattern);
      if (idx <= 1) continue;
      // Chặn cắt ngang cụm dài hơn (VD: không cắt 「てもいいです」 trong 「なくてもいいです」, không cắt 「から、」 trong 「てから、」, không cắt 「ように」 trong 「ようになりました」)
      if (target.pattern.startsWith("ても") && ds.jp.slice(Math.max(0, idx - 2), idx) === "なく") {
        continue;
      }
      const matchEnd = idx + target.pattern.length;
      const insideLongerTarget = DOKKAI_GRAMMAR_TARGETS.some((longer) => {
        if (longer.pattern.length <= target.pattern.length) return false;
        const lIdx = ds.jp.indexOf(longer.pattern);
        if (lIdx === -1) return false;
        return lIdx <= idx && lIdx + longer.pattern.length >= matchEnd;
      });
      if (insideLongerTarget) continue;
      matchedTarget = target;
      break;
    }
    if (!matchedTarget) continue;

    const idx = ds.jp.indexOf(matchedTarget.pattern);
    const before = ds.jp.slice(0, idx);
    const after = ds.jp.slice(idx + matchedTarget.pattern.length);
    const extraDistractors = getConfusableGrammarDistractors(
      matchedTarget.pattern,
      matchedTarget.distractors,
      rng
    );
    const { options, correctIndex } = buildShuffledOptions(
      matchedTarget.pattern,
      [...matchedTarget.distractors, ...extraDistractors],
      rng
    );

    usedGrammarPatterns.add(matchedTarget.pattern);
    usedSentences.add(ds.jp);

    const detail: StructuredExplanation = {
      fullSentenceJp: ds.jp,
      sentenceMeaningVi: ds.vi,
      coreReason: matchedTarget.note,
      optionAnalyses: options.map((opt, oIdx) => ({
        option: opt,
        isCorrect: oIdx === correctIndex,
        reason:
          oIdx === correctIndex
            ? matchedTarget.note
            : `「${opt}」 làm sai nghĩa hoặc sai kết hợp ngữ pháp của câu gốc.`,
      })),
    };

    p6Questions.push({
      id: `${cacheKey}-p6-dk-${p6Questions.length + 1}`,
      number: 0,
      section: "p6_grammar_mcq",
      badge: "Ngữ pháp 問題1 • Chọn dạng ngữ pháp",
      prompt: "Chọn mẫu ngữ pháp / trợ từ thích hợp nhất điền vào chỗ trống （　　　）:",
      sentenceBefore: before,
      sentenceAfter: after,
      isBlank: true,
      speakText: ds.jp,
      options,
      correctIndex,
      explanation: matchedTarget.note,
      explanationDetail: detail,
    });
  }

  // Priority 3: Trích trợ từ cơ bản N5 từ Dokkai / hội thoại của CHÍNH bài học (KHÔNG dùng より/ほど/しか vượt cấp)
  const particleFallbacks: Array<{ token: string; distractors: [string, string, string]; note: string }> = [
    { token: "で", distractors: ["に", "を", "へ"], note: "Trợ từ 「で」 chỉ nơi diễn ra hành động, phương tiện hoặc nguyên nhân." },
    { token: "に", distractors: ["を", "で", "は"], note: "Trợ từ 「に」 chỉ thời điểm cụ thể, đích đến hoặc đối tượng hướng tới." },
    { token: "を", distractors: ["が", "に", "で"], note: "Trợ từ 「を」 đánh dấu tân ngữ trực tiếp của ngoại động từ." },
    { token: "から", distractors: ["まで", "で", "に"], note: "「から」 chỉ mốc bắt đầu hoặc nguyên nhân." },
    { token: "まで", distractors: ["から", "で", "に"], note: "「まで」 chỉ mốc kết thúc về thời gian hoặc không gian." },
    { token: "は", distractors: ["を", "に", "で"], note: "Trợ từ 「は」 đánh dấu chủ đề chính của câu." },
    { token: "が", distractors: ["を", "に", "で"], note: "Trợ từ 「が」 đánh dấu chủ ngữ hoặc đối tượng của tính từ / năng lực." },
  ];

  if (p6Questions.length < 5) {
    for (const ds of lessonSentencePool) {
      if (p6Questions.length >= 5) break;
      if (usedSentences.has(ds.jp)) continue;
      for (const pf of particleFallbacks) {
        if (p6Questions.length >= 5) break;
        const idx = ds.jp.indexOf(pf.token);
        if (idx <= 1 || idx >= ds.jp.length - 3) continue;
        // Bảo đảm ký tự ngay trước là danh từ/Kanji và ngay sau không phải là phần ghép của từ khác
        const prev = ds.jp[idx - 1];
        const next = ds.jp[idx + pf.token.length];
        if (!CJK_RE.test(prev) || /[すしはも]/.test(next)) continue;

        const before = ds.jp.slice(0, idx);
        const after = ds.jp.slice(idx + pf.token.length);
        const { options, correctIndex } = buildShuffledOptions(pf.token, pf.distractors, rng);
        usedSentences.add(ds.jp);

        const detail: StructuredExplanation = {
          fullSentenceJp: ds.jp,
          sentenceMeaningVi: ds.vi,
          coreReason: pf.note,
          optionAnalyses: options.map((opt, oIdx) => ({
            option: opt,
            isCorrect: oIdx === correctIndex,
            reason: oIdx === correctIndex ? pf.note : `Trợ từ 「${opt}」 không phù hợp vai trò ngữ pháp ở vị trí này.`,
          })),
        };

        p6Questions.push({
          id: `${cacheKey}-p6-pt-${p6Questions.length + 1}`,
          number: 0,
          section: "p6_grammar_mcq",
          badge: "Ngữ pháp 問題1 • Trợ từ & Cấu trúc",
          prompt: "Chọn trợ từ thích hợp nhất điền vào chỗ trống （　　　）:",
          sentenceBefore: before,
          sentenceAfter: after,
          isBlank: true,
          speakText: ds.jp,
          options,
          correctIndex,
          explanation: pf.note,
          explanationDetail: detail,
        });
        break;
      }
    }
  }

  // =========================================================================
  // PHẦN 7: NGỮ PHÁP 問題2 • SẮP XẾP CÂU TÌM DẤU ★ (3 CÂU)
  // =========================================================================
  const p7Questions: PracticeExamQuestion[] = [];

  // Priority 1: Câu ★ mới toanh trong PRACTICE_FRESH_GRAMMAR_STARS — CHỈ khớp `lesson.grammar.pattern`
  const matchedStars = seededShuffle(
    PRACTICE_FRESH_GRAMMAR_STARS.filter((item) =>
      isGrammarTargetInLesson(item.matchKeywords, strictGrammarPatterns)
    ),
    rng
  );

  for (const item of matchedStars) {
    if (p7Questions.length >= 3) break;
    const fullJp = `${item.before}${item.orderedChunks.join("")}${item.after}`;
    if (usedSentences.has(fullJp)) continue;

    const starAnswer = item.orderedChunks[item.starSlot];
    const shuffledOptions = seededShuffle([...item.orderedChunks], rng);
    const correctIndex = shuffledOptions.indexOf(starAnswer);

    usedSentences.add(fullJp);

    const orderDisplay = item.orderedChunks
      .map((chunk, idx) => (idx === item.starSlot ? `【★ ${chunk}】` : chunk))
      .join(" → ");

    const detail: StructuredExplanation = {
      fullSentenceJp: fullJp,
      readingGuide: `Thứ tự đúng: ${orderDisplay}`,
      sentenceMeaningVi: item.translationVi,
      coreReason: `${item.explanation} Do đó vị trí ★ là 「${starAnswer}」.`,
      optionAnalyses: shuffledOptions.map((opt, idx) => {
        const pos = item.orderedChunks.indexOf(opt) + 1;
        return {
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đứng ở vị trí số ${pos} — đúng ngay dấu ★.`
              : `Đứng ở vị trí số ${pos} trong câu hoàn chỉnh (không phải vị trí ★).`,
        };
      }),
    };

    p7Questions.push({
      id: `${cacheKey}-p7-st-${item.id}`,
      number: 0,
      section: "p7_grammar_star",
      badge: "Ngữ pháp 問題2 • Sắp xếp câu ★",
      prompt: "Sắp xếp 4 cụm từ vào các ô trống sao cho thành câu đúng và chọn cụm nằm ở vị trí ★:",
      sentenceBefore: item.before,
      sentenceAfter: item.after,
      isStarOrder: true,
      starSlot: item.starSlot,
      speakText: fullJp,
      options: shuffledOptions,
      correctIndex,
      isTricky: true,
      trapNote: "Xác định cụm chốt liên kết trực tiếp với phần trước hoặc phần sau dấu gạch ngang.",
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // Priority 2: Tách câu tự nhiên từ 2 bài đọc hiểu JLPT của CHÍNH bài học để dựng câu ★ chuẩn
  for (const ds of seededShuffle(dokkaiSentences, rng)) {
    if (p7Questions.length >= 3) break;
    if (usedSentences.has(ds.jp)) continue;
    const split = splitSentenceIntoStarChunks(ds.jp);
    if (!split) continue;

    const starSlot = (Math.floor(rng() * 4) as 0 | 1 | 2 | 3);
    const starAnswer = split.orderedChunks[starSlot];
    const shuffledOptions = seededShuffle([...split.orderedChunks], rng);
    const correctIndex = shuffledOptions.indexOf(starAnswer);

    usedSentences.add(ds.jp);

    const orderDisplay = split.orderedChunks
      .map((chunk, idx) => (idx === starSlot ? `【★ ${chunk}】` : chunk))
      .join(" → ");

    const detail: StructuredExplanation = {
      fullSentenceJp: ds.jp,
      readingGuide: `Thứ tự đúng: ${orderDisplay}`,
      sentenceMeaningVi: ds.vi,
      coreReason: `Sắp xếp theo thứ tự tự nhiên: ${orderDisplay}. Cụm ở vị trí ★ là 「${starAnswer}」.`,
      optionAnalyses: shuffledOptions.map((opt, idx) => {
        const pos = split.orderedChunks.indexOf(opt) + 1;
        return {
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đứng ở vị trí số ${pos} — đúng dấu ★.`
              : `Đứng ở vị trí số ${pos} trong câu hoàn chỉnh.`,
        };
      }),
    };

    p7Questions.push({
      id: `${cacheKey}-p7-dk-${p7Questions.length + 1}`,
      number: 0,
      section: "p7_grammar_star",
      badge: "Ngữ pháp 問題2 • Sắp xếp câu ★",
      prompt: "Sắp xếp 4 cụm từ vào các ô trống sao cho thành câu đúng và chọn cụm nằm ở vị trí ★:",
      sentenceBefore: split.before,
      sentenceAfter: split.after,
      isStarOrder: true,
      starSlot,
      speakText: ds.jp,
      options: shuffledOptions,
      correctIndex,
      isTricky: true,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // Fallback nhẹ cho P7 nếu bài có rất ít câu Dokkai đủ dài (tách câu hội thoại của CHÍNH bài học)
  if (p7Questions.length < 3 && dialogueLines.length > 0) {
    for (const line of seededShuffle(dialogueLines, rng)) {
      if (p7Questions.length >= 3) break;
      const split = splitSentenceIntoStarChunks(line.jp);
      if (!split || usedSentences.has(line.jp)) continue;
      const starSlot = (Math.floor(rng() * 4) as 0 | 1 | 2 | 3);
      const starAnswer = split.orderedChunks[starSlot];
      const shuffledOptions = seededShuffle([...split.orderedChunks], rng);
      const correctIndex = shuffledOptions.indexOf(starAnswer);
      usedSentences.add(line.jp);

      const orderDisplay = split.orderedChunks
        .map((chunk, idx) => (idx === starSlot ? `【★ ${chunk}】` : chunk))
        .join(" → ");

      const detail: StructuredExplanation = {
        fullSentenceJp: line.jp,
        readingGuide: `Thứ tự đúng: ${orderDisplay}`,
        sentenceMeaningVi: line.vi,
        coreReason: `Thứ tự đúng của câu là: ${orderDisplay}. Vị trí ★ là 「${starAnswer}」.`,
        optionAnalyses: shuffledOptions.map((opt, idx) => {
          const pos = split.orderedChunks.indexOf(opt) + 1;
          return {
            option: opt,
            isCorrect: idx === correctIndex,
            reason:
              idx === correctIndex
                ? `Đứng ở vị trí số ${pos} — đúng dấu ★.`
                : `Đứng ở vị trí số ${pos} trong câu hoàn chỉnh.`,
          };
        }),
      };

      p7Questions.push({
        id: `${cacheKey}-p7-dl-${p7Questions.length + 1}`,
        number: 0,
        section: "p7_grammar_star",
        badge: "Ngữ pháp 問題2 • Sắp xếp câu ★",
        prompt: "Sắp xếp 4 cụm từ vào các ô trống sao cho thành câu đúng và chọn cụm nằm ở vị trí ★:",
        sentenceBefore: split.before,
        sentenceAfter: split.after,
        isStarOrder: true,
        starSlot,
        speakText: line.jp,
        options: shuffledOptions,
        correctIndex,
        isTricky: true,
        explanation: detail.coreReason,
        explanationDetail: detail,
      });
    }
  }

  // =========================================================================
  // GHÉP ĐỦ ĐÚNG 30 CÂU THEO THỨ TỰ CHUẨN ĐỀ THI JLPT (P1 → P7)
  // =========================================================================
  allQuestions.push(
    ...p1Questions.slice(0, 4),
    ...p2Questions.slice(0, 5),
    ...p3Questions.slice(0, 4),
    ...p4Questions.slice(0, 5),
    ...p5Questions.slice(0, 4),
    ...p6Questions.slice(0, 5),
    ...p7Questions.slice(0, 3)
  );

  // Bảo đảm TỔNG CỘNG ĐÚNG 30 CÂU ngay cả với những bài rất ngắn (VD: Bài 1 ít Kanji/ngữ pháp)
  // KHOÁ CHẶT 2 kho độc lập: Kanji chỉ bổ sung từ `strictLessonKanjiWords`, Từ vựng chỉ bổ sung từ `strictLessonVocab`!
  let fillKanjiIdx = 0;
  const fillKanjiWords = seededShuffle(strictLessonKanjiWords, rng);
  while (allQuestions.length < 30 && fillKanjiIdx < fillKanjiWords.length) {
    const entry = fillKanjiWords[fillKanjiIdx];
    fillKanjiIdx += 1;
    const alreadyExists = allQuestions.some(
      (q) => q.section === "p2_hira_to_kanji" && q.focusKanjiWord === entry.word
    );
    if (alreadyExists) continue;
    const traps = generateCompoundKanjiTraps(entry.word, rng, lessonKanjiChars);
    const fallbackWords = strictLessonKanjiWords
      .filter((w) => w.hasKanji && w.word !== entry.word)
      .map((w) => w.word);
    if (traps.length + fallbackWords.length < 3) continue;
    const { options, correctIndex } = buildShuffledOptions(entry.word, [...traps, ...fallbackWords], rng);
    const detail = buildKanjiWritingDetail(
      undefined,
      entry.word,
      entry.reading,
      entry.meaning,
      undefined,
      options,
      correctIndex,
      lesson
    );
    allQuestions.push({
      id: `${cacheKey}-fill-k-${allQuestions.length + 1}`,
      number: 0,
      section: "p2_hira_to_kanji",
      badge: "問題2 • Hiragana → Chữ Hán",
      prompt: "Chọn chữ Hán viết ĐÚNG cho cách đọc sau:",
      heroMain: entry.reading,
      speakText: entry.reading,
      focusKanjiWord: entry.word,
      options,
      correctIndex,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  let fillVocabIdx = 0;
  const fillVocabWords = seededShuffle(strictLessonVocab, rng);
  while (allQuestions.length < 30 && fillVocabIdx < fillVocabWords.length) {
    const entry = fillVocabWords[fillVocabIdx];
    fillVocabIdx += 1;
    const alreadyMeaning = allQuestions.some(
      (q) => q.section === "p5_synonym" && (q.heroMain === entry.word || q.sentenceTarget === entry.word)
    );
    if (alreadyMeaning || entry.meaning.length < 2) continue;
    const otherMeanings = seededShuffle(
      strictLessonVocab
        .filter((w) => w.word !== entry.word && w.meaning !== entry.meaning && w.meaning.length >= 2)
        .map((w) => w.meaning),
      rng
    );
    if (otherMeanings.length < 3) continue;
    const { options, correctIndex } = buildShuffledOptions(entry.meaning, otherMeanings, rng);
    const detail: StructuredExplanation = {
      readingGuide: `${entry.word}（${entry.reading}）`,
      coreReason: `「${entry.word}」 (${entry.reading}) mang nghĩa "${entry.meaning}".`,
      optionAnalyses: options.map((opt, idx) => ({
        option: opt,
        isCorrect: idx === correctIndex,
        reason:
          idx === correctIndex
            ? `Đúng nghĩa của 「${entry.word}」.`
            : `Là nghĩa của từ khác trong bài.`,
      })),
    };
    allQuestions.push({
      id: `${cacheKey}-fill-v-${allQuestions.length + 1}`,
      number: 0,
      section: "p5_synonym",
      badge: "問題4 • Diễn đạt tương đương",
      prompt: "Chọn cách diễn đạt nghĩa ĐÚNG của từ sau:",
      heroMain: entry.word,
      speakText: entry.reading,
      focusKanjiWord: entry.hasKanji ? entry.word : undefined,
      options,
      correctIndex,
      explanation: detail.coreReason,
      explanationDetail: detail,
    });
  }

  // Sắp xếp chuẩn theo thứ tự 7 phần JLPT (P1 → P7) và đánh số 1..30
  allQuestions.sort(
    (a, b) =>
      PRACTICE_EXAM_SECTION_META[a.section].order - PRACTICE_EXAM_SECTION_META[b.section].order
  );
  const finalized = allQuestions.slice(0, 30).map((q, idx) => ({
    ...q,
    number: idx + 1,
  }));

  EXAM_CACHE.set(cacheKey, finalized);
  return finalized;
}
