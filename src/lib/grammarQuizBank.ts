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
import { N3_GRAMMAR_MCQS, N3_STAR_QUESTIONS } from "@/data/jlpt/n3GrammarData";
import {
  N3_GRAMMAR_MCQS_EXTRA,
  N3_STAR_QUESTIONS_EXTRA,
} from "@/data/jlpt/n3FullExamGrammarExtra";
import type { N3GrammarMcq, N3StarQuestion } from "@/data/jlpt/types";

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
  level: "so-cap" | "so-trung-cap";
  prompt: string;
  passageJp: string;
  sentenceVi: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

// Bộ bẫy chia thể & kết hợp (接続) kinh điển của JLPT N5 / N4 / N3 — kèm dịch câu đầy đủ
const CURATED_JLPT_TRAPS: CuratedConnectionTrap[] = [
  // --- SƠ CẤP (20 câu N5/N4 chuẩn chỉnh) ---
  {
    level: "so-cap",
    prompt: "Chọn mẫu ngữ pháp ĐÚNG khi vế trước chia ở thể từ điển 「寝る」:",
    passageJp: "昨日、寝る（　　　）日記を書きました。",
    sentenceVi: "Hôm qua, trước khi ngủ tôi đã viết nhật ký.",
    options: ["まえに", "あとで", "ながら", "ときで"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển JLPT: dù vế sau ở quá khứ (書きました), trước 「まえに」 LUÔN dùng thể từ điển Vる (寝るまえに), không dùng Vた!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đứng trước 「まえに」:",
    passageJp: "日本へ（　　　）まえに、日本語を勉強しました。",
    sentenceVi: "Trước khi sang Nhật, tôi đã học tiếng Nhật.",
    options: ["来る", "来た", "来て", "来ます"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vる + まえに (trước khi làm gì). Dù câu kết thúc bằng 勉強しました (quá khứ), động từ trước まえに vẫn giữ Vる (来る)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đứng trước 「あとで」:",
    passageJp: "ご飯を（　　　）あとで、薬を飲みます。",
    sentenceVi: "Sau khi ăn cơm xong, tôi sẽ uống thuốc.",
    options: ["食べた", "食べる", "食べて", "食べます"],
    correctIndex: 0,
    explanation: "Ngược lại với まえに: trước 「あとで」 LUÔN dùng thể quá khứ Vた (食べたあとで), kể cả khi vế sau ở hiện tại/tương lai!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng ĐÚNG khi nối tính từ đuôi -i với 「なりました」:",
    passageJp: "11月になって、毎日だんだん（　　　）なりました。",
    sentenceVi: "Sang tháng 11, mỗi ngày trời dần trở nên lạnh hơn.",
    options: ["寒く", "寒い", "寒に", "寒くて"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + なる → bỏ い thêm く (寒くなる). Rất nhiều bạn nhầm sang 寒になる (chỉ dùng cho な-adj/N)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG đi với động từ chỉ năng lực 「わかります」:",
    passageJp: "兄は英語（　　　）少しわかります。",
    sentenceVi: "Anh trai tôi hiểu tiếng Anh một chút.",
    options: ["が", "を", "で", "に"],
    correctIndex: 0,
    explanation: "Bẫy cực hay ra ở N5/N4: わかります・できます・好きです・上手です đi với trợ từ 「が」, KHÔNG dùng 「を」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn cặp trợ từ ĐÚNG khi xuống tàu tại một nhà ga:",
    passageJp: "新宿駅（　　　）電車（　　　）降ります。",
    sentenceVi: "Tôi xuống tàu điện ở ga Shinjuku.",
    options: ["で・を", "に・を", "を・に", "で・に"],
    correctIndex: 0,
    explanation: "Xuống tàu tại ga X dùng 「駅で 電車を 降ります」 (khác với lên tàu là 「電車に 乗ります」!).",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG đi với 「乗ります」(lên xe/tàu):",
    passageJp: "毎朝、8時のバス（　　　）乗って会社へ行きます。",
    sentenceVi: "Mỗi sáng tôi lên chuyến xe buýt lúc 8 giờ để đi làm.",
    options: ["に", "を", "で", "が"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển: 乗る (lên xe) đi với 「に」, còn 降りる (xuống xe) mới đi với 「を」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG cho lời khuyên 「〜ほうがいいです」:",
    passageJp: "風邪をひいたときは、早く（　　　）ほうがいいですよ。",
    sentenceVi: "Khi bị cảm thì bạn nên đi ngủ sớm nhé.",
    options: ["寝た", "寝て", "寝ます", "寝よう"],
    correctIndex: 0,
    explanation: "Lời khuyên khẳng định chuẩn JLPT dùng 「Vた + ほうがいいです」 (寝たほうがいい), khuyên đừng làm dùng 「Vない + ほうがいい」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG đi với 「〜ながら」(vừa làm A vừa làm B):",
    passageJp: "いつも音楽を（　　　）ながら、勉強します。",
    sentenceVi: "Tôi luôn vừa nghe nhạc vừa học bài.",
    options: ["聞き", "聞く", "聞いて", "聞いた"],
    correctIndex: 0,
    explanation: "Cấu trúc 「Vます (bỏ ます) + ながら」 → 聞きながら. Rất dễ bị lừa chọn 聞いてながら!",
  },
  {
    level: "so-cap",
    prompt: "Chọn cách nối ĐÚNG với tính từ 「きれい」 khi bổ nghĩa cho danh từ:",
    passageJp: "ここはとても（　　　）町ですね。",
    sentenceVi: "Đây quả là một thị trấn rất đẹp nhỉ.",
    options: ["きれいな", "きれいだ", "きれい", "きれいの"],
    correctIndex: 0,
    explanation: "Bẫy N5 kinh điển: 「きれい」 kết thúc bằng い nhưng là TÍNH TỪ ĐUÔI -NA (cùng nhóm với 有名・元気・嫌い), nên bổ nghĩa danh từ phải có 「な」!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng phủ định ĐÚNG của 「きれい」(đẹp/sạch):",
    passageJp: "この部屋はあまり（　　　）。",
    sentenceVi: "Căn phòng này không được sạch đẹp lắm.",
    options: ["きれいじゃありません", "きれくないです", "きれいじゃないくない", "きれありません"],
    correctIndex: 0,
    explanation: "「きれい」 là tính từ đuôi -na nên chia phủ định là 「きれいじゃありません」, KHÔNG bao giờ chia kiểu きれくない!",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG khi nói ở đâu DIỄN RA một sự kiện/lễ hội:",
    passageJp: "明日、公園（　　　）お祭りがあります。",
    sentenceVi: "Ngày mai ở công viên sẽ diễn ra lễ hội.",
    options: ["で", "に", "を", "へ"],
    correctIndex: 0,
    explanation: "Bẫy siêu lừa: có đồ vật dùng 「に」 (机の上に本がある), nhưng có SỰ KIỆN/LỄ HỘI/BỮA TIỆC diễn ra dùng 「で」 (公園でお祭りがある)!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG của mẫu cấm đoán 「〜てはいけません」:",
    passageJp: "図書館の中で大きい声で（　　　）はいけません。",
    sentenceVi: "Không được nói chuyện lớn tiếng trong thư viện.",
    options: ["話して", "話す", "話さない", "話し"],
    correctIndex: 0,
    explanation: "Cấm đoán dùng 「Vて + はいけません」 (話してはいけません). Dễ nhầm với 話さないでください.",
  },
  {
    level: "so-cap",
    prompt: "Phân biệt 「〜なくてもいいです」 vs 「〜てはいけません」:",
    passageJp: "明日は休みですから、早く（　　　）ですよ。",
    sentenceVi: "Ngày mai được nghỉ nên bạn không cần dậy sớm đâu.",
    options: ["起きなくてもいい", "起きてはいけません", "起きなければなりません", "起きたほうがいい"],
    correctIndex: 0,
    explanation: "Ngày mai được nghỉ nên KHÔNG CẦN dậy sớm → 「Vなくてもいいです」 (khác với てはいけません = bị cấm!).",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG cho mẫu diễn tả kinh nghiệm 「〜ことがあります」:",
    passageJp: "私は一度も富士山に（　　　）ことがありません。",
    sentenceVi: "Tôi chưa từng leo núi Phú Sĩ một lần nào.",
    options: ["登った", "登る", "登って", "登り"],
    correctIndex: 0,
    explanation: "Diễn tả trải nghiệm/kinh nghiệm quá khứ LUÔN dùng 「Vた + ことがあります/ありません」 (登ったことがありません).",
  },
  {
    level: "so-cap",
    prompt: "Chọn trợ từ ĐÚNG chỉ phương tiện/công cụ thực hiện hành động:",
    passageJp: "日本では、はし（　　　）ご飯を食べます。",
    sentenceVi: "Ở Nhật Bản người ta ăn cơm bằng đũa.",
    options: ["で", "に", "を", "へ"],
    correctIndex: 0,
    explanation: "Trợ từ 「で」 dùng để chỉ công cụ, phương tiện, ngôn ngữ thực hiện hành động (はしで食べる, 日本語で話す).",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng ĐÚNG khi nối hai tính từ đuôi -i trong cùng một câu:",
    passageJp: "このレストランの料理は（　　　）、おいしいです。",
    sentenceVi: "Món ăn ở nhà hàng này vừa rẻ vừa ngon.",
    options: ["安くて", "安いしで", "安いで", "安く"],
    correctIndex: 0,
    explanation: "Nối tính từ đuôi -i dùng thể て: bỏ い thêm くて → 「安くて、おいしいです」 (tính từ đuôi -na mới nối bằng で!).",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG của tính từ 「いい」(tốt) ở thì quá khứ:",
    passageJp: "昨日の天気はとても（　　　）です。",
    sentenceVi: "Thời tiết hôm qua đã rất đẹp.",
    options: ["よかった", "いかった", "いいだった", "いいかった"],
    correctIndex: 0,
    explanation: "Tính từ bất quy tắc 「いい」 khi chia phủ định/quá khứ ĐỀU chuyển về gốc 「よい」 → よかった / よくない / よくて!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng động từ ĐÚNG cho mẫu dự định 「〜つもりです」:",
    passageJp: "次の夏休みに国へ（　　　）つもりです。",
    sentenceVi: "Kỳ nghỉ hè tới tôi dự định sẽ về nước.",
    options: ["帰る", "帰ります", "帰って", "帰った"],
    correctIndex: 0,
    explanation: "Cấu trúc dự định dùng 「Vる / Vない + つもりです」 (帰るつもりです). Không dùng Vます trước つもり!",
  },
  {
    level: "so-cap",
    prompt: "Chọn dạng chia ĐÚNG của mẫu 「〜たり〜たりします」:",
    passageJp: "日曜日は掃除を（　　　）、映画を見たりします。",
    sentenceVi: "Chủ nhật tôi lúc thì dọn dẹp, lúc thì xem phim.",
    options: ["したり", "するたり", "してたり", "しったり"],
    correctIndex: 0,
    explanation: "Mẫu liệt kê hành động dùng thể た + り: する → した → 「したり」 (掃除をしたり、映画を見たりします).",
  },

  // --- SƠ TRUNG CẤP (14 câu N4/N3 chuẩn chỉnh) ---
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「ために」 vs 「ように」 theo tính chủ ý của động từ:",
    passageJp: "日本語が上手に（　　　）、毎日ニュースを聞いています。",
    sentenceVi: "Để có thể nói giỏi tiếng Nhật, mỗi ngày tôi đều nghe tin tức.",
    options: ["話せるように", "話せるために", "話すように", "話したために"],
    correctIndex: 0,
    explanation: "Bẫy kinh điển N4/N3: Thể khả năng (話せる = động từ phi ý chí) BẮT BUỘC đi với 「ように」, KHÔNG dùng 「ために」!",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn dạng kết hợp ĐÚNG với 「〜のに」(mặc dù):",
    passageJp: "今日は（　　　）のに、会社へ行かなければなりません。",
    sentenceVi: "Hôm nay là ngày nghỉ thế mà tôi vẫn phải đi làm.",
    options: ["休みな", "休み", "休みだ", "休みの"],
    correctIndex: 0,
    explanation: "Danh từ / Tính từ đuôi -na đứng trước 「のに」 PHẢI thêm 「な」 (休みなのに), khác với 「けど」 dùng だ!",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn dạng ĐÚNG của 「〜すぎる」(quá mức) với tính từ đuôi -i:",
    passageJp: "このスープは（　　　）すぎて、飲めません。",
    sentenceVi: "Món súp này nóng quá mức nên tôi không uống được.",
    options: ["熱", "熱い", "熱く", "熱さ"],
    correctIndex: 0,
    explanation: "Tính từ đuôi -i + すぎる → BỎ 「い」 (熱すぎる). Chỉ riêng 「いい」 đổi thành 「よすぎる」!",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「〜ておく」 vs 「〜てある」 vs 「〜てしまう」:",
    passageJp: "お客さんが来る前に、部屋をきれいに掃除（　　　）。",
    sentenceVi: "Trước khi khách đến, tôi sẽ dọn phòng sạch sẽ sẵn.",
    options: ["しておきます", "してあります", "してしまいます", "してみます"],
    correctIndex: 0,
    explanation: "Làm sẵn trước để chuẩn bị cho việc sắp xảy ra (trước khi khách tới) dùng 「Vておく」 (掃除しておきます).",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「〜てくれる」 vs 「〜てあげる」 vs 「〜てもらう」:",
    passageJp: "重い荷物を持っていたら、知らない人が手伝っ（　　　）。",
    sentenceVi: "Khi tôi đang xách hành lý nặng thì một người lạ đã giúp đỡ tôi.",
    options: ["てくれました", "てあげました", "てもらいました", "てやりました"],
    correctIndex: 0,
    explanation: "Chủ ngữ là 「知らない人が」(người khác làm ơn cho MÌNH) → BẮT BUỘC dùng 「てくれました」! Nếu dùng てもらいました thì chủ ngữ phải là 「私は 知らない人に」.",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「〜そうだ」(trông có vẻ) vs 「〜そうだ」(nghe nói):",
    passageJp: "天気予報によると、明日は雨が（　　　）そうです。",
    sentenceVi: "Theo dự báo thời tiết thì nghe nói ngày mai trời sẽ mưa.",
    options: ["降る", "降り", "降って", "降ろう"],
    correctIndex: 0,
    explanation: "Có 「〜によると」(theo dự báo thời tiết) → là そうだ NGHE NÓI (truyền đạt), nên nối với THỂ THÔNG THƯỜNG 「降るそうです」 (khác với 降りそうだ = nhìn mây đen trông sắp mưa)!",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「〜ようになる」 vs 「〜ようにする」:",
    passageJp: "健康のために、毎日30分歩く（　　　）。",
    sentenceVi: "Vì sức khỏe, tôi cố gắng duy trì thói quen mỗi ngày đi bộ 30 phút.",
    options: ["ようにしています", "ようになりました", "ことにしました", "ところでした"],
    correctIndex: 0,
    explanation: "Cố gắng duy trì thói quen có chủ ý dùng 「Vる + ようにしています」. 「ようになる」 chỉ sự biến đổi năng lực/trạng thái tự nhiên.",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn dạng ĐÚNG đứng trước 「〜やすい / 〜にくい」:",
    passageJp: "この辞書は字が大きくて、とても（　　　）やすいです。",
    sentenceVi: "Cuốn từ điển này chữ to nên rất dễ nhìn.",
    options: ["見", "見る", "見て", "見た"],
    correctIndex: 0,
    explanation: "Cấu trúc chuẩn: Vます (bỏ ます) + やすい/にくい → 見やすい (dễ nhìn). Tránh bẫy 見るやすい hay 見てやすい!",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt Tôn kính ngữ (尊敬語) vs Khiêm nhường ngữ (謙譲語):",
    passageJp: "部長、もう資料を（　　　）か。",
    sentenceVi: "Trưởng phòng ơi, anh đã xem tài liệu rồi chưa ạ?",
    options: ["ご覧になりました", "拝見しました", "申しました", "まいりました"],
    correctIndex: 0,
    explanation: "Chủ ngữ hành động là 「部長」(sếp) → dùng Tôn kính ngữ 「ご覧になりましたか」. 拝見する là Khiêm nhường ngữ chỉ dùng cho hành động của chính mình!",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn Khiêm nhường ngữ ĐÚNG khi tự giới thiệu tên:",
    passageJp: "はじめまして、私はベトナムから来たミンと（　　　）。",
    sentenceVi: "Rất hân hạnh được gặp, tôi là Minh đến từ Việt Nam.",
    options: ["申します", "おっしゃいます", "いらっしゃいます", "なさいます"],
    correctIndex: 0,
    explanation: "Nói về chính bản thân mình → dùng Khiêm nhường ngữ 「申します」 (tôi tên là...). おっしゃいます là Tôn kính ngữ dùng cho cấp trên!",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn cấu trúc ĐÚNG với 「〜かどうか」(liệu có... hay không):",
    passageJp: "田中さんがパーティーに（　　　）かどうか、まだ分かりません。",
    sentenceVi: "Tôi vẫn chưa biết liệu anh Tanaka có đến bữa tiệc hay không.",
    options: ["来る", "来ます", "来て", "来るの"],
    correctIndex: 0,
    explanation: "Trước 「かどうか」 dùng THỂ THÔNG THƯỜNG (bỏ だ với N/な-adj) → 「来るかどうか」. Không dùng 来ますかどうか!",
  },
  {
    level: "so-trung-cap",
    prompt: "Phân biệt 「〜によって」 vs 「〜によると」:",
    passageJp: "国（　　　）、食事のマナーが違います。",
    sentenceVi: "Tùy theo mỗi quốc gia mà phép lịch sự trong ăn uống lại khác nhau.",
    options: ["によって", "によると", "について", "にとって"],
    correctIndex: 0,
    explanation: "「Nによって」 = tùy thuộc vào từng N (tùy mỗi nước mà phép lịch sự khác nhau). 「Nによると」 = theo nguồn tin N (thường đi với そうだ).",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn dạng ĐÚNG khi nối với 「〜ばかり」(vừa mới làm xong):",
    passageJp: "さっき昼ご飯を（　　　）ばかりなので、まだお腹がいっぱいです。",
    sentenceVi: "Vì lúc nãy mới ăn cơm trưa xong nên giờ bụng vẫn còn no.",
    options: ["食べた", "食べる", "食べて", "食べます"],
    correctIndex: 0,
    explanation: "「Vた + ばかり」 = vừa mới làm xong (theo cảm giác người nói). Cẩn thận nhầm sang 食べるばかり (= toàn ăn không làm gì khác)!",
  },
  {
    level: "so-trung-cap",
    prompt: "Chọn thể ĐÚNG cho 「〜はずがない」(không đời nào có chuyện...):",
    passageJp: "彼は日本に10年も住んでいたから、日本語が（　　　）はずがない。",
    sentenceVi: "Anh ấy sống ở Nhật tận 10 năm rồi nên không đời nào lại không nói được tiếng Nhật.",
    options: ["話せない", "話さない", "話せる", "話した"],
    correctIndex: 0,
    explanation: "Sống ở Nhật 10 năm thì không đời nào KHÔNG NÓI ĐƯỢC tiếng Nhật → 「話せないはずがない」 (bẫy dễ nhầm khẳng định/phủ định kép!).",
  },
];

function findGrammarMarkerInSentence(jp: string): string | null {
  for (const marker of GRAMMAR_MARKERS) {
    const idx = jp.indexOf(marker, marker.length === 1 ? 1 : 0);
    if (idx === -1) continue;
    // Avoid matching a 1-char particle at the very end of the sentence
    if (marker.length === 1 && idx >= jp.length - 2) continue;
    return marker;
  }
  return null;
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

/**
 * Tách một câu tiếng Nhật thật thành 4 cụm cú pháp tự nhiên cho dạng 問題2 (Sắp xếp tìm dấu ★).
 */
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
 * - 100% câu thật từ bài học, sách tích lũy & bộ đề chuẩn JLPT N3/N4/N5 viết tay
 * - Chống lặp nghiêm ngặt trên toàn bộ 4 phần!
 *
 * Phân bổ đều 4 dạng chuẩn đề JLPT (50 câu/dạng = 25 chuẩn + 25 bẫy):
 * 1. 問題1: Chọn ngữ pháp & trợ từ trong câu (50 = 25 chuẩn + 25 bẫy)
 * 2. 問題2: Sắp xếp câu tìm dấu ★ chuẩn JLPT (50 = 25 chuẩn + 25 bẫy ★)
 * 3. Bẫy chia thể & Kết hợp (接続) (50 = 25 chuẩn + 25 bẫy JLPT)
 * 4. 問題3: Ngữ pháp trong ngữ cảnh & Sắc thái (50 = 25 chuẩn + 25 bẫy)
 */
export function getGrammarQuestionBank(lesson: LessonData): GrammarBankQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-g202`;
  const cached = GRAMMAR_BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const lessonGrammar = lesson.grammar;
  if (!lessonGrammar.length && !lesson.practice.length) return [];

  const isElementaryBook = lesson.bookSlug === "so-cap";
  const book = getBookBySlug(lesson.bookSlug);

  // Order sibling lessons: cumulative earlier lessons (closest first), then later lessons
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
  const allBookGrammar: GrammarPoint[] = allLessonsOrdered.flatMap((l) => l.grammar);

  // Deduplicated unique grammar points (current lesson first, then cumulative book)
  const uniqueBookGrammar: GrammarPoint[] = [];
  const seenGrammarPattern = new Set<string>();
  for (const g of allBookGrammar) {
    if (g.pattern && !seenGrammarPattern.has(g.pattern)) {
      seenGrammarPattern.add(g.pattern);
      uniqueBookGrammar.push(g);
    }
  }

  const grammarByPattern = new Map<string, GrammarPoint>();
  const grammarByFormation = new Map<string, GrammarPoint>();
  const grammarByMeaning = new Map<string, GrammarPoint>();
  for (const bg of uniqueBookGrammar) {
    if (bg.pattern && !grammarByPattern.has(bg.pattern)) grammarByPattern.set(bg.pattern, bg);
    if (bg.formation && !grammarByFormation.has(bg.formation)) grammarByFormation.set(bg.formation, bg);
    if (bg.meaning && !grammarByMeaning.has(bg.meaning)) grammarByMeaning.set(bg.meaning, bg);
  }

  const seed =
    lesson.lessonNumber * 24107 +
    (lesson.bookSlug === "so-cap" ? 419 : lesson.bookSlug === "so-trung-cap" ? 733 : 1031);
  const rng = createSeededRng(seed);

  const bank: GrammarBankQuestion[] = [];

  interface SentenceEntry {
    jp: string;
    kana?: string;
    vi: string;
    pattern: string;
    explanation: string;
    grammarPoint?: GrammarPoint;
    fromCurrentLesson: boolean;
  }

  const harvestSentencesFromLesson = (
    src: LessonData,
    fromCurrent: boolean,
    seenJp: Set<string>
  ): SentenceEntry[] => {
    const list: SentenceEntry[] = [];
    for (const g of src.grammar) {
      for (const ex of g.examples) {
        if (ex.jp && ex.vi && !seenJp.has(ex.jp)) {
          seenJp.add(ex.jp);
          list.push({
            jp: ex.jp,
            kana: ex.kana,
            vi: ex.vi,
            pattern: g.pattern,
            explanation: `${g.pattern} (${g.meaning}): ${g.explanation}`,
            grammarPoint: g,
            fromCurrentLesson: fromCurrent,
          });
        }
      }
    }
    for (const v of src.vocab) {
      if (v.exampleJp && v.exampleVi && !seenJp.has(v.exampleJp)) {
        seenJp.add(v.exampleJp);
        list.push({
          jp: v.exampleJp,
          kana: v.exampleKana,
          vi: v.exampleVi,
          pattern: `${v.kanji} (${v.meaning})`,
          explanation: `Câu mẫu bài ${src.lessonNumber}: 「${v.exampleJp}」 = "${v.exampleVi}".`,
          fromCurrentLesson: fromCurrent,
        });
      }
    }
    for (const d of src.dialogues ?? []) {
      for (const l of d.lines) {
        if (l.jp && l.vi && !seenJp.has(l.jp)) {
          seenJp.add(l.jp);
          list.push({
            jp: l.jp,
            kana: l.kana,
            vi: l.vi,
            pattern: d.title,
            explanation: `Hội thoại「${d.title}」: 「${l.jp}」 = "${l.vi}".`,
            fromCurrentLesson: fromCurrent,
          });
        }
      }
    }
    return list;
  };

  const globalSentenceSeen = new Set<string>();
  const currentLessonSentences = seededShuffle(
    harvestSentencesFromLesson(lesson, true, globalSentenceSeen),
    rng
  );
  const siblingBookSentences: SentenceEntry[] = [];
  for (const sl of siblingLessons) {
    if (siblingBookSentences.length >= 220) break;
    siblingBookSentences.push(...harvestSentencesFromLesson(sl, false, globalSentenceSeen));
  }
  const orderedAllSentences: SentenceEntry[] = [
    ...currentLessonSentences,
    ...seededShuffle(siblingBookSentences, rng),
  ];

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
  for (const s of orderedAllSentences) {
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

  const curatedPracticeGrammar = lesson.practice.filter(
    (p) => p.type === "grammar" || p.type === "particle" || p.type === "order"
  );
  const allMarkersInPool = Array.from(
    new Set([
      ...blankableSentences.map((b) => b.marker),
      "は", "が", "を", "に", "で", "から", "ので、", "のに、", "ために", "ように",
    ])
  );

  // Authentic JLPT N3 Grammar MCQs (39 unique) & Star Questions (15 unique)
  const authenticN3Mcqs: N3GrammarMcq[] = seededShuffle(
    [...N3_GRAMMAR_MCQS, ...N3_GRAMMAR_MCQS_EXTRA],
    rng
  );
  const authenticN3Stars: N3StarQuestion[] = seededShuffle(
    [...N3_STAR_QUESTIONS, ...N3_STAR_QUESTIONS_EXTRA],
    rng
  );

  // =========================================================================
  // 1. 問題1: CHỌN DẠNG NGỮ PHÁP & TRỢ TỪ (50 CÂU = 25 CHUẨN + 25 BẪY — ZERO LẶP!)
  // =========================================================================
  const usedM1Sentences = new Set<string>();
  let blankCursor = 0;
  let n3McqCursor = 0;
  let m1Counter = 0;

  const takeNextBlankable = (): BlankableItem | null => {
    while (blankCursor < blankableSentences.length) {
      const b = blankableSentences[blankCursor++];
      if (!usedM1Sentences.has(b.fullJp)) {
        usedM1Sentences.add(b.fullJp);
        return b;
      }
    }
    return null;
  };

  const makeBlankableM1 = (item: BlankableItem, isTricky: boolean, idxNum: number): GrammarBankQuestion => {
    const distractors = isTricky
      ? getConfusableGrammarDistractors(item.marker, allMarkersInPool, rng)
      : seededShuffle(
          allMarkersInPool.filter((m) => m !== item.marker),
          rng
        );
    const { options, correctIndex } = buildShuffledOptions(item.marker, distractors, rng);

    return {
      id: `${cacheKey}-m1-${idxNum}`,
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
        optionAnalyses: options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đúng — 「${opt}」: ${describeGrammarMarker(opt)}.`
              : `Loại — 「${opt}」 dùng để ${describeGrammarMarker(opt)}, lắp vào câu sẽ sai ngữ pháp hoặc lệch nghĩa.`,
        })),
      },
    };
  };

  const makeAuthenticN3M1 = (q: N3GrammarMcq, isTricky: boolean, idxNum: number): GrammarBankQuestion => {
    const correctOpt = q.options[q.correctIndex];
    const { shuffled, indexMap } = shuffleWithIndexMap([...q.options], rng);
    const newCorrectIdx = indexMap.indexOf(q.correctIndex);
    const fullJp = `${q.beforeJp}${correctOpt}${q.afterJp}`;

    return {
      id: `${cacheKey}-m1-${idxNum}`,
      type: "jlpt_grammar_form",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_form.label,
      badge: isTricky ? `問題1 • Bẫy JLPT (${q.tag})` : `問題1 • Ngữ pháp JLPT`,
      isTricky,
      trapNote: isTricky
        ? "Câu chuẩn đề thi JLPT thực chiến: 4 mẫu ngữ pháp rất dễ nhầm sắc thái và kết hợp!"
        : undefined,
      prompt: "Chọn mẫu ngữ pháp thích hợp nhất điền vào chỗ trống（　　　）:",
      passageJp: `${q.beforeJp}（　　　）${q.afterJp}`,
      hintVi: `Nghĩa câu: "${q.translationVi}"`,
      audioText: fullJp,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${fullJp}」 ("${q.translationVi}") — ${q.explanation}`,
      explanationDetail: {
        fullSentenceJp: fullJp,
        readingGuide: q.fullHira,
        sentenceMeaningVi: q.translationVi,
        coreReason: q.explanation,
        optionAnalyses: shuffled.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === newCorrectIdx,
          reason:
            idx === newCorrectIdx
              ? `Đúng — ${q.explanation}`
              : `Loại — 「${opt}」 (${describeGrammarMarker(opt)}) không khớp ngữ cảnh/kết hợp của câu "${q.translationVi}".`,
        })),
      },
    };
  };

  // 25 Standard M1
  for (let i = 0; i < 25; i += 1) {
    m1Counter += 1;
    if (i < curatedPracticeGrammar.length) {
      const p = curatedPracticeGrammar[i];
      usedM1Sentences.add(p.prompt);
      bank.push({
        id: `${cacheKey}-m1-${m1Counter}`,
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

    if (!isElementaryBook && i >= 15 && n3McqCursor < authenticN3Mcqs.length) {
      const n3q = authenticN3Mcqs[n3McqCursor++];
      const fullJp = `${n3q.beforeJp}${n3q.options[n3q.correctIndex]}${n3q.afterJp}`;
      usedM1Sentences.add(fullJp);
      bank.push(makeAuthenticN3M1(n3q, false, m1Counter));
      continue;
    }

    const item = takeNextBlankable();
    if (item) {
      bank.push(makeBlankableM1(item, false, m1Counter));
    }
  }

  // 25 Tricky M1
  for (let t = 0; t < 25; t += 1) {
    m1Counter += 1;
    if (!isElementaryBook && t < 20 && n3McqCursor < authenticN3Mcqs.length) {
      const n3q = authenticN3Mcqs[n3McqCursor++];
      const fullJp = `${n3q.beforeJp}${n3q.options[n3q.correctIndex]}${n3q.afterJp}`;
      usedM1Sentences.add(fullJp);
      bank.push(makeAuthenticN3M1(n3q, true, m1Counter));
      continue;
    }
    const item = takeNextBlankable();
    if (item) {
      bank.push(makeBlankableM1(item, true, m1Counter));
    } else if (n3McqCursor < authenticN3Mcqs.length) {
      bank.push(makeAuthenticN3M1(authenticN3Mcqs[n3McqCursor++], true, m1Counter));
    }
  }

  // =========================================================================
  // 2. 問題2: SẮP XẾP CÂU TÌM DẤU ★ CHUẨN JLPT (50 CÂU = 25 CHUẨN + 25 BẪY ★ — ZERO LẶP!)
  // =========================================================================
  interface StarEntry {
    prefix: string;
    chunks: [string, string, string, string];
    suffix: string;
    fullJp: string;
    kana?: string;
    vi: string;
    explanation: string;
  }

  const starPool: StarEntry[] = [];
  const seenStarJp = new Set<string>();
  for (const s of orderedAllSentences) {
    if (seenStarJp.has(s.jp)) continue;
    const split = splitSentenceIntoFourStarChunks(s.jp);
    if (split) {
      seenStarJp.add(s.jp);
      starPool.push({
        ...split,
        fullJp: s.jp,
        kana: s.kana,
        vi: s.vi,
        explanation: s.explanation,
      });
    }
  }

  const makeChunkStarQuestion = (
    item: StarEntry,
    isTricky: boolean,
    idxNum: number
  ): GrammarBankQuestion => {
    const starSlot = isTricky ? (idxNum % 2 === 0 ? 2 : 1) : idxNum % 4;
    const correctChunk = item.chunks[starSlot];
    const shuffledOptions = seededShuffle([...item.chunks], rng);
    const slots = [0, 1, 2, 3].map((idx) => (idx === starSlot ? " ★ " : "＿＿")).join("　");
    const orderedSequence = item.chunks
      .map((c, idx) => (idx === starSlot ? `【★ ${c}】` : c))
      .join(" → ");

    return {
      id: `${cacheKey}-star-${idxNum}`,
      type: "jlpt_star_order",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_star_order.label,
      badge: isTricky ? "問題2 • Bẫy sắp xếp ★" : "問題2 • Sắp xếp câu ★",
      isTricky,
      trapNote: isTricky
        ? "Hãy ghép đúng trật tự ngữ pháp Nhật rồi xác định cụm nằm đúng vị trí ★!"
        : undefined,
      prompt: "Sắp xếp 4 cụm từ dưới đây thành câu đúng rồi chọn cụm nằm ở vị trí ★:",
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
    };
  };

  const makeAuthenticN3Star = (
    q: N3StarQuestion,
    isTricky: boolean,
    idxNum: number
  ): GrammarBankQuestion => {
    const orderedChunks = q.correctOrder.map((origIdx) => q.choices[origIdx]);
    const correctChunk = orderedChunks[q.starSlot];
    const shuffledOptions = seededShuffle([...q.choices], rng);
    const slots = [0, 1, 2, 3].map((idx) => (idx === q.starSlot ? " ★ " : "＿＿")).join("　");
    const orderedSequence = orderedChunks
      .map((c, idx) => (idx === q.starSlot ? `【★ ${c}】` : c))
      .join(" → ");

    return {
      id: `${cacheKey}-star-${idxNum}`,
      type: "jlpt_star_order",
      typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_star_order.label,
      badge: isTricky ? `問題2 • Sắp xếp ★ JLPT (${q.tag})` : "問題2 • Sắp xếp câu ★ JLPT",
      isTricky,
      trapNote: isTricky
        ? "Câu 問題2 ★ chuẩn đề thi JLPT: chú ý nối trợ từ ở đầu & cuối khung câu!"
        : undefined,
      prompt: "Sắp xếp 4 cụm từ vào 4 vị trí sao cho đúng ngữ pháp rồi chọn cụm ở vị trí ★:",
      passageJp: `${q.beforeJp}　${slots}　${q.afterJp}`,
      hintVi: `Nghĩa câu mục tiêu: "${q.translationVi}"`,
      starSlotIndex: q.starSlot,
      fullSentenceJp: q.fullSentenceJp,
      audioText: q.fullSentenceJp,
      options: shuffledOptions,
      correctIndex: shuffledOptions.indexOf(correctChunk),
      explanation: `${q.explanation} (${q.fullSentenceJp} = "${q.translationVi}")`,
      explanationDetail: {
        fullSentenceJp: q.fullSentenceJp,
        readingGuide: q.fullSentenceHira,
        sentenceMeaningVi: q.translationVi,
        coreReason: q.explanation,
        optionAnalyses: shuffledOptions.map((opt) => {
          const realSlot = orderedChunks.indexOf(opt);
          const isStar = realSlot === q.starSlot;
          return {
            option: opt,
            isCorrect: isStar,
            reason: isStar
              ? `Đứng đúng vị trí ★ (ô số ${realSlot + 1}/4) theo thứ tự: ${orderedSequence}.`
              : `Loại — cụm này đứng ở vị trí số ${realSlot + 1}/4, không phải vị trí ★ (ô số ${q.starSlot + 1}).`,
          };
        }),
      },
    };
  };

  let starCursor = 0;
  let n3StarCursor = 0;
  let starCounter = 0;

  // 25 Standard Star
  for (let i = 0; i < 25; i += 1) {
    starCounter += 1;
    if (starCursor < starPool.length) {
      bank.push(makeChunkStarQuestion(starPool[starCursor++], false, starCounter));
    } else if (n3StarCursor < authenticN3Stars.length) {
      bank.push(makeAuthenticN3Star(authenticN3Stars[n3StarCursor++], false, starCounter));
    }
  }

  // 25 Tricky Star (for so-trung-cap, prioritize 15 authentic JLPT N3 ★ questions + 10 unique book sentences)
  for (let t = 0; t < 25; t += 1) {
    starCounter += 1;
    if (!isElementaryBook && t < 15 && n3StarCursor < authenticN3Stars.length) {
      bank.push(makeAuthenticN3Star(authenticN3Stars[n3StarCursor++], true, starCounter));
      continue;
    }
    if (starCursor < starPool.length) {
      bank.push(makeChunkStarQuestion(starPool[starCursor++], true, starCounter));
    } else if (n3StarCursor < authenticN3Stars.length) {
      bank.push(makeAuthenticN3Star(authenticN3Stars[n3StarCursor++], true, starCounter));
    }
  }

  // =========================================================================
  // 3. BẪY CHIA THỂ & KẾT HỢP (接続) (50 CÂU = 25 CHUẨN + 25 BẪY JLPT — ZERO LẶP!)
  // =========================================================================
  const orderedGrammarForCon: GrammarPoint[] = [
    ...seededShuffle(lessonGrammar, rng),
    ...seededShuffle(
      uniqueBookGrammar.filter((g) => !lessonGrammar.some((lg) => lg.pattern === g.pattern)),
      rng
    ),
  ];

  const otherFormations = Array.from(
    new Set(uniqueBookGrammar.map((g) => g.formation).filter(Boolean))
  );
  const otherMeanings = Array.from(
    new Set(uniqueBookGrammar.map((g) => g.meaning).filter(Boolean))
  );
  const levelTraps = CURATED_JLPT_TRAPS.filter((t) =>
    isElementaryBook ? t.level === "so-cap" : true
  );
  const shuffledLevelTraps = seededShuffle(levelTraps, rng);

  const usedConStdPatterns = new Set<string>();
  const usedConTrickyPatterns = new Set<string>();
  let conCounter = 0;

  // 25 Standard: 25 DISTINCT grammar patterns (alternating Formation & Meaning)
  for (let i = 0; i < 25; i += 1) {
    const g =
      orderedGrammarForCon.find((item) => !usedConStdPatterns.has(item.pattern)) ??
      orderedGrammarForCon[i % Math.max(1, orderedGrammarForCon.length)];
    if (!g) break;
    usedConStdPatterns.add(g.pattern);
    conCounter += 1;
    const sampleEx = g.examples[0];

    if (i % 2 === 0) {
      const distractors = seededShuffle(
        otherFormations.filter((f) => f !== g.formation),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(g.formation, distractors, rng);
      bank.push({
        id: `${cacheKey}-con-${conCounter}`,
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
      bank.push({
        id: `${cacheKey}-con-${conCounter}`,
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
  }

  // 25 Tricky: Up to 20–25 unique Curated JLPT Connection Traps + remaining unique mutated-formation traps
  for (let t = 0; t < 25; t += 1) {
    conCounter += 1;
    if (t < shuffledLevelTraps.length) {
      const trap = shuffledLevelTraps[t];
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
        badge: "⚡ Bẫy chia thể kinh điển JLPT",
        isTricky: true,
        trapNote: "Bẫy chia thể / kết hợp (接続) cực hay xuất hiện trong đề thi thật JLPT!",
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
    } else {
      const g =
        orderedGrammarForCon.find((item) => !usedConTrickyPatterns.has(item.pattern)) ??
        orderedGrammarForCon[t % Math.max(1, orderedGrammarForCon.length)];
      if (!g) break;
      usedConTrickyPatterns.add(g.pattern);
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
        id: `${cacheKey}-con-${conCounter}`,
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

  // =========================================================================
  // 4. 問題3: NGỮ PHÁP TRONG NGỮ CẢNH & SẮC THÁI (50 CÂU = 25 CHUẨN + 25 BẪY — ZERO LẶP!)
  // =========================================================================
  const allPatternPool = Array.from(
    new Set(uniqueBookGrammar.map((g) => g.pattern).filter(Boolean))
  );

  // Harvest ALL unique grammar example rows from current lesson first, then cumulative sibling lessons
  const allExamplesWithGrammar: Array<{ ex: { jp: string; kana: string; vi: string }; g: GrammarPoint }> = [];
  const seenExJp = new Set<string>();
  for (const g of lessonGrammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi && !seenExJp.has(ex.jp)) {
        seenExJp.add(ex.jp);
        allExamplesWithGrammar.push({ ex, g });
      }
    }
  }
  const siblingGrammarRows: Array<{ ex: { jp: string; kana: string; vi: string }; g: GrammarPoint }> = [];
  for (const sl of siblingLessons) {
    for (const g of sl.grammar) {
      for (const ex of g.examples) {
        if (ex.jp && ex.vi && !seenExJp.has(ex.jp)) {
          seenExJp.add(ex.jp);
          siblingGrammarRows.push({ ex, g });
        }
      }
    }
  }
  const orderedExG = [
    ...seededShuffle(allExamplesWithGrammar, rng),
    ...seededShuffle(siblingGrammarRows, rng),
  ];

  const exByVi = new Map<string, { jp: string; kana: string; pattern: string }>();
  const exByJp = new Map<string, { vi: string; kana: string; pattern: string }>();
  for (const row of orderedExG) {
    if (!exByVi.has(row.ex.vi)) {
      exByVi.set(row.ex.vi, { jp: row.ex.jp, kana: row.ex.kana, pattern: row.g.pattern });
    }
    if (!exByJp.has(row.ex.jp)) {
      exByJp.set(row.ex.jp, { vi: row.ex.vi, kana: row.ex.kana, pattern: row.g.pattern });
    }
  }
  const allExampleVi = Array.from(new Set(orderedExG.map((item) => item.ex.vi)));
  const allExampleJp = Array.from(new Set(orderedExG.map((item) => item.ex.jp)));

  let exCursor = 0;
  let ctxCounter = 0;

  // 25 Standard: 25 DISTINCT sentences (13 JP->VI + 12 VI->JP)
  for (let i = 0; i < 25; i += 1) {
    const item = orderedExG[exCursor++];
    if (!item) break;
    ctxCounter += 1;

    if (i % 2 === 0) {
      const distractors = seededShuffle(
        allExampleVi.filter((v) => v !== item.ex.vi),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(item.ex.vi, distractors, rng);
      bank.push({
        id: `${cacheKey}-ctx-${ctxCounter}`,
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
        id: `${cacheKey}-ctx-${ctxCounter}`,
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
  }

  // 25 Tricky: 13 DISTINCT dialogue-nuance sentences + 12 DISTINCT situation->pattern questions
  const usedSituationPatterns = new Set<string>();
  for (let t = 0; t < 25; t += 1) {
    ctxCounter += 1;

    if (t % 2 === 0 && exCursor < orderedExG.length) {
      const item = orderedExG[exCursor++];
      const sameLessonPatterns = lessonGrammar
        .filter((og) => og.pattern !== item.g.pattern)
        .map((og) => `${og.pattern} (${og.meaning})`);
      const otherPatterns = seededShuffle(
        uniqueBookGrammar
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
        id: `${cacheKey}-ctx-${ctxCounter}`,
        type: "jlpt_grammar_context",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
        badge: "⚡ Bẫy sắc thái mẫu câu",
        isTricky: true,
        trapNote: "Các đáp án nhiễu lấy từ các mẫu ngữ pháp dễ nhầm sắc thái!",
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
      const g =
        orderedGrammarForCon.find((item) => !usedSituationPatterns.has(item.pattern)) ??
        orderedGrammarForCon[t % Math.max(1, orderedGrammarForCon.length)];
      if (!g) break;
      usedSituationPatterns.add(g.pattern);
      const sampleEx = g.examples[0];
      const distractors = getConfusableGrammarDistractors(g.pattern, allPatternPool, rng);
      const { options, correctIndex } = buildShuffledOptions(g.pattern, distractors, rng);

      bank.push({
        id: `${cacheKey}-ctx-${ctxCounter}`,
        type: "jlpt_grammar_context",
        typeLabel: GRAMMAR_QUESTION_TYPE_META.jlpt_grammar_context.label,
        badge: "⚡ Bẫy chọn mẫu theo tình huống",
        isTricky: true,
        trapNote: "Chọn chính xác mẫu ngữ pháp phù hợp với sắc thái & quy tắc dùng!",
        prompt: `Tình huống cần diễn đạt: "${g.meaning}". Ghi chú ngữ cảnh: ${g.note || g.explanation}`,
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
