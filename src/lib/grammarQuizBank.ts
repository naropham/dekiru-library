import type { GrammarPoint, LessonData } from "@/types/dekiru";
import { getBookBySlug } from "@/data/books";
import {
  buildShuffledOptions,
  createSeededRng,
  getConfusableGrammarDistractors,
  randomShuffle,
  seededShuffle,
} from "@/lib/jlptTrapEngine";
import type { QuizDifficultyFilter } from "@/lib/vocabQuizBank";
import {
  type StructuredExplanation,
  describeGrammarMarker,
} from "@/lib/quizExplanation";

export type GrammarQuestionType =
  | "jlpt_grammar_form"
  | "jlpt_star_order"
  | "jlpt_connection_trap"
  | "jlpt_grammar_context";

export interface GrammarBankQuestion {
  id: string;
  type: GrammarQuestionType;
  typeLabel: string;
  badge: string;
  isTricky: boolean;
  trapNote?: string;
  prompt: string;
  /** Đoạn câu tiếng Nhật có chỗ trống hoặc khung sắp xếp ★ */
  passageJp?: string;
  /** Chú thích gợi ý (ẩn mặc định, chỉ hiện khi bấm "Xem gợi ý") */
  hintVi?: string;
  /** Vị trí dấu ★ (0..3) dành riêng cho dạng 問題2 */
  starSlotIndex?: number;
  /** Chuỗi đáp án đúng hoàn chỉnh (cho dạng sắp xếp ★) */
  fullSentenceJp?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  explanationDetail?: StructuredExplanation;
}

export const GRAMMAR_QUESTION_TYPE_META: Record<
  GrammarQuestionType,
  { label: string; shortLabel: string; color: string }
