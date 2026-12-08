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
import type { N3VocabContextItem, N3VocabSynonymItem } from "@/data/jlpt/n3FullExamVocab";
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
    label: "問題4 • Nghĩa & Chọn từ",
    shortLabel: "Nghĩa & Chọn từ",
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

/** Trích xuất các dạng chuẩn xác của 1 từ trong bài (VD: "治ります［治る］" → ["治ります", "治る"]; "準備・します" → ["準備します", "準備する", "準備"]) */
function extractVocabVariants(v: VocabItem): string[] {
  const out = new Set<string>();
  const surf = cleanSurface(v.kanji);
  if (surf) out.add(surf);

  const bracketMatch = v.kanji.match(/[［\[]([^］\]]+)[］\]]/);
  if (bracketMatch?.[1]) {
    out.add(bracketMatch[1].trim());
  }
  if (v.kanji.includes("・します") || v.kanji.includes("・する")) {
    const nounStem = v.kanji.split("・")[0]?.trim();
    if (nounStem && nounStem.length >= 2) {
      out.add(nounStem);
      out.add(`${nounStem}する`);
      out.add(`${nounStem}します`);
    }
  }
  return Array.from(out).filter((s) => s.length >= 2);
}

/** Ánh xạ chính xác từ gốc cho 25 câu N5N4_VOCAB_MONDAI3_CONTEXT — CHỈ hiện khi bài hiện tại thực sự dạy từ đó */
const M3_EXACT_MATCH_WORDS: Record<string, string[]> = {
  "n4v3-1": ["治る", "治ります"],
  "n4v3-2": ["電気をつける", "つけます", "つける"],
  "n4v3-3": ["持って行く", "持って行きます", "持つ", "持ちます"],
  "n4v3-4": ["返す", "返します"],
  "n4v3-5": ["危険"],
  "n4v3-6": ["準備", "準備する", "準備します"],
  "n4v3-7": ["約束", "約束する", "約束します"],
  "n4v3-8": ["便利"],
  "n4v3-9": ["きつい"],
  "n4v3-10": ["辞書"],
  "n4v3-11": ["やけど"],
  "n4v3-12": ["案内", "案内する", "案内します"],
  "n4v3-13": ["習慣"],
  "n4v3-14": ["散歩", "散歩する", "散歩します"],
  "n4v3-15": ["簡単"],
  "n4v3-16": ["安心", "安心する", "安心します"],
  "n4v3-17": ["注意", "注意する", "注意します"],
  "n4v3-18": ["運ぶ", "運びます"],
  "n4v3-19": ["貼る", "貼ります"],
  "n4v3-20": ["拾う", "拾います"],
  "n4v3-21": ["連絡", "連絡する", "連絡します"],
  "n4v3-22": ["乾く", "乾きます"],
  "n4v3-23": ["丁寧"],
  "n4v3-24": ["目覚まし時計"],
  "n4v3-25": ["思い出"],
};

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
  "わあ", "あ（っ）", "そうですね", "おねがいします", "お願いします", "お大事に",
  "おかげさまで", "それはいけませんね",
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
  "早く", "できるだけ", "自分で",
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
    /(料理|魚|肉|茶|酒|米|卵|野菜|果物|弁当|牛乳|菓|牛肉|豚肉|鶏肉|紅茶|砂糖|塩|コーヒー|パン|ラーメン|刺身|親子丼|餃子|水|湯|ビール|ジュース|飯|味噌|醤油|豆腐|寿司|うどん|そば|ケーキ|りんご|みかん|カレー|キャベツ|トマト|ニンジン)/.test(
      surf
    ) ||
    /(món ăn|thức ăn|đồ ăn|đồ uống|trà|rượu|thịt|cá |rau|trái cây|cơm|bánh|sữa|trứng|muối|đường cát|bắp cải|cà chua|cà rốt)/.test(
      m
    )
  ) {
    return "food_drink";
  }
  if (
    /(高校|大学|学校|駅|店|銀行|郵便局|図書館|公園|病院|空港|市役所|役所|美術館|博物館|温泉|城|神社|寺|交番|寮|美容院|ホテル|スーパー|コンビニ|デパート|レストラン|部屋|玄関|教室|事務所|食堂|売場|喫煙所|駐輪場|会場|喫茶店|本屋|花屋|パン屋|待合室|薬局)/.test(
      surf
    ) ||
    /(trường|nhà ga|ngân hàng|bưu điện|thư viện|công viên|bệnh viện|sân bay|bảo tàng|chùa|đền|ký túc xá|văn phòng|cửa hàng|khách sạn|siêu thị|nhà hàng|căn phòng|phòng đợi|hiệu thuốc)/.test(
      m
    )
  ) {
    return "place";
  }
  if (
    /(学生|先生|教師|会社員|社員|家族|父|母|兄|姉|弟|妹|両親|夫|妻|息子|娘|友達|先輩|後輩|医者|警官|駅員|店員|客|祖父|祖母|奥さん|主人|男|女|子供|赤ちゃん|泥棒|薬剤師|歯医者)/.test(
      surf
    ) ||
    /(học sinh|sinh viên|giáo viên|nhân viên|gia đình|bố|mẹ|anh trai|chị gái|em trai|em gái|vợ|chồng|con trai|con gái|bạn bè|bác sĩ|cảnh sát|đàn anh|đàn em|khách hàng|dược sĩ|nha sĩ)/.test(
      m
    )
  ) {
    return "people";
  }
  if (
    /(頭|体|目|口|耳|手|足|顔|髪|鼻|背|歯|肩|首|腕|指|胃|腹|腰|熱|風邪|薬|健康|栄養|睡眠|湿布|処方箋|体温|脂肪|痛|病気|けが|やけど|のど|食欲|調子|かゆい)/.test(
      surf
    ) ||
    /(đau |sốt|cảm cúm|thuốc|sức khỏe|dinh dưỡng|dạ dày|cơ thể|khuôn mặt|mái tóc|cái răng|bàn tay|bàn chân|đôi vai|cánh tay|ngón tay|bệnh|chấn thương|vết bỏng|cổ họng|ngứa)/.test(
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
    /(服|靴|財布|傘|眼鏡|帽子|浴衣|洋服|腕時計|指輪|携帯|辞書|かばん|鍵|鉛筆|紙|袋|洗剤|鍋|皿|茶碗|花瓶|机|棚|鏡|毛糸|切手|地図|名刺|学生証|履歴書|パスポート|スーツケース|上着|保険証|説明書|コンタクト)/.test(
      surf
    ) ||
    /(quần áo|giày|chiếc ví|cái ô|kính mắt|mũ|đồng hồ|nhẫn|điện thoại|từ điển|chìa khóa|bút chì|túi|chất tẩy|cái nồi|cái đĩa|bát|bình hoa|cái bàn|cái kệ|áo khoác|thẻ bảo hiểm|tờ hướng dẫn|kính áp tròng)/.test(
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
  ["良い", "悪い", "tốt ↔ xấu"],
];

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
 * Xây dựng ngân hàng câu hỏi Trắc nghiệm Từ vựng KHOANH VÙNG NGHIÊM NGẶT THEO ĐÚNG BÀI HỌC HIỆN TẠI:
 * - 100% từ vựng trọng tâm của mọi câu hỏi đều thuộc `lesson.vocab` (KHÔNG lấy từ bài khác, KHÔNG trộn N3!)
 * - Chỉ bổ sung câu viết tay chuẩn JLPT khi từ mục tiêu THỰC SỰ CÓ MẶT trong bài học hiện tại.
 * - Tỷ lệ cân bằng ~50% Chuẩn + ~50% Bẫy lắt léo, chống trùng lặp, không ghép câu giả.
 */
export function getVocabQuestionBank(lesson: LessonData): VocabQuizQuestion[] {
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-v302`;
  const cached = BANK_CACHE.get(cacheKey);
  if (cached) return cached;

  const vocab = lesson.vocab;
  if (!vocab.length) return [];

  const book = getBookBySlug(lesson.bookSlug);
  // ONLY earlier lessons of the SAME book are ever allowed as last-resort distractor fallback (NEVER as question targets, NEVER future lessons, NEVER N3!)
  const earlierLessonsVocab: VocabItem[] = book
    ? book.lessons
        .filter((l) => l.lessonNumber < lesson.lessonNumber)
        .flatMap((l) => l.vocab)
    : [];
  const distractorFallbackPool: VocabItem[] = [...vocab, ...earlierLessonsVocab];

  const dedupBySurface = (list: VocabItem[]): VocabItem[] => {
    const map = new Map<string, VocabItem>();
    for (const item of list) {
      const s = cleanSurface(item.kanji);
      if (s && !map.has(s)) map.set(s, item);
    }
    return Array.from(map.values());
  };

  const uniqueLessonVocab = dedupBySurface(vocab);

  // Set of every word surface/variant belonging to THIS EXACT LESSON
  const lessonVariantSet = new Set<string>();
  for (const v of uniqueLessonVocab) {
    for (const variant of extractVocabVariants(v)) {
      lessonVariantSet.add(variant);
    }
  }

  const vocabBySurface = new Map<string, VocabItem>();
  const vocabByDisplay = new Map<string, VocabItem>();
  const vocabByKana = new Map<string, VocabItem>();
  const vocabByMeaning = new Map<string, VocabItem>();
  for (const item of distractorFallbackPool) {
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

  const soCapBook = lesson.bookSlug === "so-trung-cap" ? getBookBySlug("so-cap") : undefined;
  const taughtKanjiUpToHere = new Set<string>([
    ...(soCapBook ? soCapBook.lessons.flatMap((l) => l.kanji.map((k) => k.char)) : []),
    ...(book
      ? book.lessons
          .filter((l) => l.lessonNumber <= lesson.lessonNumber)
          .flatMap((l) => l.kanji.map((k) => k.char))
      : lesson.kanji.map((k) => k.char)),
  ]);
  const lessonKanjiPool = Array.from(new Set(lesson.kanji.map((k) => k.char)));

  const seed =
    lesson.lessonNumber * 12547 +
    (lesson.bookSlug === "so-cap" ? 131 : lesson.bookSlug === "so-trung-cap" ? 277 : 409);
  const rng = createSeededRng(seed);

  const bank: VocabQuizQuestion[] = [];

  // Distractors STRICTLY prioritize words from THIS EXACT LESSON first
  const getSameKindDistractors = (target: VocabItem, useSurface = true): string[] => {
    const tCls = detectWordClass(target);
    const tKind = detectWordKind(target);
    const tField = detectSemanticField(target);
    const tSurf = cleanSurface(target.kanji);

    const sameFieldLesson = tField
      ? uniqueLessonVocab.filter(
          (v) => cleanSurface(v.kanji) !== tSurf && detectSemanticField(v) === tField
        )
      : [];
    const sameExactClassLesson = uniqueLessonVocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && detectWordClass(v) === tCls
    );
    const sameKindLesson = uniqueLessonVocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && detectWordKind(v) === tKind
    );
    const otherLessonWords = uniqueLessonVocab.filter((v) => cleanSurface(v.kanji) !== tSurf);

    const ordered = [
      ...seededShuffle(sameFieldLesson, rng),
      ...seededShuffle(sameExactClassLesson, rng),
      ...seededShuffle(sameKindLesson, rng),
      ...seededShuffle(otherLessonWords, rng),
    ];
    return ordered.map((v) => (useSurface ? cleanSurface(v.kanji) : displayWord(v)));
  };

  const getSameKindMeanings = (target: VocabItem): string[] => {
    const tCls = detectWordClass(target);
    const tField = detectSemanticField(target);
    const tSurf = cleanSurface(target.kanji);

    const sameFieldLesson = tField
      ? uniqueLessonVocab.filter(
          (v) =>
            cleanSurface(v.kanji) !== tSurf &&
            v.meaning !== target.meaning &&
            detectSemanticField(v) === tField
        )
      : [];
    const sameClassLesson = uniqueLessonVocab.filter(
      (v) =>
        cleanSurface(v.kanji) !== tSurf &&
        v.meaning !== target.meaning &&
        detectWordClass(v) === tCls
    );
    const otherLesson = uniqueLessonVocab.filter(
      (v) => cleanSurface(v.kanji) !== tSurf && v.meaning !== target.meaning
    );

    return [
      ...seededShuffle(sameFieldLesson, rng),
      ...seededShuffle(sameClassLesson, rng),
      ...seededShuffle(otherLesson, rng),
    ].map((v) => v.meaning);
  };

  const lessonKanaPool = Array.from(
    new Set(uniqueLessonVocab.map((v) => cleanReadingBase(v.kana)).filter((k) => k.length >= 2))
  );
  const fallbackKanaPool = Array.from(
    new Set(distractorFallbackPool.map((v) => cleanReadingBase(v.kana)).filter((k) => k.length >= 2))
  );

  // =========================================================================
  // 1. 問題3: ĐIỀN TỪ NGỮ CẢNH — 100% CÂU THẬT CỦA BÀI NÀY + CÂU VIẾT TAY KHỚP ĐÚNG TỪ BÀI NÀY
  // =========================================================================
  interface RealClozeEntry {
    passageJp: string;
    fullJp: string;
    sentenceVi: string;
    hint: string;
    answer: VocabItem;
    audio: string;
  }

  const seenContextSentences = new Set<string>();
  const lessonClozeEntries: RealClozeEntry[] = [];

  for (const v of uniqueLessonVocab) {
    const surf = cleanSurface(v.kanji);
    if (!surf || surf.length < 2) continue;

    if (v.exampleJp && v.exampleVi && v.exampleJp.includes(surf) && !seenContextSentences.has(v.exampleJp)) {
      seenContextSentences.add(v.exampleJp);
      lessonClozeEntries.push({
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
    for (const g of lesson.grammar) {
      if (found) break;
      for (const ex of g.examples) {
        if (ex.jp && ex.vi && ex.jp.includes(surf) && !seenContextSentences.has(ex.jp)) {
          seenContextSentences.add(ex.jp);
          lessonClozeEntries.push({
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

    for (const dlg of lesson.dialogues ?? []) {
      if (found) break;
      for (const line of dlg.lines) {
        if (line.jp && line.vi && line.jp.includes(surf) && !seenContextSentences.has(line.jp)) {
          seenContextSentences.add(line.jp);
          lessonClozeEntries.push({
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

  let ctxCounter = 0;

  // Include lesson.practice vocab items (100% authored for this exact lesson)
  for (const p of lesson.practice.filter((item) => item.type === "vocab")) {
    ctxCounter += 1;
    const correctOpt = p.options[p.correctIndex];
    bank.push({
      id: `${cacheKey}-ctx-${ctxCounter}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: "問題3 • Bài tập trọng tâm bài",
      isTricky: false,
      prompt: p.prompt,
      passageJp: p.promptKana,
      options: p.options,
      correctIndex: p.correctIndex,
      explanation: p.explanation,
      explanationDetail: {
        fullSentenceJp: p.prompt.includes("（")
          ? p.prompt.replace(/（[^）]*）/g, correctOpt)
          : undefined,
        readingGuide: p.promptKana || undefined,
        coreReason: p.explanation,
        optionAnalyses: p.options.map((opt, idx) => {
          const other = lookupVocabOpt(opt);
          return {
            option: opt,
            isCorrect: idx === p.correctIndex,
            reading: other?.kana,
            reason:
              idx === p.correctIndex
                ? `Đúng — ${p.explanation}`
                : other
                  ? `Nghĩa là "${other.meaning}" — không phù hợp ngữ cảnh câu này.`
                  : `Không phù hợp ngữ cảnh bài học.`,
          };
        }),
      },
    });
  }

  // Real lesson cloze items (50% Standard / 50% Tricky same-class distractors)
  const shuffledLessonCloze = seededShuffle(lessonClozeEntries, rng);
  shuffledLessonCloze.forEach((entry, idx) => {
    ctxCounter += 1;
    const isTricky = idx % 2 === 1;
    const v = entry.answer;
    const surf = cleanSurface(v.kanji);
    const kind = detectWordKind(v);
    const cls = detectWordClass(v);

    const distractorList = isTricky
      ? getSameKindDistractors(v, true)
      : seededShuffle(
          uniqueLessonVocab.filter((o) => cleanSurface(o.kanji) !== surf),
          rng
        ).map((o) => cleanSurface(o.kanji));

    const { options, correctIndex } = buildShuffledOptions(surf, distractorList, rng);
    bank.push({
      id: `${cacheKey}-ctx-${ctxCounter}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: isTricky ? "問題3 • Bẫy cùng từ loại" : "問題3 • Điền ngữ cảnh bài học",
      isTricky,
      trapNote: isTricky
        ? "Cả 4 đáp án đều lấy ngay trong bài này và cùng từ loại/trường nghĩa gần nhau!"
        : undefined,
      prompt: isTricky
        ? "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）(cẩn thận 4 từ cùng loại trong bài):"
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
        optionAnalyses: options.map((opt, optIdx) => {
          if (optIdx === correctIndex) {
            return {
              option: opt,
              isCorrect: true,
              reading: v.kana,
              reason: `Nghĩa là "${v.meaning}" (${WORD_CLASS_LABELS[cls]}) — ghép vào câu khớp hoàn toàn.`,
            };
          }
          const other = lookupVocabOpt(opt);
          return {
            option: opt,
            isCorrect: false,
            reading: other?.kana,
            reason: other
              ? `Nghĩa là "${other.meaning}" (${WORD_CLASS_LABELS[detectWordClass(other)]}) — lệch nghĩa với ngữ cảnh "${v.meaning}".`
              : `Không phù hợp ngữ cảnh "${v.meaning}".`,
          };
        }),
      },
    });
  });

  // Hand-written N5/N4 問題3 items ONLY when the exact base target word exists in THIS lesson!
  const matchedN5N4M3: N3VocabContextItem[] = N5N4_VOCAB_MONDAI3_CONTEXT.filter((item) => {
    const ans = item.options[item.correctIndex];
    const full = `${item.before}${ans}${item.after}`;
    if (seenContextSentences.has(full)) return false;
    const matchWords = M3_EXACT_MATCH_WORDS[item.id] ?? [ans];
    return matchWords.some((w) => lessonVariantSet.has(w));
  });

  for (const item of matchedN5N4M3) {
    ctxCounter += 1;
    const correctOpt = item.options[item.correctIndex];
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const passageJp = `${item.before}（　　　）${item.after}`;
    const fullSentenceJp = `${item.before}${correctOpt}${item.after}`;
    seenContextSentences.add(fullSentenceJp);

    bank.push({
      id: `${cacheKey}-ctx-${ctxCounter}`,
      type: "jlpt_context",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_context.label,
      badge: "問題3 • Bẫy ngữ cảnh chuẩn JLPT",
      isTricky: true,
      trapNote: "Bẫy chuẩn đề thi JLPT cho từ vựng trọng tâm của bài học này!",
      prompt: "Chọn từ thích hợp nhất điền vào chỗ trống（　　　）:",
      passageJp,
      passageHint: `Dịch câu: "${item.translationVi}"`,
      audioText: fullSentenceJp,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${fullSentenceJp}」 (${item.translationVi}) — ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp,
        readingGuide: `Đáp án đúng: ${correctOpt}`,
        sentenceMeaningVi: item.translationVi,
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, optIdx) => {
          const other = lookupVocabOpt(opt);
          return {
            option: opt,
            isCorrect: optIdx === newCorrectIdx,
            reading: other?.kana,
            reason:
              optIdx === newCorrectIdx
                ? `Đúng ngữ cảnh & kết hợp từ: ${item.explanation}`
                : other
                  ? `Nghĩa là "${other.meaning}" — không khớp ngữ cảnh "${item.translationVi}".`
                  : `Lệch nghĩa hoặc sai kết hợp trong ngữ cảnh "${item.translationVi}".`,
          };
        }),
      },
    });
  }

  // =========================================================================
  // 2. 問題1/2: ĐỌC & MẶT CHỮ — 100% TỪ VỰNG TRONG BÀI HỌC NÀY (ZERO BÀI KHÁC!)
  // =========================================================================
  const lessonKanjiVocab = seededShuffle(
    uniqueLessonVocab.filter((v) => hasKanji(cleanSurface(v.kanji)) && cleanReadingBase(v.kana).length >= 2),
    rng
  );
  const lessonAllForMeaning = seededShuffle(uniqueLessonVocab, rng);

  let rdCounter = 0;

  // 2A. Standard — 問題1 Cách đọc Hiragana cho từng từ Kanji của bài (tối đa 18 câu độc nhất)
  for (const v of lessonKanjiVocab.slice(0, 18)) {
    rdCounter += 1;
    const surf = cleanSurface(v.kanji);
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
    const distractors = [
      ...seededShuffle(lessonKanaPool.filter((k) => k !== cleanKana), rng),
      ...seededShuffle(fallbackKanaPool.filter((k) => k !== cleanKana), rng),
    ];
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
      passageHint: `Nghĩa tiếng Việt: "${v.meaning}".`,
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
            return { option: opt, isCorrect: true, reason: `Cách đọc chuẩn của 「${surf}」 (${v.meaning}).` };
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
  }

  // 2B. Standard — Từ bài học → Nghĩa tiếng Việt (tối đa 18 câu độc nhất)
  for (const v of lessonAllForMeaning.slice(0, 18)) {
    rdCounter += 1;
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
    const distractors = seededShuffle(
      uniqueLessonVocab.filter((o) => cleanSurface(o.kanji) !== cleanSurface(v.kanji) && o.meaning !== v.meaning),
      rng
    ).map((o) => o.meaning);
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
        coreReason: `「${v.kanji}」(${v.kana}) là ${WORD_CLASS_LABELS[detectWordClass(v)]}, mang nghĩa "${v.meaning}".`,
        optionAnalyses: options.map((opt, idx) => {
          if (idx === correctIndex) {
            return { option: opt, isCorrect: true, reading: v.kana, reason: `Nghĩa chính xác của 「${v.kanji}」.` };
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

  // 2C. Tricky — 問題1 Bẫy trường âm / xúc âm / biến âm trên từ Kanji của bài (tối đa 18 câu)
  for (const v of seededShuffle(lessonKanjiVocab, rng).slice(0, 18)) {
    rdCounter += 1;
    const surf = cleanSurface(v.kanji);
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
    const phoneticTraps = generatePhoneticTraps(cleanKana, rng);
    const fallbackKana = seededShuffle(lessonKanaPool.filter((k) => k !== cleanKana), rng);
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
      prompt: `Chọn cách đọc CHÍNH XÁC của 「${surf}」 (cẩn thận trường âm, xúc âm và biến âm):`,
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
        coreReason: `Từ 「${surf}」 (${v.meaning}) chỉ có cách đọc chuẩn là 「${cleanKana}」.`,
        optionAnalyses: options.map((opt, idx) =>
          idx === correctIndex
            ? { option: opt, isCorrect: true, reason: `Đúng chuẩn trường âm, xúc âm và biến âm của 「${surf}」.` }
            : { option: opt, isCorrect: false, reason: diagnosePhoneticTrapError(cleanKana, opt) }
        ),
      },
    });
  }

  // 2D. Tricky — 問題2 Bẫy tráo mặt chữ Kanji: CHỈ hỏi viết chữ Hán trên những từ mà TẤT CẢ chữ Hán đã được học tính đến bài này
  const taughtKanjiVocab = lessonKanjiVocab.filter((v) => {
    const chars = Array.from(cleanSurface(v.kanji)).filter((ch) => hasKanji(ch));
    return chars.length > 0 && chars.every((ch) => taughtKanjiUpToHere.has(ch));
  });
  for (const v of seededShuffle(taughtKanjiVocab, rng).slice(0, 18)) {
    rdCounter += 1;
    const surf = cleanSurface(v.kanji);
    const cleanKana = cleanReadingBase(v.kana) || v.kana;
    const compoundTraps = generateCompoundKanjiTraps(surf, rng, lessonKanjiPool);
    const fallbackSurfs = seededShuffle(
      taughtKanjiVocab.filter((o) => cleanSurface(o.kanji) !== surf).map((o) => cleanSurface(o.kanji)),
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
  }

  // =========================================================================
  // 3. 問題4: NGHĨA CÂU THẬT & CHỌN TỪ THEO NGHĨA CẬN TRƯỜNG NGHĨA — 100% BÀI NÀY
  // =========================================================================
  let synCounter = 0;

  // 3A. Standard: Real sentences strictly from THIS lesson (grammar examples + vocab examples + dialogues)
  const seenSentJp = new Set<string>();
  const lessonRealSentences: Array<{ jp: string; kana?: string; vi: string; focus: string }> = [];
  for (const g of lesson.grammar) {
    for (const ex of g.examples) {
      if (ex.jp && ex.vi && !seenSentJp.has(ex.jp)) {
        seenSentJp.add(ex.jp);
        lessonRealSentences.push({ jp: ex.jp, kana: ex.kana, vi: ex.vi, focus: g.pattern });
      }
    }
  }
  for (const v of uniqueLessonVocab) {
    if (v.exampleJp && v.exampleVi && !seenSentJp.has(v.exampleJp)) {
      seenSentJp.add(v.exampleJp);
      lessonRealSentences.push({
        jp: v.exampleJp,
        kana: v.exampleKana,
        vi: v.exampleVi,
        focus: `${v.kanji}（${v.kana}）= ${v.meaning}`,
      });
    }
  }
  for (const dlg of lesson.dialogues ?? []) {
    for (const line of dlg.lines) {
      if (line.jp && line.vi && !seenSentJp.has(line.jp)) {
        seenSentJp.add(line.jp);
        lessonRealSentences.push({ jp: line.jp, kana: line.kana, vi: line.vi, focus: dlg.title });
      }
    }
  }

  const sentenceByVi = new Map<string, string>();
  for (const s of lessonRealSentences) {
    if (!sentenceByVi.has(s.vi)) sentenceByVi.set(s.vi, s.jp);
  }
  const allLessonSentVi = Array.from(new Set(lessonRealSentences.map((s) => s.vi)));

  if (allLessonSentVi.length >= 4) {
    for (const sent of seededShuffle(lessonRealSentences, rng).slice(0, 12)) {
      synCounter += 1;
      const distractors = seededShuffle(allLessonSentVi.filter((m) => m !== sent.vi), rng);
      const { options, correctIndex } = buildShuffledOptions(sent.vi, distractors, rng);
      bank.push({
        id: `${cacheKey}-syn-${synCounter}`,
        type: "jlpt_synonym",
        typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
        badge: "Nghĩa câu trong bài",
        isTricky: false,
        prompt: "Câu tiếng Nhật trong bài học dưới đây có nghĩa sát nhất là gì?",
        passageJp: sent.jp,
        passageHint: `Trọng tâm bài học: ${sent.focus}`,
        audioText: sent.jp,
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
              return { option: opt, isCorrect: true, reason: `Dịch đúng toàn bộ nội dung câu.` };
            }
            const otherJp = sentenceByVi.get(opt);
            return {
              option: opt,
              isCorrect: false,
              reason: otherJp ? `Là nghĩa của câu khác trong bài: 「${otherJp}」.` : `Lệch nghĩa so với câu đã cho.`,
            };
          }),
        },
      });
    }
  }

  // 3B. Matched hand-written N5/N4 問題4 synonyms ONLY if target word is in THIS lesson!
  const matchedN5N4M4: N3VocabSynonymItem[] = N5N4_VOCAB_MONDAI4_SYNONYM.filter((item) =>
    lessonVariantSet.has(item.target)
  );
  for (const item of matchedN5N4M4) {
    synCounter += 1;
    const correctOpt = item.options[item.correctIndex];
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const passageJp = `${item.before}【${item.target}】${item.after}`;
    const fullSentenceJp = `${item.before}${item.target}${item.after}`;

    bank.push({
      id: `${cacheKey}-syn-${synCounter}`,
      type: "jlpt_synonym",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
      badge: "問題4 • Đồng nghĩa chuẩn JLPT",
      isTricky: true,
      trapNote: "Đề 問題4 chuẩn JLPT cho từ vựng thuộc bài học này!",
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
        optionAnalyses: shuffled.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === newCorrectIdx,
          reason:
            idx === newCorrectIdx
              ? `Đồng nghĩa trực tiếp với 「${item.target}」: ${item.explanation}`
              : `Khác nghĩa với 「${item.target}」 trong câu "${item.translationVi}".`,
        })),
      },
    });
  }

  // 3C. Standard & Tricky: Active Recall (Nghĩa VI → Chọn đúng từ tiếng Nhật của bài với 4 từ cùng loại / cận trường nghĩa!)
  const shuffledRecall = seededShuffle(uniqueLessonVocab, rng);
  // Standard recall (up to 10 words not used in 2B if available)
  for (const v of shuffledRecall.slice(0, 10)) {
    synCounter += 1;
    const surf = cleanSurface(v.kanji);
    const distractors = seededShuffle(
      uniqueLessonVocab.filter((o) => cleanSurface(o.kanji) !== surf),
      rng
    ).map((o) => displayWord(o));
    const { options, correctIndex } = buildShuffledOptions(displayWord(v), distractors, rng);

    bank.push({
      id: `${cacheKey}-syn-${synCounter}`,
      type: "jlpt_synonym",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
      badge: "Nghĩa Việt → Từ tiếng Nhật",
      isTricky: false,
      prompt: `Từ tiếng Nhật nào trong bài học mang nghĩa "${v.meaning}"?`,
      passageHint: `Thuộc loại ${WORD_CLASS_LABELS[detectWordClass(v)]}.`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `"${v.meaning}" trong bài học này là 「${v.kanji}」(${v.kana}).`,
      explanationDetail: {
        fullSentenceJp: v.exampleJp || undefined,
        readingGuide: `${v.kanji}（${v.kana}）= ${v.meaning}`,
        sentenceMeaningVi: v.exampleVi || undefined,
        coreReason: `Từ mang nghĩa "${v.meaning}" là 「${v.kanji}」(${v.kana} — ${WORD_CLASS_LABELS[detectWordClass(v)]}).`,
        optionAnalyses: options.map((opt, idx) => {
          const item = lookupVocabOpt(opt);
          return {
            option: opt,
            isCorrect: idx === correctIndex,
            reading: item?.kana,
            reason:
              idx === correctIndex
                ? `Đúng — 「${v.kanji}」(${v.kana}) có nghĩa là "${v.meaning}".`
                : item
                  ? `Nghĩa là "${item.meaning}" — không khớp "${v.meaning}".`
                  : `Không phải từ mang nghĩa "${v.meaning}".`,
          };
        }),
      },
    });
  }

  // Tricky recall: 4 options ALL same word-class / same semantic field from THIS lesson (no reading hint on options!)
  for (const v of shuffledRecall.slice(10, 26)) {
    synCounter += 1;
    const surf = cleanSurface(v.kanji);
    const vField = detectSemanticField(v);
    const vClass = detectWordClass(v);
    const groupDesc = vField ? SEMANTIC_FIELD_LABELS[vField] : WORD_CLASS_LABELS[vClass];

    if (synCounter % 2 === 0) {
      // Meaning -> Japanese surface (same-kind distractors from THIS lesson)
      const distractors = getSameKindDistractors(v, true);
      const { options, correctIndex } = buildShuffledOptions(surf, distractors, rng);

      bank.push({
        id: `${cacheKey}-syn-${synCounter}`,
        type: "jlpt_synonym",
        typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
        badge: "⚡ Bẫy chọn từ cùng nhóm",
        isTricky: true,
        trapNote: `Cả 4 từ đều trong bài này và thuộc cùng nhóm 「${groupDesc}」 — không kèm cách đọc!`,
        prompt: `Chọn đúng từ tiếng Nhật trong bài mang nghĩa "${v.meaning}":`,
        audioText: v.kana,
        options,
        correctIndex,
        explanation: `"${v.meaning}" là 「${surf}」(${v.kana} — ${groupDesc}).`,
        explanationDetail: {
          fullSentenceJp: v.exampleJp || undefined,
          readingGuide: `${surf}（${v.kana}）= ${v.meaning}`,
          sentenceMeaningVi: v.exampleVi || undefined,
          coreReason: `Từ 「${surf}」(${v.kana}) thuộc nhóm ${groupDesc} và mang nghĩa "${v.meaning}".`,
          optionAnalyses: options.map((opt, idx) => {
            const item = lookupVocabOpt(opt);
            return {
              option: opt,
              isCorrect: idx === correctIndex,
              reading: item?.kana,
              reason:
                idx === correctIndex
                  ? `Đúng — 「${surf}」(${v.kana}) nghĩa là "${v.meaning}".`
                  : item
                    ? `Nghĩa là "${item.meaning}" (${item.kana}) — dễ nhầm vì cùng nhóm ${groupDesc}.`
                    : `Không phải từ mang nghĩa "${v.meaning}".`,
            };
          }),
        },
      });
    } else {
      // Japanese surface -> Close-field Vietnamese meaning (same-kind meanings from THIS lesson)
      const distractors = getSameKindMeanings(v);
      const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);

      bank.push({
        id: `${cacheKey}-syn-${synCounter}`,
        type: "jlpt_synonym",
        typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
        badge: "⚡ Bẫy nghĩa cận trường nghĩa",
        isTricky: true,
        trapNote: `4 đáp án nghĩa đều lấy từ các từ cùng nhóm 「${groupDesc}」 ngay trong bài!`,
        prompt: `Từ 「${surf}」 có nghĩa CHÍNH XÁC nhất là gì?`,
        passageJp: v.exampleJp || undefined,
        audioText: v.kana,
        options,
        correctIndex,
        explanation: `「${surf}」(${v.kana}) = "${v.meaning}" (${groupDesc}).`,
        explanationDetail: {
          fullSentenceJp: v.exampleJp || undefined,
          readingGuide: `${surf}（${v.kana}）= ${v.meaning}`,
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
                ? `Là nghĩa của 「${other.kanji}」(${other.kana}) — cùng bài nên rất dễ nhầm!`
                : `Không phải nghĩa của 「${surf}」.`,
            };
          }),
        },
      });
    }
  }

  // =========================================================================
  // 4. 問題5: CÁCH DÙNG TỪ CHUẨN — CHỈ LẤY CÂU CÓ TỪ MỤC TIÊU NẰM TRONG BÀI NÀY!
  // =========================================================================
  const matchedN5N4Usage: AuthenticUsageItem[] = N5N4_VOCAB_MONDAI5_USAGE.filter((item) =>
    lessonVariantSet.has(item.word)
  );

  let usgCounter = 0;
  for (const item of matchedN5N4Usage) {
    usgCounter += 1;
    const { shuffled, indexMap } = shuffleWithIndexMap([...item.options], rng);
    const newCorrectIdx = indexMap.indexOf(item.correctIndex);
    const correctSentence = item.options[item.correctIndex];
    const correctReason = item.optionReasons[item.correctIndex];

    bank.push({
      id: `${cacheKey}-usg-${usgCounter}`,
      type: "jlpt_usage",
      typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_usage.label,
      badge: "問題5 • Cách dùng từ chuẩn bài học",
      isTricky: true,
      trapNote: "Đề 問題5 chuẩn JLPT cho đúng từ vựng xuất hiện trong bài học này!",
      prompt: `Chọn câu sử dụng ĐÚNG nhất từ 「${item.word}」 (${item.reading}) theo chuẩn JLPT 問題5:`,
      passageHint: `Gợi ý nghĩa: "${item.meaningVi}"`,
      audioText: item.reading,
      options: shuffled,
      correctIndex: newCorrectIdx,
      explanation: `「${item.word}」(${item.reading} — ${item.meaningVi}): ${item.explanation}`,
      explanationDetail: {
        fullSentenceJp: correctSentence,
        readingGuide: `${item.word}（${item.reading}）= ${item.meaningVi}`,
        sentenceMeaningVi: correctReason.replace(/^Đúng(?:\s+hoàn\s+toàn)?\s*[:—–-]\s*/i, ""),
        coreReason: item.explanation,
        optionAnalyses: shuffled.map((opt, idx) => ({
          option: opt,
          isCorrect: idx === newCorrectIdx,
          reason: item.optionReasons[indexMap[idx]],
        })),
      },
    });
  }

  // =========================================================================
  // 5. TỪ LOẠI, TRƯỜNG NGHĨA & TRÁI NGHĨA — 100% TỪ CỦA BÀI HỌC NÀY!
  // =========================================================================
  const lessonWordClassMap = new Map<WordClassId, VocabItem[]>();
  const lessonSemanticMap = new Map<SemanticFieldId, VocabItem[]>();

  for (const v of uniqueLessonVocab) {
    const cls = detectWordClass(v);
    const cArr = lessonWordClassMap.get(cls) ?? [];
    cArr.push(v);
    lessonWordClassMap.set(cls, cArr);

    const f = detectSemanticField(v);
    if (f) {
      const fArr = lessonSemanticMap.get(f) ?? [];
      fArr.push(v);
      lessonSemanticMap.set(f, fArr);
    }
  }

  const validLessonClasses = Array.from(lessonWordClassMap.entries()).filter(
    ([, items]) => items.length >= 3
  );
  const validLessonFields2 = Array.from(lessonSemanticMap.entries()).filter(
    ([, items]) => items.length >= 2
  );
  const validLessonFields3 = Array.from(lessonSemanticMap.entries()).filter(
    ([, items]) => items.length >= 3
  );

  const allClassLabels = Object.values(WORD_CLASS_LABELS);
  let catCounter = 0;

  // 5A. Standard — Nhận diện từ loại (10 từ độc nhất của bài)
  for (const v of seededShuffle(uniqueLessonVocab, rng).slice(0, 10)) {
    catCounter += 1;
    const cls = detectWordClass(v);
    const correctLabel = WORD_CLASS_LABELS[cls];
    const otherLabels = seededShuffle(allClassLabels.filter((l) => l !== correctLabel), rng);
    const { options, correctIndex } = buildShuffledOptions(correctLabel, otherLabels, rng);

    bank.push({
      id: `${cacheKey}-cat-${catCounter}`,
      type: "same_category",
      typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
      badge: "Nhận diện từ loại",
      isTricky: false,
      prompt: `Từ 「${cleanSurface(v.kanji)}」 thuộc loại từ nào?`,
      passageHint: `Cách đọc: ${v.kana} — Nghĩa: ${v.meaning}`,
      audioText: v.kana,
      options,
      correctIndex,
      explanation: `「${v.kanji}」(${v.kana} — ${v.meaning}) là ${correctLabel}.`,
      explanationDetail: {
        readingGuide: `${v.kanji}（${v.kana}）= ${v.meaning}`,
        coreReason: `Xét hình thái và cách sử dụng trong câu, 「${v.kanji}」(${v.kana}) mang nghĩa "${v.meaning}" và là ${correctLabel}.`,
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

  // 5B. Standard — Cùng trường nghĩa (100% từ cùng trường nghĩa có mặt ngay trong bài này!)
  const usedFieldAnchors = new Set<string>();
  for (const [fieldId, members] of validLessonFields2) {
    const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
    const sh = seededShuffle(members, rng);
    const maxPairs = Math.min(2, Math.floor(sh.length / 2));
    for (let p = 0; p < maxPairs; p += 1) {
      const anchor = sh[p * 2];
      const partner = sh[p * 2 + 1];
      if (!anchor || !partner) continue;
      const anchorSurf = cleanSurface(anchor.kanji);
      const partnerSurf = cleanSurface(partner.kanji);
      if (usedFieldAnchors.has(anchorSurf)) continue;
      usedFieldAnchors.add(anchorSurf);

      const outsiders = seededShuffle(
        uniqueLessonVocab.filter(
          (o) =>
            cleanSurface(o.kanji) !== anchorSurf &&
            cleanSurface(o.kanji) !== partnerSurf &&
            detectSemanticField(o) !== fieldId
        ),
        rng
      ).map((o) => displayWord(o));
      if (outsiders.length < 3) continue;

      catCounter += 1;
      const { options, correctIndex } = buildShuffledOptions(displayWord(partner), outsiders, rng);
      bank.push({
        id: `${cacheKey}-cat-${catCounter}`,
        type: "same_category",
        typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
        badge: "Cùng trường nghĩa",
        isTricky: false,
        prompt: `Chọn từ CÙNG trường nghĩa 「${fieldLabel}」 với 「${cleanSurface(anchor.kanji)}」:`,
        passageHint: `${anchor.kanji}（${anchor.kana}）= ${anchor.meaning}`,
        audioText: anchor.kana,
        options,
        correctIndex,
        explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều thuộc trường nghĩa 「${fieldLabel}」.`,
        explanationDetail: {
          readingGuide: `${anchor.kanji}（${anchor.kana}）• ${partner.kanji}（${partner.kana}）`,
          coreReason: `Từ gốc 「${anchor.kanji}」(${anchor.meaning}) thuộc nhóm 「${fieldLabel}」, nên đáp án cùng nhóm nghĩa trong bài là 「${partner.kanji}」(${partner.meaning}).`,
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
                  ? `Nghĩa là "${partner.meaning}" — cùng trường nghĩa 「${fieldLabel}」.`
                  : item
                    ? `Nghĩa là "${item.meaning}" — thuộc nhóm 「${fLabel}」, không cùng trường nghĩa 「${fieldLabel}」.`
                    : `Không thuộc trường nghĩa 「${fieldLabel}」.`,
            };
          }),
        },
      });
    }
  }

  // 5C. Tricky — Trái nghĩa (CHỈ lấy cặp có từ gốc ở bài hiện tại VÀ từ đối lập đã học trong bài hiện tại hoặc bài trước!)
  const learnedVariantSet = new Set<string>(lessonVariantSet);
  for (const ev of earlierLessonsVocab) {
    for (const variant of extractVocabVariants(ev)) {
      learnedVariantSet.add(variant);
    }
  }
  const matchedLessonAntonyms = ANTONYM_PAIRS.filter(
    ([a, b]) =>
      (lessonVariantSet.has(a) && learnedVariantSet.has(b)) ||
      (lessonVariantSet.has(b) && learnedVariantSet.has(a))
  );
  for (const pair of matchedLessonAntonyms.slice(0, 6)) {
    const aInLesson = lessonVariantSet.has(pair[0]);
    const targetWord = aInLesson ? pair[0] : pair[1];
    const antonymWord = aInLesson ? pair[1] : pair[0];
    const pairDesc = pair[2];

    const distractorWords = seededShuffle(
      uniqueLessonVocab
        .map((o) => cleanSurface(o.kanji))
        .filter((w) => w && w !== targetWord && w !== antonymWord),
      rng
    );
    if (distractorWords.length < 3) continue;

    catCounter += 1;
    const { options, correctIndex } = buildShuffledOptions(antonymWord, distractorWords, rng);
    const targetItem = lookupVocabOpt(targetWord);
    const antonymItem = lookupVocabOpt(antonymWord);

    bank.push({
      id: `${cacheKey}-cat-${catCounter}`,
      type: "same_category",
      typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
      badge: "⚡ Bẫy từ trái nghĩa (対義語)",
      isTricky: true,
      trapNote: "Đề hỏi từ TRÁI NGHĨA với từ vừa học trong bài — đọc kỹ tránh chọn từ gần nghĩa!",
      prompt: `Chọn từ có nghĩa TRÁI NGƯỢC (対義語) với 「${targetWord}」:`,
      audioText: targetWord,
      options,
      correctIndex,
      explanation: `Cặp từ trái nghĩa chuẩn: 「${pair[0]}」 ↔ 「${pair[1]}」 (${pairDesc}).`,
      explanationDetail: {
        readingGuide: `${targetWord}${targetItem ? `（${targetItem.kana}）` : ""} ↔ ${antonymWord}${antonymItem ? `（${antonymItem.kana}）` : ""}`,
        coreReason: `Cặp trái nghĩa chuẩn tiếng Nhật: 「${pair[0]}」 ↔ 「${pair[1]}」 (${pairDesc}).`,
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
              ? `Nghĩa là "${other.meaning}" — không phải từ trái nghĩa với 「${targetWord}」.`
              : `Không phải từ trái nghĩa với 「${targetWord}」.`,
          };
        }),
      },
    });
  }

  // 5D. Tricky — Tìm từ KHÁC TRƯỜNG NGHĨA (100% 4 từ đều nằm trong bài học này!)
  const usedOddTargets = new Set<string>();
  for (const [fieldId, fieldMembers] of validLessonFields3) {
    const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
    const threeSame = seededShuffle(fieldMembers, rng).slice(0, 3);
    const sameSurfs = new Set(threeSame.map((x) => cleanSurface(x.kanji)));
    const targetCls = detectWordClass(threeSame[0]);

    const oddOne =
      seededShuffle(
        uniqueLessonVocab.filter(
          (o) =>
            detectSemanticField(o) !== fieldId &&
            !sameSurfs.has(cleanSurface(o.kanji)) &&
            !usedOddTargets.has(cleanSurface(o.kanji)) &&
            detectWordClass(o) === targetCls
        ),
        rng
      )[0] ??
      seededShuffle(
        uniqueLessonVocab.filter(
          (o) =>
            detectSemanticField(o) !== fieldId &&
            !sameSurfs.has(cleanSurface(o.kanji)) &&
            !usedOddTargets.has(cleanSurface(o.kanji))
        ),
        rng
      )[0];

    if (!oddOne) continue;
    const oddSurf = cleanSurface(oddOne.kanji);
    usedOddTargets.add(oddSurf);
    const oddField = detectSemanticField(oddOne);
    const oddDesc = oddField
      ? SEMANTIC_FIELD_LABELS[oddField]
      : WORD_CLASS_LABELS[detectWordClass(oddOne)];

    catCounter += 1;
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
      trapNote: "Cả 4 từ đều trong bài học này & không hiện nghĩa — hiểu chắc nghĩa từng từ!",
      prompt: "Trong 4 từ của bài học sau, từ nào KHÁC TRƯỜNG NGHĨA với 3 từ còn lại?",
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
  }

  // 5E. Tricky — Tìm từ KHÁC TỪ LOẠI (100% 4 từ đều nằm trong bài học này!)
  for (const [clsId, clsMembers] of validLessonClasses) {
    const rounds = Math.min(2, Math.floor(clsMembers.length / 3));
    const shuffledMembers = seededShuffle(clsMembers, rng);
    for (let r = 0; r < rounds; r += 1) {
      const threeSame = shuffledMembers.slice(r * 3, r * 3 + 3);
      if (threeSame.length < 3) break;
      const sameSurfs = new Set(threeSame.map((x) => cleanSurface(x.kanji)));
      const oddOne = seededShuffle(
        uniqueLessonVocab.filter(
          (o) =>
            detectWordClass(o) !== clsId &&
            !sameSurfs.has(cleanSurface(o.kanji)) &&
            !usedOddTargets.has(cleanSurface(o.kanji))
        ),
        rng
      )[0];
      if (!oddOne) continue;

      const oddSurf = cleanSurface(oddOne.kanji);
      usedOddTargets.add(oddSurf);
      const oddClsLabel = WORD_CLASS_LABELS[detectWordClass(oddOne)];

      catCounter += 1;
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
        trapNote: "4 từ đều trong bài này — nhìn kỹ bản chất từ loại (Danh từ / Động từ / Tính từ -i / -na)!",
        prompt: "Trong 4 từ của bài học sau, từ nào KHÁC TỪ LOẠI với 3 từ còn lại?",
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
 * - "balanced": tỷ lệ 50% câu Chuẩn + 50% câu Bẫy JLPT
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

  const trickyPool = pool.filter((q) => q.isTricky);
  const standardPool = pool.filter((q) => !q.isTricky);
  let trickyCount = Math.min(Math.ceil(targetSize / 2), trickyPool.length);
  let standardCount = Math.min(targetSize - trickyCount, standardPool.length);
  if (trickyCount + standardCount < targetSize) {
    trickyCount = Math.min(targetSize - standardCount, trickyPool.length);
  }

  const trickyPart = drawBalancedByCategory(trickyPool, trickyCount, filterType);
  const standardPart = drawBalancedByCategory(standardPool, standardCount, filterType);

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
