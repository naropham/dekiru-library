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
import {
  type StructuredExplanation,
  diagnoseKanjiWordTrapError,
  diagnosePhoneticTrapError,
} from "@/lib/quizExplanation";
import {
  N3_VOCAB_MONDAI3_CONTEXT,
  N3_VOCAB_MONDAI4_SYNONYM,
  N3_VOCAB_MONDAI5_USAGE,
  type N3VocabContextItem,
  type N3VocabSynonymItem,
} from "@/data/jlpt/n3FullExamVocab";
import { N3_SYNONYM_EXTRA_QUIZ } from "@/data/jlpt/n3VocabData";
import {
  N5N4_VOCAB_MONDAI3_CONTEXT,
  N5N4_VOCAB_MONDAI4_SYNONYM,
  N5N4_VOCAB_MONDAI5_USAGE,
  type AuthenticUsageItem,
} from "@/data/jlpt/n5n4AuthenticBank";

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
  explanationDetail?: StructuredExplanation;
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
    label: "問題4 • Đồng nghĩa & Nghĩa câu",
    shortLabel: "問題4 Đồng nghĩa",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
  jlpt_usage: {
    label: "問題5 • Cách dùng từ",
    shortLabel: "問題5 Cách dùng",
    color: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  same_category: {
    label: "Từ loại, Trường nghĩa & Trái nghĩa",
    shortLabel: "Từ loại & Nghĩa",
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

type WordClassId =
  | "verb"
  | "i_adj"
  | "na_adj"
  | "noun"
  | "adverb"
  | "time_counter"
  | "greeting";

type SemanticFieldId =
  | "country"
  | "food_drink"
  | "place"
  | "people"
  | "body_health"
  | "nature_weather"
  | "transport"
  | "hobby_sport"
  | "item_clothing"
  | "time_calendar"
  | "color_taste"
  | "animal";

const WORD_CLASS_LABELS: Record<WordClassId, string> = {
  verb: "Động từ",
  i_adj: "Tính từ đuôi -i (い形容詞)",
  na_adj: "Tính từ đuôi -na (な形容詞)",
  noun: "Danh từ",
  adverb: "Phó từ / Từ hỏi",
  time_counter: "Thời gian / Lượng từ",
  greeting: "Câu chào & Biểu đạt giao tiếp",
};

const SEMANTIC_FIELD_LABELS: Record<SemanticFieldId, string> = {
  country: "Quốc gia & Ngôn ngữ",
  food_drink: "Đồ ăn & Thức uống",
  place: "Địa điểm & Cơ sở công cộng",
  people: "Con người, Gia đình & Nghề nghiệp",
  body_health: "Cơ thể & Sức khỏe",
  nature_weather: "Thiên nhiên, Thời tiết & Mùa",
  transport: "Phương tiện & Giao thông",
  hobby_sport: "Sở thích, Thể thao & Giải trí",
  item_clothing: "Trang phục & Đồ dùng",
  time_calendar: "Thời gian & Lịch biểu",
  color_taste: "Màu sắc & Hương vị",
  animal: "Động vật",
};

const KNOWN_NA_ADJECTIVES = new Set([
  "きれい", "綺麗", "有名", "元気", "静か", "にぎやか", "親切", "便利", "不便",
  "好き", "大好き", "嫌い", "上手", "下手", "得意", "苦手", "大切", "大変",
  "簡単", "複雑", "大丈夫", "丈夫", "丁寧", "素敵", "暇", "残念", "無理",
  "特別", "新鮮", "安全", "危険", "自由", "同じ", "いろいろ", "まじめ", "変",
  "必要", "重要", "豊富", "豊か", "立派", "快適", "不安", "熱心",
]);

const KNOWN_GREETINGS = [
  "はじめまして", "よろしく", "すみません", "ありがとう", "こんにちは", "おはよう",
  "こんばんは", "さようなら", "おやすみ", "こちらこそ", "そうですか", "はい", "いいえ",
  "あのう", "失礼", "いらっしゃい", "ごちそうさま", "いただきます", "おつかれ",
  "おめでとう", "ただいま", "おかえり", "いってき", "いってらっしゃい", "ごめん",
  "わあ", "あ（っ）", "そうですね", "おねがいします", "お願いします",
];

const KNOWN_ADVERBS = new Set([
  "いつ", "どこ", "どちら", "だれ", "誰", "何", "なに", "なん", "なぜ", "どうして",
  "どう", "いかが", "どの", "どれ", "いくら", "いくつ", "とても", "あまり",
  "ぜんぜん", "全然", "よく", "ときどき", "時々", "いつも", "もう", "まだ",
  "すぐ", "すぐに", "ゆっくり", "だんだん", "たぶん", "きっと", "ぜひ", "もちろん",
  "やっぱり", "やはり", "せっかく", "わざわざ", "絶対", "絶対に", "特に", "最近",
  "少し", "ちょっと", "たくさん", "大勢", "ずいぶん", "かなり", "もっと", "一番",
  "まず", "それから", "そして", "しかし", "でも", "だから", "それで", "ところが",
  "たまに", "めったに", "ちょうど", "ほとんど", "はっきり", "うっかり", "そっと",
  "たっぷり", "すっきり", "さっぱり", "しっかり", "だいたい", "およそ", "急に",
]);

const NON_I_ADJ_ENDINGS = [
  "かい", "さい", "だい", "せい", "けい", "てい", "れい", "めい", "たい", "がい",
  "まい", "はい", "ばい", "ない", "らい", "ざい", "しゃい", "じゅう", "いん",
];

function detectWordClass(v: VocabItem): WordClassId {
  const raw = v.kanji.trim();
  const surf = cleanSurface(raw);
  const kana = cleanReadingBase(v.kana);
  const m = v.meaning.toLowerCase();

  if (
    KNOWN_GREETINGS.some((g) => raw.includes(g) || kana.includes(g)) ||
    m.includes("câu chào") ||
    m.includes("thán phục") ||
    m.includes("ngạc nhiên")
  ) {
    return "greeting";
  }

  if (
    raw.includes("［") ||
    raw.endsWith("ます") ||
    raw.endsWith("・する") ||
    raw.endsWith("する") ||
    m.includes("(nhóm 1)") ||
    m.includes("(nhóm 2)") ||
    m.includes("(nhóm 3)") ||
    m.includes("động từ")
  ) {
    return "verb";
  }

  if (
    raw.includes("（な）") ||
    raw.includes("(な)") ||
    KNOWN_NA_ADJECTIVES.has(surf) ||
    KNOWN_NA_ADJECTIVES.has(kana)
  ) {
    return "na_adj";
  }

  if (
    raw.startsWith("～") ||
    raw.startsWith("〜") ||
    /^(毎日|毎週|毎月|毎年|昨日|今日|明日|朝|昼|晩|夜|午前|午後|週末|半年|今朝|今晩|去年|今年|来年|先週|今週|来週|先月|今月|来月|季節|一昨日|明後日)$/.test(
      surf
    )
  ) {
    return "time_counter";
  }

  if (KNOWN_ADVERBS.has(surf) || KNOWN_ADVERBS.has(kana)) {
    return "adverb";
  }

  if (
    surf.endsWith("い") &&
    kana.endsWith("い") &&
    surf.length >= 2 &&
    surf.length <= 6 &&
    !NON_I_ADJ_ENDINGS.some((end) => kana.endsWith(end)) &&
    !KNOWN_NA_ADJECTIVES.has(surf) &&
    !KNOWN_NA_ADJECTIVES.has(kana)
  ) {
    return "i_adj";
  }

  return "noun";
}

function detectWordKind(v: VocabItem): "verb" | "adj" | "noun" {
  const cls = detectWordClass(v);
  if (cls === "verb") return "verb";
  if (cls === "i_adj" || cls === "na_adj") return "adj";
  return "noun";
}

function detectSemanticField(v: VocabItem): SemanticFieldId | null {
  const surf = cleanSurface(v.kanji);
  const m = v.meaning.toLowerCase();

  if (
    /^(日本|アメリカ|イタリア|オーストラリア|韓国|タイ|中国|ロシア|ブラジル|ベトナム|フランス|イギリス|ドイツ|インド|英語|日本語|中国語|韓国語)$/.test(
      surf
    ) ||
    /(quốc tịch|tiếng |nước (nhật|mỹ|ý|úc|hàn|thái|trung|nga|brazil|việt|pháp|anh|đức))/.test(m)
  ) {
    return "country";
  }
  if (
    /(料理|魚|肉|茶|酒|米|卵|野菜|果物|弁当|牛乳|菓|牛肉|豚肉|鶏肉|紅茶|砂糖|塩|コーヒー|パン|ラーメン|刺身|親子丼|餃子|水|湯|ビール|ジュース|飯|味噌|醤油|豆腐|寿司|うどん|そば|ケーキ|りんご|みかん|カレー)/.test(
      surf
    ) ||
    /(món ăn|thức ăn|đồ ăn|đồ uống|trà|rượu|thịt|cá |rau|trái cây|cơm|bánh|sữa|trứng|muối|đường cát|sủi cảo)/.test(
      m
    )
  ) {
    return "food_drink";
  }
  if (
    /(高校|大学|学校|駅|店|銀行|郵便局|図書館|公園|病院|空港|市役所|役所|美術館|博物館|温泉|城|神社|寺|交番|寮|美容院|ホテル|スーパー|コンビニ|デパート|レストラン|部屋|玄関|教室|事務所|食堂|売場|喫煙所|駐輪場|会場|喫茶店|本屋|花屋|パン屋)/.test(
      surf
    ) ||
    /(trường|nhà ga|ngân hàng|bưu điện|thư viện|công viên|bệnh viện|sân bay|bảo tàng|chùa|đền|ký túc xá|văn phòng|cửa hàng|khách sạn|siêu thị|nhà hàng|căn phòng)/.test(
      m
    )
  ) {
    return "place";
  }
  if (
    /(学生|先生|教師|会社員|社員|家族|父|母|兄|姉|弟|妹|両親|夫|妻|息子|娘|友達|先輩|後輩|医者|警官|駅員|店員|客|祖父|祖母|奥さん|主人|男|女|子供|赤ちゃん|泥棒)/.test(
      surf
    ) ||
    /(học sinh|sinh viên|giáo viên|nhân viên|gia đình|bố|mẹ|anh trai|chị gái|em trai|em gái|vợ|chồng|con trai|con gái|bạn bè|bác sĩ|cảnh sát|đàn anh|đàn em|khách hàng)/.test(
      m
    )
  ) {
    return "people";
  }
  if (
    /(頭|体|目|口|耳|手|足|顔|髪|鼻|背|歯|肩|首|腕|指|胃|腹|腰|熱|風邪|薬|健康|栄養|睡眠|湿布|処方箋|体温|脂肪|歯医者|歯科|痛)/.test(
      surf
    ) ||
    /(đau |sốt|cảm cúm|thuốc|sức khỏe|dinh dưỡng|dạ dày|cơ thể|khuôn mặt|mái tóc|cái răng|bàn tay|bàn chân|đôi vai|cánh tay|ngón tay)/.test(
      m
    )
  ) {
    return "body_health";
  }
  if (
    /(花|山|川|海|空|天気|雨|雪|春|夏|秋|冬|桜|星|池|湖|林|森|風|地震|曇|晴|暑|寒|暖|涼|台風|温度|季節|景色|南極)/.test(
      surf
    ) ||
    /(thời tiết|mùa (xuân|hè|thu|đông)|mưa|tuyết|nắng|nhiều mây|gió|động đất|núi|sông|biển|bầu trời|hoa anh đào|ngôi sao)/.test(
      m
    )
  ) {
    return "nature_weather";
  }
  if (
    /(電車|バス|タクシー|新幹線|飛行機|自転車|船|地下鉄|車|切符|改札|信号|橋|道|交差点|横断|踏切|道路|線路|駐車場)/.test(
      surf
    ) ||
    /(tàu điện|xe buýt|taxi|shinkansen|máy bay|xe đạp|tàu thủy|ô tô|vé tàu|cổng soát vé|đèn giao thông|ngã tư|cây cầu)/.test(
      m
    )
  ) {
    return "transport";
  }
  if (
    /(スポーツ|サッカー|テニス|水泳|映画|音楽|読書|旅行|歌|漫画|釣り|相撲|将棋|野球|ギター|ピアノ|カラオケ|ゲーム|写真|絵|趣味|観覧車|観光|登山|祭り|楽器|試合)/.test(
      surf
    ) ||
    /(thể thao|bóng đá|quần vợt|bơi lội|phim|âm nhạc|đọc sách|du lịch|truyện tranh|câu cá|sumo|bóng chày|sở thích|leo núi|lễ hội|nhạc cụ)/.test(
      m
    )
  ) {
    return "hobby_sport";
  }
  if (
    /(服|靴|財布|傘|眼鏡|帽子|浴衣|洋服|腕時計|指輪|携帯|辞書|かばん|鍵|鉛筆|紙|袋|洗剤|鍋|皿|茶碗|花瓶|机|棚|鏡|毛糸|切手|地図|名刺|学生証|履歴書|パスポート|スーツケース)/.test(
      surf
    ) ||
    /(quần áo|giày|chiếc ví|cái ô|kính mắt|mũ|đồng hồ|nhẫn|điện thoại|từ điển|chìa khóa|bút chì|túi|chất tẩy|cái nồi|cái đĩa|bát|bình hoa|cái bàn|cái kệ)/.test(
      m
    )
  ) {
    return "item_clothing";
  }
  if (
    /(朝|昼|晩|夜|午前|午後|毎日|毎週|毎月|毎年|昨日|今日|明日|週末|半年|誕生日|大晦日|冬至|お盆|期間|期限|時間|～月|～日|～時|～分|～年|～週|～歳)/.test(
      surf
    ) ||
    /(buổi (sáng|trưa|tối)|hôm qua|hôm nay|ngày mai|cuối tuần|sinh nhật|thời hạn|thời gian|hàng ngày|hàng tuần|hàng tháng)/.test(
      m
    )
  ) {
    return "time_calendar";
  }
  if (
    /(白|黒|赤|青|緑|黄|茶色|甘い|辛い|苦い|酸っぱい|しょっぱい|濃い|薄い|おいしい|まずい)/.test(
      surf
    ) ||
    /(màu (trắng|đen|đỏ|xanh|vàng|nâu)|vị |ngọt|cay|đắng|chua|mặn|đậm vị|nhạt|ngon)/.test(m)
  ) {
    return "color_taste";
  }
  if (
    /(犬|猫|鳥|虫|蚊|馬|牛|豚|鶏|ペット)/.test(surf) ||
    /(con (chó|mèo|chim|muỗi|ngựa|bò|lợn|gà)|côn trùng)/.test(m)
  ) {
    return "animal";
  }

  return null;
}

const ANTONYM_PAIRS: Array<[string, string, string]> = [
  ["大きい", "小さい", "to lớn ↔ nhỏ bé"],
  ["高い", "安い", "đắt tiền ↔ rẻ tiền"],
  ["高い", "低い", "cao ↔ thấp"],
  ["新しい", "古い", "mới ↔ cũ"],
  ["早い", "遅い", "sớm / nhanh ↔ muộn / chậm"],
  ["速い", "遅い", "nhanh tốc độ ↔ chậm"],
  ["多い", "少ない", "nhiều ↔ ít"],
  ["広い", "狭い", "rộng ↔ hẹp / chật"],
  ["明るい", "暗い", "sáng sủa ↔ tối tăm"],
  ["暑い", "寒い", "nóng (thời tiết) ↔ lạnh (thời tiết)"],
  ["熱い", "冷たい", "nóng (vật/nước) ↔ lạnh (vật/nước)"],
  ["暖かい", "涼しい", "ấm áp ↔ mát mẻ"],
  ["重い", "軽い", "nặng ↔ nhẹ"],
  ["長い", "短い", "dài ↔ ngắn"],
  ["近い", "遠い", "gần ↔ xa"],
  ["強い", "弱い", "mạnh ↔ yếu"],
  ["厚い", "薄い", "dày ↔ mỏng"],
  ["濃い", "薄い", "đậm ↔ nhạt"],
  ["固い", "柔らかい", "cứng ↔ mềm"],
  ["上手", "下手", "giỏi ↔ kém"],
  ["得意", "苦手", "sở trường ↔ sở đoản"],
  ["好き", "嫌い", "thích ↔ ghét"],
  ["便利", "不便", "tiện lợi ↔ bất tiện"],
  ["安全", "危険", "an toàn ↔ nguy hiểm"],
  ["簡単", "複雑", "đơn giản ↔ phức tạp"],
  ["簡単", "難しい", "đơn giản ↔ khó"],
  ["開ける", "閉める", "mở ra ↔ đóng lại"],
  ["開きます", "閉まります", "mở ↔ đóng"],
  ["入る", "出る", "đi vào ↔ đi ra"],
  ["入ります", "出ます", "vào ↔ ra"],
  ["乗る", "降りる", "lên xe ↔ xuống xe"],
  ["乗ります", "降ります", "lên xe ↔ xuống xe"],
  ["買う", "売る", "mua ↔ bán"],
  ["買います", "売ります", "mua ↔ bán"],
  ["貸す", "借りる", "cho mượn ↔ vay mượn"],
  ["貸します", "借ります", "cho mượn ↔ vay mượn"],
  ["始まる", "終わる", "bắt đầu ↔ kết thúc"],
  ["増える", "減る", "tăng lên ↔ giảm đi"],
  ["勝つ", "負ける", "thắng ↔ thua"],
  ["起きる", "寝る", "thức dậy ↔ đi ngủ"],
  ["起きます", "寝ます", "thức dậy ↔ đi ngủ"],
  ["着る", "脱ぐ", "mặc vào ↔ cởi ra"],
  ["着ます", "脱ぎます", "mặc vào ↔ cởi ra"],
  ["押す", "引く", "đẩy / ấn ↔ kéo"],
  ["上", "下", "bên trên ↔ bên dưới"],
  ["右", "左", "bên phải ↔ bên trái"],
  ["前", "後", "phía trước ↔ phía sau"],
  ["中", "外", "bên trong ↔ bên ngoài"],
  ["東", "西", "hướng Đông ↔ hướng Tây"],
  ["南", "北", "hướng Nam ↔ hướng Bắc"],
  ["男", "女", "nam ↔ nữ"],
  ["朝", "夜", "buổi sáng ↔ ban đêm"],
  ["昼", "夜", "ban ngày ↔ ban đêm"],
  ["夏", "冬", "mùa hè ↔ mùa đông"],
  ["春", "秋", "mùa xuân ↔ mùa thu"],
  ["先輩", "後輩", "đàn anh/chị ↔ đàn em"],
  ["出席", "欠席", "có mặt ↔ vắng mặt"],
  ["輸入", "輸出", "nhập khẩu ↔ xuất khẩu"],
];

/**
 * Chi tiết phân tích 4 câu cho 15 câu 問題5 chuẩn JLPT N3 (n3FullExamVocab.ts)
 * giúp cả 40 câu 問題5 (25 N5/N4 + 15 N3) đều có phân tích từng phương án rõ ràng.
 */
const N3_USAGE_OPTION_DETAILS: Record<
  string,
  { meaningVi: string; optionReasons: [string, string, string, string] }
> = {
  "v5-1": {
    meaningVi: "gửi giữ hộ (đồ đạc, tiền bạc)",
    optionReasons: [
      "Đúng — gửi hành lý nặng vào tủ khóa tự động ở nhà ga rồi đi tham quan (荷物を預ける).",
      "Sai — trả lại sách đã mượn bạn phải dùng 「返す（かえす）」.",
      "Sai — nhờ thầy dạy cách viết báo cáo phải dùng 「教えてもらう」.",
      "Sai — báo giờ họp qua email phải dùng 「知らせる / 連絡する」.",
    ],
  },
  "v5-2": {
    meaningVi: "từ chối (lời mời, đề nghị)",
    optionReasons: [
      "Sai — cắt giấy bằng kéo phải dùng 「切る（きる）」, không phải 断る.",
      "Đúng — vì đã có hẹn trước nên từ chối lời mời đi ăn của bạn (誘いを断る).",
      "Sai — tắt đèn phải dùng 「消す（けす）」.",
      "Sai — giảm tốc độ bước đi phải dùng 「落とす（おとす）」.",
    ],
  },
  "v5-3": {
    meaningVi: "tình cờ, ngẫu nhiên",
    optionReasons: [
      "Sai — đã hẹn trước (約束) thì có chủ đích, mâu thuẫn với 「偶然」.",
      "Đúng — đang đi trước nhà ga thì tình cờ gặp thầy giáo thời cấp 3 (偶然会った).",
      "Sai — thói quen cố gắng dậy lúc 6 giờ mỗi sáng là có chủ đích, không dùng 偶然.",
      "Sai — học nhiều để thi là hành động chủ động, không dùng 偶然.",
    ],
  },
  "v5-4": {
    meaningVi: "mất công, khó khăn lắm mới có dịp",
    optionReasons: [
      "Đúng — mất công nấu món ăn mà lại lỡ tay làm rơi xuống sàn (tiếc nuối vì công sức bỏ ra).",
      "Sai — bị cảm nghỉ làm là chuyện không mong muốn, không dùng せっかく.",
      "Sai — trời đổ mưa bất chợt là chuyện ngoài ý muốn, không dùng せっかく.",
      "Sai — tàu đến trễ làm muộn họp là sự cố xấu, không dùng せっかく.",
    ],
  },
  "v5-5": {
    meaningVi: "tập trung (tinh thần, sự chú ý)",
    optionReasons: [
      "Đúng — thư viện yên tĩnh nên có thể tập trung học ôn thi (勉強に集中できる).",
      "Sai — gom lá rụng để dọn phải dùng 「集める（あつめる）」.",
      "Sai — sưu tầm tem từ khắp thế giới phải dùng 「集める」.",
      "Sai — gom hành lý vào một thùng phải dùng 「まとめる / 詰める」.",
    ],
  },
  "v5-6": {
    meaningVi: "tiết kiệm (tiền, điện, nước, thời gian)",
    optionReasons: [
      "Đúng — để tiết kiệm tiền điện nên tắt đèn phòng không dùng (電気代を節約する).",
      "Sai — hẹn đi xem phim với bạn phải dùng 「約束（やくそく）」.",
      "Sai — rút gọn/bớt câu hỏi kiểm tra không dùng 節約; dùng 減らす/省く.",
      "Sai — ngủ nhiều để mau khỏi cảm phải dùng 「睡眠をとる」 (節約 là cắt giảm, ngược nghĩa!).",
    ],
  },
  "v5-7": {
    meaningVi: "nếu tôi nhớ không nhầm thì...",
    optionReasons: [
      "Đúng — nhớ mang máng giờ họp ngày mai là 10 giờ (đi với 〜と思います).",
      "Sai — nhận xét trực tiếp anh ấy cao không dùng phó từ hồi tưởng 確か.",
      "Sai — khen bánh ngọt ngon ngay lúc đang ăn phải dùng 本当に / とても.",
      "Sai — thói quen bản thân mỗi sáng dậy lúc 6 giờ là sự thật hiển nhiên, không dùng 確か.",
    ],
  },
  "v5-8": {
    meaningVi: "phát huy (thực lực, năng lực)",
    optionReasons: [
      "Đúng — trong trận đấu thật đã phát huy hết thực lực luyện tập bấy lâu (実力を発揮できた).",
      "Sai — công bố tên sản phẩm mới trên web phải dùng 「発表する（はっぴょう）」.",
      "Sai — mở cửa cho thoáng/đổi không khí phải dùng 「入れ替える / 換気する」.",
      "Sai — bị cảm lên cơn sốt cao phải dùng 「熱が出る」.",
    ],
  },
  "v5-9": {
    meaningVi: "sảng khoái, nhẹ nhõm, thanh mát",
    optionReasons: [
      "Đúng — tắm gội rửa trôi mồ hôi xong cảm thấy tinh thần sảng khoái (気分がさっぱりした).",
      "Sai — cặp chắc chắn đựng được đồ nặng dùng 「丈夫（じょうぶ）」.",
      "Sai — sân ga đông người dùng 「混雑している / にぎやか」.",
      "Sai — nhiệt độ tăng mạnh không đi với さっぱり; さっぱり chỉ đi với phủ định khi mang nghĩa 'hoàn toàn không'.",
    ],
  },
  "v5-10": {
    meaningVi: "thấm nhuần, nắm vững (kỹ năng, thói quen)",
    optionReasons: [
      "Đúng — luyện đọc thành tiếng mỗi ngày thì phát âm tự nhiên sẽ thấm vào người (発音が身につく).",
      "Sai — bùn dính vào giày chỉ dùng 「泥がつく」, không dùng 身につく.",
      "Sai — hành động mặc áo khoác dày (tha động từ) phải dùng 「着る / 身につける」.",
      "Sai — đeo đồng hồ lên tay (tha động từ) phải dùng 「時計をつける / 身につける」.",
    ],
  },
  "v5-11": {
    meaningVi: "ngại ngùng, khách sáo",
    optionReasons: [
      "Đúng — có nhiều bánh kẹo lắm, xin đừng khách sáo mà cứ ăn tự nhiên (遠慮しないで).",
      "Sai — lo lắng đến mất ngủ dùng 「心配して / 緊張して」.",
      "Sai — được bạn đối xử tử tế cảm thấy vui/cảm động dùng 「感動した / 嬉しかった」.",
      "Sai — ngắm cảnh từ đỉnh núi dùng 「眺める（ながめる）」.",
    ],
  },
  "v5-12": {
    meaningVi: "giải quyết (vấn đề, rắc rối)",
    optionReasons: [
      "Đúng — mọi người cùng góp trí cuối cùng đã giải quyết được vấn đề khó (問題を解決した).",
      "Sai — gỡ nút dây giày bị buộc chặt dùng 「ほどく / 解く」.",
      "Sai — giải bài toán tính nhẩm dùng 「解く（とく）」.",
      "Sai — băng tan thành nước dùng 「溶ける（とける）」.",
    ],
  },
  "v5-13": {
    meaningVi: "cất công, cố ý bỏ công sức",
    optionReasons: [
      "Đúng — cảm ơn anh/chị dù bận rộn vẫn cất công đến tận nơi (わざわざお越しいただき).",
      "Sai — quên ví trên tàu là vô ý, dùng 「うっかり」, không dùng わざわざ.",
      "Sai — trời bất chợt đổ mưa không có chủ ý, không dùng わざわざ.",
      "Sai — trượt ngã bị thương là tai nạn ngoài ý muốn, không dùng わざわざ.",
    ],
  },
  "v5-14": {
    meaningVi: "ứng dụng, vận dụng vào thực tế",
    optionReasons: [
      "Đúng — ứng dụng công thức cơ bản để sáng tạo món ăn riêng (レシピを応用して).",
      "Sai — nộp đơn ứng tuyển việc làm thêm phải dùng 「応募する（おうぼ）」.",
      "Sai — tặng quà sinh nhật dùng 「贈る / あげる」.",
      "Sai — chuyển đến sống ở chung cư dùng 「引っ越す / 住む」.",
    ],
  },
  "v5-15": {
    meaningVi: "hiếm khi (luôn đi với phủ định 〜ない)",
    optionReasons: [
      "Đúng — vùng này ấm nên mùa đông cũng hiếm khi tuyết rơi (めったに雪が降らない).",
      "Sai — 「めったに」 bắt buộc đi với phủ định, không dùng với câu khẳng định uống mỗi ngày.",
      "Sai — dự định công tác khẳng định không dùng 「めったに」.",
      "Sai — câu khẳng định điểm thi tốt không thể ghép với 「めったに」.",
    ],
  },
};

function kindLabelVi(kind: "verb" | "adj" | "noun"): string {
  if (kind === "verb") return "Động từ";
  if (kind === "adj") return "Tính từ";
  return "Danh từ";
}

function displayWord(v: VocabItem): string {
  const clean = cleanSurface(v.kanji);
  if (v.kana && v.kana !== v.kanji && v.kana !== clean) {
    return `${v.kanji}（${v.kana}）`;
  }
  return v.kanji;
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

const BANK_CACHE = new Map<string, VocabQuizQuestion[]>();

/**
 * Xây dựng ngân hàng CHÍNH XÁC 200 câu Trắc nghiệm Từ vựng chuẩn JLPT cho MỖI BÀI HỌC:
 * - 100 câu Chuẩn JLPT (isTricky: false)
 * - 100 câu Bẫy JLPT lắt léo (isTricky: true)
 * - 100% câu tiếng Nhật TỰ NHIÊN, ĐÚNG NGỮ PHÁP (không ghép từ bậy bạ vào khung câu giả)
 * - Chống lặp nghiêm ngặt trên từng phần để 200 câu đều đa dạng, không lặp lại!
 *
 * Chia đều 5 dạng chuẩn đề thi JLPT (40 câu/dạng = 20 chuẩn + 20 bẫy):
 * 1. 問題3: Điền từ ngữ cảnh (40)
 * 2. 問題1/2: Đọc & Mặt chữ từ vựng (40)
 * 3. 問題4: Đồng nghĩa & Nghĩa câu (40)
 * 4. 問題5: Cách dùng từ đúng trong câu (40 — 100% câu chuẩn JLPT viết tay)
 * 5. Từ loại, Trường nghĩa & Trái nghĩa (40)
 */
export function getVocabQuestionBank(lesson: LessonData): VocabQuizQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-v203`;
  const cached = BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const vocab = lesson.vocab;
  if (!vocab.length) return [];

  const isElementaryBook = lesson.bookSlug === "so-cap";
  const book = getBookBySlug(lesson.bookSlug);

  // Prioritize cumulative lessons (<= current lesson, closest first), then remaining lessons in book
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

  const siblingVocab: VocabItem[] = siblingLessons.flatMap((l) => l.vocab);
  const allBookVocab: VocabItem[] = [...vocab, ...siblingVocab];

  const dedupBySurface = (list: VocabItem[]): VocabItem[] => {
    const map = new Map<string, VocabItem>();
    for (const item of list) {
      const s = cleanSurface(item.kanji);
      if (s && !map.has(s)) map.set(s, item);
    }
    return Array.from(map.values());
  };

  const vocabBySurface = new Map<string, VocabItem>();
  const vocabByDisplay = new Map<string, VocabItem>();
  const vocabByKana = new Map<string, VocabItem>();
  const vocabByMeaning = new Map<string, VocabItem>();
  for (const item of allBookVocab) {
    const s = cleanSurface(item.kanji);
    const d = displayWord(item);
    const k = cleanReadingBase(item.kana);
    if (s && !vocabBySurface.has(s)) vocabBySurface.set(s, item);
    if (d && !vocabByDisplay.has(d)) vocabByDisplay.set(d, item);
    if (k && !vocabByKana.has(k)) vocabByKana.set(k, item);
    if (item.meaning && !vocabByMeaning.has(item.meaning)) vocabByMeaning.set(item.meaning, item);
  }
  const lookupVocabOpt = (opt: string): VocabItem | undefined =>
    vocabBySurface.get(opt) ?? vocabByDisplay.get(opt) ?? vocabBySurface.get(cleanSurface(opt));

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

  const getSameKindDistractors = (target: VocabItem, useSurface = true): string[] => {
    const tCls = detectWordClass(target);
    const tKind = detectWordKind(target);
    const tField = detectSemanticField(target);
    const tSurf = cleanSurface(target.kanji);
    const sameField = tField
      ? allBookVocab.filter(
          (v) => cleanSurface(v.kanji) !== tSurf && detectSemanticField(v) === tField
        )
      : [];
    const sameExactClassLesson = vocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && detectWordClass(v) === tCls
    );
    const sameKindLesson = vocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && detectWordKind(v) === tKind
    );
    const sameKindBook = siblingVocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && detectWordClass(v) === tCls
    );
    const ordered = [
      ...seededShuffle(sameField, rng).slice(0, 12),
      ...seededShuffle(sameExactClassLesson, rng),
      ...seededShuffle(sameKindLesson, rng),
      ...seededShuffle(sameKindBook, rng).slice(0, 16),
      ...seededShuffle(vocab.filter((v) => cleanSurface(v.kanji) !== tSurf), rng),
    ];
    return ordered.map((v) => (useSurface ? cleanSurface(v.kanji) : displayWord(v)));
  };

  // =========================================================================
  // 1. 問題3: ĐIỀN TỪ NGỮ CẢNH (40 CÂU = 20 CHUẨN + 20 BẪY)
  // 100% CÂU THẬT TỪ BÀI HỌC / SÁCH + NGÂN HÀNG 問題3 CHUẨN JLPT VIẾT TAY
  // =========================================================================
  interface RealClozeEntry {
    passageJp: string;
    fullJp: string;
    sentenceVi: string;
    hint: string;
    answer: VocabItem;
    audio: string;
  }

  const harvestRealCloze = (srcLesson: LessonData, seenSent: Set<string>): RealClozeEntry[] => {
    const out: RealClozeEntry[] = [];
    for (const v of srcLesson.vocab) {
      const surf = cleanSurface(v.kanji);
      if (!surf || surf.length < 2) continue;

      if (v.exampleJp && v.exampleVi && v.exampleJp.includes(surf) && !seenSent.has(v.exampleJp)) {
        seenSent.add(v.exampleJp);
        out.push({
          passageJp: v.exampleJp.replace(surf, "（　　　）"),
          fullJp: v.exampleJp,
          sentenceVi: v.exampleVi,
          hint: `Dịch câu: "${v.exampleVi}"`,
          answer: v,
          audio: v.exampleJp,
        });
        continue;
      }

      let found = false;
      for (const g of srcLesson.grammar) {
        if (found) break;
        for (const ex of g.examples) {
          if (ex.jp && ex.vi && ex.jp.includes(surf) && !seenSent.has(ex.jp)) {
            seenSent.add(ex.jp);
            out.push({
              passageJp: ex.jp.replace(surf, "（　　　）"),
              fullJp: ex.jp,
              sentenceVi: ex.vi,
              hint: `Dịch câu: "${ex.vi}"`,
              answer: v,
              audio: ex.jp,
            });
            found = true;
            break;
          }
        }
      }
      if (found) continue;

      for (const dlg of srcLesson.dialogues ?? []) {
        if (found) break;
        for (const line of dlg.lines) {
          if (line.jp && line.vi && line.jp.includes(surf) && !seenSent.has(line.jp)) {
            seenSent.add(line.jp);
            out.push({
              passageJp: `${line.speaker}：「${line.jp.replace(surf, "（　　　）")}」`,
              fullJp: `${line.speaker}：「${line.jp}」`,
              sentenceVi: line.vi,
              hint: `Hội thoại: "${line.vi}"`,
              answer: v,
              audio: line.jp,
            });
            found = true;
            break;
          }
        }
      }
    }
    return out;
  };

  const seenContextSentences = new Set<string>();
  const currentLessonCloze = seededShuffle(harvestRealCloze(lesson, seenContextSentences), rng);
  const siblingCloze: RealClozeEntry[] = [];
  for (const sl of siblingLessons) {
    if (siblingCloze.length >= 40) break;
    siblingCloze.push(...harvestRealCloze(sl, seenContextSentences));
  }
  const shuffledSiblingCloze = seededShuffle(siblingCloze, rng);

  // Authentic hand-written JLPT 問題3 bank (N5/N4 prioritized for so-cap, N3 prioritized for so-trung-cap)
  const authenticM3Pool: N3VocabContextItem[] = isElementaryBook
    ? [
        ...seededShuffle(N5N4_VOCAB_MONDAI3_CONTEXT, rng),
        ...seededShuffle(N3_VOCAB_MONDAI3_CONTEXT, rng),
      ]
    : [
        ...seededShuffle(N3_VOCAB_MONDAI3_CONTEXT, rng),
        ...seededShuffle(N5N4_VOCAB_MONDAI3_CONTEXT, rng),
      ];

  const makeLessonClozeQuestion = (
    entry: RealClozeEntry,
    isTricky: boolean,
    idxNum: number
  ): VocabQuizQuestion => {
    const v = entry.answer;
    const surf = cleanSurface(v.kanji);
    const kind = detectWordKind(v);
    const cls = detectWordClass(v);
    const distractorList = isTricky
      ? getSameKindDistractors(v, true)
      : seededShuffle(
          allBookVocab.filter((o) => cleanSurface(o.kanji) !== surf),
          rng
        )
          .slice(0, 12)
          .map((o) => cleanSurface(o.kanji));

    const { options, correctIndex } = buildShuffledOptions(surf, distractorList, rng);
    const optionAnalyses = options.map((opt, idx) => {
      if (idx === correctIndex) {
        return {
          option: opt,
          isCorrect: true,
          reading: v.kana,
          reason: `Nghĩa là "${v.meaning}" (${WORD_CLASS_LABELS[cls]}) — điền vào chỗ trống khớp chính xác ngữ cảnh của câu.`,
        };
      }
      const other = lookupVocabOpt(opt);
      if (other) {
        const otherCls = WORD_CLASS_LABELS[detectWordClass(other)];
        return {
          option: opt,
          isCorrect: false,
          reading: other.kana,
          reason: `Nghĩa là "${other.meaning}" (${otherCls}) — điền vào câu sẽ lệch nghĩa hoàn toàn so với ngữ cảnh "${v.meaning}".`,
        };
      }
      return {
        option: opt,
        isCorrect: false,
        reason: `Không phù hợp với ngữ cảnh cần diễn đạt "${v.meaning}".`,
      };
    });

    return {
      id: `${cacheKey}-ctx-${idxNum}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: isTricky ? "問題3 • Bẫy cùng từ loại" : "問題3 • Điền ngữ cảnh",
      isTricky,
      trapNote: isTricky
        ? "Cả 4 đáp án đều cùng từ loại hoặc trường nghĩa gần nhau — phải hiểu rõ ngữ cảnh câu."
        : undefined,
      prompt: isTricky
        ? "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）(cẩn thận 4 từ cùng loại dễ nhầm):"
        : "Chọn từ vựng phù hợp nhất để điền vào chỗ trống（　　　）:",
      passageJp: entry.passageJp,
      passageHint: isTricky
        ? `Gợi ý ngữ nghĩa: cần từ chỉ "${v.meaning}" (${kindLabelVi(kind)})`
        : entry.hint,
      audioText: entry.audio,
      options,
      correctIndex,
      explanation: `「${entry.fullJp}」 (${entry.sentenceVi}) → Chọn 「${surf}」(${v.kana} = ${v.meaning}).`,
      explanationDetail: {
        fullSentenceJp: entry.fullJp,
        readingGuide: `${surf}（${v.kana}）= ${v.meaning}`,
        sentenceMeaningVi: entry.sentenceVi,
        coreReason: `Câu cần một ${WORD_CLASS_LABELS[cls].toLowerCase()} mang nghĩa "${v.meaning}" để hoàn chỉnh ý "${entry.sentenceVi}", nên chọn 「${surf}」(${v.kana}).`,
        optionAnalyses,
      },
    };
  };

  const makeAuthenticM3Question = (
    item: N3VocabContextItem,
    isTricky: boolean,
    idxNum: number
  ): VocabQuizQuestion => {
    const correctOpt = item.options[item.correctIndex];
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const passageJp = `${item.before}（　　　）${item.after}`;
    const fullSentenceJp = `${item.before}${correctOpt}${item.after}`;

    const optionAnalyses = shuffled.map((opt, idx) => {
      const other = lookupVocabOpt(opt);
      if (idx === newCorrectIdx) {
        return {
          option: opt,
          isCorrect: true,
          reading: other?.kana,
          reason: `Đáp án chuẩn ngữ cảnh & kết hợp từ: ${item.explanation}`,
        };
      }
      return {
        option: opt,
        isCorrect: false,
        reading: other?.kana,
        reason: other
          ? `Nghĩa là "${other.meaning}" — không khớp ngữ cảnh hoặc cụm từ cố định của câu (xem giải thích: ${item.explanation}).`
          : `Lệch nghĩa hoặc sai kết hợp từ trong ngữ cảnh "${item.translationVi}".`,
      };
    });

    return {
      id: `${cacheKey}-ctx-${idxNum}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: isTricky ? "問題3 • Bẫy cụm từ JLPT" : "問題3 • Điền ngữ cảnh JLPT",
      isTricky,
      trapNote: isTricky
        ? "Bẫy đề thi JLPT thực chiến: 4 phương án gần nghĩa hoặc đồng âm rất dễ chọn nhầm!"
        : undefined,
      prompt: isTricky
        ? "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）(bẫy cụm từ & sắc thái JLPT):"
        : "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）:",
      passageJp,
      passageHint: `Dịch ngữ cảnh câu: "${item.translationVi}"`,
      audioText: fullSentenceJp,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${fullSentenceJp}」 (${item.translationVi}) — ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp,
        readingGuide: `Đáp án đúng: ${correctOpt}${lookupVocabOpt(correctOpt) ? `（${lookupVocabOpt(correctOpt)!.kana}）` : ""}`,
        sentenceMeaningVi: item.translationVi,
        coreReason: item.explanation,
        optionAnalyses,
      },
    };
  };

  // Fill 20 Standard + 20 Tricky for Section 1 (ZERO duplicates)
  let ctxCounter = 0;
  let lessonClozeCursor = 0;
  let siblingClozeCursor = 0;
  let authM3Cursor = 0;
  const usedAuthM3Ids = new Set<string>();

  const takeNextAuthM3 = (): N3VocabContextItem | null => {
    while (authM3Cursor < authenticM3Pool.length) {
      const candidate = authenticM3Pool[authM3Cursor++];
      const fullSent = `${candidate.before}${candidate.options[candidate.correctIndex]}${candidate.after}`;
      if (!usedAuthM3Ids.has(candidate.id) && !seenContextSentences.has(fullSent)) {
        usedAuthM3Ids.add(candidate.id);
        seenContextSentences.add(fullSent);
        return candidate;
      }
    }
    return null;
  };

  // 20 Standard Context Questions: prioritize current lesson real sentences (up to 10), then authentic JLPT, then sibling book real sentences
  for (let s = 0; s < 20; s += 1) {
    ctxCounter += 1;
    if (s < 10 && lessonClozeCursor < currentLessonCloze.length) {
      bank.push(makeLessonClozeQuestion(currentLessonCloze[lessonClozeCursor++], false, ctxCounter));
    } else {
      const auth = takeNextAuthM3();
      if (auth) {
        bank.push(makeAuthenticM3Question(auth, false, ctxCounter));
      } else if (lessonClozeCursor < currentLessonCloze.length) {
        bank.push(makeLessonClozeQuestion(currentLessonCloze[lessonClozeCursor++], false, ctxCounter));
      } else if (siblingClozeCursor < shuffledSiblingCloze.length) {
        bank.push(makeLessonClozeQuestion(shuffledSiblingCloze[siblingClozeCursor++], false, ctxCounter));
      }
    }
  }

  // 20 Tricky Context Questions: prioritize authentic JLPT collocation traps (up to 16), plus remaining real lesson/book cloze with same-kind distractors
  for (let t = 0; t < 20; t += 1) {
    ctxCounter += 1;
    if (t < 15) {
      const auth = takeNextAuthM3();
      if (auth) {
        bank.push(makeAuthenticM3Question(auth, true, ctxCounter));
        continue;
      }
    }
    if (lessonClozeCursor < currentLessonCloze.length) {
      bank.push(makeLessonClozeQuestion(currentLessonCloze[lessonClozeCursor++], true, ctxCounter));
    } else {
      const auth = takeNextAuthM3();
      if (auth) {
        bank.push(makeAuthenticM3Question(auth, true, ctxCounter));
      } else if (siblingClozeCursor < shuffledSiblingCloze.length) {
        bank.push(makeLessonClozeQuestion(shuffledSiblingCloze[siblingClozeCursor++], true, ctxCounter));
      }
    }
  }

  // =========================================================================
  // 2. 問題1/2: ĐỌC & MẶT CHỮ TỪ VỰNG (40 CÂU = 20 CHUẨN + 20 BẪY CỰC LỪA)
  // KHÔNG DÙNG KHUNG CÂU GIẢ, KHÔNG LẶP TỪ!
  // =========================================================================
  const uniqueBookVocab = dedupBySurface([
    ...seededShuffle(vocab, rng),
    ...seededShuffle(siblingVocab, rng),
  ]);
  const uniqueKanjiVocab = uniqueBookVocab.filter(
    (v) => hasKanji(cleanSurface(v.kanji)) && cleanReadingBase(v.kana).length >= 2
  );
  const allKanaInBook = Array.from(
    new Set(allBookVocab.map((v) => cleanReadingBase(v.kana)).filter((k) => k.length >= 2))
  );

  const usedReadingModeKeys = new Set<string>();
  const takeUniqueVocab = (pool: VocabItem[], modeTag: string): VocabItem | null => {
    for (const item of pool) {
      const key = `${modeTag}:${cleanSurface(item.kanji)}`;
      if (!usedReadingModeKeys.has(key)) {
        usedReadingModeKeys.add(key);
        return item;
      }
    }
    return null;
  };

  let rdCounter = 0;

  // 20 Standard (10 Reading + 10 Vocab -> Meaning)
  for (let i = 0; i < 20; i += 1) {
    rdCounter += 1;
    const wantReading = i % 2 === 0;
    if (wantReading) {
      const v = takeUniqueVocab(uniqueKanjiVocab, "std-read");
      if (v) {
        const surf = cleanSurface(v.kanji);
        const cleanKana = cleanReadingBase(v.kana) || v.kana;
        const distractors = seededShuffle(
          allKanaInBook.filter((k) => k !== cleanKana),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(cleanKana, distractors, rng);
        const hasRealExample = Boolean(v.exampleJp && v.exampleJp.includes(surf));

        bank.push({
          id: `${cacheKey}-rd-${rdCounter}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "問題1 • Cách đọc từ",
          isTricky: false,
          prompt: `Cách đọc Hiragana đúng của từ 「${surf}」 là gì?`,
          passageJp: hasRealExample ? v.exampleJp : undefined,
          passageHint: `Nghĩa tiếng Việt của từ này là "${v.meaning}".`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `「${surf}」 đọc là 「${cleanKana}」, nghĩa là "${v.meaning}".`,
          explanationDetail: {
            fullSentenceJp: hasRealExample ? v.exampleJp : undefined,
            readingGuide: `${surf} → ${cleanKana} (${v.meaning})`,
            sentenceMeaningVi: hasRealExample ? v.exampleVi : undefined,
            coreReason: `Từ 「${surf}」 đọc chuẩn là 「${cleanKana}」, mang nghĩa "${v.meaning}".`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
                return {
                  option: opt,
                  isCorrect: true,
                  reason: `Cách đọc chuẩn của 「${surf}」 (${v.meaning}).`,
                };
              }
              const other = vocabByKana.get(opt);
              return {
                option: opt,
                isCorrect: false,
                reason: other
                  ? `Là cách đọc của 「${other.kanji}」 (${other.meaning}), không phải 「${surf}」.`
                  : diagnosePhoneticTrapError(cleanKana, opt),
              };
            }),
          },
        });
        continue;
      }
    }

    const v = takeUniqueVocab(uniqueBookVocab, "std-mean") ?? uniqueBookVocab[i % uniqueBookVocab.length];
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
    const distractors = seededShuffle(
      allBookVocab.filter((o) => cleanSurface(o.kanji) !== cleanSurface(v.kanji) && o.meaning !== v.meaning),
      rng
    )
      .slice(0, 12)
      .map((o) => o.meaning);
    const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);

    bank.push({
      id: `${cacheKey}-rd-${rdCounter}`,
      type: "jlpt_reading_trap",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
      badge: "Từ vựng → Nghĩa",
      isTricky: false,
      prompt: `Từ 「${displayWord(v)}」 có nghĩa tiếng Việt là gì?`,
      passageJp: v.exampleJp || undefined,
      passageHint: `Thuộc loại ${WORD_CLASS_LABELS[detectWordClass(v)]}.`,
      audioText: cleanKana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」(${v.kana}) = "${v.meaning}".`,
      explanationDetail: {
        fullSentenceJp: v.exampleJp || undefined,
        readingGuide: `${v.kanji}（${v.kana}）`,
        sentenceMeaningVi: v.exampleVi || undefined,
        coreReason: `「${v.kanji}」(${v.kana}) thuộc loại ${WORD_CLASS_LABELS[detectWordClass(v)]}, có nghĩa là "${v.meaning}".`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return {
              option: opt,
              isCorrect: true,
              reading: v.kana,
              reason: `Nghĩa chính xác của 「${v.kanji}」.`,
            };
          }
          const other = vocabByMeaning.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason: other
              ? `Đây là nghĩa của từ 「${other.kanji}」(${other.kana}), không phải 「${v.kanji}」.`
              : `Không phải nghĩa của 「${v.kanji}」.`,
          };
        }),
      },
    });
  }

  // 20 Tricky (10 Phonetic Traps + 10 Look-alike Kanji Compound Traps — ZERO repeats, ZERO fake frames)
  for (let i = 0; i < 20; i += 1) {
    rdCounter += 1;
    const useKanjiTrap = i % 2 === 1;
    if (useKanjiTrap) {
      const v = takeUniqueVocab(uniqueKanjiVocab, "tricky-write");
      if (v) {
        const surf = cleanSurface(v.kanji);
        const cleanKana = cleanReadingBase(v.kana) || v.kana;
        const compoundTraps = generateCompoundKanjiTraps(surf, rng, lessonKanjiPool);
        const fallbackSurfs = seededShuffle(
          allBookVocab
            .filter((o) => cleanSurface(o.kanji) !== surf && hasKanji(o.kanji))
            .map((o) => cleanSurface(o.kanji)),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(
          surf,
          [...compoundTraps, ...fallbackSurfs],
          rng
        );
        const hasRealExample = Boolean(v.exampleJp && v.exampleJp.includes(surf));

        bank.push({
          id: `${cacheKey}-rd-${rdCounter}`,
          type: "jlpt_reading_trap",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
          badge: "問題2 • Bẫy mặt chữ Kanji",
          isTricky: true,
          trapNote: "Các đáp án nhiễu cố tình đổi 1 chữ Kanji giống nét — soi kỹ từng bộ thủ!",
          prompt: `Chọn chữ Kanji viết ĐÚNG cho từ 「${cleanKana}」 (${v.meaning}):`,
          passageJp: hasRealExample ? v.exampleJp!.replace(surf, `【${cleanKana}】`) : undefined,
          passageHint: hasRealExample ? `Dịch câu: "${v.exampleVi}"` : `Nghĩa của từ: "${v.meaning}".`,
          audioText: cleanKana,
          options,
          correctIndex,
          explanation: `Viết đúng là 「${surf}」(${cleanKana} = ${v.meaning}).`,
          explanationDetail: {
            fullSentenceJp: hasRealExample ? v.exampleJp : undefined,
            readingGuide: `${surf}（${cleanKana}）= ${v.meaning}`,
            sentenceMeaningVi: hasRealExample ? v.exampleVi : undefined,
            coreReason: `Từ 「${cleanKana}」 mang nghĩa "${v.meaning}" được viết chuẩn bằng Kanji 「${surf}」.`,
            optionAnalyses: options.map((opt, idx) =>
              idx === correctIndex
                ? {
                    option: opt,
                    isCorrect: true,
                    reading: cleanKana,
                    reason: `Viết chuẩn xác cả bộ thủ lẫn chữ ghép cho nghĩa "${v.meaning}".`,
                  }
                : {
                    option: opt,
                    isCorrect: false,
                    reason: diagnoseKanjiWordTrapError(surf, opt, lesson.kanji),
                  }
            ),
          },
        });
        continue;
      }
    }

    const v =
      takeUniqueVocab(uniqueKanjiVocab, "tricky-read") ??
      takeUniqueVocab(uniqueBookVocab, "tricky-read") ??
      uniqueBookVocab[i % uniqueBookVocab.length];
    const surf = cleanSurface(v.kanji);
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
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
    const hasRealExample = Boolean(v.exampleJp && v.exampleJp.includes(surf));

    bank.push({
      id: `${cacheKey}-rd-${rdCounter}`,
      type: "jlpt_reading_trap",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_reading_trap.label,
      badge: "問題1 • Bẫy trường âm / xúc âm",
      isTricky: true,
      trapNote: "Bẫy chuẩn JLPT: thêm/bớt trường âm う・い, xúc âm っ hoặc biến âm đục!",
      prompt: `Chọn cách đọc CHÍNH XÁC của từ 「${surf}」 (cẩn thận trường âm, xúc âm và biến âm):`,
      passageJp: hasRealExample ? v.exampleJp : undefined,
      passageHint: `Nghĩa tiếng Việt: "${v.meaning}".`,
      audioText: cleanKana,
      options,
      correctIndex,
      explanation: `「${surf}」 đọc chuẩn là 「${cleanKana}」 (${v.meaning}).`,
      explanationDetail: {
        fullSentenceJp: hasRealExample ? v.exampleJp : undefined,
        readingGuide: `${surf} → ${cleanKana} (${v.meaning})`,
        sentenceMeaningVi: hasRealExample ? v.exampleVi : undefined,
        coreReason: `Từ 「${surf}」 (${v.meaning}) có cách đọc duy nhất đúng là 「${cleanKana}」.`,
        optionAnalyses: options.map((opt, idx) =>
          idx === correctIndex
            ? {
                option: opt,
                isCorrect: true,
                reason: `Đúng chuẩn trường âm, xúc âm và biến âm của 「${surf}」.`,
              }
            : {
                option: opt,
                isCorrect: false,
                reason: diagnosePhoneticTrapError(cleanKana, opt),
              }
        ),
      },
    });
  }

  // =========================================================================
  // 3. 問題4: ĐỒNG NGHĨA & NGHĨA CÂU THẬT (40 CÂU = 20 CHUẨN + 20 BẪY)
  // 100% CÂU THẬT + NGÂN HÀNG 問題4 CHUẨN JLPT (KHÔNG DÙNG CÂU BỌC GIẢ)
  // =========================================================================
  interface RealSentenceItem {
    jp: string;
    kana?: string;
    vi: string;
    focus: string;
    audio: string;
  }

  const harvestRealSentences = (srcLesson: LessonData, seenJp: Set<string>): RealSentenceItem[] => {
    const list: RealSentenceItem[] = [];
    for (const g of srcLesson.grammar) {
      for (const ex of g.examples) {
        if (ex.jp && ex.vi && !seenJp.has(ex.jp)) {
          seenJp.add(ex.jp);
          list.push({ jp: ex.jp, kana: ex.kana, vi: ex.vi, focus: g.pattern, audio: ex.jp });
        }
      }
    }
    for (const v of srcLesson.vocab) {
      if (v.exampleJp && v.exampleVi && !seenJp.has(v.exampleJp)) {
        seenJp.add(v.exampleJp);
        list.push({
          jp: v.exampleJp,
          kana: v.exampleKana,
          vi: v.exampleVi,
          focus: `${v.kanji}（${v.kana}）= ${v.meaning}`,
          audio: v.exampleJp,
        });
      }
    }
    for (const dlg of srcLesson.dialogues ?? []) {
      for (const line of dlg.lines) {
        if (line.jp && line.vi && !seenJp.has(line.jp)) {
          seenJp.add(line.jp);
          list.push({
            jp: line.jp,
            kana: line.kana,
            vi: line.vi,
            focus: dlg.title,
            audio: line.jp,
          });
        }
      }
    }
    return list;
  };

  const seenSynSentences = new Set<string>();
  const lessonRealSentences = seededShuffle(harvestRealSentences(lesson, seenSynSentences), rng);
  const siblingRealSentences: RealSentenceItem[] = [];
  for (const sl of siblingLessons) {
    if (siblingRealSentences.length >= 30) break;
    siblingRealSentences.push(...harvestRealSentences(sl, seenSynSentences));
  }
  const allRealSentences = [...lessonRealSentences, ...seededShuffle(siblingRealSentences, rng)];

  const sentenceByVi = new Map<string, string>();
  for (const s of allRealSentences) {
    if (!sentenceByVi.has(s.vi)) sentenceByVi.set(s.vi, s.jp);
  }
  const allSentenceViPool = Array.from(new Set(allRealSentences.map((s) => s.vi)));

  // Authentic JLPT 問題4 Synonym Pool (total 55 unique hand-written questions!)
  const rawAuthM4Pool: N3VocabSynonymItem[] = isElementaryBook
    ? [
        ...seededShuffle(N5N4_VOCAB_MONDAI4_SYNONYM, rng),
        ...seededShuffle(N3_SYNONYM_EXTRA_QUIZ, rng),
        ...seededShuffle(N3_VOCAB_MONDAI4_SYNONYM, rng),
      ]
    : [
        ...seededShuffle(N3_SYNONYM_EXTRA_QUIZ, rng),
        ...seededShuffle(N3_VOCAB_MONDAI4_SYNONYM, rng),
        ...seededShuffle(N5N4_VOCAB_MONDAI4_SYNONYM, rng),
      ];

  // Deduplicate authentic M4 by target + sentence
  const authenticM4Pool: N3VocabSynonymItem[] = [];
  const seenAuthM4Targets = new Set<string>();
  for (const item of rawAuthM4Pool) {
    const key = `${item.target}:${item.before}`;
    if (!seenAuthM4Targets.has(key)) {
      seenAuthM4Targets.add(key);
      authenticM4Pool.push(item);
    }
  }

  const makeAuthenticM4Question = (
    item: N3VocabSynonymItem,
    isTricky: boolean,
    idxNum: number
  ): VocabQuizQuestion => {
    const correctOpt = item.options[item.correctIndex];
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const passageJp = `${item.before}【${item.target}】${item.after}`;
    const fullSentenceJp = `${item.before}${item.target}${item.after}`;

    return {
      id: `${cacheKey}-syn-${idxNum}`,
      type: "jlpt_synonym",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
      badge: isTricky ? "問題4 • Đồng nghĩa chuẩn JLPT" : "問題4 • Từ gần nghĩa",
      isTricky,
      trapNote: isTricky
        ? "Đề 問題4 chuẩn JLPT: tìm cách diễn đạt đồng nghĩa tự nhiên nhất thay cho từ trong ngoặc 【 】."
        : undefined,
      prompt: `Từ/cụm từ nào có nghĩa GẦN NHẤT với phần trong ngoặc 【${item.target}】?`,
      passageJp,
      passageHint: `Dịch câu: "${item.translationVi}"`,
      audioText: fullSentenceJp,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${fullSentenceJp}」 (${item.translationVi}) → ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp,
        readingGuide: `${item.target} ＝ ${correctOpt}`,
        sentenceMeaningVi: item.translationVi,
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, idx) => {
          const other = lookupVocabOpt(opt);
          if (idx === newCorrectIdx) {
            return {
              option: opt,
              isCorrect: true,
              reading: other?.kana,
              reason: `Đồng nghĩa trực tiếp với 「${item.target}」 trong ngữ cảnh câu: ${item.explanation}`,
            };
          }
          return {
            option: opt,
            isCorrect: false,
            reading: other?.kana,
            reason: other
              ? `Nghĩa là "${other.meaning}" — không đồng nghĩa với 「${item.target}」.`
              : `Khác nghĩa với 「${item.target}」 trong câu "${item.translationVi}".`,
          };
        }),
      },
    };
  };

  let synCounter = 0;
  let realSentCursor = 0;
  let authM4Cursor = 0;

  // 20 Standard: up to 10 real sentence-meaning questions from current lesson + remaining authentic JLPT 問題4 synonyms
  for (let s = 0; s < 20; s += 1) {
    synCounter += 1;
    if (s < 10 && realSentCursor < lessonRealSentences.length) {
      const sent = lessonRealSentences[realSentCursor++];
      const distractors = seededShuffle(
        allSentenceViPool.filter((m) => m !== sent.vi),
        rng
      );
      const { options, correctIndex } = buildShuffledOptions(sent.vi, distractors, rng);
      bank.push({
        id: `${cacheKey}-syn-${synCounter}`,
        type: "jlpt_synonym",
        typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
        badge: "問題4 • Nghĩa của câu",
        isTricky: false,
        prompt: "Câu tiếng Nhật dưới đây có nghĩa sát nhất là gì?",
        passageJp: sent.jp,
        passageHint: `Trọng tâm: ${sent.focus}`,
        audioText: sent.audio,
        options,
        correctIndex,
        explanation: `「${sent.jp}」 = "${sent.vi}" • Trọng tâm: ${sent.focus}.`,
        explanationDetail: {
          fullSentenceJp: sent.jp,
          readingGuide: sent.kana || undefined,
          sentenceMeaningVi: sent.vi,
          coreReason: `Câu tiếng Nhật 「${sent.jp}」 dịch sát nghĩa là "${sent.vi}" (trọng tâm: ${sent.focus}).`,
          optionAnalyses: options.map((opt, idx) => {
            if (idx === correctIndex) {
              return { option: opt, isCorrect: true, reason: `Dịch chính xác toàn bộ nội dung câu.` };
            }
            const otherJp = sentenceByVi.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: otherJp
                ? `Là nghĩa của câu khác: 「${otherJp}」.`
                : `Lệch nghĩa so với câu tiếng Nhật đã cho.`,
            };
          }),
        },
      });
    } else if (authM4Cursor < authenticM4Pool.length) {
      bank.push(makeAuthenticM4Question(authenticM4Pool[authM4Cursor++], false, synCounter));
    }
  }

  // 20 Tricky: 100% authentic JLPT 問題4 Synonym traps (or close-field direct vocab meaning if pool ever exhausted)
  const usedSynDirectWords = new Set<string>();
  for (let t = 0; t < 20; t += 1) {
    synCounter += 1;
    if (authM4Cursor < authenticM4Pool.length) {
      bank.push(makeAuthenticM4Question(authenticM4Pool[authM4Cursor++], true, synCounter));
      continue;
    }

    // Clean fallback (zero fake wrapper sentence)
    const v =
      uniqueBookVocab.find((item) => !usedSynDirectWords.has(cleanSurface(item.kanji))) ??
      uniqueBookVocab[t % uniqueBookVocab.length];
    const surf = cleanSurface(v.kanji);
    usedSynDirectWords.add(surf);
    const vField = detectSemanticField(v);
    const vClass = detectWordClass(v);
    const groupDesc = vField ? SEMANTIC_FIELD_LABELS[vField] : WORD_CLASS_LABELS[vClass];
    const peerMeanings = allBookVocab
      .filter(
        (o) =>
          cleanSurface(o.kanji) !== surf &&
          o.meaning !== v.meaning &&
          (vField ? detectSemanticField(o) === vField : detectWordClass(o) === vClass)
      )
      .map((o) => o.meaning);
    const fallbackMeanings = seededShuffle(
      allBookVocab.filter((o) => o.meaning !== v.meaning).map((o) => o.meaning),
      rng
    );
    const { options, correctIndex } = buildShuffledOptions(
      v.meaning,
      [...seededShuffle(peerMeanings, rng), ...fallbackMeanings],
      rng
    );

    bank.push({
      id: `${cacheKey}-syn-${synCounter}`,
      type: "jlpt_synonym",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
      badge: "問題4 • Bẫy nghĩa cận trường nghĩa",
      isTricky: true,
      trapNote: `Cả 4 nghĩa đều thuộc cùng nhóm 「${groupDesc}」 — rất dễ nhầm sắc thái!`,
      prompt: `Chọn nghĩa tiếng Việt CHÍNH XÁC nhất của từ 「${surf}」 (${v.kana}):`,
      passageJp: v.exampleJp || undefined,
      audioText: v.exampleJp || v.kana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」(${v.kana}) = "${v.meaning}" (${groupDesc}).`,
      explanationDetail: {
        fullSentenceJp: v.exampleJp || undefined,
        readingGuide: `${surf}（${v.kana}）`,
        sentenceMeaningVi: v.exampleVi || undefined,
        coreReason: `Từ 「${surf}」 đọc là 「${v.kana}」, thuộc nhóm ${groupDesc} và mang nghĩa "${v.meaning}".`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return { option: opt, isCorrect: true, reading: v.kana, reason: `Nghĩa chính xác của 「${surf}」.` };
          }
          const other = vocabByMeaning.get(opt);
          return {
            option: opt,
            isCorrect: false,
            reason: other
              ? `Là nghĩa của từ 「${other.kanji}」(${other.kana}) — dễ nhầm vì cùng nhóm ${groupDesc}.`
              : `Không phải nghĩa của 「${surf}」.`,
          };
        }),
      },
    });
  }

  // =========================================================================
  // 4. 問題5: CÁCH DÙNG TỪ TRONG CÂU (40 CÂU = 20 CHUẨN + 20 BẪY)
  // 100% CÂU CHUẨN JLPT VIẾT TAY (25 N5/N4 + 15 N3 = 40 CÂU ĐỘC NHẤT, ZERO GHÉP BẬY!)
  // =========================================================================
  const n3AuthenticUsages: AuthenticUsageItem[] = N3_VOCAB_MONDAI5_USAGE.map((item) => {
    const detail = N3_USAGE_OPTION_DETAILS[item.id];
    return {
      ...item,
      meaningVi: detail?.meaningVi ?? item.explanation,
      optionReasons: detail?.optionReasons ?? [
        item.correctIndex === 0 ? `Đúng cách dùng chuẩn JLPT: ${item.explanation}` : `Dùng sai ngữ cảnh/kết hợp của 「${item.word}」.`,
        item.correctIndex === 1 ? `Đúng cách dùng chuẩn JLPT: ${item.explanation}` : `Dùng sai ngữ cảnh/kết hợp của 「${item.word}」.`,
        item.correctIndex === 2 ? `Đúng cách dùng chuẩn JLPT: ${item.explanation}` : `Dùng sai ngữ cảnh/kết hợp của 「${item.word}」.`,
        item.correctIndex === 3 ? `Đúng cách dùng chuẩn JLPT: ${item.explanation}` : `Dùng sai ngữ cảnh/kết hợp của 「${item.word}」.`,
      ],
    };
  });

  const shuffledN5N4Usage = seededShuffle(N5N4_VOCAB_MONDAI5_USAGE, rng);
  const shuffledN3Usage = seededShuffle(n3AuthenticUsages, rng);

  // Split all 40 unique items cleanly into 20 Standard + 20 Tricky
  const standardUsageItems: AuthenticUsageItem[] = isElementaryBook
    ? shuffledN5N4Usage.slice(0, 20)
    : [...shuffledN5N4Usage.slice(0, 15), ...shuffledN3Usage.slice(0, 5)];

  const trickyUsageItems: AuthenticUsageItem[] = isElementaryBook
    ? [...shuffledN5N4Usage.slice(20), ...shuffledN3Usage]
    : [...shuffledN3Usage.slice(5), ...shuffledN5N4Usage.slice(15)];

  const makeAuthenticUsageQuestion = (
    item: AuthenticUsageItem,
    isTricky: boolean,
    idxNum: number
  ): VocabQuizQuestion => {
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const correctSentence = item.options[item.correctIndex];
    const correctReason = item.optionReasons[item.correctIndex];

    return {
      id: `${cacheKey}-usg-${idxNum}`,
      type: "jlpt_usage",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_usage.label,
      badge: isTricky ? "問題5 • Bẫy sắc thái & kết hợp" : "問題5 • Cách dùng từ chuẩn",
      isTricky,
      trapNote: isTricky
        ? "Đề 問題5 chuẩn JLPT: cả 4 câu đều có vẻ tự nhiên nhưng chỉ 1 câu dùng ĐÚNG sắc thái, tự/tha động từ hoặc kết hợp từ!"
        : undefined,
      prompt: `Chọn câu sử dụng ĐÚNG nhất từ 「${item.word}」 (${item.reading}) theo chuẩn JLPT 問題5:`,
      passageHint: `Gợi ý nghĩa của từ 「${item.word}」: "${item.meaningVi}"`,
      audioText: item.reading,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${item.word}」(${item.reading} — ${item.meaningVi}): ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: correctSentence,
        readingGuide: `${item.word}（${item.reading}）= ${item.meaningVi}`,
        sentenceMeaningVi: correctReason.replace(/^Đúng(?:\s+hoàn\s+toàn)?\s*[:—–-]\s*/i, ""),
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, idx) => {
          const origIdx = indexMap[idx];
          return {
            option: opt,
            isCorrect: idx === newCorrectIdx,
            reason: item.optionReasons[origIdx],
          };
        }),
      },
    };
  };

  let usgCounter = 0;
  for (const item of standardUsageItems) {
    usgCounter += 1;
    bank.push(makeAuthenticUsageQuestion(item, false, usgCounter));
  }
  for (const item of trickyUsageItems) {
    usgCounter += 1;
    bank.push(makeAuthenticUsageQuestion(item, true, usgCounter));
  }

  // =========================================================================
  // 5. PHÂN LOẠI THEO TỪ LOẠI, TRƯỜNG NGHĨA TỰ NHIÊN & TRÁI NGHĨA (40 CÂU = 20 CHUẨN + 20 BẪY)
  // KHÔNG DÙNG NHÓM CHIA MỤC TRONG SÁCH & CHỐNG LẶP TUYỆT ĐỐI!
  // =========================================================================
  const wordClassMap = new Map<WordClassId, VocabItem[]>();
  const bookWordClassMap = new Map<WordClassId, VocabItem[]>();
  for (const v of vocab) {
    const cls = detectWordClass(v);
    const arr = wordClassMap.get(cls) ?? [];
    arr.push(v);
    wordClassMap.set(cls, arr);
  }
  for (const v of allBookVocab) {
    const cls = detectWordClass(v);
    const arr = bookWordClassMap.get(cls) ?? [];
    arr.push(v);
    bookWordClassMap.set(cls, arr);
  }

  const semanticMap = new Map<SemanticFieldId, VocabItem[]>();
  const bookSemanticMap = new Map<SemanticFieldId, VocabItem[]>();
  for (const v of vocab) {
    const f = detectSemanticField(v);
    if (!f) continue;
    const arr = semanticMap.get(f) ?? [];
    arr.push(v);
    semanticMap.set(f, arr);
  }
  for (const v of allBookVocab) {
    const f = detectSemanticField(v);
    if (!f) continue;
    const arr = bookSemanticMap.get(f) ?? [];
    arr.push(v);
    bookSemanticMap.set(f, arr);
  }

  const validBookClasses = Array.from(bookWordClassMap.entries())
    .map(([k, items]): [WordClassId, VocabItem[]] => [k, dedupBySurface(items)])
    .filter(([, items]) => items.length >= 3);
  const validBookFields = Array.from(bookSemanticMap.entries())
    .map(([k, items]): [SemanticFieldId, VocabItem[]] => [k, dedupBySurface(items)])
    .filter(([, items]) => items.length >= 3);

  const lessonSurfaceSet = new Set(vocab.map((v) => cleanSurface(v.kanji)));
  const matchedAntonyms = ANTONYM_PAIRS.filter(
    ([a, b]) => lessonSurfaceSet.has(a) || lessonSurfaceSet.has(b)
  );
  const otherAntonyms = ANTONYM_PAIRS.filter(
    ([a, b]) => !lessonSurfaceSet.has(a) && !lessonSurfaceSet.has(b)
  );
  const orderedAntonyms = [
    ...seededShuffle(matchedAntonyms, rng),
    ...seededShuffle(otherAntonyms, rng),
  ];

  const allClassLabels = Object.values(WORD_CLASS_LABELS);
  const usedClassWords = new Set<string>();
  const usedFieldAnchors = new Set<string>();
  const usedOddOneTargets = new Set<string>();
  const usedAntonymKeys = new Set<string>();

  // Build list of unique semantic-field anchor candidates (current lesson first, then sibling book)
  const semanticAnchorCandidates: Array<{ fieldId: SemanticFieldId; item: VocabItem }> = [];
  const seenAnchorSurf = new Set<string>();
  for (const v of [...seededShuffle(vocab, rng), ...seededShuffle(siblingVocab, rng)]) {
    const s = cleanSurface(v.kanji);
    const f = detectSemanticField(v);
    if (f && s && !seenAnchorSurf.has(s) && (bookSemanticMap.get(f)?.length ?? 0) >= 2) {
      seenAnchorSurf.add(s);
      semanticAnchorCandidates.push({ fieldId: f, item: v });
    }
  }

  let catCounter = 0;

  // 20 Standard: 10 distinct Word-Class questions + 10 distinct Semantic-Field Match questions
  let anchorCursor = 0;
  for (let i = 0; i < 20; i += 1) {
    catCounter += 1;
    const wantField = i % 2 === 1 && anchorCursor < semanticAnchorCandidates.length;

    if (wantField) {
      const { fieldId, item: anchor } = semanticAnchorCandidates[anchorCursor++];
      const anchorSurf = cleanSurface(anchor.kanji);
      usedFieldAnchors.add(anchorSurf);
      const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
      const partnerPool = seededShuffle(
        dedupBySurface([...(semanticMap.get(fieldId) ?? []), ...(bookSemanticMap.get(fieldId) ?? [])]).filter(
          (x) => cleanSurface(x.kanji) !== anchorSurf
        ),
        rng
      );
      const partner = partnerPool[0];
      if (partner) {
        const partnerSurf = cleanSurface(partner.kanji);
        const outsiders = seededShuffle(
          allBookVocab.filter(
            (o) =>
              cleanSurface(o.kanji) !== anchorSurf &&
              cleanSurface(o.kanji) !== partnerSurf &&
              detectSemanticField(o) !== fieldId
          ),
          rng
        )
          .slice(0, 15)
          .map((o) => displayWord(o));

        const { options, correctIndex } = buildShuffledOptions(displayWord(partner), outsiders, rng);
        bank.push({
          id: `${cacheKey}-cat-${catCounter}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "Cùng trường nghĩa",
          isTricky: false,
          prompt: `Chọn từ CÙNG trường nghĩa 「${fieldLabel}」 với 「${displayWord(anchor)}」 (${anchor.meaning}):`,
          audioText: anchor.kana,
          options,
          correctIndex,
          explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều thuộc trường nghĩa 「${fieldLabel}」.`,
          explanationDetail: {
            readingGuide: `${anchor.kanji}（${anchor.kana}）• ${partner.kanji}（${partner.kana}）`,
            coreReason: `Từ gốc 「${anchor.kanji}」(${anchor.meaning}) thuộc trường nghĩa 「${fieldLabel}」, nên đáp án duy nhất cùng nhóm nghĩa là 「${partner.kanji}」(${partner.meaning}).`,
            optionAnalyses: options.map((opt, idx) => {
              const item = lookupVocabOpt(opt);
              const f = item ? detectSemanticField(item) : null;
              const fLabel = f
                ? SEMANTIC_FIELD_LABELS[f]
                : item
                  ? WORD_CLASS_LABELS[detectWordClass(item)]
                  : "nhóm khác";
              return {
                option: opt,
                isCorrect: idx === correctIndex,
                reading: item?.kana,
                reason:
                  idx === correctIndex
                    ? `Nghĩa là "${partner.meaning}" — cùng trường nghĩa 「${fieldLabel}」 với 「${anchor.kanji}」.`
                    : item
                      ? `Nghĩa là "${item.meaning}" — thuộc nhóm 「${fLabel}」, không cùng trường nghĩa 「${fieldLabel}」.`
                      : `Không thuộc trường nghĩa 「${fieldLabel}」.`,
              };
            }),
          },
        });
        continue;
      }
    }

    // Distinct Word-Class question
    const v =
      uniqueBookVocab.find((item) => !usedClassWords.has(cleanSurface(item.kanji))) ??
      uniqueBookVocab[i % uniqueBookVocab.length];
    usedClassWords.add(cleanSurface(v.kanji));
    const cls = detectWordClass(v);
    const correctLabel = WORD_CLASS_LABELS[cls];
    const otherLabels = seededShuffle(
      allClassLabels.filter((l) => l !== correctLabel),
      rng
    );
    const { options, correctIndex } = buildShuffledOptions(correctLabel, otherLabels, rng);

    bank.push({
      id: `${cacheKey}-cat-${catCounter}`,
      type: "same_category",
      typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
      badge: "Nhận diện từ loại",
      isTricky: false,
      prompt: `Từ 「${displayWord(v)}」 (${v.meaning}) thuộc loại từ nào trong tiếng Nhật?`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」(${v.kana} — ${v.meaning}) là ${correctLabel}.`,
      explanationDetail: {
        readingGuide: `${v.kanji}（${v.kana}）= ${v.meaning}`,
        coreReason: `Xét hình thái và cách sử dụng trong câu, 「${v.kanji}」(${v.kana}) mang nghĩa "${v.meaning}" và thuộc loại ${correctLabel}.`,
        optionAnalyses: options.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === correctIndex,
          reason:
            idx === correctIndex
              ? `Đúng — 「${v.kanji}」 thuộc nhóm ${correctLabel}.`
              : `Loại — 「${v.kanji}」 là ${correctLabel}, không phải ${opt}.`,
        })),
      },
    });
  }

  // 20 Tricky: 8 unique Antonyms + 6 unique Semantic Odd-One-Out + 6 unique Word-Class / i-vs-na Odd-One-Out
  let antCursor = 0;
  for (let t = 0; t < 20; t += 1) {
    catCounter += 1;

    // 8 Antonym traps (unique pairs!)
    if (t < 8) {
      let pickedPair: [string, string, string] | null = null;
      while (antCursor < orderedAntonyms.length) {
        const p = orderedAntonyms[antCursor++];
        const key = `${p[0]}|${p[1]}`;
        if (!usedAntonymKeys.has(key)) {
          usedAntonymKeys.add(key);
          pickedPair = p;
          break;
        }
      }
      if (pickedPair) {
        const flip = t % 2 === 1;
        const targetWord = flip ? pickedPair[1] : pickedPair[0];
        const antonymWord = flip ? pickedPair[0] : pickedPair[1];
        const pairDesc = pickedPair[2];
        const distractorWords = seededShuffle(
          allBookVocab
            .map((o) => cleanSurface(o.kanji))
            .filter((w) => w && w !== targetWord && w !== antonymWord),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(antonymWord, distractorWords, rng);
        const targetItem = lookupVocabOpt(targetWord);
        const antonymItem = lookupVocabOpt(antonymWord);

        bank.push({
          id: `${cacheKey}-cat-${catCounter}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "⚡ Bẫy từ trái nghĩa (対義語)",
          isTricky: true,
          trapNote: "Đề hỏi từ TRÁI NGHĨA (không phải gần nghĩa) — đọc kỹ yêu cầu trước khi khoanh!",
          prompt: `Chọn từ có nghĩa TRÁI NGƯỢC (対義語) với 「${targetWord}」:`,
          audioText: targetWord,
          options,
          correctIndex,
          explanation: `Cặp từ trái nghĩa chuẩn tiếng Nhật: 「${pickedPair[0]}」 ↔ 「${pickedPair[1]}」 (${pairDesc}).`,
          explanationDetail: {
            readingGuide: `${targetWord}${targetItem ? `（${targetItem.kana}）` : ""} ↔ ${antonymWord}${antonymItem ? `（${antonymItem.kana}）` : ""}`,
            coreReason: `Cặp trái nghĩa chuẩn: 「${pickedPair[0]}」 ↔ 「${pickedPair[1]}」 (${pairDesc}), nên từ trái nghĩa với 「${targetWord}」 là 「${antonymWord}」.`,
            optionAnalyses: options.map((opt, idx) => {
              if (idx === correctIndex) {
                return {
                  option: opt,
                  isCorrect: true,
                  reading: antonymItem?.kana,
                  reason: `Trái nghĩa trực tiếp với 「${targetWord}」 (${pairDesc}).`,
                };
              }
              const other = lookupVocabOpt(opt);
              return {
                option: opt,
                isCorrect: false,
                reading: other?.kana,
                reason: other
                  ? `Nghĩa là "${other.meaning}" — không phải từ đối lập với 「${targetWord}」.`
                  : `Không phải từ trái nghĩa với 「${targetWord}」.`,
              };
            }),
          },
        });
        continue;
      }
    }

    // 6 Semantic Odd-One-Out traps (distinct fields & distinct oddOne words)
    if (t >= 8 && t < 14 && validBookFields.length >= 2) {
      const [fieldId, fieldMembers] = validBookFields[(t - 8) % validBookFields.length];
      const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
      const threeSame = seededShuffle(fieldMembers, rng).slice(0, 3);
      const sameSurfs = new Set(threeSame.map((x) => cleanSurface(x.kanji)));
      const targetCls = detectWordClass(threeSame[0]);

      const oddCandidates = seededShuffle(
        allBookVocab.filter((o) => {
          const s = cleanSurface(o.kanji);
          const ofield = detectSemanticField(o);
          return (
            ofield !== null &&
            ofield !== fieldId &&
            !sameSurfs.has(s) &&
            !usedOddOneTargets.has(s) &&
            detectWordClass(o) === targetCls
          );
        }),
        rng
      );
      const oddOne =
        oddCandidates[0] ??
        seededShuffle(
          allBookVocab.filter(
            (o) =>
              detectSemanticField(o) !== fieldId &&
              !sameSurfs.has(cleanSurface(o.kanji)) &&
              !usedOddOneTargets.has(cleanSurface(o.kanji))
          ),
          rng
        )[0];

      if (oddOne && threeSame.length === 3) {
        const oddSurf = cleanSurface(oddOne.kanji);
        usedOddOneTargets.add(oddSurf);
        const oddField = detectSemanticField(oddOne);
        const oddDesc = oddField
          ? SEMANTIC_FIELD_LABELS[oddField]
          : WORD_CLASS_LABELS[detectWordClass(oddOne)];
        const { options, correctIndex } = buildShuffledOptions(
          oddSurf,
          threeSame.map((x) => cleanSurface(x.kanji)),
          rng
        );

        bank.push({
          id: `${cacheKey}-cat-${catCounter}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "⚡ Bẫy từ khác trường nghĩa",
          isTricky: true,
          trapNote: "4 từ đều cùng loại từ & không hiện nghĩa — bắt buộc hiểu đúng nghĩa từng từ!",
          prompt: "Trong 4 từ sau, từ nào KHÁC TRƯỜNG NGHĨA với 3 từ còn lại?",
          options,
          correctIndex,
          explanation: `「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) thuộc nhóm 「${oddDesc}」, còn 3 từ kia đều thuộc trường nghĩa 「${fieldLabel}」.`,
          explanationDetail: {
            readingGuide: `Đáp án khác nhóm: ${oddOne.kanji}（${oddOne.kana}）= ${oddOne.meaning}`,
            coreReason: `Có 3 từ cùng thuộc trường nghĩa 「${fieldLabel}」, chỉ duy nhất 「${oddOne.kanji}」(${oddOne.meaning}) thuộc nhóm 「${oddDesc}」.`,
            optionAnalyses: options.map((opt, idx) => {
              const item = lookupVocabOpt(opt);
              if (idx === correctIndex) {
                return {
                  option: opt,
                  isCorrect: true,
                  reading: oddOne.kana,
                  reason: `Nghĩa là "${oddOne.meaning}" — thuộc 「${oddDesc}」 (khác với 3 từ còn lại).`,
                };
              }
              return {
                option: opt,
                isCorrect: false,
                reading: item?.kana,
                reason: item
                  ? `Nghĩa là "${item.meaning}" — thuộc chung trường nghĩa 「${fieldLabel}」.`
                  : `Thuộc chung trường nghĩa 「${fieldLabel}」.`,
              };
            }),
          },
        });
        continue;
      }
    }

    // 6 Word-Class Odd-One-Out traps (3 i-adj vs 1 na-adj traps + 3 general word-class traps, distinct targets!)
    const iAdjs = dedupBySurface(bookWordClassMap.get("i_adj") ?? []);
    const naAdjs = dedupBySurface(bookWordClassMap.get("na_adj") ?? []).filter(
      (w) => !usedOddOneTargets.has(cleanSurface(w.kanji))
    );

    if (t % 2 === 0 && iAdjs.length >= 3 && naAdjs.length >= 1) {
      const threeI = seededShuffle(iAdjs, rng).slice(0, 3);
      const trickyNaFirst = naAdjs.filter((w) => {
        const k = cleanReadingBase(w.kana);
        return k.endsWith("い") || KNOWN_NA_ADJECTIVES.has(cleanSurface(w.kanji));
      });
      const oddNa = seededShuffle(trickyNaFirst.length > 0 ? trickyNaFirst : naAdjs, rng)[0];
      const oddSurf = cleanSurface(oddNa.kanji);
      usedOddOneTargets.add(oddSurf);

      const { options, correctIndex } = buildShuffledOptions(
        oddSurf,
        threeI.map((x) => cleanSurface(x.kanji)),
        rng
      );

      bank.push({
        id: `${cacheKey}-cat-${catCounter}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: "⚡ Bẫy Tính từ đuôi -i vs -na",
        isTricky: true,
        trapNote: "Bẫy kinh điển JLPT: phân biệt Tính từ đuôi -i và Tính từ đuôi -na (như きれい・嫌い・有名)!",
        prompt: "Trong 4 tính từ sau, từ nào KHÁC LOẠI TÍNH TỪ (đuôi -i / đuôi -na) với 3 từ còn lại?",
        options,
        correctIndex,
        explanation: `「${oddNa.kanji}」(${oddNa.kana} = ${oddNa.meaning}) là Tính từ đuôi -na (な形容詞), còn 3 từ kia đều là Tính từ đuôi -i (い形容詞)!`,
        explanationDetail: {
          readingGuide: `Đáp án: ${oddNa.kanji}（${oddNa.kana}）— Tính từ đuôi -na`,
          coreReason: `Trong 4 tính từ, 「${oddNa.kanji}」(${oddNa.kana} = ${oddNa.meaning}) là Tính từ đuôi -na (bổ nghĩa danh từ phải thêm な), còn 3 từ kia đều là Tính từ đuôi -i.`,
          optionAnalyses: options.map((opt, idx) => {
            const item = lookupVocabOpt(opt);
            if (idx === correctIndex) {
              return {
                option: opt,
                isCorrect: true,
                reading: oddNa.kana,
                reason: `Nghĩa "${oddNa.meaning}" — là Tính từ đuôi -na (khác loại với 3 từ kia).`,
              };
            }
            return {
              option: opt,
              isCorrect: false,
              reading: item?.kana,
              reason: item
                ? `Nghĩa "${item.meaning}" — là Tính từ đuôi -i (い形容詞).`
                : `Là Tính từ đuôi -i (い形容詞).`,
            };
          }),
        },
      });
    } else {
      const [clsId, clsMembers] = validBookClasses[t % Math.max(1, validBookClasses.length)] ?? [
        "noun",
        vocab,
      ];
      const threeSame = seededShuffle(clsMembers, rng).slice(0, 3);
      const sameSurfs = new Set(threeSame.map((x) => cleanSurface(x.kanji)));
      const oddCandidates = seededShuffle(
        allBookVocab.filter(
          (o) =>
            detectWordClass(o) !== clsId &&
            !sameSurfs.has(cleanSurface(o.kanji)) &&
            !usedOddOneTargets.has(cleanSurface(o.kanji))
        ),
        rng
      );
      const oddOne = oddCandidates[0] ?? vocab[0];
      const oddSurf = cleanSurface(oddOne.kanji);
      usedOddOneTargets.add(oddSurf);
      const oddClsLabel = WORD_CLASS_LABELS[detectWordClass(oddOne)];

      const { options, correctIndex } = buildShuffledOptions(
        oddSurf,
        threeSame.map((x) => cleanSurface(x.kanji)),
        rng
      );

      bank.push({
        id: `${cacheKey}-cat-${catCounter}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: "⚡ Bẫy tìm từ khác từ loại",
        isTricky: true,
        trapNote: "Nhìn kỹ đuôi từ và bản chất ngữ pháp (Danh từ / Động từ / Tính từ -i / Tính từ -na)!",
        prompt: "Trong 4 từ sau, từ nào KHÁC TỪ LOẠI với 3 từ còn lại?",
        options,
        correctIndex,
        explanation: `「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) là ${oddClsLabel}, còn 3 từ kia đều là ${WORD_CLASS_LABELS[clsId]}.`,
        explanationDetail: {
          readingGuide: `Từ khác loại: ${oddOne.kanji}（${oddOne.kana}）— ${oddClsLabel}`,
          coreReason: `Có 3 từ cùng là ${WORD_CLASS_LABELS[clsId]}, chỉ riêng 「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) là ${oddClsLabel}.`,
          optionAnalyses: options.map((opt, idx) => {
            const item = lookupVocabOpt(opt);
            if (idx === correctIndex) {
              return {
                option: opt,
                isCorrect: true,
                reading: oddOne.kana,
                reason: `Nghĩa "${oddOne.meaning}" — là ${oddClsLabel} (khác từ loại với 3 từ còn lại).`,
              };
            }
            return {
              option: opt,
              isCorrect: false,
              reading: item?.kana,
              reason: item
                ? `Nghĩa "${item.meaning}" — cùng thuộc nhóm ${WORD_CLASS_LABELS[clsId]}.`
                : `Cùng thuộc nhóm ${WORD_CLASS_LABELS[clsId]}.`,
            };
          }),
        },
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