> = {
  jlpt_grammar_form: {
    label: "問題1 • Chọn ngữ pháp & trợ từ",
    shortLabel: "問題1 Ngữ pháp",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  jlpt_star_order: {
    label: "問題2 • Sắp xếp câu tìm ★",
    shortLabel: "問題2 Dấu ★",
    color: "bg-amber-100 text-amber-950 border-amber-300",
  },
  jlpt_connection_trap: {
    label: "Bẫy chia thể & Kết hợp (接続)",
    shortLabel: "Bẫy kết hợp",
    color: "bg-rose-100 text-rose-900 border-rose-200",
  },
  jlpt_grammar_context: {
    label: "問題3 • Ngữ cảnh & Sắc thái",
    shortLabel: "問題3 Sắc thái",
    color: "bg-violet-100 text-violet-900 border-violet-200",
  },
};

export const ALL_GRAMMAR_QUESTION_TYPES: GrammarQuestionType[] = [
  "jlpt_grammar_form",
  "jlpt_star_order",
  "jlpt_connection_trap",
  "jlpt_grammar_context",
];

// Longest-first Japanese grammar & particle markers for unambiguous cloze extraction
const GRAMMAR_MARKERS = [
  "いらっしゃいますか",
  "いらっしゃいます",
  "よろしくおねがいいたします",
  "よろしくお願いいたします",
  "どういう意味ですか",
  "てしまいました",
  "てしまって",
  "ていただきました",
  "てくださいました",
  "てくれました",
  "てもらいました",
  "てあげました",
  "てみてもいいですか",
  "てみましょう",
  "させられました",
  "させてください",
  "ようと思っています",
  "ようと思います",
  "ようになりました",
  "なくなりました",
  "ようにしています",
  "ようにします",
  "ておきました",
  "ておきます",
  "かもしれません",
  "かもしれない",
  "ほうがいいですよ",
  "ほうがいいです",
  "なければなりません",
  "なくてもいいですよ",
  "なくてもいいです",
  "てはいけません",
  "てもいいですか",
  "てもいいです",
  "ことができます",
  "じゃありませんでした",
  "じゃありません",
  "ではありません",
  "ご覧になりました",
  "召し上がって",
  "おっしゃいます",
  "なさいますか",
  "なさいます",
  "まいります",
  "申します",
  "つもりです",
  "かどうか",
  "によって",
  "によると",
  "について",
  "そうです",
  "すぎます",
  "すぎて",
  "やすいです",
  "にくいです",
  "得意です",
  "苦手です",
  "んですか",
  "なんです",
  "んです",
  "ために、",
  "ために",
  "ように、",
  "ように",
  "のに、",
  "なら、",
  "という",
  "できます",
  "ています",
  "ていました",
  "てください",
  "ましょう",
  "ませんか",
  "たいです",
  "たり、",
  "ので、",
  "から、",
  "ながら",
  "たら、",
  "れば、",
  "まで",
  "から",
  "より",
  "では",
  "には",
  "へ",
  "で",
  "に",
  "を",
  "が",
  "は",
  "と",
  "も",
];

interface CuratedConnectionTrap {
  /** Chỉ kích hoạt bẫy này nếu bài học HIỆN TẠI có dạy ít nhất 1 từ khóa trong danh sách */
  matchKeywords: string[];
  prompt: string;
  passageJp: string;
  sentenceVi: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const JLPT_GRAMMAR_BLANK_PROMPT =
  "（　　　）に いれるのに いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。";

// Bộ bẫy chia thể & kết hợp (接続) chuẩn — CHỈ xuất hiện ở ĐÚNG bài học có dạy mẫu ngữ pháp đó!
const CURATED_JLPT_TRAPS: CuratedConnectionTrap[] = [
  {
    matchKeywords: ["まえに", "前に"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "昨日、寝る（　　　）日記を書きました。",
    sentenceVi: "Hôm qua, trước khi ngủ tôi đã viết nhật ký.",
    options: ["まえに", "あとで", "ながら", "ときで"],
    correctIndex: 0,
    explanation: "Dù vế sau ở quá khứ (書きました), trước 「まえに」 LUÔN dùng thể từ điển Vる (寝るまえに), không dùng Vた!",
  },
  {
    matchKeywords: ["まえに", "前に"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "日本へ（　　　）まえに、日本語を勉強しました。",
    sentenceVi: "Trước khi sang Nhật, tôi đã học tiếng Nhật.",
    options: ["来る", "来た", "来て", "来ます"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vる + まえに (trước khi làm gì). Dù câu kết thúc bằng 勉強しました, động từ trước まえに vẫn giữ Vる (来る)!",
  },
  {
    matchKeywords: ["あとで", "後で"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "ご飯を（　　　）あとで、薬を飲みます。",
    sentenceVi: "Sau khi ăn cơm xong, tôi sẽ uống thuốc.",
    options: ["食べた", "食べる", "食べて", "食べます"],
    correctIndex: 0,
    explanation: "Trước 「あとで」 LUÔN dùng thể quá khứ Vた (食べたあとで), kể cả khi vế sau ở hiện tại/tương lai!",
  },
  {
    matchKeywords: ["く なります", "くなります", "に なります", "になります"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "11月になって、毎日だんだん（　　　）なりました。",
    sentenceVi: "Sang tháng 11, mỗi ngày trời dần trở nên lạnh hơn.",
    options: ["寒く", "寒い", "寒に", "寒くて"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + なる → bỏ い thêm く (寒くなる). Rất dễ nhầm sang 寒になる (chỉ dùng cho な-adj/N)!",
  },
  {
    matchKeywords: ["ことができます", "可能形", "できます"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "兄は英語（　　　）少しわかります。",
    sentenceVi: "Anh trai tôi hiểu tiếng Anh một chút.",
    options: ["が", "を", "で", "に"],
    correctIndex: 0,
    explanation: "わかります・できます・好きです・上手です đi với trợ từ 「が」, KHÔNG dùng 「を」!",
  },
  {
    matchKeywords: ["ほうがいい"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "風邪をひいたときは、早く（　　　）ほうがいいですよ。",
    sentenceVi: "Khi bị cảm thì bạn nên đi ngủ sớm nhé.",
    options: ["寝た", "寝て", "寝ます", "寝よう"],
    correctIndex: 0,
    explanation: "Lời khuyên khẳng định dùng 「Vた + ほうがいいです」 (寝たほうがいい), khuyên không nên làm dùng 「Vない + ほうがいい」!",
  },
  {
    matchKeywords: ["ほうがいい"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "熱がありますから、今日は無理を（　　　）ほうがいいですよ。",
    sentenceVi: "Vì đang bị sốt nên hôm nay bạn không nên cố quá sức nhé.",
    options: ["しない", "しなかった", "しなくて", "しません"],
    correctIndex: 0,
    explanation: "Khuyên KHÔNG nên làm gì dùng 「Vない + ほうがいいです」 (無理をしないほうがいい), KHÔNG dùng thể quá khứ phủ định!",
  },
  {
    matchKeywords: ["なくてもいい", "なくても いい"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "明日は休みですから、早く（　　　）ですよ。",
    sentenceVi: "Ngày mai được nghỉ nên bạn không cần dậy sớm đâu.",
    options: ["起きなくてもいい", "起きてはいけません", "起きなければなりません", "起きたほうがいい"],
    correctIndex: 0,
    explanation: "Ngày mai được nghỉ nên KHÔNG CẦN dậy sớm → 「Vなくてもいいです」 (khác với てはいけません = bị cấm!).",
  },
  {
    matchKeywords: ["んです"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "すみません、きのうからちょっと風邪（　　　）。",
    sentenceVi: "Xin lỗi, từ hôm qua tôi bị cảm một chút.",
    options: ["なんです", "んです", "だんです", "のんです"],
    correctIndex: 0,
    explanation: "Danh từ & Tính từ đuôi -na đứng trước 「んです」 PHẢI thêm 「な」 → 「風邪なんです / 病気なんです」!",
  },
  {
    matchKeywords: ["んです"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "どうしたんですか。— 朝から頭が（　　　）。",
    sentenceVi: "Bạn bị làm sao thế? — Từ sáng tôi bị đau đầu.",
    options: ["痛いんです", "痛いなんです", "痛なんです", "痛いですんです"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i nối trực tiếp thể thông thường + 「んです」 → 「痛いんです」 (KHÔNG thêm な và KHÔNG giữ です trước んです!).",
  },
  {
    matchKeywords: ["ながら"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "いつも音楽を（　　　）ながら、勉強します。",
    sentenceVi: "Tôi luôn vừa nghe nhạc vừa học bài.",
    options: ["聞き", "聞く", "聞いて", "聞いた"],
    correctIndex: 0,
    explanation: "Cấu trúc 「Vます (bỏ ます) + ながら」 → 聞きながら. Tránh nhầm sang 聞いてながら!",
  },
  {
    matchKeywords: ["てはいけません", "ては いけません"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "図書館の中で大きい声で（　　　）はいけません。",
    sentenceVi: "Không được nói chuyện lớn tiếng trong thư viện.",
    options: ["話して", "話す", "話さない", "話し"],
    correctIndex: 0,
    explanation: "Cấm đoán dùng 「Vて + はいけません」 (話してはいけません).",
  },
  {
    matchKeywords: ["ことがあります", "ことが あります"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "私は一度も富士山に（　　　）ことがありません。",
    sentenceVi: "Tôi chưa từng leo núi Phú Sĩ một lần nào.",
    options: ["登った", "登る", "登って", "登り"],
    correctIndex: 0,
    explanation: "Diễn tả trải nghiệm/kinh nghiệm quá khứ LUÔN dùng 「Vた + ことがあります/ありません」 (登ったことがありません).",
  },
  {
    matchKeywords: ["つもりです"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "次の夏休みに国へ（　　　）つもりです。",
    sentenceVi: "Kỳ nghỉ hè tới tôi dự định sẽ về nước.",
    options: ["帰る", "帰ります", "帰って", "帰った"],
    correctIndex: 0,
    explanation: "Cấu trúc dự định dùng 「Vる / Vない + つもりです」 (帰るつもりです). Không dùng Vます trước つもり!",
  },
  {
    matchKeywords: ["たり"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "日曜日は掃除を（　　　）、映画を見たりします。",
    sentenceVi: "Chủ nhật tôi lúc thì dọn dẹp, lúc thì xem phim.",
    options: ["したり", "するたり", "してたり", "しったり"],
    correctIndex: 0,
    explanation: "Mẫu liệt kê hành động dùng thể た + り: する → した → 「したり」 (掃除をしたり、映画を見たりします).",
  },
  {
    matchKeywords: ["ために"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "日本語が上手に（　　　）、毎日ニュースを聞いています。",
    sentenceVi: "Để có thể nói giỏi tiếng Nhật, mỗi ngày tôi đều nghe tin tức.",
    options: ["話せるように", "話せるために", "話すように", "話したために"],
    correctIndex: 0,
    explanation: "Thể khả năng (話せる = động từ phi ý chí) BẮT BUỘC đi với 「ように」, KHÔNG dùng 「ために」!",
  },
  {
    matchKeywords: ["のに"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "今日は（　　　）のに、会社へ行かなければなりません。",
    sentenceVi: "Hôm nay là ngày nghỉ thế mà tôi vẫn phải đi làm.",
    options: ["休みな", "休み", "休みだ", "休みの"],
    correctIndex: 0,
    explanation: "Danh từ / Tính từ đuôi -na đứng trước 「のに」 PHẢI thêm 「な」 (休みなのに), khác với 「けど」 dùng だ!",
  },
  {
    matchKeywords: ["すぎます", "すぎる"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "このスープは（　　　）すぎて、飲めません。",
    sentenceVi: "Món súp này nóng quá mức nên tôi không uống được.",
    options: ["熱", "熱い", "熱く", "熱さ"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + すぎる → BỎ 「い」 (熱すぎる). Chỉ riêng 「いい」 đổi thành 「よすぎる」!",
  },
  {
    matchKeywords: ["ておきます", "ておく"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "お客さんが来る前に、部屋をきれいに掃除（　　　）。",
    sentenceVi: "Trước khi khách đến, tôi sẽ dọn phòng sạch sẽ sẵn.",
    options: ["しておきます", "してあります", "してしまいます", "してみます"],
    correctIndex: 0,
    explanation: "Làm sẵn trước để chuẩn bị cho việc sắp xảy ra dùng 「Vておく」 (掃除しておきます).",
  },
  {
    matchKeywords: ["てくれます", "てくれる", "てもらいます", "てあげます"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "重い荷物を持っていたら、知らない人が手伝っ（　　　）。",
    sentenceVi: "Khi tôi đang xách hành lý nặng thì một người lạ đã giúp đỡ tôi.",
    options: ["てくれました", "てあげました", "てもらいました", "てやりました"],
    correctIndex: 0,
    explanation: "Chủ ngữ là 「知らない人が」(người khác làm ơn cho MÌNH) → BẮT BUỘC dùng 「てくれました」!",
  },
  {
    matchKeywords: ["によると", "伝聞", "nghe nói"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "天気予報によると、明日は雨が（　　　）そうです。",
    sentenceVi: "Theo dự báo thời tiết thì nghe nói ngày mai trời sẽ mưa.",
    options: ["降る", "降り", "降って", "降ろう"],
    correctIndex: 0,
    explanation: "Có 「〜によると」(theo dự báo thời tiết) → そうだ NGHE NÓI nên nối với THỂ THÔNG THƯỜNG 「降るそうです」!",
  },
  {
    matchKeywords: ["ようにしています", "ようになります", "ようにします"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "健康のために、毎日30分歩く（　　　）。",
    sentenceVi: "Vì sức khỏe, tôi cố gắng duy trì thói quen mỗi ngày đi bộ 30 phút.",
    options: ["ようにしています", "ようになりました", "ことにしました", "ところでした"],
    correctIndex: 0,
    explanation: "Cố gắng duy trì thói quen có chủ ý dùng 「Vる + ようにしています」.",
  },
  {
    matchKeywords: ["やすい", "にくい"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "この辞書は字が大きくて、とても（　　　）やすいです。",
    sentenceVi: "Cuốn từ điển này chữ to nên rất dễ nhìn.",
    options: ["見", "見る", "見て", "見た"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vます (bỏ ます) + やすい/にくい → 見やすい (dễ nhìn).",
  },
  {
    matchKeywords: ["申します", "いらっしゃいます", "まいります", "尊敬語", "謙譲語", "Kính ngữ"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "はじめまして、私はベトナムから来たミンと（　　　）。",
    sentenceVi: "Rất hân hạnh được gặp, tôi là Minh đến từ Việt Nam.",
    options: ["申します", "おっしゃいます", "いらっしゃいます", "なさいます"],
    correctIndex: 0,
    explanation: "Nói về chính bản thân mình → dùng Khiêm nhường ngữ 「申します」 (tôi tên là...).",
  },
  {
    matchKeywords: ["かどうか"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "田中さんがパーティーに（　　　）かどうか、まだ分かりません。",
    sentenceVi: "Tôi vẫn chưa biết liệu anh Tanaka có đến bữa tiệc hay không.",
    options: ["来る", "来ます", "来て", "来るの"],
    correctIndex: 0,
    explanation: "Trước 「かどうか」 dùng THỂ THÔNG THƯỜNG → 「来るかどうか」. Không dùng 来ますかどうか!",
  },
  {
    matchKeywords: ["によって", "によると"],
    prompt: JLPT_GRAMMAR_BLANK_PROMPT,
    passageJp: "国（　　　）、食事のマナーが違います。",
    sentenceVi: "Tùy theo mỗi quốc gia mà phép lịch sự trong ăn uống lại khác nhau.",
    options: ["によって", "によると", "について", "にとって"],
    correctIndex: 0,
    explanation: "「Nによって」 = tùy thuộc vào từng N. 「Nによると」 = theo nguồn tin N.",
  },
];

function findGrammarMarkerInSentence(jp: string): string | null {
  for (const marker of GRAMMAR_MARKERS) {
    const idx = jp.indexOf(marker, marker.length === 1 ? 1 : 0);
    if (idx === -1) continue;
    if (marker.length === 1 && idx >= jp.length - 2) continue;
    return marker;
  }
  return null;
}

function splitSentenceIntoFourStarChunks(
  jp: string
): { prefix: string; chunks: [string, string, string, string]; suffix: string } | null {
  const clean = jp.replace(/\s+/g, "").trim();
  if (clean.length < 9) return null;

  const punctMatch = clean.match(/[。？！?!]+$/);
  const suffix = punctMatch ? punctMatch[0] : "";
  const body = suffix ? clean.slice(0, -suffix.length) : clean;
  if (body.length < 8) return null;

  const boundaryChars = new Set(["は", "が", "を", "に", "で", "へ", "と", "も", "の", "、", "て", "ら", "か"]);
  const splitPoints: number[] = [];
  for (let i = 1; i < body.length - 1; i += 1) {
    if (boundaryChars.has(body[i])) {
      if (body[i + 1] !== "、" && body[i + 1] !== "」") {
        splitPoints.push(i + 1);
      }
    }
  }

  const chosen: number[] = [];
  const targets = [body.length * 0.25, body.length * 0.5, body.length * 0.75];

  for (const t of targets) {
    let best = -1;
    let bestDist = Infinity;
    for (const sp of splitPoints) {
      if (chosen.includes(sp)) continue;
      if (chosen.length > 0 && sp <= chosen[chosen.length - 1] + 1) continue;
      if (sp >= body.length - 1) continue;
      const dist = Math.abs(sp - t);
      if (dist < bestDist) {
        bestDist = dist;
        best = sp;
      }
    }
    if (best !== -1) {
      chosen.push(best);
    }
  }

  if (chosen.length < 3) {
    const step = Math.floor(body.length / 4);
    if (step < 2) return null;
    chosen.length = 0;
    chosen.push(step, step * 2, step * 3);
  }

  chosen.sort((a, b) => a - b);
  const c0 = body.slice(0, chosen[0]);
  const c1 = body.slice(chosen[0], chosen[1]);
  const c2 = body.slice(chosen[1], chosen[2]);
  const c3 = body.slice(chosen[2]);

  if (!c0 || !c1 || !c2 || !c3) return null;
  if (new Set([c0, c1, c2, c3]).size < 4) return null;

  return { prefix: "", chunks: [c0, c1, c2, c3], suffix };
}

function mutateFormationTraps(formation: string, rng: () => number): string[] {
  const swaps: Array<[string, string]> = [
    ["Vる", "Vた"],
    ["Vた", "Vる"],
    ["Vます", "Vて"],
    ["Vて", "Vます"],
    ["Vない", "Vる"],
    ["い-adj", "な-adj"],
    ["な-adj な", "な-adj だ"],
    ["N の", "N な"],
    ["N は", "N が"],
    ["N を", "N に"],
    ["V辞書形", "Vた形"],
    ["Vた形", "Vて形"],
    ["普通形", "ます形"],
    ["thể từ điển", "thể た"],
    ["thể た", "thể て"],
    ["thể ない", "thể る"],
    ["thể て", "thể ない"],
  ];

  const traps = new Set<string>();
  for (const [from, to] of seededShuffle(swaps, rng)) {
    if (formation.includes(from)) {
      const m = formation.replace(from, to);
      if (m !== formation) traps.add(m);
    }
  }
  return Array.from(traps);
}

const GRAMMAR_BANK_CACHE = new Map<string, GrammarBankQuestion[]>();

/**
 * Xây dựng ngân hàng câu hỏi Trắc nghiệm Ngữ pháp KHOANH VÙNG NGHIÊM NGẶT THEO ĐÚNG BÀI HỌC HIỆN TẠI:
 * - 100% mẫu ngữ pháp và câu ví dụ mục tiêu thuộc `lesson.grammar`, `lesson.practice`, `lesson.dialogues` và `lesson.vocab` của ĐÚNG BÀI NÀY!
 * - KHÔNG trộn câu đề thi JLPT N3, KHÔNG lấy ngữ pháp từ bài chưa học hoặc bài khác!
 * - Chỉ nạp câu bẫy kinh điển (`CURATED_JLPT_TRAPS`) khi khớp đúng mẫu ngữ pháp đang dạy trong bài này.
 */
export function getGrammarQuestionBank(lesson: LessonData): GrammarBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-g302`;
  const cached = GRAMMAR_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonGrammar = lesson.grammar;
  if (!lessonGrammar.length && !lesson.practice.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  // ONLY earlier lessons of the SAME book may serve as fallback wrong distractors when a lesson has < 4 grammar points
  const earlierLessonsGrammar: GrammarPoint[] = book
    ? book.lessons
        .filter((l) => l.lessonNumber < lesson.lessonNumber)
        .flatMap((l) => l.grammar)
    : [];
  const distractorGrammarPool: GrammarPoint[] = [...lessonGrammar, ...earlierLessonsGrammar];

  const grammarByPattern = new Map<string, GrammarPoint>();
  const grammarByFormation = new Map<string, GrammarPoint>();
  const grammarByMeaning = new Map<string, GrammarPoint>();
  for (const bg of distractorGrammarPool) {
    if (bg.pattern && !grammarByPattern.has(bg.pattern)) grammarByPattern.set(bg.pattern, bg);
    if (bg.formation && !grammarByFormation.has(bg.formation)) grammarByFormation.set(bg.formation, bg);
    if (bg.meaning && !grammarByMeaning.has(bg.meaning)) grammarByMeaning.set(bg.meaning, bg);
  }

  const seed =
    lesson.lessonNumber * 24107 +
    (lesson.bookSlug === "so-cap" ? 419 : lesson.bookSlug === "so-trung-cap" ? 733 : 1031);
  const rng = createSeededRng(seed);

  const bank: GrammarBankQuestion[] = [];

  // Collect ONLY real sentences belonging to THIS EXACT LESSON
  interface LessonSentenceEntry {
    jp: string;
    kana?: string;
    vi: string;
    pattern: string;
    explanation: string;
    grammarPoint?: GrammarPoint;
  }

  const seenLessonJp = new Set<string>();
  const lessonSentences: LessonSentenceEntry[] = [];

  for (const g of lessonGrammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi && !seenLessonJp.has(ex.jp)) {
        seenLessonJp.add(ex.jp);
        lessonSentences.push({
          jp: ex.jp,
          kana: ex.kana,
          vi: ex.vi,
          pattern: g.pattern,
          explanation: `${g.pattern} (${g.meaning}): ${g.explanation}`,
          grammarPoint: g,
        });
      }
    }
  }
  for (const v of lesson.vocab) {
    if (v.exampleJp && v.exampleVi && !seenLessonJp.has(v.exampleJp)) {
      seenLessonJp.add(v.exampleJp);
      lessonSentences.push({
        jp: v.exampleJp,
        kana: v.exampleKana,
        vi: v.exampleVi,
        pattern: `${v.kanji} (${v.meaning})`,
        explanation: `Câu mẫu bài ${lesson.lessonNumber}: 「${v.exampleJp}」 = "${v.exampleVi}".`,
      });
    }
  }
  for (const d of lesson.dialogues ?? []) {
    for (const l of d.lines) {
      if (l.jp && l.vi && !seenLessonJp.has(l.jp)) {
        seenLessonJp.add(l.jp);
        lessonSentences.push({
          jp: l.jp,
          kana: l.kana,
          vi: l.vi,
          pattern: d.title,
          explanation: `Hội thoại「${d.title}」: 「${l.jp}」 = "${l.vi}".`,
        });
      }
    }
  }

  // Blankable real sentences STRICTLY from THIS LESSON
  interface BlankableItem {
    before: string;
    marker: string;
    after: string;
    fullJp: string;
    kana?: string;
    vi: string;
    explanation: string;
  }

  const blankableSentences: BlankableItem[] = [];
  for (const s of lessonSentences) {
    const marker = findGrammarMarkerInSentence(s.jp);
    if (!marker) continue;
    const idx = s.jp.indexOf(marker, marker.length === 1 ? 1 : 0);
    if (idx === -1) continue;
    blankableSentences.push({
      before: s.jp.slice(0, idx),
      marker,
      after: s.jp.slice(idx + marker.length),
      fullJp: s.jp,
      kana: s.kana,
      vi: s.vi,
      explanation: s.explanation,
    });
  }

  const allMarkersInPool = Array.from(
    new Set([
      ...blankableSentences.map((b) => b.marker),
      "は", "が", "を", "に", "で", "へ", "と", "から",
    ])
  );

  // =========================================================================
  // 1. 問題1: CHỌN DẠNG NGỮ PHÁP & TRỢ TỪ — 100% CÂU CỦA BÀI HỌC NÀY!
  // =========================================================================
  let m1Counter = 0;

  // 1A. Curated lesson.practice grammar/particle/order items
  const curatedPracticeGrammar = lesson.practice.filter(
    (p) => p.type === "grammar" || p.type === "particle" || p.type === "order"
  );
  curatedPracticeGrammar.forEach((p, idx) => {
    m1Counter += 1;
    const isTricky = idx % 2 === 1;
    const hasBlank = p.prompt.includes("（") || p.prompt.includes("(");
    const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(p.prompt);
    const bracketJpBlank = p.prompt.match(/「([^」]*[（(][^」]*)」/)?.[1];
    const extractedJp = p.prompt.match(/「([^」]+)」/)?.[1];
    const viNote = bracketJpBlank
      ? p.prompt.replace(/「[^」]*」/g, "").replace(/[:：]\s*$/, "").trim()
      : undefined;

    let finalPrompt = p.prompt;
    let finalPassage = p.promptKana;
    let finalHint: string | undefined;

    if (bracketJpBlank) {
      finalPrompt = JLPT_GRAMMAR_BLANK_PROMPT;
      finalPassage = bracketJpBlank;
      finalHint = viNote || undefined;
    } else if (hasBlank && !hasVietnamese) {
      finalPrompt = JLPT_GRAMMAR_BLANK_PROMPT;
      finalPassage = p.prompt;
    } else if (extractedJp && hasVietnamese) {
      const lower = p.prompt.toLowerCase();
      if (lower.includes("khả năng")) {
        finalPrompt = `「${extractedJp}」の かのうけい（可能形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("bị động")) {
        finalPrompt = `「${extractedJp}」の うけみけい（受身形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("sai khiến")) {
        finalPrompt = `「${extractedJp}」の しえきけい（使役形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("ý chí")) {
        finalPrompt = `「${extractedJp}」の いこうけい（意向形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("điều kiện")) {
        finalPrompt = `「${extractedJp}」の じょうけんけい（条件形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("thể て") || lower.includes("thể te")) {
        finalPrompt = `「${extractedJp}」の てけい（て形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("thể た") || lower.includes("thể ta")) {
        finalPrompt = `「${extractedJp}」の たけい（た形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else if (lower.includes("thể ない") || lower.includes("thể nai")) {
        finalPrompt = `「${extractedJp}」の ないけい（ない形）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`;
      } else {
        finalPrompt = `「${extractedJp}」に ついて、いちばん いい ものを １・２・３・４から ひとつ えらんで ください。`;
      }
    }

    bank.push({
      id: `${cacheKey}-m1-${m1Counter}`,
      type: "jlpt_grammar_form",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_form.label,
      badge: isTricky ? "問題1 • Bẫy bài tập trọng tâm" : "問題1 • Vận dụng ngữ pháp bài",
      isTricky,
      trapNote: isTricky ? "Câu luyện trọng tâm của bài — cẩn thận dạng chia thể!" : undefined,
      prompt: finalPrompt,
      passageJp: finalPassage,
      hintVi: finalHint,
      options: p.options,
      correctIndex: p.correctIndex,
      explanation: p.explanation,
      explanationDetail: {
        fullSentenceJp: p.prompt.includes("（")
          ? p.prompt.replace(/（[^）]*）/g, p.options[p.correctIndex])
          : undefined,
        readingGuide: p.promptKana || undefined,
        coreReason: p.explanation,
        optionAnalyses: p.options.map((opt, optIdx) => ({
          option: opt,
          isCorrect: optIdx === p.correctIndex,
          reason:
            optIdx === p.correctIndex
              ? `Đúng chuẩn ngữ pháp: ${describeGrammarMarker(opt)}.`
              : `Loại vì 「${opt}」 là ${describeGrammarMarker(opt)} — không khớp cấu trúc câu này.`,
        })),
      },
    });
  });

  // 1B. Blankable real sentences of THIS lesson (50% Standard + 50% Tricky confusable distractors)
  seededShuffle(blankableSentences, rng).forEach((item, idx) => {
    m1Counter += 1;
    const isTricky = idx % 2 === 1;
    const distractors = isTricky
      ? getConfusableGrammarDistractors(item.marker, allMarkersInPool, rng)
      : seededShuffle(allMarkersInPool.filter((m) => m !== item.marker), rng);
    const { options, correctIndex } = buildShuffledOptions(item.marker, distractors, rng);

    bank.push({
      id: `${cacheKey}-m1-${m1Counter}`,
      type: "jlpt_grammar_form",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_form.label,
      badge: isTricky ? "問題1 • Bẫy ngữ pháp dễ nhầm" : "問題1 • Điền ngữ pháp trong bài",
      isTricky,
      trapNote: isTricky
        ? "4 phương án đều thuộc cùng họ ngữ pháp / trợ từ dễ gây nhầm lẫn!"
        : undefined,
      prompt: JLPT_GRAMMAR_BLANK_PROMPT,
      passageJp: `${item.before}（　　　）${item.after}`,
      hintVi: `Ý nghĩa câu: "${item.vi}"`,
      audioText: item.fullJp,
      options,
      correctIndex,
      explanation: `Câu hoàn chỉnh: 「${item.fullJp}」 ("${item.vi}"). ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: item.fullJp,
        readingGuide: item.kana || undefined,
        sentenceMeaningVi: item.vi,
        coreReason: `Cần dùng 「${item.marker}」 (${describeGrammarMarker(item.marker)}) để tạo câu hoàn chỉnh "${item.vi}". ${item.explanation}`,
        optionAnalyses: options.map((opt, optIdx) => ({
          option: opt,
          isCorrect: optIdx === correctIndex,
          reason:
            optIdx === correctIndex
              ? `Đúng — 「${opt}」: ${describeGrammarMarker(opt)}.`
              : `Loại — 「${opt}」 dùng để ${describeGrammarMarker(opt)}, lắp vào câu sẽ sai ngữ pháp hoặc lệch nghĩa.`,
        })),
      },
    });
  });

  // =========================================================================
  // 2. 問題2: SẮP XẾP CÂU TÌM DẤU ★ — 100% CÂU THẬT CỦA BÀI HỌC NÀY!
  // =========================================================================
  let starCounter = 0;
  const lessonStarItems = seededShuffle(
    lessonSentences
      .map((s) => {
        const split = splitSentenceIntoFourStarChunks(s.jp);
        return split ? { ...split, fullJp: s.jp, kana: s.kana, vi: s.vi, explanation: s.explanation } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
    rng
  );

  lessonStarItems.forEach((item, idx) => {
    starCounter += 1;
    const isTricky = idx % 2 === 1;
    const starSlot = isTricky ? (idx % 4 === 1 ? 2 : 1) : idx % 4;
    const correctChunk = item.chunks[starSlot];
    const shuffledOptions = seededShuffle([...item.chunks], rng);
    const slots = [0, 1, 2, 3].map((sIdx) => (sIdx === starSlot ? " ★ " : "＿＿")).join("　");
    const orderedSequence = item.chunks
      .map((c, sIdx) => (sIdx === starSlot ? `【★ ${c}】` : c))
      .join(" → ");

    bank.push({
      id: `${cacheKey}-star-${starCounter}`,
      type: "jlpt_star_order",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_star_order.label,
      badge: isTricky ? "問題2 • Bẫy sắp xếp ★" : "問題2 • Sắp xếp câu ★",
      isTricky,
      trapNote: isTricky
        ? "Hãy ghép đúng trật tự ngữ pháp của câu trong bài rồi chọn cụm ở vị trí ★!"
        : undefined,
      prompt: "つぎの ぶんの ★ に はいる いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。",
      passageJp: `${item.prefix}${slots}${item.suffix}`,
      hintVi: `Nghĩa câu mục tiêu: "${item.vi}"`,
      starSlotIndex: starSlot,
      fullSentenceJp: item.fullJp,
      audioText: item.fullJp,
      options: shuffledOptions,
      correctIndex: shuffledOptions.indexOf(correctChunk),
      explanation: `Trật tự đúng: ${orderedSequence} (${item.fullJp} = "${item.vi}").`,
      explanationDetail: {
        fullSentenceJp: item.fullJp,
        readingGuide: item.kana || `Thứ tự ghép: ${orderedSequence}`,
        sentenceMeaningVi: item.vi,
        coreReason: `Thứ tự cú pháp đúng là ${orderedSequence}, nên cụm nằm đúng ô ★ (vị trí số ${starSlot + 1}) là 「${correctChunk}」.`,
        optionAnalyses: shuffledOptions.map((opt) => {
          const realSlot = item.chunks.indexOf(opt);
          const isStar = realSlot === starSlot;
          return {
            option: opt,
            isCorrect: isStar,
            reason: isStar
              ? `Đứng đúng tại vị trí ★ (ô số ${realSlot + 1}/4) trong câu hoàn chỉnh.`
              : `Loại — cụm này đứng ở vị trí số ${realSlot + 1}/4, không phải vị trí ★ (ô số ${starSlot + 1}).`,
          };
        }),
      },
    });
  });

  // =========================================================================
  // 3. BẪY CHIA THỂ & KẾT HỢP (接続) — 100% MẪU NGỮ PHÁP CỦA BÀI HỌC NÀY!
  // =========================================================================
  const otherFormations = Array.from(
    new Set(distractorGrammarPool.map((g) => g.formation).filter(Boolean))
  );
  const otherMeanings = Array.from(
    new Set(distractorGrammarPool.map((g) => g.meaning).filter(Boolean))
  );

  // Match curated traps STRICTLY against grammar patterns taught in THIS EXACT LESSON (NO g.meaning leaks!)
  const lessonGrammarText = lessonGrammar
    .map((g) => g.pattern.replace(/[～〜・\s]/g, ""))
    .join(" | ");
  const matchedCuratedTraps = CURATED_JLPT_TRAPS.filter((trap) =>
    trap.matchKeywords.some((kw) => lessonGrammarText.includes(kw.replace(/[～〜・\s]/g, "")))
  );

  let conCounter = 0;

  // 3A. Standard: Công thức kết hợp & Ý nghĩa cho từng mẫu ngữ pháp của bài này
  for (const g of lessonGrammar) {
    const sampleEx = g.examples[0];

    // Formation question
    conCounter += 1;
    const mutatedForStd = mutateFormationTraps(g.formation, rng);
    const formDistractors = [
      ...seededShuffle(otherFormations.filter((f) => f !== g.formation), rng),
      ...mutatedForStd,
    ];
    const formShuffled = buildShuffledOptions(g.formation, formDistractors, rng);
    bank.push({
      id: `${cacheKey}-con-${conCounter}`,
      type: "jlpt_connection_trap",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
      badge: "Cấu trúc kết hợp chuẩn",
      isTricky: false,
      prompt: `「${g.pattern}」の せつぞく（つくりかた）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`,
      options: formShuffled.options,
      correctIndex: formShuffled.correctIndex,
      explanation: `Mẫu 「${g.pattern}」 (${g.meaning}) kết hợp chuẩn: ${g.formation}.`,
      explanationDetail: {
        fullSentenceJp: sampleEx?.jp,
        readingGuide: sampleEx?.kana,
        sentenceMeaningVi: sampleEx?.vi,
        coreReason: `Mẫu 「${g.pattern}」 (${g.meaning}) có công thức kết hợp chuẩn: ${g.formation}.`,
        optionAnalyses: formShuffled.options.map((opt, idx) => {
          if (idx === formShuffled.correctIndex) {
            return { option: opt, isCorrect: true, reason: `Công thức chuẩn của 「${g.pattern}」.` };
          }
          const otherG = grammarByFormation.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason: otherG
              ? `Đây là công thức của mẫu 「${otherG.pattern}」 (${otherG.meaning}), không phải 「${g.pattern}」.`
              : `Sai quy tắc chia thể / kết hợp của 「${g.pattern}」.`,
          };
        }),
      },
    });

    // Meaning question (only if we have >= 3 distractor meanings from this/earlier lessons)
    const meanDistractors = seededShuffle(otherMeanings.filter((m) => m !== g.meaning), rng);
    if (meanDistractors.length >= 3) {
      conCounter += 1;
      const meanShuffled = buildShuffledOptions(g.meaning, meanDistractors, rng);
      bank.push({
        id: `${cacheKey}-con-${conCounter}`,
        type: "jlpt_connection_trap",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
        badge: "Ý nghĩa mẫu ngữ pháp",
        isTricky: false,
        prompt: `「${g.pattern}」の いみとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。`,
        options: meanShuffled.options,
        correctIndex: meanShuffled.correctIndex,
        explanation: `「${g.pattern}」 = ${g.meaning}. ${g.explanation}`,
        explanationDetail: {
          fullSentenceJp: sampleEx?.jp,
          readingGuide: sampleEx?.kana,
          sentenceMeaningVi: sampleEx?.vi,
          coreReason: `Mẫu 「${g.pattern}」 (${g.formation}) mang nghĩa "${g.meaning}". ${g.explanation}`,
          optionAnalyses: meanShuffled.options.map((opt, idx) => {
            if (idx === meanShuffled.correctIndex) {
              return { option: opt, isCorrect: true, reason: `Ý nghĩa chính xác của 「${g.pattern}」.` };
            }
            const otherG = grammarByMeaning.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: otherG
                ? `Là nghĩa của mẫu 「${otherG.pattern}」, không phải 「${g.pattern}」.`
                : `Không phải ý nghĩa của 「${g.pattern}」.`,
            };
          }),
        },
      });
    }

    // 3B. Tricky: Bẫy đảo công thức chia thể cho mẫu ngữ pháp bài này
    const mutated = mutateFormationTraps(g.formation, rng);
    if (mutated.length > 0) {
      conCounter += 1;
      const trapShuffled = buildShuffledOptions(
        g.formation,
        [...mutated, ...seededShuffle(otherFormations.filter((f) => f !== g.formation), rng)],
        rng
      );
      bank.push({
        id: `${cacheKey}-con-${conCounter}`,
        type: "jlpt_connection_trap",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
        badge: "⚡ Bẫy kết hợp (接続)",
        isTricky: true,
        trapNote: "Các đáp án nhiễu cố tình đảo Vる↔Vた, Vます↔Vて hoặc な↔だ!",
        prompt: `「${g.pattern}」の せつぞく（つくりかた）として ただしい ものを、１・２・３・４から ひとつ えらんで ください。`,
        options: trapShuffled.options,
        correctIndex: trapShuffled.correctIndex,
        explanation: `Kết hợp chuẩn của 「${g.pattern}」: ${g.formation}.${g.note ? ` Lưu ý: ${g.note}` : ""}`,
        explanationDetail: {
          fullSentenceJp: sampleEx?.jp,
          readingGuide: sampleEx?.kana,
          sentenceMeaningVi: sampleEx?.vi,
          coreReason: `Công thức chuẩn của 「${g.pattern}」 (${g.meaning}) là: ${g.formation}.${g.note ? ` Lưu ý: ${g.note}` : ""}`,
          optionAnalyses: trapShuffled.options.map((opt, idx) => {
            if (idx === trapShuffled.correctIndex) {
              return { option: opt, isCorrect: true, reason: `Đúng chuẩn chia thể cho 「${g.pattern}」.` };
            }
            const otherG = grammarByFormation.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: otherG
                ? `Là công thức của mẫu khác 「${otherG.pattern}」 (${otherG.meaning}).`
                : `Bị bẫy đảo sai thể chia động từ/tính từ so với chuẩn 「${g.formation}」.`,
            };
          }),
        },
      });
    }
  }

  // 3C. Tricky: Matched curated JLPT traps strictly for grammar points taught in THIS LESSON
  for (const trap of seededShuffle(matchedCuratedTraps, rng)) {
    conCounter += 1;
    const correctOpt = trap.options[trap.correctIndex];
    const { options, correctIndex } = buildShuffledOptions(
      correctOpt,
      trap.options.filter((_, idx) => idx !== trap.correctIndex),
      rng
    );
    const fullJp = correctOpt.includes("・")
      ? correctOpt
          .split("・")
          .reduce((acc, part) => acc.replace("（　　　）", part), trap.passageJp)
      : trap.passageJp.replace("（　　　）", correctOpt);

    bank.push({
      id: `${cacheKey}-con-${conCounter}`,
      type: "jlpt_connection_trap",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
      badge: "⚡ Bẫy chia thể kinh điển bài học",
      isTricky: true,
      trapNote: "Bẫy chia thể / kết hợp (接続) trọng tâm cho mẫu ngữ pháp của chính bài học này!",
      prompt: trap.prompt,
      passageJp: trap.passageJp,
      hintVi: `Nghĩa câu: "${trap.sentenceVi}"`,
      audioText: fullJp,
      options,
      correctIndex,
      explanation: trap.explanation,
      explanationDetail: {
        fullSentenceJp: fullJp,
        sentenceMeaningVi: trap.sentenceVi,
        coreReason: trap.explanation,
        optionAnalyses: options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đúng quy tắc chia thể & kết hợp chuẩn trong câu "${trap.sentenceVi}".`
              : `Loại — 「${opt}」 (${describeGrammarMarker(opt)}) vi phạm quy tắc chia thể / ngữ pháp của câu này.`,
        })),
      },
    });
  }

  // =========================================================================
  // 4. 問題3: NGỮ PHÁP TRONG NGỮ CẢNH & SẮC THÁI — 100% CÂU & MẪU BÀI NÀY!
  // =========================================================================
  const lessonExampleRows = lessonGrammar.flatMap((g) =>
    g.examples.filter((ex) => ex.jp && ex.vi).map((ex) => ({ ex, g }))
  );
  const earlierExampleRows = earlierLessonsGrammar.flatMap((g) =>
    g.examples.filter((ex) => ex.jp && ex.vi).map((ex) => ({ ex, g }))
  );
  const distractorExampleRows = [...lessonExampleRows, ...earlierExampleRows];

  const exByVi = new Map<string, { jp: string; kana: string; pattern: string }>();
  const exByJp = new Map<string, { vi: string; kana: string; pattern: string }>();
  for (const row of distractorExampleRows) {
    if (!exByVi.has(row.ex.vi)) {
      exByVi.set(row.ex.vi, { jp: row.ex.jp, kana: row.ex.kana, pattern: row.g.pattern });
    }
    if (!exByJp.has(row.ex.jp)) {
      exByJp.set(row.ex.jp, { vi: row.ex.vi, kana: row.ex.kana, pattern: row.g.pattern });
    }
  }
  const allDistractorVi = Array.from(new Set(distractorExampleRows.map((r) => r.ex.vi)));
  const allDistractorJp = Array.from(new Set(distractorExampleRows.map((r) => r.ex.jp)));
  const allPatternPool = Array.from(
    new Set(distractorGrammarPool.map((g) => g.pattern).filter(Boolean))
  );

  let ctxCounter = 0;

  // 4A. Standard: JP -> VI & VI -> JP strictly for THIS LESSON's grammar examples
  seededShuffle(lessonExampleRows, rng).forEach((item, idx) => {
    if (idx % 2 === 0 && allDistractorVi.length >= 4) {
      ctxCounter += 1;
      const distractors = seededShuffle(allDistractorVi.filter((v) => v !== item.ex.vi), rng);
      const { options, correctIndex } = buildShuffledOptions(item.ex.vi, distractors, rng);
      bank.push({
        id: `${cacheKey}-ctx-${ctxCounter}`,
        type: "jlpt_grammar_context",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
        badge: "問題3 • Hiểu sắc thái câu",
        isTricky: false,
        prompt: "つぎの にほんごの いみとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。",
        passageJp: item.ex.jp,
        audioText: item.ex.jp,
        options,
        correctIndex,
        explanation: `「${item.ex.jp}」 = "${item.ex.vi}" (Mẫu: ${item.g.pattern} — ${item.g.meaning}).`,
        explanationDetail: {
          fullSentenceJp: item.ex.jp,
          readingGuide: item.ex.kana || undefined,
          sentenceMeaningVi: item.ex.vi,
          coreReason: `Câu sử dụng mẫu 「${item.g.pattern}」 (${item.g.meaning}), dịch chính xác là "${item.ex.vi}".`,
          optionAnalyses: options.map((opt, optIdx) => {
            if (optIdx === correctIndex) {
              return { option: opt, isCorrect: true, reason: `Dịch sát sắc thái mẫu 「${item.g.pattern}」.` };
            }
            const other = exByVi.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: other
                ? `Là nghĩa của câu khác 「${other.jp}」 (mẫu ${other.pattern}).`
                : `Lệch nghĩa so với câu tiếng Nhật đã cho.`,
            };
          }),
        },
      });
    } else if (allDistractorJp.length >= 4) {
      ctxCounter += 1;
      const distractors = seededShuffle(allDistractorJp.filter((j) => j !== item.ex.jp), rng);
      const { options, correctIndex } = buildShuffledOptions(item.ex.jp, distractors, rng);
      bank.push({
        id: `${cacheKey}-ctx-${ctxCounter}`,
        type: "jlpt_grammar_context",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
        badge: "問題3 • Chọn câu đúng ngữ cảnh",
        isTricky: false,
        prompt: `「${item.ex.vi}」を あらわす にほんごとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。`,
        audioText: item.ex.jp,
        options,
        correctIndex,
        explanation: `Câu đúng là 「${item.ex.jp}」 sử dụng mẫu 「${item.g.pattern}」 (${item.g.meaning}).`,
        explanationDetail: {
          fullSentenceJp: item.ex.jp,
          readingGuide: item.ex.kana || undefined,
          sentenceMeaningVi: item.ex.vi,
          coreReason: `Câu 「${item.ex.jp}」 vận dụng đúng mẫu 「${item.g.pattern}」 (${item.g.meaning}) để diễn đạt "${item.ex.vi}".`,
          optionAnalyses: options.map((opt, optIdx) => {
            if (optIdx === correctIndex) {
              return { option: opt, isCorrect: true, reading: item.ex.kana, reason: `Khớp hoàn toàn ý "${item.ex.vi}".` };
            }
            const other = exByJp.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reading: other?.kana,
              reason: other
                ? `Câu này có nghĩa là "${other.vi}" (mẫu ${other.pattern}), khác với ý cần diễn đạt.`
                : `Không khớp ý nghĩa đề bài yêu cầu.`,
            };
          }),
        },
      });
    }
  });

  // 4B. Tricky: Nhận diện đúng mẫu câu & sắc thái từ câu hội thoại bài học + Chọn mẫu theo tình huống
  for (const item of seededShuffle(lessonExampleRows, rng)) {
    const sameLessonPatterns = lessonGrammar
      .filter((og) => og.pattern !== item.g.pattern)
      .map((og) => `${og.pattern} (${og.meaning})`);
    const earlierPatterns = seededShuffle(
      earlierLessonsGrammar
        .filter((og) => og.pattern !== item.g.pattern)
        .map((og) => `${og.pattern} (${og.meaning})`),
      rng
    );
    const distractorPatterns = [...seededShuffle(sameLessonPatterns, rng), ...earlierPatterns];
    if (distractorPatterns.length < 3) continue;

    ctxCounter += 1;
    const correctLabel = `${item.g.pattern} (${item.g.meaning})`;
    const { options, correctIndex } = buildShuffledOptions(correctLabel, distractorPatterns, rng);

    bank.push({
      id: `${cacheKey}-ctx-${ctxCounter}`,
      type: "jlpt_grammar_context",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
      badge: "⚡ Bẫy sắc thái mẫu câu",
      isTricky: true,
      trapNote: "Các đáp án nhiễu lấy ưu tiên từ các mẫu ngữ pháp ngay trong bài học này!",
      prompt: "つぎの かいわで つかわれている ぶんぽうとして ただしい ものを、１・２・３・４から ひとつ えらんで ください。",
      passageJp: `A：「${item.ex.jp}」`,
      audioText: item.ex.jp,
      options,
      correctIndex,
      explanation: `Câu 「${item.ex.jp}」 ("${item.ex.vi}") dùng mẫu 「${item.g.pattern}」 (${item.g.meaning}). ${item.g.explanation}`,
      explanationDetail: {
        fullSentenceJp: item.ex.jp,
        readingGuide: item.ex.kana || undefined,
        sentenceMeaningVi: item.ex.vi,
        coreReason: `Trong câu 「${item.ex.jp}」 ("${item.ex.vi}"), cấu trúc chính được dùng là 「${item.g.pattern}」 (${item.g.meaning}).`,
        optionAnalyses: options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đúng — khớp chính xác mẫu câu và sắc thái "${item.ex.vi}".`
              : `Loại — đây là mẫu ngữ pháp khác, không xuất hiện trong câu 「${item.ex.jp}」.`,
        })),
      },
    });
  }

  for (const g of lessonGrammar) {
    const distractors = getConfusableGrammarDistractors(g.pattern, allPatternPool, rng);
    if (distractors.length < 3) continue;
    ctxCounter += 1;
    const sampleEx = g.examples[0];
    const { options, correctIndex } = buildShuffledOptions(g.pattern, distractors, rng);

    bank.push({
      id: `${cacheKey}-ctx-${ctxCounter}`,
      type: "jlpt_grammar_context",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
      badge: "⚡ Bẫy chọn mẫu theo tình huống",
      isTricky: true,
      trapNote: "Chọn chính xác mẫu ngữ pháp của bài phù hợp với sắc thái & quy tắc dùng!",
      prompt: `「${g.meaning}」を あらわす ぶんぽうとして いちばん いい ものを、１・２・３・４から ひとつ えらんで ください。`,
      options,
      correctIndex,
      explanation: `Mẫu phù hợp chính xác là 「${g.pattern}」.${sampleEx ? ` Ví dụ chuẩn: 「${sampleEx.jp}」 ("${sampleEx.vi}").` : ""}`,
      explanationDetail: {
        fullSentenceJp: sampleEx?.jp,
        readingGuide: sampleEx?.kana,
        sentenceMeaningVi: sampleEx?.vi,
        coreReason: `Tình huống "${g.meaning}" khớp đúng công dụng của mẫu 「${g.pattern}」 (${g.formation}).`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return { option: opt, isCorrect: true, reason: `Đúng — 「${opt}」 dùng để diễn đạt "${g.meaning}".` };
          }
          const otherG = grammarByPattern.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason: otherG
              ? `Loại — 「${opt}」 mang nghĩa "${otherG.meaning}", khác với tình huống đang hỏi.`
              : `Loại — 「${opt}」 dùng để ${describeGrammarMarker(opt)}, không khớp tình huống này.`,
          };
        }),
      },
    });
  }

  GRAMMAR_BANK_CACHE.set(cacheKey, bank);
  return bank;
}

/**
 * Rút gói câu hỏi Ngữ pháp cân bằng theo dạng JLPT & độ khó (mặc định 50% Chuẩn + 50% Bẫy JLPT).
 */
export function drawBalancedGrammarPack(
  bank: GrammarBankQuestion[],
  packSize: number,
  filterType: GrammarQuestionType | "all" = "all",
  difficulty: QuizDifficultyFilter = "balanced"
): GrammarBankQuestion[] {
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
    return drawByGrammarBucket(pool, targetSize, filterType);
  }

  const trickyPool = pool.filter((q) => q.isTricky);
  const standardPool = pool.filter((q) => !q.isTricky);
  let trickyTarget = Math.min(Math.ceil(targetSize / 2), trickyPool.length);
  let stdTarget = Math.min(targetSize - trickyTarget, standardPool.length);
  if (trickyTarget + stdTarget < targetSize) {
    trickyTarget = Math.min(targetSize - stdTarget, trickyPool.length);
  }

  return randomShuffle([
    ...drawByGrammarBucket(trickyPool, trickyTarget, filterType),
    ...drawByGrammarBucket(standardPool, stdTarget, filterType),
  ]);
}

function drawByGrammarBucket(
  pool: GrammarBankQuestion[],
  targetSize: number,
  filterType: GrammarQuestionType | "all"
): GrammarBankQuestion[] {
  if (filterType !== "all") {
    return randomShuffle(pool).slice(0, targetSize);
  }

  const buckets = new Map<GrammarQuestionType, GrammarBankQuestion[]>();
  for (const t of ALL_GRAMMAR_QUESTION_TYPES) {
    buckets.set(
      t,
      randomShuffle(pool.filter((q) => q.type === t))
    );
  }

  const drawn: GrammarBankQuestion[] = [];
  const active = randomShuffle([...ALL_GRAMMAR_QUESTION_TYPES]);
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
