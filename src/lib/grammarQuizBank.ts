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
  /** Chú thích gợi ý (nếu có) */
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

// Longest-first Japanese grammar & particle markers for clean cloze extraction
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
  "し、",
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
  "の",
];

interface CuratedConnectionTrap {
  level: "so-cap" | "so-trung-cap";
  prompt: string;
  passageJp: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

// Bộ bẫy chia thể & kết hợp (接続) kinh điển của JLPT N5 / N4 / N3
const CURATED_JLPT_TRAPS: CuratedConnectionTrap[] = [
  // --- SƠ CẤP (N5/N4) ---
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG đi trước 「まえに」 (chú ý câu ở thì quá khứ!):",
    passageJp: "昨日、寝る（　　　）日記を書きました。",
    options: ["まえに", "あとで", "ながら", "ときで"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển JLPT: dù vế sau ở quá khứ (書きました), trước 「まえに」 LUÔN dùng thể từ điển Vる (寝るまえに), không dùng Vた!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đứng trước 「まえに」:",
    passageJp: "日本へ（　　　）まえに、日本語を勉強しました。",
    options: ["来る", "来た", "来て", "来ます"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vる + まえに (trước khi làm gì). Dù câu kết thúc bằng 勉強しました (quá khứ), động từ trước まえに vẫn giữ Vる (来る)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đứng trước 「あとで」:",
    passageJp: "ご飯を（　　　）あとで、薬を飲みます。",
    options: ["食べた", "食べる", "食べて", "食べます"],
    correctIndex: 0,
    explanation: "Ngược lại với まえに: trước 「あとで」 LUÔN dùng thể quá khứ Vた (食べたあとで), kể cả khi vế sau ở hiện tại/tương lai!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng ĐÚNG khi nối tính từ đuôi -i với 「くなります」:",
    passageJp: "11月になって、毎日だんだん（　　　）なりました。",
    options: ["寒く", "寒い", "寒に", "寒くて"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + なる → bỏ い thêm く (寒くなる). Rất nhiều bạn nhầm sang 寒になる (chỉ dùng cho な-adj/N)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG đi với động từ chỉ năng lực 「わかります / できます」:",
    passageJp: "兄は英語（　　　）少しわかります。",
    options: ["が", "を", "で", "に"],
    correctIndex: 0,
    explanation: "Bẫy cực hay ra ở N5/N4: わかります・できます・好きです・上手です đi với trợ từ 「が」, KHÔNG dùng 「を」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG chỉ phương tiện di chuyển vs điểm xuống tàu:",
    passageJp: "新宿駅（　　　）電車（　　　）降ります。",
    options: ["で・を", "に・を", "を・に", "で・に"],
    correctIndex: 0,
    explanation: "Xuống tàu tại ga X dùng 「駅で 電車を 降ります」 (khác với lên tàu là 「電車に 乗ります」!).",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG đi với 「乗ります」(lên xe/tàu):",
    passageJp: "毎朝、8時のバス（　　　）乗って会社へ行きます。",
    options: ["に", "を", "で", "が"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển: 乗る (lên xe) đi với 「に」, còn 降りる (xuống xe) mới đi với 「を」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn cách dùng ĐÚNG cho lời khuyên 「〜ほうがいいです」:",
    passageJp: "風邪をひいたときは、早く（　　　）ほうがいいですよ。",
    options: ["寝た", "寝て", "寝ます", "寝よう"],
    correctIndex: 0,
    explanation: "Lời khuyên khẳng định chuẩn JLPT dùng 「Vた + ほうがいいです」 (寝たほうがいい), khuyên đừng làm dùng 「Vない + ほうがいい」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đi với 「〜ながら」(vừa làm A vừa làm B):",
    passageJp: "いつも音楽を（　　　）ながら、勉強します。",
    options: ["聞き", "聞く", "聞いて", "聞いた"],
    correctIndex: 0,
    explanation: "Cấu trúc 「Vます (bỏ ます) + ながら」 → 聞きながら. Rất dễ bị lừa chọn 聞いてながら!",
  },
  {
    level: "so-cap",
    prompt: "Chọn cách nối ĐÚNG với tính từ đuôi -na khi bổ nghĩa cho danh từ:",
    passageJp: "ここはとても（　　　）町ですね。",
    options: ["きれいな", "きれいだ", "きれい", "きれいの"],
    correctIndex: 0,
    explanation: "Bẫy N5 kinh điển: 「きれい」 kết thúc bằng い nhưng là TÍNH TỪ ĐUÔI -NA (cùng nhóm với 有名・元気・嫌い), nên bổ nghĩa danh từ phải có 「な」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng phủ định ĐÚNG của 「きれい」(đẹp/sạch):",
    passageJp: "この部屋はあまり（　　　）。",
    options: ["きれいじゃありません", "きれくないです", "きれいじゃないくない", "きれありません"],
    correctIndex: 0,
    explanation: "「きれい」 là tính từ đuôi -na nên chia phủ định là 「きれいじゃありません」, KHÔNG bao giờ chia kiểu きれくない!",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG khi nói ở đâu CÓ đồ vật vs ở đâu DIỄN RA sự kiện:",
    passageJp: "明日、公園（　　　）お祭りがあります。",
    options: ["で", "に", "を", "へ"],
    correctIndex: 0,
    explanation: "Bẫy siêu lừa: có đồ vật dùng 「に」 (机の上に本がある), nhưng có SỰ KIỆN/LỄ HỘI/BỮA TIỆC diễn ra dùng 「で」 (公園でお祭りがある)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG của mẫu cấm đoán 「〜てはいけません」:",
    passageJp: "図書館の中で大きい声で（　　　）はいけません。",
    options: ["話して", "話す", "話さない", "話し"],
    correctIndex: 0,
    explanation: "Cấm đoán dùng 「Vて + はいけません」 (話してはいけません). Dễ nhầm với 話さないでください.",
  },
  {
    level: "so-cap",
    prompt: "Phân biệt 「〜なくてもいいです」 vs 「〜てはいけません」:",
    passageJp: "明日は休みですから、早く（　　　）ですよ。",
    options: ["起きなくてもいい", "起きてはいけません", "起きなければなりません", "起きたほうがいい"],
    correctIndex: 0,
    explanation: "Ngày mai được nghỉ nên KHÔNG CẦN dậy sớm → 「Vなくてもいいです」 (khác với てはいけません = bị cấm!).",
  },
  // --- SƠ TRUNG CẤP (N4/N3) ---
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「ために」 vs 「ように」 theo tính chủ ý của động từ:",
    passageJp: "日本語が上手に（　　　）、毎日ニュースを聞いています。",
    options: ["話せるように", "話せるために", "話すように", "話したために"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển N4/N3: Thể khả năng (話せる = động từ phi ý chí) BẮT BUỘC đi với 「ように」, KHÔNG dùng 「ために」!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn dạng kết hợp ĐÚNG với 「〜のに」(mặc dù):",
    passageJp: "今日は（　　　）のに、会社へ行かなければなりません。",
    options: ["休みな", "休み", "休みだ", "休みの"],
    correctIndex: 0,
    explanation: "Danh từ / Tính từ đuôi -na đứng trước 「のに」 PHẢI thêm 「な」 (休みなのに), khác với 「けど」 dùng だ!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn dạng ĐÚNG của 「〜すぎる」(quá mức) với tính từ đuôi -i:",
    passageJp: "このスープは（　　　）すぎて、飲めません。",
    options: ["熱", "熱い", "熱く", "熱さ"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + すぎる → BỎ 「い」 (熱すぎる). Chỉ riêng 「いい」 đổi thành 「よすぎる」!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「〜ておく」 vs 「〜てある」 vs 「〜てしまう」:",
    passageJp: "お客さんが来る前に、部屋をきれいに掃除（　　　）。",
    options: ["しておきます", "してあります", "してしまいます", "してみます"],
    correctIndex: 0,
    explanation: "Làm sẵn trước để chuẩn bị cho việc sắp xảy ra (trước khi khách tới) dùng 「Vておく」 (掃除しておきます).",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「〜てくれる」 vs 「〜てあげる」 vs 「〜てもらう」:",
    passageJp: "重い荷物を持っていたら、知らない人が手伝っ（　　　）。",
    options: ["てくれました", "てあげました", "てもらいました", "てやりました"],
    correctIndex: 0,
    explanation: "Chủ ngữ là 「知らない人が」(người khác làm ơn cho MÌNH) → BẮT BUỘC dùng 「てくれました」! Nếu dùng てもらいました thì chủ ngữ phải là 「私は 知らない人に」.",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「〜そうだ」(trông có vẻ) vs 「〜そうだ」(nghe nói):",
    passageJp: "天気予報によると、明日は雨が（　　　）そうです。",
    options: ["降る", "降り", "降って", "降ろう"],
    correctIndex: 0,
    explanation: "Có 「〜によると」(theo dự báo thời tiết) → là そうだ NGHE NÓI (truyền đạt), nên nối với THỂ THÔNG THƯỜNG 「降るそうです」 (khác với 降りそうだ = nhìn mây đen trông sắp mưa)!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「〜ようになる」 vs 「〜ようにする」:",
    passageJp: "健康のために、毎日30分歩く（　　　）。",
    options: ["ようにしています", "ようになりました", "ことにしました", "ところでした"],
    correctIndex: 0,
    explanation: "Cố gắng duy trì thói quen có chủ ý dùng 「Vる + ようにしています」. 「ようになる」 chỉ sự biến đổi năng lực/trạng thái tự nhiên.",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn dạng ĐÚNG đứng trước 「〜やすい / 〜にくい」:",
    passageJp: "この辞書は字が大きくて、とても（　　　）やすいです。",
    options: ["見", "見る", "見て", "見た"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vます (bỏ ます) + やすい/にくい → 見やすい (dễ nhìn). Tránh bẫy 見るやすい hay 見てやすい!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt Tôn kính ngữ (尊敬語) vs Khiêm nhường ngữ (謙譲語):",
    passageJp: "部長、もう資料を（　　　）か。",
    options: ["ご覧になりました", "拝見しました", "申しました", "まいりました"],
    correctIndex: 0,
    explanation: "Chủ ngữ hành động là 「部長」(sếp) → dùng Tôn kính ngữ 「ご覧になりましたか」. 拝見する là Khiêm nhường ngữ chỉ dùng cho hành động của chính mình!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn Khiêm nhường ngữ ĐÚNG khi tự giới thiệu tên:",
    passageJp: "はじめまして、私はベトナムから来たミンと（　　　）。",
    options: ["申します", "おっしゃいます", "いらっしゃいます", "なさいます"],
    correctIndex: 0,
    explanation: "Nói về chính bản thân mình → dùng Khiêm nhường ngữ 「申します」 (tôi tên là...). おっしゃいます là Tôn kính ngữ dùng cho cấp trên!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn cấu trúc ĐÚNG với 「〜かどうか」(liệu có... hay không):",
    passageJp: "田中さんがパーティーに（　　　）かどうか、まだ分かりません。",
    options: ["来る", "来ます", "来て", "来るの"],
    correctIndex: 0,
    explanation: "Trước 「かどうか」 dùng THỂ THÔNG THƯỜNG (bỏ だ với N/な-adj) → 「来るかどうか」. Không dùng 来ますかどうか!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Phân biệt 「〜によって」 vs 「〜によると」:",
    passageJp: "国（　　　）、食事のマナーが違います。",
    options: ["によって", "によると", "について", "にとって"],
    correctIndex: 0,
    explanation: "「Nによって」 = tùy thuộc vào từng N (tùy mỗi nước mà phép lịch sự khác nhau). 「Nによると」 = theo nguồn tin N (thường đi với そうだ).",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn dạng ĐÚNG khi nối với 「〜ばかり」(vừa mới làm xong):",
    passageJp: "さっき昼ご飯を（　　　）ばかりなので、まだお腹がいっぱいです。",
    options: ["食べた", "食べる", "食べて", "食べます"],
    correctIndex: 0,
    explanation: "「Vた + ばかり」 = vừa mới làm xong (theo cảm giác người nói). Cẩn thận nhầm sang 食べるばかり (= toàn ăn không làm gì khác)!",
  },
  {
    level: "so-trung-cap",
    prompt: "Bẫy JLPT N3: Chọn thể ĐÚNG cho 「〜はずがない」(không đời nào có chuyện...):",
    passageJp: "彼は日本に10年も住んでいたから、日本語が（　　　）はずがない。",
    options: ["話せない", "話さない", "話せる", "話した"],
    correctIndex: 0,
    explanation: "Sống ở Nhật 10 năm thì không đời nào KHÔNG NÓI ĐƯỢC tiếng Nhật → 「話せないはずがない」 (bẫy dễ nhầm khẳng định/phủ định kép!).",
  },
];

function findGrammarMarkerInSentence(jp: string): string | null {
  for (const marker of GRAMMAR_MARKERS) {
    const idx = jp.indexOf(marker);
    // Avoid matching the very first character of the sentence for single particles
    if (idx > 0 || (idx === 0 && marker.length >= 3)) {
      return marker;
    }
  }
  return null;
}

/**
 * Tách một câu tiếng Nhật thật thành 4 cụm cú pháp tự nhiên cho dạng 問題2 (Sắp xếp tìm dấu ★).
 * Trả về null nếu câu quá ngắn (< 8 ký tự).
 */
function splitSentenceIntoFourStarChunks(
  jp: string
): { prefix: string; chunks: [string, string, string, string]; suffix: string } | null {
  const clean = jp.replace(/\s+/g, "").trim();
  if (clean.length < 8) return null;

  // Separate trailing punctuation
  const punctMatch = clean.match(/[。？！?!]+$/);
  const suffix = punctMatch ? punctMatch[0] : "";
  const body = suffix ? clean.slice(0, -suffix.length) : clean;
  if (body.length < 7) return null;

  // Collect natural split boundaries after particles / commas
  const boundaryChars = new Set(["は", "が", "を", "に", "で", "へ", "と", "も", "の", "、", "て", "ら", "か"]);
  const splitPoints: number[] = [];
  for (let i = 1; i < body.length - 1; i += 1) {
    if (boundaryChars.has(body[i])) {
      // Do not split right before a comma or closing quote
      if (body[i + 1] !== "、" && body[i + 1] !== "」") {
        splitPoints.push(i + 1);
      }
    }
  }

  // Pick 3 well-spaced split points to form 4 balanced chunks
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

  // Fallback equal-ish character split if sentence has few particles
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
  // Ensure all 4 chunks are unique so there's never an ambiguous answer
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
 * Xây dựng ngân hàng CHÍNH XÁC 200 câu Trắc nghiệm Ngữ pháp chuẩn JLPT cho MỖI BÀI HỌC:
 * - 100 câu Chuẩn JLPT (isTricky: false)
 * - 100 câu Bẫy JLPT lắt léo (isTricky: true)
 * Phân bổ đều 4 dạng chuẩn đề JLPT (50 câu/dạng = 25 chuẩn + 25 bẫy):
 * 1. 問題1: Chọn ngữ pháp & trợ từ trong câu (50 = 25 chuẩn + 25 bẫy cặp dễ nhầm)
 * 2. 問題2: Sắp xếp câu tìm dấu ★ chuẩn JLPT (50 = 25 chuẩn + 25 bẫy ★ không gợi ý)
 * 3. Bẫy chia thể & Kết hợp (接続) (50 = 25 chuẩn + 25 bẫy chia thể JLPT)
 * 4. 問題3: Ngữ pháp trong hội thoại & Sắc thái câu (50 = 25 chuẩn + 25 bẫy sắc thái)
 */
export function getGrammarQuestionBank(lesson: LessonData): GrammarBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-g201`;
  const cached = GRAMMAR_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonGrammar = lesson.grammar;
  if (!lessonGrammar.length && !lesson.practice.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  const allBookGrammar: GrammarPoint[] = book
    ? book.lessons.flatMap((l) => l.grammar)
    : lessonGrammar;
  const grammarByPattern = new Map<string, GrammarPoint>();
  const grammarByFormation = new Map<string, GrammarPoint>();
  const grammarByMeaning = new Map<string, GrammarPoint>();
  for (const bg of allBookGrammar) {
    if (bg.pattern && !grammarByPattern.has(bg.pattern)) grammarByPattern.set(bg.pattern, bg);
    if (bg.formation && !grammarByFormation.has(bg.formation)) grammarByFormation.set(bg.formation, bg);
    if (bg.meaning && !grammarByMeaning.has(bg.meaning)) grammarByMeaning.set(bg.meaning, bg);
  }
  const siblingExamples = book
    ? book.lessons
        .filter((l) => l.lessonNumber !== lesson.lessonNumber)
        .flatMap((l) => l.grammar.flatMap((g) => g.examples.map((ex) => ({ ...ex, g }))))
    : [];

  const seed =
    lesson.lessonNumber * 24107 +
    (lesson.bookSlug === "so-cap" ? 419 : lesson.bookSlug === "so-trung-cap" ? 733 : 1031);
  const rng = createSeededRng(seed);

  const bank: GrammarBankQuestion[] = [];

  // Collect all authentic sentences from this lesson (grammar examples + vocab examples + dialogues)
  const lessonSentencePool: Array<{
    jp: string;
    kana?: string;
    vi: string;
    pattern: string;
    explanation: string;
  }> = [];

  for (const g of lessonGrammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi) {
        lessonSentencePool.push({
          jp: ex.jp,
          kana: ex.kana,
          vi: ex.vi,
          pattern: g.pattern,
          explanation: `${g.pattern} (${g.meaning}): ${g.explanation}`,
        });
      }
    }
  }
  for (const v of lesson.vocab) {
    if (v.exampleJp && v.exampleVi) {
      lessonSentencePool.push({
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
      if (l.jp && l.vi) {
        lessonSentencePool.push({
          jp: l.jp,
          kana: l.kana,
          vi: l.vi,
          pattern: d.title,
          explanation: `Hội thoại「${d.title}」: 「${l.jp}」 = "${l.vi}".`,
        });
      }
    }
  }

  // Extract marker-blankable sentences from lesson + sibling lessons as backup
  const blankableSentences: Array<{
    before: string;
    marker: string;
    after: string;
    fullJp: string;
    kana?: string;
    vi: string;
    explanation: string;
  }> = [];

  const pushBlankable = (jp: string, vi: string, explanation: string, kana?: string) => {
    const marker = findGrammarMarkerInSentence(jp);
    if (!marker) return;
    const idx = jp.indexOf(marker, marker.length === 1 ? 1 : 0);
    if (idx === -1) return;
    blankableSentences.push({
      before: jp.slice(0, idx),
      marker,
      after: jp.slice(idx + marker.length),
      fullJp: jp,
      kana,
      vi,
      explanation,
    });
  };

  for (const s of lessonSentencePool) {
    pushBlankable(s.jp, s.vi, s.explanation, s.kana);
  }
  if (blankableSentences.length < 30) {
    for (const ex of seededShuffle(siblingExamples, rng).slice(0, 40)) {
      pushBlankable(ex.jp, ex.vi, `${ex.g.pattern} (${ex.g.meaning}): ${ex.g.explanation}`, ex.kana);
    }
  }

  const curatedPracticeGrammar = lesson.practice.filter(
    (p) => p.type === "grammar" || p.type === "particle" || p.type === "order"
  );
  const allMarkersInPool = Array.from(
    new Set([...blankableSentences.map((b) => b.marker), "は", "が", "を", "に", "で", "から", "ので、", "のに、", "ために", "ように"])
  );

  // =========================================================================
  // 1. 問題1: CHỌN DẠNG NGỮ PHÁP & TRỢ TỪ (50 CÂU = 25 CHUẨN + 25 BẪY)
  // =========================================================================
  const shuffledBlankable = seededShuffle(blankableSentences, rng);
  for (let i = 0; i < 50; i += 1) {
    const isTricky = i >= 25;

    // Include curated lesson.practice items first inside standard/tricky slots
    if (!isTricky && i < curatedPracticeGrammar.length) {
      const p = curatedPracticeGrammar[i];
      bank.push({
        id: `${cacheKey}-m1-${i + 1}`,
        type: "jlpt_grammar_form",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_form.label,
        badge: "問題1 • Vận dụng ngữ pháp",
        isTricky: false,
        prompt: p.prompt,
        passageJp: p.promptKana,
        options: p.options,
        correctIndex: p.correctIndex,
        explanation: p.explanation,
        explanationDetail: {
          fullSentenceJp: p.prompt.includes("（")
            ? p.prompt.replace(/（[^）]*）/g, p.options[p.correctIndex])
            : undefined,
          readingGuide: p.promptKana || undefined,
          coreReason: p.explanation,
          optionAnalyses: p.options.map((opt, idx) => ({
            option: opt,
            isCorrect: idx === p.correctIndex,
            reason:
              idx === p.correctIndex
                ? `Đúng chuẩn ngữ pháp: ${describeGrammarMarker(opt)}.`
                : `Loại vì 「${opt}」 là ${describeGrammarMarker(opt)} — không khớp cấu trúc câu này.`,
          })),
        },
      });
      continue;
    }

    const item = shuffledBlankable[i % Math.max(1, shuffledBlankable.length)];
    if (!item) break;

    const distractors = isTricky
      ? getConfusableGrammarDistractors(item.marker, allMarkersInPool, rng)
      : seededShuffle(
          allMarkersInPool.filter((m) => m !== item.marker),
          rng
        );
    const { options, correctIndex } = buildShuffledOptions(item.marker, distractors, rng);

    bank.push({
      id: `${cacheKey}-m1-${i + 1}`,
      type: "jlpt_grammar_form",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_form.label,
      badge: isTricky ? "問題1 • Bẫy ngữ pháp dễ nhầm" : "問題1 • Điền ngữ pháp",
      isTricky,
      trapNote: isTricky
        ? "4 phương án đều thuộc cùng họ ngữ pháp / trợ từ dễ gây nhầm lẫn nhất trong JLPT!"
        : undefined,
      prompt: isTricky
        ? "Chọn ngữ pháp / trợ từ CHÍNH XÁC nhất điền vào（　　　）(cẩn thận bẫy cùng nhóm):"
        : "Chọn từ / cụm ngữ pháp thích hợp để hoàn thành câu sau:",
      passageJp: `${item.before}（　　　）${item.after}`,
      hintVi: isTricky ? undefined : `Ý nghĩa câu: "${item.vi}"`,
      audioText: item.fullJp,
      options,
      correctIndex,
      explanation: `Câu hoàn chỉnh: 「${item.fullJp}」 ("${item.vi}"). ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: item.fullJp,
        readingGuide: item.kana || undefined,
        sentenceMeaningVi: item.vi,
        coreReason: `Cần dùng 「${item.marker}」 (${describeGrammarMarker(item.marker)}) để tạo câu hoàn chỉnh "${item.vi}". ${item.explanation}`,
        optionAnalyses: options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đúng — 「${opt}」: ${describeGrammarMarker(opt)}.`
              : `Loại — 「${opt}」 dùng để ${describeGrammarMarker(opt)}, lắp vào câu sẽ sai ngữ pháp hoặc lệch nghĩa.`,
        })),
      },
    });
  }

  // =========================================================================
  // 2. 問題2: SẮP XẾP CÂU TÌM DẤU ★ CHUẨN JLPT (50 CÂU = 25 CHUẨN + 25 BẪY ★)
  // =========================================================================
  const starPool: Array<{
    prefix: string;
    chunks: [string, string, string, string];
    suffix: string;
    fullJp: string;
    kana?: string;
    vi: string;
    explanation: string;
  }> = [];

  for (const s of lessonSentencePool) {
    const split = splitSentenceIntoFourStarChunks(s.jp);
    if (split) {
      starPool.push({ ...split, fullJp: s.jp, kana: s.kana, vi: s.vi, explanation: s.explanation });
    }
  }
  if (starPool.length < 28) {
    for (const ex of seededShuffle(siblingExamples, rng)) {
      const split = splitSentenceIntoFourStarChunks(ex.jp);
      if (split) {
        starPool.push({
          ...split,
          fullJp: ex.jp,
          kana: ex.kana,
          vi: ex.vi,
          explanation: `${ex.g.pattern} (${ex.g.meaning})`,
        });
      }
      if (starPool.length >= 45) break;
    }
  }

  const shuffledStars = seededShuffle(starPool, rng);
  for (let i = 0; i < 50; i += 1) {
    const isTricky = i >= 25;
    const item = shuffledStars[i % Math.max(1, shuffledStars.length)];
    if (!item) break;

    const starSlot = isTricky ? (i % 2 === 0 ? 2 : 1) : (i % 4);
    const correctChunk = item.chunks[starSlot];
    const shuffledOptions = seededShuffle([...item.chunks], rng);
    const slots = [0, 1, 2, 3].map((idx) => (idx === starSlot ? " ★ " : "＿＿")).join("　");
    const orderedSequence = item.chunks
      .map((c, idx) => (idx === starSlot ? `【★ ${c}】` : c))
      .join(" → ");

    bank.push({
      id: `${cacheKey}-star-${i + 1}`,
      type: "jlpt_star_order",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_star_order.label,
      badge: isTricky ? "問題2 • Bẫy sắp xếp ★" : "問題2 • Sắp xếp câu ★",
      isTricky,
      trapNote: isTricky
        ? "Không dịch sẵn gợi ý — hãy ghép đúng trật tự ngữ pháp Nhật rồi xác định cụm nằm đúng vị trí ★!"
        : undefined,
      prompt: "Sắp xếp 4 cụm từ dưới đây thành câu đúng rồi chọn cụm nằm ở vị trí ★:",
      passageJp: `${item.prefix}${slots}${item.suffix}`,
      hintVi: isTricky ? undefined : `Nghĩa câu mục tiêu: "${item.vi}"`,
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
  }

  // =========================================================================
  // 3. BẪY CHIA THỂ & KẾT HỢP (接続) (50 CÂU = 25 CHUẨN + 25 BẪY JLPT)
  // =========================================================================
  const otherFormations = Array.from(new Set(allBookGrammar.map((g) => g.formation).filter(Boolean)));
  const otherMeanings = Array.from(new Set(allBookGrammar.map((g) => g.meaning).filter(Boolean)));
  const levelTraps = CURATED_JLPT_TRAPS.filter((t) =>
    lesson.bookSlug === "so-cap" ? t.level === "so-cap" : true
  );
  const shuffledLevelTraps = seededShuffle(levelTraps, rng);

  for (let i = 0; i < 50; i += 1) {
    const isTricky = i >= 25;
    const g = lessonGrammar[i % Math.max(1, lessonGrammar.length)];

    if (!isTricky && g) {
      if (i % 2 === 0) {
        const distractors = seededShuffle(
          otherFormations.filter((f) => f !== g.formation),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(g.formation, distractors, rng);
        const sampleEx = g.examples[0];
        bank.push({
          id: `${cacheKey}-con-${i + 1}`,
          type: "jlpt_connection_trap",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
          badge: "Cấu trúc kết hợp chuẩn",
          isTricky: false,
          prompt: `Cách kết hợp (接続) ĐÚNG của mẫu ngữ pháp 「${g.pattern}」 là gì?`,
          options,
          correctIndex,
          explanation: `Mẫu 「${g.pattern}」 (${g.meaning}) kết hợp chuẩn: ${g.formation}.`,
          explanationDetail: {
            fullSentenceJp: sampleEx?.jp,
            readingGuide: sampleEx?.kana,
            sentenceMeaningVi: sampleEx?.vi,
            coreReason: `Mẫu 「${g.pattern}」 (${g.meaning}) có công thức kết hợp chuẩn: ${g.formation}.`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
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
      } else {
        const distractors = seededShuffle(
          otherMeanings.filter((m) => m !== g.meaning),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(g.meaning, distractors, rng);
        const sampleEx = g.examples[0];
        bank.push({
          id: `${cacheKey}-con-${i + 1}`,
          type: "jlpt_connection_trap",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
          badge: "Ý nghĩa mẫu ngữ pháp",
          isTricky: false,
          prompt: `Mẫu ngữ pháp 「${g.pattern}」 diễn tả ý nghĩa chính nào?`,
          options,
          correctIndex,
          explanation: `「${g.pattern}」 = ${g.meaning}. ${g.explanation}`,
          explanationDetail: {
            fullSentenceJp: sampleEx?.jp,
            readingGuide: sampleEx?.kana,
            sentenceMeaningVi: sampleEx?.vi,
            coreReason: `Mẫu 「${g.pattern}」 (${g.formation}) mang nghĩa "${g.meaning}". ${g.explanation}`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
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
    } else {
      const trapIdx = i - 25;
      if (trapIdx < shuffledLevelTraps.length) {
        const t = shuffledLevelTraps[trapIdx];
        const correctOpt = t.options[t.correctIndex];
        const { options, correctIndex } = buildShuffledOptions(
          correctOpt,
          t.options.filter((_, idx) => idx !== t.correctIndex),
          rng
        );
        const fullJp = t.passageJp.replace("（　　　）", correctOpt);
        bank.push({
          id: `${cacheKey}-con-${i + 1}`,
          type: "jlpt_connection_trap",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
          badge: "⚡ Bẫy chia thể kinh điển JLPT",
          isTricky: true,
          trapNote: "Bẫy chia thể / kết hợp (接続) cực hay xuất hiện trong đề thi thật JLPT!",
          prompt: t.prompt,
          passageJp: t.passageJp,
          audioText: fullJp,
          options,
          correctIndex,
          explanation: t.explanation,
          explanationDetail: {
            fullSentenceJp: fullJp,
            coreReason: t.explanation,
            optionAnalyses: options.map((opt, idx) => ({
              option: opt,
              isCorrect: idx === correctIndex,
              reason:
                idx === correctIndex
                  ? `Đúng quy tắc chia thể & kết hợp chuẩn trong câu 「${fullJp}」.`
                  : `Loại — 「${opt}」 (${describeGrammarMarker(opt)}) vi phạm quy tắc chia thể / ngữ pháp của câu này.`,
            })),
          },
        });
      } else if (g) {
        const mutated = mutateFormationTraps(g.formation, rng);
        const fallback = seededShuffle(
          otherFormations.filter((f) => f !== g.formation),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(
          g.formation,
          [...mutated, ...fallback],
          rng
        );
        const sampleEx = g.examples[0];
        bank.push({
          id: `${cacheKey}-con-${i + 1}`,
          type: "jlpt_connection_trap",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_connection_trap.label,
          badge: "⚡ Bẫy kết hợp (接続)",
          isTricky: true,
          trapNote: "Các đáp án nhiễu cố tình đảo Vる↔Vた, Vます↔Vて hoặc な↔だ!",
          prompt: `Chọn công thức kết hợp CHÍNH XÁC cho 「${g.pattern}」 (cẩn thận bẫy chia thể):`,
          options,
          correctIndex,
          explanation: `Kết hợp chuẩn của 「${g.pattern}」: ${g.formation}.${g.note ? ` Lưu ý: ${g.note}` : ""}`,
          explanationDetail: {
            fullSentenceJp: sampleEx?.jp,
            readingGuide: sampleEx?.kana,
            sentenceMeaningVi: sampleEx?.vi,
            coreReason: `Công thức chuẩn của 「${g.pattern}」 (${g.meaning}) là: ${g.formation}.${g.note ? ` Lưu ý: ${g.note}` : ""}`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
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
  }

  // =========================================================================
  // 4. 問題3: NGỮ PHÁP TRONG NGỮ CẢNH & SẮC THÁI (50 CÂU = 25 CHUẨN + 25 BẪY)
  // =========================================================================
  const allPatternPool = Array.from(new Set(allBookGrammar.map((g) => g.pattern).filter(Boolean)));
  const allExamplesWithGrammar = [
    ...lessonGrammar.flatMap((g) => g.examples.map((ex) => ({ ex, g }))),
    ...seededShuffle(siblingExamples, rng).slice(0, 30).map((s) => ({ ex: s, g: s.g })),
  ];
  const shuffledExG = seededShuffle(allExamplesWithGrammar, rng);
  const exByVi = new Map<string, { jp: string; kana: string; pattern: string }>();
  const exByJp = new Map<string, { vi: string; kana: string; pattern: string }>();
  for (const row of allExamplesWithGrammar) {
    if (!exByVi.has(row.ex.vi)) exByVi.set(row.ex.vi, { jp: row.ex.jp, kana: row.ex.kana, pattern: row.g.pattern });
    if (!exByJp.has(row.ex.jp)) exByJp.set(row.ex.jp, { vi: row.ex.vi, kana: row.ex.kana, pattern: row.g.pattern });
  }
  const allExampleVi = Array.from(new Set(allExamplesWithGrammar.map((item) => item.ex.vi)));
  const allExampleJp = Array.from(new Set(allExamplesWithGrammar.map((item) => item.ex.jp)));

  for (let i = 0; i < 50; i += 1) {
    const isTricky = i >= 25;
    const item = shuffledExG[i % Math.max(1, shuffledExG.length)];
    if (!item) break;

    if (!isTricky) {
      if (i % 2 === 0) {
        const distractors = seededShuffle(
          allExampleVi.filter((v) => v !== item.ex.vi),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(item.ex.vi, distractors, rng);
        bank.push({
          id: `${cacheKey}-ctx-${i + 1}`,
          type: "jlpt_grammar_context",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
          badge: "問題3 • Hiểu sắc thái câu",
          isTricky: false,
          prompt: "Câu tiếng Nhật sau diễn đạt sắc thái / ý nghĩa nào đúng nhất?",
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
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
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
      } else {
        const distractors = seededShuffle(
          allExampleJp.filter((j) => j !== item.ex.jp),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(item.ex.jp, distractors, rng);
        bank.push({
          id: `${cacheKey}-ctx-${i + 1}`,
          type: "jlpt_grammar_context",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
          badge: "問題3 • Chọn câu đúng ngữ cảnh",
          isTricky: false,
          prompt: `Để diễn đạt ý "${item.ex.vi}", câu tiếng Nhật nào sau đây đúng nhất?`,
          audioText: item.ex.jp,
          options,
          correctIndex,
          explanation: `Câu đúng là 「${item.ex.jp}」 sử dụng mẫu 「${item.g.pattern}」 (${item.g.meaning}).`,
          explanationDetail: {
            fullSentenceJp: item.ex.jp,
            readingGuide: item.ex.kana || undefined,
            sentenceMeaningVi: item.ex.vi,
            coreReason: `Câu 「${item.ex.jp}」 vận dụng đúng mẫu 「${item.g.pattern}」 (${item.g.meaning}) để diễn đạt "${item.ex.vi}".`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
                return {
                  option: opt,
                  isCorrect: true,
                  reading: item.ex.kana,
                  reason: `Khớp hoàn toàn ý "${item.ex.vi}".`,
                };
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
    } else {
      if (i % 2 === 0) {
        const sameLessonPatterns = lessonGrammar
          .filter((og) => og.pattern !== item.g.pattern)
          .map((og) => `${og.pattern} (${og.meaning})`);
        const otherPatterns = seededShuffle(
          allBookGrammar
            .filter((og) => og.pattern !== item.g.pattern)
            .map((og) => `${og.pattern} (${og.meaning})`),
          rng
        );
        const correctLabel = `${item.g.pattern} (${item.g.meaning})`;
        const { options, correctIndex } = buildShuffledOptions(
          correctLabel,
          [...seededShuffle(sameLessonPatterns, rng), ...otherPatterns],
          rng
        );
        bank.push({
          id: `${cacheKey}-ctx-${i + 1}`,
          type: "jlpt_grammar_context",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
          badge: "⚡ Bẫy sắc thái mẫu câu",
          isTricky: true,
          trapNote: "Các đáp án nhiễu lấy ngay từ các mẫu ngữ pháp cùng bài dễ nhầm sắc thái!",
          prompt: "Câu hội thoại sau đang vận dụng đúng mẫu ngữ pháp và sắc thái nào?",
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
      } else {
        const distractors = getConfusableGrammarDistractors(item.g.pattern, allPatternPool, rng);
        const { options, correctIndex } = buildShuffledOptions(item.g.pattern, distractors, rng);
        bank.push({
          id: `${cacheKey}-ctx-${i + 1}`,
          type: "jlpt_grammar_context",
          typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
          badge: "⚡ Bẫy chọn mẫu theo tình huống",
          isTricky: true,
          trapNote: "Chọn chính xác mẫu ngữ pháp phù hợp với sắc thái & quy tắc dùng!",
          prompt: `Tình huống cần diễn đạt: "${item.g.meaning}". Ghi chú ngữ cảnh: ${
            item.g.note || item.g.explanation
          }`,
          options,
          correctIndex,
          explanation: `Mẫu phù hợp chính xác là 「${item.g.pattern}」. Ví dụ chuẩn: 「${item.ex.jp}」 ("${item.ex.vi}").`,
          explanationDetail: {
            fullSentenceJp: item.ex.jp,
            readingGuide: item.ex.kana || undefined,
            sentenceMeaningVi: item.ex.vi,
            coreReason: `Tình huống "${item.g.meaning}" khớp đúng công dụng của mẫu 「${item.g.pattern}」 (${item.g.formation}).`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
                return { option: opt, isCorrect: true, reason: `Đúng — 「${opt}」 dùng để diễn đạt "${item.g.meaning}".` };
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
    }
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

  const trickyTarget = Math.ceil(targetSize / 2);
  const stdTarget = targetSize - trickyTarget;

  return randomShuffle([
    ...drawByGrammarBucket(pool.filter((q) => q.isTricky), trickyTarget, filterType),
    ...drawByGrammarBucket(pool.filter((q) => !q.isTricky), stdTarget, filterType),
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
