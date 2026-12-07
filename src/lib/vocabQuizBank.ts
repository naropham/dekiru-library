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
  "必要", "重要", "豊富", "豊か", "立派", "快適", "不安", "得意", "熱心",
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
  if (/(犬|猫|鳥|虫|蚊|馬|牛|豚|鶏|ペット)/.test(surf) || /(con (chó|mèo|chim|muỗi|ngựa|bò|lợn|gà)|côn trùng)/.test(m)) {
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

const CONTEXT_TEMPLATES: Record<"verb" | "adj" | "noun", Array<() => string>> = {
  verb: [
    () => `毎日、忘れないように（　　　）のが大事です。`,
    () => `次の休みに友達と一緒に（　　　）つもりです。`,
    () => `先生に「気をつけて（　　　）」と言われました。`,
    () => `この場面では、まず（　　　）ことが必要です。`,
    () => `時間がなかったので、急いで（　　　）ことにしました。`,
    () => `日本へ来てから、よく（　　　）ようになりました。`,
  ],
  adj: [
    () => `この町はとても（　　　）ので、みんなに人気があります。`,
    () => `思ったより（　　　）から、少し驚きました。`,
    () => `ここは少し（　　　）ですが、慣れれば大丈夫です。`,
    () => `実際に見てみたら、とても（　　　）と感じました。`,
    () => `昨日はずいぶん（　　　）一日でした。`,
  ],
  noun: [
    () => `この（　　　）について、もう少し詳しく教えてください。`,
    () => `旅行の前に、必要な（　　　）を全部確認しておきました。`,
    () => `駅の前で友達と（　　　）の話をしました。`,
    () => `日本の生活では、この（　　　）をよく見かけます。`,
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
  const cacheKey = `${lesson.bookSlug}-${lesson.lessonNumber}-v201`;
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

  // Helper: same linguistic word-class + same real semantic field distractors for tricky questions
  const getSameKindDistractors = (target: VocabItem, useSurface = true): string[] => {
    const tCls = detectWordClass(target);
    const tKind = detectWordKind(target);
    const tField = detectSemanticField(target);
    const sameField = tField
      ? allBookVocab.filter(
          (v) => v.kanji !== target.kanji && detectSemanticField(v) === tField
        )
      : [];
    const sameExactClassLesson = vocab.filter(
      (v) => v.id !== target.id && detectWordClass(v) === tCls
    );
    const sameKindLesson = vocab.filter(
      (v) => v.id !== target.id && detectWordKind(v) === tKind
    );
    const sameKindBook = siblingVocab.filter(
      (v) => v.kanji !== target.kanji && detectWordClass(v) === tCls
    );
    const ordered = [
      ...seededShuffle(sameField, rng).slice(0, 12),
      ...seededShuffle(sameExactClassLesson, rng),
      ...seededShuffle(sameKindLesson, rng),
      ...seededShuffle(sameKindBook, rng).slice(0, 16),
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
      : templates[(i + v.id.length) % templates.length]();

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
      const vField = detectSemanticField(v);
      const vClass = detectWordClass(v);
      const semanticPeers = vField
        ? allBookVocab.filter(
            (o) =>
              o.kanji !== v.kanji &&
              o.meaning !== v.meaning &&
              detectSemanticField(o) === vField
          )
        : allBookVocab.filter(
            (o) =>
              o.kanji !== v.kanji &&
              o.meaning !== v.meaning &&
              detectWordClass(o) === vClass
          );
      const peerMeanings = semanticPeers.map((o) => o.meaning);
      const otherMeanings = seededShuffle(
        allBookVocab.filter((o) => o.id !== v.id && o.meaning !== v.meaning),
        rng
      )
        .slice(0, 15)
        .map((o) => o.meaning);

      if (isTricky) {
        // Tricky: 3 distractors from the SAME real semantic field or word class!
        const distractors = [...seededShuffle(peerMeanings, rng), ...otherMeanings];
        const { options, correctIndex } = buildShuffledOptions(v.meaning, distractors, rng);
        const groupDesc = vField ? SEMANTIC_FIELD_LABELS[vField] : WORD_CLASS_LABELS[vClass];
        bank.push({
          id: `${cacheKey}-syn-${i + 1}`,
          type: "jlpt_synonym",
          typeLabel: VOCAB_QUESTION_TYPE_META.jlpt_synonym.label,
          badge: "問題4 • Bẫy nghĩa cận trường nghĩa",
          isTricky: true,
          trapNote: `Cả 4 nghĩa đều thuộc cùng nhóm 「${groupDesc}」 — rất dễ nhầm sắc thái!`,
          prompt: `Trong ngữ cảnh giao tiếp, từ gạch chân「${surf}」có nghĩa CHÍNH XÁC nhất là gì?`,
          passageJp: v.exampleJp || `この場面では【${surf}】という言葉を使います。`,
          audioText: v.exampleJp || v.kana,
          options,
          correctIndex,
          explanation: `「${v.kanji}」(${v.kana}) mang nghĩa "${v.meaning}" (${groupDesc}). Đừng nhầm với các từ cùng trường nghĩa trong 3 đáp án nhiễu.`,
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
  // 5. PHÂN LOẠI THEO TỪ LOẠI, TRƯỜNG NGHĨA TỰ NHIÊN & TRÁI NGHĨA (40 CÂU = 20 CHUẨN + 20 BẪY)
  // Không bao giờ phân loại theo mục/tiêu đề chia bài trong sách giáo khoa!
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

  const dedupBySurface = (list: VocabItem[]) =>
    Array.from(new Map(list.map((x) => [cleanSurface(x.kanji), x])).values());

  const validBookClasses = Array.from(bookWordClassMap.entries())
    .map(([k, items]): [WordClassId, VocabItem[]] => [k, dedupBySurface(items)])
    .filter(([, items]) => items.length >= 3);
  const validLessonFields = Array.from(semanticMap.entries())
    .map(([k, items]): [SemanticFieldId, VocabItem[]] => [k, dedupBySurface(items)])
    .filter(([, items]) => items.length >= 2);
  const validBookFields = Array.from(bookSemanticMap.entries())
    .map(([k, items]): [SemanticFieldId, VocabItem[]] => [k, dedupBySurface(items)])
    .filter(([, items]) => items.length >= 3);

  // Build real antonym questions anchored to words from this lesson or book
  const lessonSurfaceSet = new Set(vocab.map((v) => cleanSurface(v.kanji)));
  const matchedAntonyms = ANTONYM_PAIRS.filter(
    ([a, b]) => lessonSurfaceSet.has(a) || lessonSurfaceSet.has(b)
  );
  const antonymPool =
    matchedAntonyms.length >= 4
      ? matchedAntonyms
      : [...matchedAntonyms, ...seededShuffle(ANTONYM_PAIRS, rng).slice(0, 12)];
  const shuffledAntonyms = seededShuffle(antonymPool, rng);

  const allClassLabels = Object.values(WORD_CLASS_LABELS);
  const vocabForClassify = rotatedVocab(7);

  for (let i = 0; i < 40; i += 1) {
    const isTricky = i >= 20;

    if (!isTricky) {
      // STANDARD (20 questions):
      // Even -> Identify real Japanese Word Class (Động từ / Tính từ -i / Tính từ -na / Danh từ / Phó từ...)
      // Odd  -> Match word in SAME REAL SEMANTIC FIELD (Quốc gia / Đồ ăn / Địa điểm / Cơ thể / Giao thông...)
      if (i % 2 === 0 || (validLessonFields.length === 0 && validBookFields.length === 0)) {
        const v = vocabForClassify[i % vocabForClassify.length];
        const cls = detectWordClass(v);
        const correctLabel = WORD_CLASS_LABELS[cls];
        const otherLabels = seededShuffle(
          allClassLabels.filter((l) => l !== correctLabel),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(correctLabel, otherLabels, rng);
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "Nhận diện từ loại",
          isTricky: false,
          prompt: `Từ 「${displayWord(v)}」 (${v.meaning}) thuộc loại từ nào trong tiếng Nhật?`,
          audioText: v.kana,
          options,
          correctIndex,
          explanation: `「${v.kanji}」(${v.kana} — ${v.meaning}) là ${correctLabel}.`,
        });
      } else {
        const fieldPool = validLessonFields.length > 0 ? validLessonFields : validBookFields;
        const [fieldId, members] = fieldPool[i % fieldPool.length];
        const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
        const sh = seededShuffle(members, rng);
        const anchor = sh[0];
        const partnerPool = [
          ...sh.slice(1),
          ...seededShuffle(bookSemanticMap.get(fieldId) ?? [], rng),
        ].filter((x) => cleanSurface(x.kanji) !== cleanSurface(anchor.kanji));
        const partner = partnerPool[0] ?? sh[0];
        const outsiders = seededShuffle(
          allBookVocab.filter(
            (o) =>
              cleanSurface(o.kanji) !== cleanSurface(anchor.kanji) &&
              cleanSurface(o.kanji) !== cleanSurface(partner.kanji) &&
              detectSemanticField(o) !== fieldId
          ),
          rng
        )
          .slice(0, 15)
          .map((o) => displayWord(o));

        const { options, correctIndex } = buildShuffledOptions(displayWord(partner), outsiders, rng);
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "Cùng trường nghĩa",
          isTricky: false,
          prompt: `Chọn từ CÙNG trường nghĩa 「${fieldLabel}」 với 「${displayWord(anchor)}」 (${anchor.meaning}):`,
          audioText: anchor.kana,
          options,
          correctIndex,
          explanation: `Cả 「${anchor.kanji}」(${anchor.meaning}) và 「${partner.kanji}」(${partner.meaning}) đều thuộc trường nghĩa 「${fieldLabel}」.`,
        });
      }
    } else {
      // TRICKY (20 questions): Real JLPT linguistic traps (NO textbook section labels!)
      const trapVariant = (i - 20) % 3;

      if (trapVariant === 0 && shuffledAntonyms.length > 0) {
        // Trap A: Antonym (Trái nghĩa — 対義語) with deceptive same-class distractors!
        const pair = shuffledAntonyms[(i - 20) % shuffledAntonyms.length];
        const flip = i % 2 === 1;
        const targetWord = flip ? pair[1] : pair[0];
        const antonymWord = flip ? pair[0] : pair[1];
        const pairDesc = pair[2];

        const distractorWords = seededShuffle(
          allBookVocab
            .map((o) => cleanSurface(o.kanji))
            .filter((w) => w && w !== targetWord && w !== antonymWord),
          rng
        );
        const { options, correctIndex } = buildShuffledOptions(antonymWord, distractorWords, rng);
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "⚡ Bẫy từ trái nghĩa (対義語)",
          isTricky: true,
          trapNote: "Đề hỏi từ TRÁI NGHĨA (không phải gần nghĩa) — đọc kỹ yêu cầu trước khi khoanh!",
          prompt: `Chọn từ có nghĩa TRÁI NGƯỢC (対義語) với 「${targetWord}」:`,
          audioText: targetWord,
          options,
          correctIndex,
          explanation: `Cặp từ trái nghĩa chuẩn tiếng Nhật: 「${pair[0]}」 ↔ 「${pair[1]}」 (${pairDesc}).`,
        });
        continue;
      }

      if (trapVariant === 1 && validBookFields.length >= 2) {
        // Trap B: Semantic Odd-One-Out (3 words in same real semantic field + 1 noun from a different field, no hints!)
        const [fieldId, fieldMembers] = validBookFields[i % validBookFields.length];
        const fieldLabel = SEMANTIC_FIELD_LABELS[fieldId];
        const lessonInField = semanticMap.get(fieldId) ?? [];
        const combinedPool = dedupBySurface([...lessonInField, ...fieldMembers]);
        const threeSame = seededShuffle(combinedPool, rng).slice(0, 3);
        const sameSurfs = new Set(threeSame.map((t) => cleanSurface(t.kanji)));

        const targetCls = detectWordClass(threeSame[0]);
        const otherFieldCandidates = allBookVocab.filter((o) => {
          const ofield = detectSemanticField(o);
          return (
            ofield !== null &&
            ofield !== fieldId &&
            !sameSurfs.has(cleanSurface(o.kanji)) &&
            detectWordClass(o) === targetCls
          );
        });
        const oddOne =
          seededShuffle(otherFieldCandidates, rng)[0] ??
          seededShuffle(
            allBookVocab.filter(
              (o) => detectSemanticField(o) !== fieldId && !sameSurfs.has(cleanSurface(o.kanji))
            ),
            rng
          )[0];

        if (oddOne && threeSame.length === 3) {
          const oddField = detectSemanticField(oddOne);
          const oddDesc = oddField
            ? SEMANTIC_FIELD_LABELS[oddField]
            : WORD_CLASS_LABELS[detectWordClass(oddOne)];
          const { options, correctIndex } = buildShuffledOptions(
            cleanSurface(oddOne.kanji),
            threeSame.map((t) => cleanSurface(t.kanji)),
            rng
          );
          bank.push({
            id: `${cacheKey}-cat-${i + 1}`,
            type: "same_category",
            typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
            badge: "⚡ Bẫy từ khác trường nghĩa",
            isTricky: true,
            trapNote: "4 từ đều cùng loại từ & không hiện nghĩa — bắt buộc hiểu đúng nghĩa từng từ!",
            prompt: "Trong 4 từ sau, từ nào KHÁC TRƯỜNG NGHĨA với 3 từ còn lại?",
            options,
            correctIndex,
            explanation: `「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) thuộc nhóm 「${oddDesc}」, còn 3 từ kia (${threeSame
              .map((t) => `${t.kanji}: ${t.meaning}`)
              .join(", ")}) đều thuộc trường nghĩa 「${fieldLabel}」.`,
          });
          continue;
        }
      }

      // Trap C (and clean fallback): Grammatical Word-Class Odd-One-Out (e.g., 3 い-adjectives + 1 な-adjective trap like きれい/有名, or 3 Verbs + 1 Noun!)
      const iAdjs = dedupBySurface(bookWordClassMap.get("i_adj") ?? []);
      const naAdjs = dedupBySurface(bookWordClassMap.get("na_adj") ?? []);

      if (i % 2 === 0 && iAdjs.length >= 3 && naAdjs.length >= 1) {
        const threeI = seededShuffle(iAdjs, rng).slice(0, 3);
        const trickyNaFirst = naAdjs.filter((w) => {
          const k = cleanReadingBase(w.kana);
          return k.endsWith("い") || KNOWN_NA_ADJECTIVES.has(cleanSurface(w.kanji));
        });
        const oddNa = seededShuffle(trickyNaFirst.length > 0 ? trickyNaFirst : naAdjs, rng)[0];

        const { options, correctIndex } = buildShuffledOptions(
          cleanSurface(oddNa.kanji),
          threeI.map((t) => cleanSurface(t.kanji)),
          rng
        );
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "⚡ Bẫy Tính từ đuôi -i vs -na",
          isTricky: true,
          trapNote: "Bẫy kinh điển JLPT: phân biệt Tính từ đuôi -i và Tính từ đuôi -na (như きれい・嫌い・有名)!",
          prompt: "Trong 4 tính từ sau, từ nào KHÁC LOẠI TÍNH TỪ (đuôi -i / đuôi -na) với 3 từ còn lại?",
          options,
          correctIndex,
          explanation: `「${oddNa.kanji}」(${oddNa.kana} = ${oddNa.meaning}) là Tính từ đuôi -na (な形容詞), còn 3 từ kia (${threeI
            .map((t) => `${t.kanji}: ${t.meaning}`)
            .join(", ")}) đều là Tính từ đuôi -i (い形容詞)!`,
        });
      } else {
        const [clsId, clsMembers] = validBookClasses[i % Math.max(1, validBookClasses.length)] ?? [
          "noun",
          vocab,
        ];
        const lessonInCls = wordClassMap.get(clsId) ?? [];
        const mergedCls = dedupBySurface([...lessonInCls, ...clsMembers]);
        const threeSame = seededShuffle(mergedCls, rng).slice(0, 3);
        const sameSurfs = new Set(threeSame.map((t) => cleanSurface(t.kanji)));
        const oddCandidates = allBookVocab.filter(
          (o) => detectWordClass(o) !== clsId && !sameSurfs.has(cleanSurface(o.kanji))
        );
        const oddOne = seededShuffle(oddCandidates, rng)[0] ?? vocab[0];
        const oddClsLabel = WORD_CLASS_LABELS[detectWordClass(oddOne)];

        const { options, correctIndex } = buildShuffledOptions(
          cleanSurface(oddOne.kanji),
          threeSame.map((t) => cleanSurface(t.kanji)),
          rng
        );
        bank.push({
          id: `${cacheKey}-cat-${i + 1}`,
          type: "same_category",
          typeLabel: VOCAB_QUESTION_TYPE_META.same_category.label,
          badge: "⚡ Bẫy tìm từ khác từ loại",
          isTricky: true,
          trapNote: "Nhìn kỹ đuôi từ và bản chất ngữ pháp (Danh từ / Động từ / Tính từ -i / Tính từ -na)!",
          prompt: "Trong 4 từ sau, từ nào KHÁC TỪ LOẠI với 3 từ còn lại?",
          options,
          correctIndex,
          explanation: `「${oddOne.kanji}」(${oddOne.kana} = ${oddOne.meaning}) là ${oddClsLabel}, còn 3 từ kia (${threeSame
            .map((t) => `${t.kanji}: ${t.meaning}`)
            .join(", ")}) đều là ${WORD_CLASS_LABELS[clsId]}.`,
        });
      }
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
