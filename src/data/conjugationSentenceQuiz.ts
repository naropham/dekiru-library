import { FORM_GUIDES, JlptLevel, VerbFormKey } from "./conjugation";
import { SENTENCE_QUIZ_BANK_EXTRA } from "./conjugationSentenceQuizExtra";
import { SENTENCE_QUIZ_BANK_N3_N2 } from "./conjugationSentenceQuizN3N2";
import { SENTENCE_QUIZ_PLUS_CORE } from "./conjugationSentenceQuizPlusCore";
import { SENTENCE_QUIZ_PLUS_ADV1 } from "./conjugationSentenceQuizPlusAdv1";
import { SENTENCE_QUIZ_PLUS_ADV2 } from "./conjugationSentenceQuizPlusAdv2";

export interface SentenceQuizOption {
  jp: string;
  hira: string;
  romaji: string;
  note?: string;
}

export interface RawSentenceQuizItem {
  id: string;
  form: VerbFormKey;
  level?: JlptLevel;
  pattern: string;
  patternVi: string;
  beforeJp: string;
  afterJp: string;
  beforeHira: string;
  afterHira: string;
  verbDict: string;
  verbKana: string;
  verbMeaning: string;
  verbGroup: "I" | "II" | "III";
  answerJp: string;
  answerHira: string;
  distractors: Array<{ jp: string; hira: string; note?: string }>;
  translationVi: string;
  explanation: string;
}

export interface GeneratedSentenceQuestion {
  id: string;
  form: VerbFormKey;
  level: JlptLevel;
  formLabel: string;
  formJpName: string;
  pattern: string;
  patternVi: string;
  beforeJp: string;
  afterJp: string;
  beforeHira: string;
  afterHira: string;
  fullJp: string;
  fullHira: string;
  fullRomaji: string;
  verbDict: string;
  verbKana: string;
  verbRomaji: string;
  verbMeaning: string;
  verbGroup: "I" | "II" | "III";
  answerJp: string;
  answerHira: string;
  answerRomaji: string;
  options: SentenceQuizOption[];
  correctIndex: number;
  translationVi: string;
  explanation: string;
}

// Deterministic Hiragana/Katakana -> Hepburn Romaji converter for readings
const DIGRAPH_MAP: Record<string, string> = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
  てぃ: "ti", でぃ: "di", じぇ: "je", ちぇ: "che", しぇ: "she",
};

const MONOGRAPH_MAP: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "o", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  "、": ", ", "。": ".", "？": "?", "！": "!", "「": '"', "」": '"',
};

function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function kanaToRomaji(input: string): string {
  const hira = katakanaToHiragana(input);
  let out = "";
  let i = 0;

  while (i < hira.length) {
    const ch = hira[i];

    // Small tsu (geminate consonant)
    if (ch === "っ") {
      const nextPair = hira.slice(i + 1, i + 3);
      const nextChar = hira[i + 1] ?? "";
      const nextRom = DIGRAPH_MAP[nextPair] ?? MONOGRAPH_MAP[nextChar] ?? "";
      if (nextRom.startsWith("ch")) {
        out += "t";
      } else if (nextRom && /^[a-z]/.test(nextRom)) {
        out += nextRom[0];
      }
      i += 1;
      continue;
    }

    // Long vowel mark (ー)
    if (ch === "ー") {
      const lastVowel = out.slice(-1);
      if ("aeiou".includes(lastVowel)) {
        out += lastVowel;
      }
      i += 1;
      continue;
    }

    const pair = hira.slice(i, i + 2);
    if (DIGRAPH_MAP[pair]) {
      out += DIGRAPH_MAP[pair];
      i += 2;
      continue;
    }

    if (MONOGRAPH_MAP[ch]) {
      out += MONOGRAPH_MAP[ch];
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out.replace(/\s+/g, " ").trim();
}

const SENTENCE_QUIZ_BANK_BASE: RawSentenceQuizItem[] = [
  // =========================================================
  // 1. THỂ TỪ ĐIỂN (dict — 辞書形) — 18 câu
  // =========================================================
  {
    id: "dict-1",
    form: "dict",
    pattern: "V(辞書形) + ことができる",
    patternVi: "Có thể làm gì",
    beforeJp: "日本語を",
    afterJp: "ことができます。",
    beforeHira: "にほんごを ",
    afterHira: " ことができます。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話す",
    answerHira: "はなす",
    distractors: [
      { jp: "話します", hira: "はなします", note: "Thể ます" },
      { jp: "話して", hira: "はなして", note: "Thể て" },
      { jp: "話した", hira: "はなした", note: "Thể た" },
    ],
    translationVi: "Tôi có thể nói tiếng Nhật.",
    explanation:
      "Mẫu câu ～ことができる (có thể làm gì) luôn đi sau Thể Từ điển (辞書形). Động từ nhóm I 話します → bỏ ます, đổi し → す thành 話す (はなす).",
  },
  {
    id: "dict-2",
    form: "dict",
    pattern: "V(辞書形) + 前に",
    patternVi: "Trước khi làm gì",
    beforeJp: "",
    afterJp: "前に、歯を磨きます。",
    beforeHira: "",
    afterHira: " まえに、はを みがきます。",
    verbDict: "寝る",
    verbKana: "ねる",
    verbMeaning: "ngủ",
    verbGroup: "II",
    answerJp: "寝る",
    answerHira: "ねる",
    distractors: [
      { jp: "寝ます", hira: "ねます", note: "Thể ます" },
      { jp: "寝た", hira: "ねた", note: "Thể た" },
      { jp: "寝て", hira: "ねて", note: "Thể て" },
    ],
    translationVi: "Tôi đánh răng trước khi ngủ.",
    explanation:
      "Trước ～前に (trước khi) luôn dùng Thể Từ điển (kể cả khi câu ở quá khứ). Động từ nhóm II 寝ます → bỏ ます + る thành 寝る (ねる).",
  },
  {
    id: "dict-3",
    form: "dict",
    pattern: "V(辞書形) + つもりです",
    patternVi: "Dự định sẽ làm gì",
    beforeJp: "来年、日本へ",
    afterJp: "つもりです。",
    beforeHira: "らいねん、にほんへ ",
    afterHira: " つもりです。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行く",
    answerHira: "いく",
    distractors: [
      { jp: "行きます", hira: "いきます", note: "Thể ます" },
      { jp: "行って", hira: "いって", note: "Thể て" },
      { jp: "行った", hira: "いった", note: "Thể た" },
    ],
    translationVi: "Năm sau tôi dự định sẽ đi Nhật.",
    explanation:
      "Mẫu câu ～つもりです (dự định sẽ làm gì) kết hợp với Thể Từ điển. Nhóm I 行きます → đổi き → く thành 行く (いく).",
  },
  {
    id: "dict-4",
    form: "dict",
    pattern: "趣味は V(辞書形) + ことです",
    patternVi: "Sở thích là việc...",
    beforeJp: "私の趣味は写真を",
    afterJp: "ことです。",
    beforeHira: "わたしの しゅみは しゃしんを ",
    afterHira: " ことです。",
    verbDict: "撮る",
    verbKana: "とる",
    verbMeaning: "chụp (ảnh)",
    verbGroup: "I",
    answerJp: "撮る",
    answerHira: "とる",
    distractors: [
      { jp: "撮ります", hira: "とります", note: "Thể ます" },
      { jp: "撮って", hira: "とって", note: "Thể て" },
      { jp: "撮った", hira: "とった", note: "Thể た" },
    ],
    translationVi: "Sở thích của tôi là chụp ảnh.",
    explanation:
      "Để danh từ hóa động từ với こと (việc làm V), ta đặt Thể Từ điển trước こと. Nhóm I 撮ります → り → る thành 撮る (とる).",
  },
  {
    id: "dict-5",
    form: "dict",
    pattern: "V(辞書形) + ことができます",
    patternVi: "Có thể làm gì",
    beforeJp: "田中さんは車を",
    afterJp: "ことができます。",
    beforeHira: "たなかさんは くるまを ",
    afterHira: " ことができます。",
    verbDict: "運転する",
    verbKana: "うんてんする",
    verbMeaning: "lái xe",
    verbGroup: "III",
    answerJp: "運転する",
    answerHira: "うんてんする",
    distractors: [
      { jp: "運転します", hira: "うんてんします", note: "Thể ます" },
      { jp: "運転して", hira: "うんてんして", note: "Thể て" },
      { jp: "運転した", hira: "うんてんした", note: "Thể た" },
    ],
    translationVi: "Anh Tanaka có thể lái xe ô tô.",
    explanation:
      "Trước ～ことができます dùng Thể Từ điển. Động từ nhóm III 運転します → 運転する (うんてんする).",
  },
  {
    id: "dict-6",
    form: "dict",
    pattern: "V(辞書形) + 前に",
    patternVi: "Trước khi làm gì",
    beforeJp: "ご飯を",
    afterJp: "前に、手を洗います。",
    beforeHira: "ごはんを ",
    afterHira: " まえに、てを あらいます。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べる",
    answerHira: "たべる",
    distractors: [
      { jp: "食べます", hira: "たべます", note: "Thể ます" },
      { jp: "食べて", hira: "たべて", note: "Thể て" },
      { jp: "食べた", hira: "たべた", note: "Thể た" },
    ],
    translationVi: "Tôi rửa tay trước khi ăn cơm.",
    explanation:
      "Cấu trúc Vる + 前に (trước khi làm V). Động từ nhóm II 食べます → bỏ ます + る thành 食べる (たべる).",
  },
  {
    id: "dict-7",
    form: "dict",
    pattern: "V(辞書形) + ことができます",
    patternVi: "Có thể làm gì",
    beforeJp: "姉はピアノを",
    afterJp: "ことができます。",
    beforeHira: "あねは ぴあのを ",
    afterHira: " ことができます。",
    verbDict: "弾く",
    verbKana: "ひく",
    verbMeaning: "chơi (nhạc cụ dây/phím)",
    verbGroup: "I",
    answerJp: "弾く",
    answerHira: "ひく",
    distractors: [
      { jp: "弾きます", hira: "ひきます", note: "Thể ます" },
      { jp: "弾いて", hira: "ひいて", note: "Thể て" },
      { jp: "弾かない", hira: "ひかない", note: "Thể ない" },
    ],
    translationVi: "Chị gái tôi có thể chơi đàn piano.",
    explanation:
      "Sau động từ ở Thể Từ điển thêm ことができます. Nhóm I 弾きます → き → く thành 弾く (ひく).",
  },
  {
    id: "dict-8",
    form: "dict",
    pattern: "V(辞書形) + つもりです",
    patternVi: "Dự định sẽ làm gì",
    beforeJp: "週末は新しいパソコンを",
    afterJp: "つもりです。",
    beforeHira: "しゅうまつは あたらしい ぱそこんを ",
    afterHira: " つもりです。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買う",
    answerHira: "かう",
    distractors: [
      { jp: "買います", hira: "かいます", note: "Thể ます" },
      { jp: "買って", hira: "かって", note: "Thể て" },
      { jp: "買った", hira: "かった", note: "Thể た" },
    ],
    translationVi: "Cuối tuần tôi định mua một chiếc máy tính mới.",
    explanation:
      "～つもりです đi với Thể Từ điển. Nhóm I 買います → い → う thành 買う (かう).",
  },
  {
    id: "dict-9",
    form: "dict",
    pattern: "V(辞書形) + 前に",
    patternVi: "Trước khi làm gì",
    beforeJp: "日本へ",
    afterJp: "前に、少し日本語を勉強しました。",
    beforeHira: "にほんへ ",
    afterHira: " まえに、すこし にほんごを べんきょうしました。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来る",
    answerHira: "くる",
    distractors: [
      { jp: "来ます", hira: "きます", note: "Thể ます" },
      { jp: "来た", hira: "きた", note: "Thể た" },
      { jp: "来て", hira: "きて", note: "Thể て" },
    ],
    translationVi: "Trước khi đến Nhật, tôi đã học một chút tiếng Nhật.",
    explanation:
      "Dù vế sau là quá khứ (勉強しました), trước 前に vẫn BẮT BUỘC dùng Thể Từ điển. Nhóm III 来ます (きます) → 来る (くる).",
  },
  {
    id: "dict-10",
    form: "dict",
    pattern: "V(辞書形) + ことができます",
    patternVi: "Có thể làm gì",
    beforeJp: "ここでカードを",
    afterJp: "ことができますか。",
    beforeHira: "ここで かーどを ",
    afterHira: " ことができますか。",
    verbDict: "使う",
    verbKana: "つかう",
    verbMeaning: "sử dụng",
    verbGroup: "I",
    answerJp: "使う",
    answerHira: "つかう",
    distractors: [
      { jp: "使います", hira: "つかいます", note: "Thể ます" },
      { jp: "使って", hira: "つかって", note: "Thể て" },
      { jp: "使わない", hira: "つかわない", note: "Thể ない" },
    ],
    translationVi: "Ở đây có thể dùng thẻ thanh toán được không?",
    explanation:
      "Mẫu hỏi khả năng ～ことができますか dùng Thể Từ điển. Nhóm I 使います → い → う thành 使う (つかう).",
  },
  {
    id: "dict-11",
    form: "dict",
    pattern: "V(辞書形) + ことです",
    patternVi: "Sở thích / Việc làm gì",
    beforeJp: "休みの日の楽しみは映画を",
    afterJp: "ことです。",
    beforeHira: "やすみの ひの たのしみは えいがを ",
    afterHira: " ことです。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見る",
    answerHira: "みる",
    distractors: [
      { jp: "見ます", hira: "みます", note: "Thể ます" },
      { jp: "見て", hira: "みて", note: "Thể て" },
      { jp: "見た", hira: "みた", note: "Thể た" },
    ],
    translationVi: "Niềm vui ngày nghỉ của tôi là xem phim.",
    explanation:
      "Trước danh từ hóa こと dùng Thể Từ điển. Nhóm II 見ます → bỏ ます + る thành 見る (みる).",
  },
  {
    id: "dict-12",
    form: "dict",
    pattern: "V(辞書形) + ことができます",
    patternVi: "Có thể làm gì",
    beforeJp: "彼は50メートル",
    afterJp: "ことができます。",
    beforeHira: "かれは ごじゅうめーとる ",
    afterHira: " ことができます。",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳ぐ",
    answerHira: "およぐ",
    distractors: [
      { jp: "泳ぎます", hira: "およぎます", note: "Thể ます" },
      { jp: "泳いで", hira: "およいで", note: "Thể て" },
      { jp: "泳いだ", hira: "およいだ", note: "Thể た" },
    ],
    translationVi: "Anh ấy có thể bơi 50 mét.",
    explanation:
      "～ことができます đi sau Thể Từ điển. Nhóm I 泳ぎます → ぎ → ぐ thành 泳ぐ (およぐ).",
  },
  {
    id: "dict-13",
    form: "dict",
    pattern: "V(辞書形) + つもりです",
    patternVi: "Dự định sẽ làm gì",
    beforeJp: "大学を卒業したら、会社で",
    afterJp: "つもりです。",
    beforeHira: "だいがくを そつぎょうしたら、かいしゃで ",
    afterHira: " つもりです。",
    verbDict: "働く",
    verbKana: "はたらく",
    verbMeaning: "làm việc",
    verbGroup: "I",
    answerJp: "働く",
    answerHira: "はたらく",
    distractors: [
      { jp: "働きます", hira: "はたらきます", note: "Thể ます" },
      { jp: "働いて", hira: "はたらいて", note: "Thể て" },
      { jp: "働いた", hira: "はたらいた", note: "Thể た" },
    ],
    translationVi: "Sau khi tốt nghiệp đại học, tôi định sẽ làm việc ở công ty.",
    explanation:
      "～つもりです đi kèm Thể Từ điển. Nhóm I 働きます → き → く thành 働く (はたらく).",
  },
  {
    id: "dict-14",
    form: "dict",
    pattern: "V(辞書形) + 前に",
    patternVi: "Trước khi làm gì",
    beforeJp: "うちを",
    afterJp: "前に、窓を閉めてください。",
    beforeHira: "うちを ",
    afterHira: " まえに、まどを しめてください。",
    verbDict: "出る",
    verbKana: "でる",
    verbMeaning: "ra khỏi",
    verbGroup: "II",
    answerJp: "出る",
    answerHira: "でる",
    distractors: [
      { jp: "出ます", hira: "でます", note: "Thể ます" },
      { jp: "出て", hira: "でて", note: "Thể て" },
      { jp: "出た", hira: "でた", note: "Thể た" },
    ],
    translationVi: "Trước khi ra khỏi nhà, hãy đóng cửa sổ lại nhé.",
    explanation:
      "Mẫu Vる + 前に dùng Thể Từ điển. Động từ nhóm II 出ます → bỏ ます + る thành 出る (でる).",
  },
  {
    id: "dict-15",
    form: "dict",
    pattern: "V(辞書形) + ことができます",
    patternVi: "Có thể làm gì",
    beforeJp: "私は簡単な日本料理を",
    afterJp: "ことができます。",
    beforeHira: "わたしは かんたんな にほんりょうりを ",
    afterHira: " ことができます。",
    verbDict: "作る",
    verbKana: "つくる",
    verbMeaning: "làm, nấu",
    verbGroup: "I",
    answerJp: "作る",
    answerHira: "つくる",
    distractors: [
      { jp: "作ります", hira: "つくります", note: "Thể ます" },
      { jp: "作って", hira: "つくって", note: "Thể て" },
      { jp: "作った", hira: "つくった", note: "Thể た" },
    ],
    translationVi: "Tôi có thể nấu những món ăn Nhật đơn giản.",
    explanation:
      "Trước ～ことができます dùng Thể Từ điển. Nhóm I 作ります → り → る thành 作る (つくる).",
  },
  {
    id: "dict-16",
    form: "dict",
    pattern: "V(辞書形) + 前に",
    patternVi: "Trước khi làm gì",
    beforeJp: "会議を",
    afterJp: "前に、資料を確認しましょう。",
    beforeHira: "かいぎを ",
    afterHira: " まえに、しりょうを かくにんしましょう。",
    verbDict: "始める",
    verbKana: "はじめる",
    verbMeaning: "bắt đầu",
    verbGroup: "II",
    answerJp: "始める",
    answerHira: "はじめる",
    distractors: [
      { jp: "始めます", hira: "はじめます", note: "Thể ます" },
      { jp: "始めて", hira: "はじめて", note: "Thể て" },
      { jp: "始めた", hira: "はじめた", note: "Thể た" },
    ],
    translationVi: "Trước khi bắt đầu cuộc họp, chúng ta hãy kiểm tra tài liệu nhé.",
    explanation:
      "Trước 前に luôn là Thể Từ điển. Động từ nhóm II 始めます → bỏ ます + る thành 始める (はじめる).",
  },
  {
    id: "dict-17",
    form: "dict",
    pattern: "V(辞書形) + つもりです",
    patternVi: "Dự định sẽ làm gì",
    beforeJp: "明日は家でゆっくり",
    afterJp: "つもりです。",
    beforeHira: "あしたは いえで ゆっくり ",
    afterHira: " つもりです。",
    verbDict: "休む",
    verbKana: "やすむ",
    verbMeaning: "nghỉ ngơi",
    verbGroup: "I",
    answerJp: "休む",
    answerHira: "やすむ",
    distractors: [
      { jp: "休みます", hira: "やすみます", note: "Thể ます" },
      { jp: "休んで", hira: "やすんで", note: "Thể て" },
      { jp: "休んだ", hira: "やすんだ", note: "Thể た" },
    ],
    translationVi: "Ngày mai tôi dự định sẽ nghỉ ngơi thư giãn ở nhà.",
    explanation:
      "～つもりです đi với Thể Từ điển. Nhóm I 休みます → み → む thành 休む (やすむ).",
  },
  {
    id: "dict-18",
    form: "dict",
    pattern: "V(辞書形) — Văn nói thân mật",
    patternVi: "Thói quen hằng ngày (thân mật)",
    beforeJp: "毎朝、公園でジョギングを",
    afterJp: "。",
    beforeHira: "まいあさ、こうえんで じょぎんぐを ",
    afterHira: "。",
    verbDict: "する",
    verbKana: "する",
    verbMeaning: "làm, thực hiện",
    verbGroup: "III",
    answerJp: "する",
    answerHira: "する",
    distractors: [
      { jp: "して", hira: "して", note: "Thể て (không kết câu)" },
      { jp: "しる", hira: "しる", note: "Chia sai nhóm III" },
      { jp: "す", hira: "す", note: "Thiếu đuôi る" },
    ],
    translationVi: "Mỗi sáng tớ đều chạy bộ ở công viên.",
    explanation:
      "Trong văn nói thân mật diễn tả thói quen hiện tại (毎朝), động từ đứng cuối câu ở Thể Từ điển. Nhóm III します → する (する).",
  },

  // =========================================================
  // 2. THỂ ます (masu — ます形 & Gốc ます) — 18 câu
  // =========================================================
  {
    id: "masu-1",
    form: "masu",
    pattern: "V(ます形) — Giao tiếp lịch sự",
    patternVi: "Thói quen / hành động lịch sự hằng ngày",
    beforeJp: "毎日、朝6時に",
    afterJp: "。",
    beforeHira: "まいにち、あさ ろくじに ",
    afterHira: "。",
    verbDict: "起きる",
    verbKana: "おきる",
    verbMeaning: "thức dậy",
    verbGroup: "II",
    answerJp: "起きます",
    answerHira: "おきます",
    distractors: [
      { jp: "起きります", hira: "おきります", note: "Nhầm sang nhóm I" },
      { jp: "起きるます", hira: "おきるます", note: "Quên bỏ る" },
      { jp: "起きって", hira: "おきって", note: "Sai thể" },
    ],
    translationVi: "Mỗi ngày tôi đều thức dậy lúc 6 giờ sáng.",
    explanation:
      "起きる là động từ nhóm II đặc biệt (đuôi -iru). Khi chia sang Thể ます: bỏ る + ます → 起きます (おきます).",
  },
  {
    id: "masu-2",
    form: "masu",
    pattern: "V(bỏ ます) + たいです",
    patternVi: "Muốn làm gì",
    beforeJp: "冷たい水を",
    afterJp: "たいです。",
    beforeHira: "つめたい みずを ",
    afterHira: " たいです。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲み",
    answerHira: "のみ",
    distractors: [
      { jp: "飲む", hira: "のむ", note: "Thể Từ điển" },
      { jp: "飲んで", hira: "のんで", note: "Thể て" },
      { jp: "飲ま", hira: "のま", note: "Gốc ない" },
    ],
    translationVi: "Tôi muốn uống nước lạnh.",
    explanation:
      "Mẫu câu ～たいです (muốn làm gì) gắn sau gốc bỏ ます (Masu-stem). Nhóm I 飲む → 飲みます → bỏ ます thành 飲み (のみ) + たいです.",
  },
  {
    id: "masu-3",
    form: "masu",
    pattern: "V(bỏ ます) + ながら",
    patternVi: "Vừa làm A vừa làm B",
    beforeJp: "音楽を",
    afterJp: "ながら、勉強します。",
    beforeHira: "おんがくを ",
    afterHira: " ながら、べんきょうします。",
    verbDict: "聞く",
    verbKana: "きく",
    verbMeaning: "nghe",
    verbGroup: "I",
    answerJp: "聞き",
    answerHira: "きき",
    distractors: [
      { jp: "聞く", hira: "きく", note: "Thể Từ điển" },
      { jp: "聞いて", hira: "きいて", note: "Thể て" },
      { jp: "聞か", hira: "きか", note: "Gốc ない" },
    ],
    translationVi: "Tôi vừa nghe nhạc vừa học bài.",
    explanation:
      "Mẫu câu V(bỏ ます) + ながら diễn tả 2 hành động xảy ra đồng thời. Nhóm I 聞く → 聞きます → bỏ ます thành 聞き (きき).",
  },
  {
    id: "masu-4",
    form: "masu",
    pattern: "V(bỏ ます) + ましょう",
    patternVi: "Cùng làm gì nhé",
    beforeJp: "一緒に昼ごはんを",
    afterJp: "。",
    beforeHira: "いっしょに ひるごはんを ",
    afterHira: "。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べましょう",
    answerHira: "たべましょう",
    distractors: [
      { jp: "食べるましょう", hira: "たべるましょう", note: "Quên bỏ る" },
      { jp: "食べりましょう", hira: "たべりましょう", note: "Chia nhầm nhóm I" },
      { jp: "食べました", hira: "たべました", note: "Quá khứ (không phải rủ rê)" },
    ],
    translationVi: "Cùng nhau ăn trưa nhé!",
    explanation:
      "Cụm 一緒に (cùng nhau) thường đi với rủ rê ～ましょう. Nhóm II 食べる → bỏ る + ましょう thành 食べましょう (たべましょう).",
  },
  {
    id: "masu-5",
    form: "masu",
    pattern: "V(ます形) — Giao tiếp lịch sự",
    patternVi: "Diễn tả hành động tương lai lịch sự",
    beforeJp: "明日、友達がうちに",
    afterJp: "。",
    beforeHira: "あした、ともだちが うちに ",
    afterHira: "。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来ます",
    answerHira: "きます",
    distractors: [
      { jp: "来ります", hira: "くります", note: "Chia nhầm nhóm I" },
      { jp: "来るます", hira: "くるます", note: "Quên đổi gốc" },
      { jp: "くます", hira: "くます", note: "Sai cách đọc (phải là きます)" },
    ],
    translationVi: "Ngày mai bạn tôi sẽ đến nhà chơi.",
    explanation:
      "Động từ bất quy tắc nhóm III 来る (くる) khi chuyển sang Thể ます đổi âm thành 来ます (きます).",
  },
  {
    id: "masu-6",
    form: "masu",
    pattern: "V(bỏ ます) + たいです",
    patternVi: "Muốn làm gì",
    beforeJp: "将来、外国で",
    afterJp: "たいです。",
    beforeHira: "しょうらい、がいこくで ",
    afterHira: " たいです。",
    verbDict: "働く",
    verbKana: "はたらく",
    verbMeaning: "làm việc",
    verbGroup: "I",
    answerJp: "働き",
    answerHira: "はたらき",
    distractors: [
      { jp: "働く", hira: "はたらく", note: "Thể Từ điển" },
      { jp: "働いて", hira: "はたらいて", note: "Thể て" },
      { jp: "働か", hira: "はたらか", note: "Gốc ない" },
    ],
    translationVi: "Trong tương lai tôi muốn làm việc ở nước ngoài.",
    explanation:
      "～たいです gắn vào gốc bỏ ます. Nhóm I 働く → 働きます → bỏ ます thành 働き (はたらき).",
  },
  {
    id: "masu-7",
    form: "masu",
    pattern: "V(bỏ ます) + やすいです",
    patternVi: "Dễ làm gì",
    beforeJp: "このペンはとても",
    afterJp: "やすいです。",
    beforeHira: "この ぺんは とても ",
    afterHira: " やすいです。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書き",
    answerHira: "かき",
    distractors: [
      { jp: "書く", hira: "かく", note: "Thể Từ điển" },
      { jp: "書いて", hira: "かいて", note: "Thể て" },
      { jp: "書か", hira: "かか", note: "Gốc ない" },
    ],
    translationVi: "Cây bút này rất dễ viết.",
    explanation:
      "Mẫu câu ～やすい (dễ làm) / ～にくい (khó làm) luôn đi sau gốc bỏ ます. Nhóm I 書く → 書きます → 書き (かき).",
  },
  {
    id: "masu-8",
    form: "masu",
    pattern: "V(bỏ ます) + ながら",
    patternVi: "Vừa làm A vừa làm B",
    beforeJp: "テレビを",
    afterJp: "ながら、晩ご飯を食べます。",
    beforeHira: "てれびを ",
    afterHira: " ながら、ばんごはんを たべます。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見",
    answerHira: "み",
    distractors: [
      { jp: "見る", hira: "みる", note: "Thể Từ điển" },
      { jp: "見て", hira: "みて", note: "Thể て" },
      { jp: "見り", hira: "みり", note: "Nhầm nhóm I" },
    ],
    translationVi: "Tôi vừa xem tivi vừa ăn tối.",
    explanation:
      "Trước ～ながら dùng gốc bỏ ます. Động từ nhóm II 見る → 見ます → bỏ ます còn 見 (み).",
  },
  {
    id: "masu-9",
    form: "masu",
    pattern: "V(ます形) — Giao tiếp lịch sự",
    patternVi: "Hành động lịch sự hằng ngày",
    beforeJp: "毎晩、寝る前に本を",
    afterJp: "。",
    beforeHira: "まいばん、ねる まえに ほんを ",
    afterHira: "。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読みます",
    answerHira: "よみます",
    distractors: [
      { jp: "読むます", hira: "よむます", note: "Chưa chuyển む → み" },
      { jp: "読めます", hira: "よめます", note: "Thể Khả năng" },
      { jp: "読んでいます", hira: "よんでいます", note: "Thể ています" },
    ],
    translationVi: "Mỗi tối tôi đều đọc sách trước khi đi ngủ.",
    explanation:
      "Động từ nhóm I 読む chuyển hàng う → hàng い (む → み) + ます thành 読みます (よみます).",
  },
  {
    id: "masu-10",
    form: "masu",
    pattern: "V(bỏ ます) + たいです",
    patternVi: "Muốn làm gì",
    beforeJp: "日本の友達に",
    afterJp: "たいです。",
    beforeHira: "にほんの ともだちに ",
    afterHira: " たいです。",
    verbDict: "会う",
    verbKana: "あう",
    verbMeaning: "gặp",
    verbGroup: "I",
    answerJp: "会い",
    answerHira: "あい",
    distractors: [
      { jp: "会う", hira: "あう", note: "Thể Từ điển" },
      { jp: "会わ", hira: "あわ", note: "Gốc ない" },
      { jp: "会って", hira: "あって", note: "Thể て" },
    ],
    translationVi: "Tôi muốn gặp người bạn Nhật Bản.",
    explanation:
      "～たいです đi sau gốc bỏ ます. Nhóm I 会う → đổi う → い thành 会い (あい) + たいです.",
  },
  {
    id: "masu-11",
    form: "masu",
    pattern: "V(bỏ ます) + ましょうか",
    patternVi: "Để tôi làm giúp nhé",
    beforeJp: "重いですね。荷物を",
    afterJp: "か。",
    beforeHira: "おもいですね。にもつを ",
    afterHira: "か。",
    verbDict: "持つ",
    verbKana: "もつ",
    verbMeaning: "cầm, mang",
    verbGroup: "I",
    answerJp: "持ちましょう",
    answerHira: "もちましょう",
    distractors: [
      { jp: "持つましょう", hira: "もつましょう", note: "Chưa đổi つ → ち" },
      { jp: "持ってましょう", hira: "もってましょう", note: "Sai dạng" },
      { jp: "持たましょう", hira: "もたましょう", note: "Nhầm hàng あ" },
    ],
    translationVi: "Trông nặng quá nhỉ. Để tôi xách giúp hành lý cho nhé?",
    explanation:
      "Mẫu đề nghị giúp đỡ ～ましょうか dùng gốc bỏ ます + ましょうか. Nhóm I 持つ → つ → ち thành 持ちましょう (もちましょう).",
  },
  {
    id: "masu-12",
    form: "masu",
    pattern: "V(ます形) — Giao tiếp lịch sự",
    patternVi: "Động từ nhóm I đặc biệt đuôi る",
    beforeJp: "今日は6時に家へ",
    afterJp: "。",
    beforeHira: "きょうは ろくじに いえへ ",
    afterHira: "。",
    verbDict: "帰る",
    verbKana: "かえる",
    verbMeaning: "trở về",
    verbGroup: "I",
    answerJp: "帰ります",
    answerHira: "かえります",
    distractors: [
      { jp: "帰ます", hira: "かえます", note: "Chia nhầm sang nhóm II" },
      { jp: "帰るます", hira: "かえるます", note: "Sai quy tắc" },
      { jp: "帰れます", hira: "かえれます", note: "Thể Khả năng" },
    ],
    translationVi: "Hôm nay 6 giờ tôi sẽ về nhà.",
    explanation:
      "Chú ý ngoại lệ quan trọng! 帰る (かえる) tuy kết thúc bằng -eru nhưng thuộc NHÓM I, nên chia Thể ます thành 帰ります (かえります).",
  },
  {
    id: "masu-13",
    form: "masu",
    pattern: "V(bỏ ます) + にくいです",
    patternVi: "Khó làm gì",
    beforeJp: "この靴は小さくて",
    afterJp: "にくいです。",
    beforeHira: "この くつは ちいさくて ",
    afterHira: " にくいです。",
    verbDict: "歩く",
    verbKana: "あるく",
    verbMeaning: "đi bộ",
    verbGroup: "I",
    answerJp: "歩き",
    answerHira: "あるき",
    distractors: [
      { jp: "歩く", hira: "あるく", note: "Thể Từ điển" },
      { jp: "歩いて", hira: "あるいて", note: "Thể て" },
      { jp: "歩か", hira: "あるか", note: "Gốc ない" },
    ],
    translationVi: "Đôi giày này nhỏ nên rất khó đi lại.",
    explanation:
      "～にくい (khó làm) nối với gốc bỏ ます. Nhóm I 歩く → 歩きます → 歩き (あるき).",
  },
  {
    id: "masu-14",
    form: "masu",
    pattern: "V(bỏ ます) + に行きます",
    patternVi: "Đi để làm gì",
    beforeJp: "デパートへ服を",
    afterJp: "に行きます。",
    beforeHira: "でぱーとへ ふくを ",
    afterHira: " に いきます。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買い",
    answerHira: "かい",
    distractors: [
      { jp: "買う", hira: "かう", note: "Thể Từ điển" },
      { jp: "買って", hira: "かって", note: "Thể て" },
      { jp: "買わ", hira: "かわ", note: "Gốc ない" },
    ],
    translationVi: "Tôi đi đến trung tâm thương mại để mua quần áo.",
    explanation:
      "Mẫu chỉ mục đích V(bỏ ます) + に行きます. Nhóm I 買う → 買います → bỏ ます còn 買い (かい).",
  },
  {
    id: "masu-15",
    form: "masu",
    pattern: "V(bỏ ます) + ながら",
    patternVi: "Vừa làm A vừa làm B",
    beforeJp: "コーヒーを",
    afterJp: "ながら、友達と話しました。",
    beforeHira: "こーひーを ",
    afterHira: " ながら、ともだちと はなしました。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲み",
    answerHira: "のみ",
    distractors: [
      { jp: "飲む", hira: "のむ", note: "Thể Từ điển" },
      { jp: "飲んで", hira: "のんで", note: "Thể て" },
      { jp: "飲んだ", hira: "のんだ", note: "Thể た" },
    ],
    translationVi: "Tôi đã vừa uống cà phê vừa trò chuyện với bạn.",
    explanation:
      "Trước ～ながら luôn dùng gốc bỏ ます. Nhóm I 飲む → 飲みます → 飲み (のみ).",
  },
  {
    id: "masu-16",
    form: "masu",
    pattern: "V(bỏ ます) + たいです",
    patternVi: "Muốn làm gì",
    beforeJp: "夏休みに北海道へ",
    afterJp: "たいです。",
    beforeHira: "なつやすみに ほっかいどうへ ",
    afterHira: " たいです。",
    verbDict: "旅行する",
    verbKana: "りょこうする",
    verbMeaning: "du lịch",
    verbGroup: "III",
    answerJp: "旅行し",
    answerHira: "りょこうし",
    distractors: [
      { jp: "旅行する", hira: "りょこうする", note: "Thể Từ điển" },
      { jp: "旅行して", hira: "りょこうして", note: "Thể て" },
      { jp: "旅行さ", hira: "りょこうさ", note: "Sai gốc" },
    ],
    translationVi: "Kỳ nghỉ hè tôi muốn đi du lịch Hokkaido.",
    explanation:
      "Động từ nhóm III 旅行する → 旅行します → bỏ ます còn 旅行し (りょこうし) + たいです.",
  },
  {
    id: "masu-17",
    form: "masu",
    pattern: "V(ます形) — Giao tiếp lịch sự",
    patternVi: "Động từ nhóm I đặc biệt đuôi る",
    beforeJp: "お風呂に",
    afterJp: "。",
    beforeHira: "おふろに ",
    afterHira: "。",
    verbDict: "入る",
    verbKana: "はいる",
    verbMeaning: "vào (bồn tắm)",
    verbGroup: "I",
    answerJp: "入ります",
    answerHira: "はいります",
    distractors: [
      { jp: "入ます", hira: "はいます", note: "Chia nhầm sang nhóm II" },
      { jp: "入るます", hira: "はいるます", note: "Quên chia đuôi" },
      { jp: "入れます", hira: "はいれます", note: "Thể Khả năng" },
    ],
    translationVi: "Tôi đi tắm (vào bồn tắm).",
    explanation:
      "入る (はいる) là động từ NHÓM I đặc biệt (đuôi -iru nhưng chia theo nhóm I): る → り + ます → 入ります (はいります).",
  },
  {
    id: "masu-18",
    form: "masu",
    pattern: "V(bỏ ます) + ましょう",
    patternVi: "Cùng làm gì nhé",
    beforeJp: "少し疲れましたね。10分ぐらい",
    afterJp: "。",
    beforeHira: "すこし つかれましたね。じゅっぷんぐらい ",
    afterHira: "。",
    verbDict: "休む",
    verbKana: "やすむ",
    verbMeaning: "nghỉ ngơi",
    verbGroup: "I",
    answerJp: "休みましょう",
    answerHira: "やすみましょう",
    distractors: [
      { jp: "休むましょう", hira: "やすむましょう", note: "Chưa đổi む → み" },
      { jp: "休んでましょう", hira: "やすんでましょう", note: "Sai mẫu câu" },
      { jp: "休みましょうか", hira: "やすみましょうか", note: "Câu hỏi nhưng cuối câu là dấu chấm" },
    ],
    translationVi: "Hơi mệt rồi nhỉ. Chúng ta cùng nghỉ khoảng 10 phút nhé.",
    explanation:
      "Mẫu rủ rê lịch sự ～ましょう gắn sau gốc bỏ ます. Nhóm I 休む → 休み + ましょう thành 休みましょう (やすみましょう).",
  },

  // =========================================================
  // 3. THỂ ない (nai — ない形) — 16 câu
  // =========================================================
  {
    id: "nai-1",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "ここで写真を",
    afterJp: "でください。",
    beforeHira: "ここで しゃしんを ",
    afterHira: " でください。",
    verbDict: "撮る",
    verbKana: "とる",
    verbMeaning: "chụp ảnh",
    verbGroup: "I",
    answerJp: "撮らない",
    answerHira: "とらない",
    distractors: [
      { jp: "撮ない", hira: "とない", note: "Nhầm nhóm II" },
      { jp: "撮るない", hira: "とるない", note: "Chưa chuyển hàng あ" },
      { jp: "撮ってない", hira: "とってない", note: "Sai cấu trúc" },
    ],
    translationVi: "Xin đừng chụp ảnh ở đây.",
    explanation:
      "Mẫu nhờ vả phủ định Vない + でください. Động từ nhóm I 撮る → chuyển る → ら + ない thành 撮らない (とらない).",
  },
  {
    id: "nai-2",
    form: "nai",
    pattern: "V(ない bỏ い) + ければなりません",
    patternVi: "Phải làm gì",
    beforeJp: "毎日、薬を",
    afterJp: "なりません。",
    beforeHira: "まいにち、くすりを ",
    afterHira: " なりません。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲まなければ",
    answerHira: "のまなければ",
    distractors: [
      { jp: "飲むなければ", hira: "のむなければ", note: "Chưa chia sang hàng あ" },
      { jp: "飲みなければ", hira: "のみなければ", note: "Nhầm hàng い" },
      { jp: "飲んでなければ", hira: "のんでなければ", note: "Sai thể" },
    ],
    translationVi: "Mỗi ngày tôi đều phải uống thuốc.",
    explanation:
      "Từ Thể ない 飲まない → bỏ い + ければなりません thành 飲まなければなりません (のまなければなりません).",
  },
  {
    id: "nai-3",
    form: "nai",
    pattern: "V(ない bỏ い) + くてもいいです",
    patternVi: "Không cần làm cũng được",
    beforeJp: "明日は学校へ",
    afterJp: "いいです。",
    beforeHira: "あしたは がっこうへ ",
    afterHira: " いいです。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来なくても",
    answerHira: "こなくても",
    distractors: [
      { jp: "きなくても", hira: "きなくても", note: "Sai cách đọc (phải là こ)" },
      { jp: "来るなくても", hira: "くるなくても", note: "Chưa chia nhóm III" },
      { jp: "来ないても", hira: "こないても", note: "Quên đổi い → く" },
    ],
    translationVi: "Ngày mai không cần đến trường cũng được.",
    explanation:
      "Nhóm III 来る (くる) chia Thể ない là 来ない (こない) → bỏ い + くてもいいです thành 来なくてもいいです (こなくてもいいです).",
  },
  {
    id: "nai-4",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "危ないですから、ここに",
    afterJp: "でください。",
    beforeHira: "あぶないですから、ここに ",
    afterHira: " でください。",
    verbDict: "入る",
    verbKana: "はいる",
    verbMeaning: "vào",
    verbGroup: "I",
    answerJp: "入らない",
    answerHira: "はいらない",
    distractors: [
      { jp: "入ない", hira: "はいない", note: "Chia nhầm nhóm II" },
      { jp: "入るない", hira: "はいるない", note: "Chưa đổi る → ら" },
      { jp: "入ってない", hira: "はいってない", note: "Sai thể" },
    ],
    translationVi: "Vì nguy hiểm nên xin đừng vào đây.",
    explanation:
      "入る là động từ nhóm I đặc biệt → る → ら + ない thành 入らない (はいらない) + でください.",
  },
  {
    id: "nai-5",
    form: "nai",
    pattern: "V(ない形) — Đuôi う → わ",
    patternVi: "Phủ định thân mật (ngoại lệ đuôi う)",
    beforeJp: "高いから、このバッグは",
    afterJp: "。",
    beforeHira: "たかいから、この ばっぐは ",
    afterHira: "。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買わない",
    answerHira: "かわない",
    distractors: [
      { jp: "買あない", hira: "かあない", note: "Sai quy tắc (う phải thành わ)" },
      { jp: "買いない", hira: "かいない", note: "Nhầm hàng い" },
      { jp: "買うない", hira: "かうない", note: "Chưa chia thể ない" },
    ],
    translationVi: "Vì đắt nên tớ không mua cái túi này đâu.",
    explanation:
      "Ngoại lệ cực kỳ quan trọng của Nhóm I: động từ kết thúc bằng う chuyển thành わ + ない (KHÔNG phải あ). 買う → 買わない (かわない).",
  },
  {
    id: "nai-6",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "パスポートを",
    afterJp: "でください。",
    beforeHira: "ぱすぽーとを ",
    afterHira: " でください。",
    verbDict: "忘れる",
    verbKana: "わすれる",
    verbMeaning: "quên",
    verbGroup: "II",
    answerJp: "忘れない",
    answerHira: "わすれない",
    distractors: [
      { jp: "忘れらない", hira: "わすれらない", note: "Nhầm sang nhóm I" },
      { jp: "忘れるない", hira: "わすれるない", note: "Quên bỏ る" },
      { jp: "忘れてない", hira: "わすれてない", note: "Sai dạng" },
    ],
    translationVi: "Xin đừng quên hộ chiếu nhé.",
    explanation:
      "Động từ nhóm II 忘れる → bỏ る + ない thành 忘れない (わすれない) + でください.",
  },
  {
    id: "nai-7",
    form: "nai",
    pattern: "V(ない bỏ い) + ければなりません",
    patternVi: "Phải làm gì",
    beforeJp: "金曜日までにレポートを",
    afterJp: "なりません。",
    beforeHira: "きんようびまでに れぽーとを ",
    afterHira: " なりません。",
    verbDict: "出す",
    verbKana: "だす",
    verbMeaning: "nộp",
    verbGroup: "I",
    answerJp: "出さなければ",
    answerHira: "ださなければ",
    distractors: [
      { jp: "出しなければ", hira: "だしなければ", note: "Nhầm hàng い" },
      { jp: "出すなければ", hira: "だすなければ", note: "Chưa đổi す → さ" },
      { jp: "出なければ", hira: "でなければ", note: "Nhầm sang động từ 出る" },
    ],
    translationVi: "Tôi phải nộp báo cáo trước thứ Sáu.",
    explanation:
      "Động từ nhóm I 出す → 出さない → đổi い thành ければなりません → 出さなければなりません (ださなければなりません).",
  },
  {
    id: "nai-8",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "大丈夫ですから、",
    afterJp: "でください。",
    beforeHira: "だいじょうぶですから、",
    afterHira: " でください。",
    verbDict: "心配する",
    verbKana: "しんぱいする",
    verbMeaning: "lo lắng",
    verbGroup: "III",
    answerJp: "心配しない",
    answerHira: "しんぱいしない",
    distractors: [
      { jp: "心配すらない", hira: "しんぱいすらない", note: "Chia sai nhóm III" },
      { jp: "心配するない", hira: "しんぱいするない", note: "Sai thể" },
      { jp: "心配さない", hira: "しんぱいさない", note: "Sai gốc する" },
    ],
    translationVi: "Không sao đâu nên xin đừng lo lắng nhé.",
    explanation:
      "Động từ nhóm III 心配する chia Thể ない là 心配しない (しんぱいしない) + でください.",
  },
  {
    id: "nai-9",
    form: "nai",
    pattern: "V(ない bỏ い) + くてもいいです",
    patternVi: "Không cần làm cũng được",
    beforeJp: "急いでいませんから、",
    afterJp: "いいですよ。",
    beforeHira: "いそいでいませんから、",
    afterHira: " いいですよ。",
    verbDict: "急ぐ",
    verbKana: "いそぐ",
    verbMeaning: "vội vàng",
    verbGroup: "I",
    answerJp: "急がなくても",
    answerHira: "いそがなくても",
    distractors: [
      { jp: "急ぎなくても", hira: "いそぎなくても", note: "Nhầm hàng い" },
      { jp: "急ぐなくても", hira: "いそぐなくても", note: "Chưa chuyển ぐ → が" },
      { jp: "急いないても", hira: "いそいないても", note: "Sai biến đổi" },
    ],
    translationVi: "Không vội đâu nên bạn không cần phải vội vàng cũng được.",
    explanation:
      "Nhóm I 急ぐ → 急がない → bỏ い + くてもいいです → 急がなくてもいいです (いそがなくてもいいです).",
  },
  {
    id: "nai-10",
    form: "nai",
    level: "N4",
    pattern: "V1ない + で、V2",
    patternVi: "Làm B mà không làm A",
    beforeJp: "辞書を",
    afterJp: "、新聞を読みます。",
    beforeHira: "じしょを ",
    afterHira: "、しんぶんを よみます。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem, tra",
    verbGroup: "II",
    answerJp: "見ないで",
    answerHira: "みないで",
    distractors: [
      { jp: "見らないで", hira: "みらないで", note: "Nhầm sang nhóm I" },
      { jp: "見てないで", hira: "みてないで", note: "Sai mẫu" },
      { jp: "見るないで", hira: "みるないで", note: "Quên bỏ る" },
    ],
    translationVi: "Tôi đọc báo mà không tra từ điển.",
    explanation:
      "Mẫu V1ないで、V2 (làm V2 mà không làm V1). Nhóm II 見る → 見ない → 見ないで (みないで).",
  },
  {
    id: "nai-11",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "図書館で大きい声で",
    afterJp: "でください。",
    beforeHira: "としょかんで おおきい こえで ",
    afterHira: " でください。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói chuyện",
    verbGroup: "I",
    answerJp: "話さない",
    answerHira: "はなさない",
    distractors: [
      { jp: "話しない", hira: "はなしない", note: "Nhầm hàng い" },
      { jp: "話すない", hira: "はなすない", note: "Chưa đổi す → さ" },
      { jp: "話してない", hira: "はなしてない", note: "Sai thể" },
    ],
    translationVi: "Xin đừng nói chuyện lớn tiếng trong thư viện.",
    explanation:
      "Nhóm I 話す → đổi す → さ + ない thành 話さない (はなさない) + でください.",
  },
  {
    id: "nai-12",
    form: "nai",
    pattern: "V(ない bỏ い) + ければなりません",
    patternVi: "Phải làm gì",
    beforeJp: "雨が降っていますから、傘を",
    afterJp: "なりません。",
    beforeHira: "あめが ふっていますから、かさを ",
    afterHira: " なりません。",
    verbDict: "持つ",
    verbKana: "もつ",
    verbMeaning: "mang theo",
    verbGroup: "I",
    answerJp: "持たなければ",
    answerHira: "もたなければ",
    distractors: [
      { jp: "持ちなければ", hira: "もちなければ", note: "Nhầm hàng い" },
      { jp: "持つなければ", hira: "もつなければ", note: "Chưa đổi つ → た" },
      { jp: "持ってなければ", hira: "もってなければ", note: "Sai thể" },
    ],
    translationVi: "Vì trời đang mưa nên tôi phải mang theo ô.",
    explanation:
      "Nhóm I 持つ → つ → た + ない thành 持たない → đổi い thành ければなりません → 持たなければなりません (もたなければなりません).",
  },
  {
    id: "nai-13",
    form: "nai",
    pattern: "V(ない形) — Ngoại lệ ある",
    patternVi: "Phủ định của động từ ある",
    beforeJp: "今、お金がぜんぜん",
    afterJp: "。",
    beforeHira: "いま、おかねが ぜんぜん ",
    afterHira: "。",
    verbDict: "ある",
    verbKana: "ある",
    verbMeaning: "có (vật)",
    verbGroup: "I",
    answerJp: "ない",
    answerHira: "ない",
    distractors: [
      { jp: "あらない", hira: "あらない", note: "Ngoại lệ: không dùng あらない" },
      { jp: "あない", hira: "あない", note: "Sai dạng" },
      { jp: "あるない", hira: "あるない", note: "Sai dạng" },
    ],
    translationVi: "Bây giờ tớ chẳng có đồng tiền nào cả.",
    explanation:
      "Ngoại lệ đặc biệt duy nhất: động từ ある KHÔNG chia thành あらない mà thay hoàn toàn bằng tính từ ない (ない).",
  },
  {
    id: "nai-14",
    form: "nai",
    pattern: "V(ない形) + でください",
    patternVi: "Xin đừng làm gì",
    beforeJp: "ここに車を",
    afterJp: "でください。",
    beforeHira: "ここに くるまを ",
    afterHira: " でください。",
    verbDict: "止める",
    verbKana: "とめる",
    verbMeaning: "đỗ xe, dừng lại",
    verbGroup: "II",
    answerJp: "止めない",
    answerHira: "とめない",
    distractors: [
      { jp: "止めらない", hira: "とめらない", note: "Nhầm sang nhóm I" },
      { jp: "止めるない", hira: "とめるない", note: "Quên bỏ る" },
      { jp: "止まない", hira: "とまない", note: "Sai gốc động từ" },
    ],
    translationVi: "Xin đừng đỗ xe ở đây.",
    explanation:
      "止める (とめる — ngoại động từ nhóm II) chia Thể ない: bỏ る + ない thành 止めない (とめない).",
  },
  {
    id: "nai-15",
    form: "nai",
    pattern: "V(ない bỏ い) + くてもいいです",
    patternVi: "Không cần làm cũng được",
    beforeJp: "靴を",
    afterJp: "いいですよ。",
    beforeHira: "くつを ",
    afterHira: " いいですよ。",
    verbDict: "脱ぐ",
    verbKana: "ぬぐ",
    verbMeaning: "cởi (giày)",
    verbGroup: "I",
    answerJp: "脱がなくても",
    answerHira: "ぬがなくても",
    distractors: [
      { jp: "脱ぎなくても", hira: "ぬぎなくても", note: "Nhầm hàng い" },
      { jp: "脱ぐなくても", hira: "ぬぐなくても", note: "Chưa đổi ぐ → が" },
      { jp: "脱がないても", hira: "ぬがないても", note: "Quên đổi い → く" },
    ],
    translationVi: "Bạn không cần cởi giày cũng được đâu.",
    explanation:
      "Nhóm I 脱ぐ → 脱がない → bỏ い + くてもいいです thành 脱がなくてもいいです (ぬがなくてもいいです).",
  },
  {
    id: "nai-16",
    form: "nai",
    pattern: "V(ない形) + ほうがいいです",
    patternVi: "Không nên làm gì",
    beforeJp: "夜遅くにコーヒーを",
    afterJp: "ほうがいいですよ。",
    beforeHira: "よる おそくに こーひーを ",
    afterHira: " ほうがいいですよ。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲まない",
    answerHira: "のまない",
    distractors: [
      { jp: "飲みない", hira: "のみない", note: "Nhầm hàng い" },
      { jp: "飲むない", hira: "のむない", note: "Chưa chia thể ない" },
      { jp: "飲んでない", hira: "のんでない", note: "Sai thể" },
    ],
    translationVi: "Đêm khuya bạn không nên uống cà phê đâu.",
    explanation:
      "Lời khuyên 'không nên làm gì' dùng Vない + ほうがいいです. Nhóm I 飲む → む → ま + ない thành 飲まない (のまない).",
  },

  // =========================================================
  // 4. THỂ た (ta — た形) — 16 câu
  // =========================================================
  {
    id: "ta-1",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "富士山に",
    afterJp: "ことがあります。",
    beforeHira: "ふじさんに ",
    afterHira: " ことがあります。",
    verbDict: "登る",
    verbKana: "のぼる",
    verbMeaning: "leo (núi)",
    verbGroup: "I",
    answerJp: "登った",
    answerHira: "のぼった",
    distractors: [
      { jp: "登た", hira: "のぼた", note: "Nhầm sang nhóm II" },
      { jp: "登んだ", hira: "のぼんだ", note: "Sai âm tiện (る → った)" },
      { jp: "登る", hira: "のぼる", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đã từng leo núi Phú Sĩ.",
    explanation:
      "Mẫu câu diễn tả trải nghiệm ～たことがあります dùng Thể た. Nhóm I đuôi る → った: 登る → 登った (のぼった).",
  },
  {
    id: "ta-2",
    form: "ta",
    pattern: "V(た形) + ほうがいいです",
    patternVi: "Nên làm gì",
    beforeJp: "風邪をひいていますから、早く",
    afterJp: "ほうがいいですよ。",
    beforeHira: "かぜを ひいていますから、はやく ",
    afterHira: " ほうがいいですよ。",
    verbDict: "寝る",
    verbKana: "ねる",
    verbMeaning: "ngủ",
    verbGroup: "II",
    answerJp: "寝た",
    answerHira: "ねた",
    distractors: [
      { jp: "寝った", hira: "ねった", note: "Nhầm nhóm I" },
      { jp: "寝る", hira: "ねる", note: "Thể Từ điển (khuyên mạnh dùng た)" },
      { jp: "寝て", hira: "ねて", note: "Thể て" },
    ],
    translationVi: "Vì bạn đang bị cảm nên đi ngủ sớm thì hơn.",
    explanation:
      "Mẫu khuyên nhủ 'nên làm gì' là Vた + ほうがいいです. Nhóm II 寝る → bỏ る + た thành 寝た (ねた).",
  },
  {
    id: "ta-3",
    form: "ta",
    pattern: "V(た形) + り、V(た形) + りします",
    patternVi: "Lúc thì làm A, lúc thì làm B",
    beforeJp: "日曜日は本を",
    afterJp: "り、映画を見たりします。",
    beforeHira: "にちようびは ほんを ",
    afterHira: "り、えいがを みたりします。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読んだ",
    answerHira: "よんだ",
    distractors: [
      { jp: "読った", hira: "よった", note: "Sai âm tiện (む → んだ)" },
      { jp: "読いた", hira: "よいた", note: "Sai quy tắc đuôi む" },
      { jp: "読む", hira: "よむ", note: "Thể Từ điển" },
    ],
    translationVi: "Chủ nhật tôi lúc thì đọc sách, lúc thì xem phim.",
    explanation:
      "Mẫu liệt kê hành động ～たり～たり dùng Thể た + り. Nhóm I đuôi む → んだ: 読む → 読んだ (よんだ) + り.",
  },
  {
    id: "ta-4",
    form: "ta",
    pattern: "V(た形) + ことがあります — Ngoại lệ 行く",
    patternVi: "Đã từng đi đâu",
    beforeJp: "京都へ",
    afterJp: "ことがありますか。",
    beforeHira: "きょうとへ ",
    afterHira: " ことがありますか。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行った",
    answerHira: "いった",
    distractors: [
      { jp: "行いた", hira: "いいた", note: "Sai! 行く là ngoại lệ → 行った" },
      { jp: "行んだ", hira: "いんだ", note: "Sai âm tiện" },
      { jp: "行く", hira: "いく", note: "Thể Từ điển" },
    ],
    translationVi: "Bạn đã từng đến Kyoto bao giờ chưa?",
    explanation:
      "Ngoại lệ bắt buộc nhớ của Nhóm I: 行く KHÔNG đổi thành 行いた mà chia thành 行った (いった)!",
  },
  {
    id: "ta-5",
    form: "ta",
    level: "N4",
    pattern: "V(た形) + あとで",
    patternVi: "Sau khi làm gì",
    beforeJp: "仕事が",
    afterJp: "あとで、飲みに行きませんか。",
    beforeHira: "しごとが ",
    afterHira: " あとで、のみに いきませんか。",
    verbDict: "終わる",
    verbKana: "おわる",
    verbMeaning: "kết thúc",
    verbGroup: "I",
    answerJp: "終わった",
    answerHira: "おわった",
    distractors: [
      { jp: "終わる", hira: "おわる", note: "Thể Từ điển (sau khi phải dùng た)" },
      { jp: "終わた", hira: "おわた", note: "Nhầm nhóm II" },
      { jp: "終わって", hira: "おわって", note: "Thể て" },
    ],
    translationVi: "Sau khi xong việc, chúng ta đi uống nhé?",
    explanation:
      "Trái với Vる + 前に (trước khi), mẫu 'sau khi làm gì' luôn dùng Vた + あとで. Nhóm I 終わる → 終わった (おわった).",
  },
  {
    id: "ta-6",
    form: "ta",
    pattern: "V(た形) + ら (Điều kiện たら)",
    patternVi: "Khi nào / Nếu làm xong thì...",
    beforeJp: "駅に",
    afterJp: "ら、電話してください。",
    beforeHira: "えきに ",
    afterHira: "ら、でんわしてください。",
    verbDict: "着く",
    verbKana: "つく",
    verbMeaning: "đến nơi",
    verbGroup: "I",
    answerJp: "着いた",
    answerHira: "ついた",
    distractors: [
      { jp: "着った", hira: "つった", note: "Sai âm tiện (く → いた)" },
      { jp: "着いだ", hira: "ついだ", note: "Nhầm đuôi ぐ" },
      { jp: "着く", hira: "つく", note: "Thể Từ điển" },
    ],
    translationVi: "Khi nào đến ga thì hãy gọi điện cho tôi nhé.",
    explanation:
      "Mẫu ～たら cấu tạo từ Thể た + ら. Nhóm I đuôi く → いた: 着く → 着いた (ついた) + ら.",
  },
  {
    id: "ta-7",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "海で",
    afterJp: "ことがあります。",
    beforeHira: "うみで ",
    afterHira: " ことがあります。",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳いだ",
    answerHira: "およいだ",
    distractors: [
      { jp: "泳いた", hira: "およいた", note: "Thiếu biến âm đục (ぐ → いだ)" },
      { jp: "泳んだ", hira: "およんだ", note: "Sai âm tiện" },
      { jp: "泳った", hira: "およった", note: "Sai âm tiện" },
    ],
    translationVi: "Tôi đã từng bơi ở biển.",
    explanation:
      "Nhóm I đuôi ぐ (có tenten) chuyển thành いだ (cũng có tenten): 泳ぐ → 泳いだ (およいだ).",
  },
  {
    id: "ta-8",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "有名な歌手に",
    afterJp: "ことがあります。",
    beforeHira: "ゆうめいな かしゅに ",
    afterHira: " ことがあります。",
    verbDict: "会う",
    verbKana: "あう",
    verbMeaning: "gặp",
    verbGroup: "I",
    answerJp: "会った",
    answerHira: "あった",
    distractors: [
      { jp: "会いた", hira: "あいた", note: "Sai quy tắc đuôi う" },
      { jp: "会んだ", hira: "あんだ", note: "Sai quy tắc đuôi う" },
      { jp: "会う", hira: "あう", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đã từng gặp ca sĩ nổi tiếng.",
    explanation:
      "Nhóm I đuôi う → った: 会う → 会った (あった) + ことがあります.",
  },
  {
    id: "ta-9",
    form: "ta",
    pattern: "V(た形) + り、V(た形) + りします",
    patternVi: "Lúc thì làm A, lúc thì làm B",
    beforeJp: "公園で子供と",
    afterJp: "り、散歩したりしました。",
    beforeHira: "こうえんで こどもと ",
    afterHira: "り、さんぽしたりしました。",
    verbDict: "遊ぶ",
    verbKana: "あそぶ",
    verbMeaning: "chơi",
    verbGroup: "I",
    answerJp: "遊んだ",
    answerHira: "あそんだ",
    distractors: [
      { jp: "遊った", hira: "あそった", note: "Sai âm tiện (ぶ → んだ)" },
      { jp: "遊いた", hira: "あそいた", note: "Sai âm tiện" },
      { jp: "遊ぶ", hira: "あそぶ", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đã lúc thì chơi với con, lúc thì đi dạo ở công viên.",
    explanation:
      "Nhóm I đuôi む・ぶ・ぬ → んだ: 遊ぶ → 遊んだ (あそんだ) + り.",
  },
  {
    id: "ta-10",
    form: "ta",
    pattern: "V(た形) + ほうがいいです",
    patternVi: "Nên làm gì",
    beforeJp: "毎日、少しずつ漢字を",
    afterJp: "ほうがいいです。",
    beforeHira: "まいにち、すこしずつ かんじを ",
    afterHira: " ほうがいいです。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書いた",
    answerHira: "かいた",
    distractors: [
      { jp: "書った", hira: "かった", note: "Sai âm tiện (く → いた)" },
      { jp: "書いだ", hira: "かいだ", note: "Nhầm đuôi ぐ" },
      { jp: "書く", hira: "かく", note: "Thể Từ điển" },
    ],
    translationVi: "Mỗi ngày bạn nên viết chữ Hán một chút.",
    explanation:
      "Mẫu lời khuyên Vた + ほうがいいです. Nhóm I đuôi く → いた: 書く → 書いた (かいた).",
  },
  {
    id: "ta-11",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "納豆を",
    afterJp: "ことがありますか。",
    beforeHira: "なっとうを ",
    afterHira: " ことがありますか。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べた",
    answerHira: "たべた",
    distractors: [
      { jp: "食べった", hira: "たべった", note: "Nhầm nhóm I" },
      { jp: "食べる", hira: "たべる", note: "Thể Từ điển" },
      { jp: "食べて", hira: "たべて", note: "Thể て" },
    ],
    translationVi: "Bạn đã từng ăn đậu tương lên men Natto chưa?",
    explanation:
      "Nhóm II bỏ る + た: 食べる → 食べた (たべた) + ことがありますか.",
  },
  {
    id: "ta-12",
    form: "ta",
    pattern: "V(た形) + あとで",
    patternVi: "Sau khi làm gì",
    beforeJp: "先生と",
    afterJp: "あとで、決めましょう。",
    beforeHira: "せんせいと ",
    afterHira: " あとで、きめましょう。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói chuyện",
    verbGroup: "I",
    answerJp: "話した",
    answerHira: "はなした",
    distractors: [
      { jp: "話った", hira: "はなった", note: "Sai quy tắc đuôi す" },
      { jp: "話いた", hira: "はないた", note: "Sai quy tắc đuôi す" },
      { jp: "話す", hira: "はなす", note: "Thể Từ điển" },
    ],
    translationVi: "Sau khi nói chuyện với thầy giáo rồi chúng ta hãy quyết định nhé.",
    explanation:
      "Nhóm I đuôi す → した: 話す → 話した (はなした) + あとで.",
  },
  {
    id: "ta-13",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "冬の北海道へ",
    afterJp: "ことがあります。",
    beforeHira: "ふゆの ほっかいどうへ ",
    afterHira: " ことがあります。",
    verbDict: "旅行する",
    verbKana: "りょこうする",
    verbMeaning: "du lịch",
    verbGroup: "III",
    answerJp: "旅行した",
    answerHira: "りょこうした",
    distractors: [
      { jp: "旅行すった", hira: "りょこうすった", note: "Chia sai nhóm III" },
      { jp: "旅行する", hira: "りょこうする", note: "Thể Từ điển" },
      { jp: "旅行して", hira: "りょこうして", note: "Thể て" },
    ],
    translationVi: "Tôi đã từng đi du lịch Hokkaido vào mùa đông.",
    explanation:
      "Động từ nhóm III する chia Thể た là した: 旅行する → 旅行した (りょこうした).",
  },
  {
    id: "ta-14",
    form: "ta",
    pattern: "V(た形) + ことがあります",
    patternVi: "Đã từng làm gì",
    beforeJp: "前にこの店に",
    afterJp: "ことがあります。",
    beforeHira: "まえに この みせに ",
    afterHira: " ことがあります。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来た",
    answerHira: "きた",
    distractors: [
      { jp: "くた", hira: "くた", note: "Sai cách đọc (phải là きた)" },
      { jp: "来った", hira: "くった", note: "Chia sai nhóm III" },
      { jp: "来る", hira: "くる", note: "Thể Từ điển" },
    ],
    translationVi: "Trước đây tôi đã từng đến cửa hàng này rồi.",
    explanation:
      "Động từ bất quy tắc nhóm III 来る (くる) chuyển sang Thể た đọc là 来た (きた).",
  },
  {
    id: "ta-15",
    form: "ta",
    pattern: "V(た形) + ばかりです",
    patternVi: "Vừa mới làm xong",
    beforeJp: "さっき昼ごはんを",
    afterJp: "ばかりです。",
    beforeHira: "さっき ひるごはんを ",
    afterHira: " ばかりです。",
    verbDict: "作る",
    verbKana: "つくる",
    verbMeaning: "nấu, làm",
    verbGroup: "I",
    answerJp: "作った",
    answerHira: "つくった",
    distractors: [
      { jp: "作た", hira: "つくた", note: "Nhầm nhóm II" },
      { jp: "作んだ", hira: "つくんだ", note: "Sai âm tiện" },
      { jp: "作る", hira: "つくる", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi vừa mới nấu xong bữa trưa lúc nãy.",
    explanation:
      "Mẫu Vた + ばかりです (vừa mới làm xong). Nhóm I đuôi る → った: 作る → 作った (つくった).",
  },
  {
    id: "ta-16",
    form: "ta",
    pattern: "V(た形) + ほうがいいです",
    patternVi: "Nên làm gì",
    beforeJp: "もう少し",
    afterJp: "ほうがいいですよ。",
    beforeHira: "もう すこし ",
    afterHira: " ほうがいいですよ。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待った",
    answerHira: "まった",
    distractors: [
      { jp: "待いた", hira: "まいた", note: "Sai quy tắc đuôi つ" },
      { jp: "待んだ", hira: "まんだ", note: "Sai quy tắc đuôi つ" },
      { jp: "待つ", hira: "まつ", note: "Thể Từ điển" },
    ],
    translationVi: "Bạn nên đợi thêm một chút nữa thì hơn.",
    explanation:
      "Nhóm I đuôi つ → った: 待つ → 待った (まった) + ほうがいいです.",
  },

  // =========================================================
  // 5. THỂ て (te — て形) — 16 câu
  // =========================================================
  {
    id: "te-1",
    form: "te",
    pattern: "V(て形) + ください",
    patternVi: "Xin vui lòng làm gì",
    beforeJp: "すみません、ちょっと",
    afterJp: "ください。",
    beforeHira: "すみません、ちょっと ",
    afterHira: " ください。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待って",
    answerHira: "まって",
    distractors: [
      { jp: "待いて", hira: "まいて", note: "Sai âm tiện (つ → って)" },
      { jp: "待んで", hira: "まんで", note: "Sai âm tiện" },
      { jp: "待つ", hira: "まつ", note: "Thể Từ điển" },
    ],
    translationVi: "Xin lỗi, vui lòng đợi một chút ạ.",
    explanation:
      "Mẫu nhờ vả lịch sự Vて + ください. Nhóm I đuôi う・つ・る → って: 待つ → 待って (まって).",
  },
  {
    id: "te-2",
    form: "te",
    pattern: "V(て形) + います",
    patternVi: "Đang diễn ra",
    beforeJp: "今、外は雨が",
    afterJp: "います。",
    beforeHira: "いま、そとは あめが ",
    afterHira: " います。",
    verbDict: "降る",
    verbKana: "ふる",
    verbMeaning: "rơi (mưa, tuyết)",
    verbGroup: "I",
    answerJp: "降って",
    answerHira: "ふって",
    distractors: [
      { jp: "降て", hira: "ふて", note: "Nhầm nhóm II" },
      { jp: "降んで", hira: "ふんで", note: "Sai âm tiện" },
      { jp: "降る", hira: "ふる", note: "Thể Từ điển" },
    ],
    translationVi: "Bây giờ bên ngoài trời đang mưa.",
    explanation:
      "Mẫu tiếp diễn Vて + います. Nhóm I đuôi る → って: 降る → 降って (ふって).",
  },
  {
    id: "te-3",
    form: "te",
    pattern: "V(て形) + もいいですか",
    patternVi: "Xin phép làm gì có được không?",
    beforeJp: "暑いですね。窓を",
    afterJp: "もいいですか。",
    beforeHira: "あついですね。まどを ",
    afterHira: " も いいですか。",
    verbDict: "開ける",
    verbKana: "あける",
    verbMeaning: "mở",
    verbGroup: "II",
    answerJp: "開けて",
    answerHira: "あけて",
    distractors: [
      { jp: "開けって", hira: "あけって", note: "Nhầm nhóm I" },
      { jp: "開ける", hira: "あける", note: "Thể Từ điển" },
      { jp: "開けた", hira: "あけた", note: "Thể た" },
    ],
    translationVi: "Nóng quá nhỉ. Tôi mở cửa sổ được không?",
    explanation:
      "Mẫu xin phép Vて + もいいですか. Động từ nhóm II 開ける → bỏ る + て thành 開けて (あけて).",
  },
  {
    id: "te-4",
    form: "te",
    pattern: "V(て形) + はいけません",
    patternVi: "Không được phép làm gì",
    beforeJp: "この部屋でタバコを",
    afterJp: "はいけません。",
    beforeHira: "この へやで たばこを ",
    afterHira: " は いけません。",
    verbDict: "吸う",
    verbKana: "すう",
    verbMeaning: "hút (thuốc)",
    verbGroup: "I",
    answerJp: "吸って",
    answerHira: "すって",
    distractors: [
      { jp: "吸いて", hira: "すいて", note: "Sai âm tiện (う → って)" },
      { jp: "吸んで", hira: "すんで", note: "Sai âm tiện" },
      { jp: "吸う", hira: "すう", note: "Thể Từ điển" },
    ],
    translationVi: "Không được hút thuốc trong căn phòng này.",
    explanation:
      "Mẫu cấm đoán quy định Vて + はいけません. Nhóm I đuôi う → って: 吸う → 吸って (すって).",
  },
  {
    id: "te-5",
    form: "te",
    pattern: "V(て形) + ください",
    patternVi: "Hãy làm gì",
    beforeJp: "ここに名前と住所を",
    afterJp: "ください。",
    beforeHira: "ここに なまえと じゅうしょを ",
    afterHira: " ください。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書いて",
    answerHira: "かいて",
    distractors: [
      { jp: "書って", hira: "かって", note: "Sai âm tiện (く → いて)" },
      { jp: "書いで", hira: "かいで", note: "Nhầm đuôi ぐ" },
      { jp: "書く", hira: "かく", note: "Thể Từ điển" },
    ],
    translationVi: "Xin hãy viết tên và địa chỉ vào đây.",
    explanation:
      "Nhóm I đuôi く → いて: 書く → 書いて (かいて) + ください.",
  },
  {
    id: "te-6",
    form: "te",
    pattern: "V(て形) + から — Ngoại lệ 行く",
    patternVi: "Sau khi làm A thì làm B",
    beforeJp: "スーパーへ",
    afterJp: "から、料理を作ります。",
    beforeHira: "すーぱーへ ",
    afterHira: " から、りょうりを つくります。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行って",
    answerHira: "いって",
    distractors: [
      { jp: "行いて", hira: "いいて", note: "Ngoại lệ: 行く phải là 行って" },
      { jp: "行んで", hira: "いんで", note: "Sai âm tiện" },
      { jp: "行く", hira: "いく", note: "Thể Từ điển" },
    ],
    translationVi: "Sau khi đi siêu thị xong, tôi sẽ nấu ăn.",
    explanation:
      "Mẫu nối trình tự Vて + から. Nhớ ngoại lệ 行く → 行って (いって) (KHÔNG phải 行いて).",
  },
  {
    id: "te-7",
    form: "te",
    pattern: "V(て形) + います",
    patternVi: "Đang làm gì",
    beforeJp: "妹は部屋で漫画を",
    afterJp: "います。",
    beforeHira: "いもうとは へやで まんがを ",
    afterHira: " います。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読んで",
    answerHira: "よんで",
    distractors: [
      { jp: "読って", hira: "よって", note: "Sai âm tiện (む → んで)" },
      { jp: "読いて", hira: "よいて", note: "Sai âm tiện" },
      { jp: "読んて", hira: "よんて", note: "Quên biến âm đục で" },
    ],
    translationVi: "Em gái tôi đang đọc truyện tranh trong phòng.",
    explanation:
      "Nhóm I đuôi む・ぶ・ぬ → んで (có tenten): 読む → 読んで (よんで) + います.",
  },
  {
    id: "te-8",
    form: "te",
    pattern: "V(て形) + ください",
    patternVi: "Hãy làm gì",
    beforeJp: "もう少しゆっくり",
    afterJp: "ください。",
    beforeHira: "もう すこし ゆっくり ",
    afterHira: " ください。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話して",
    answerHira: "はなして",
    distractors: [
      { jp: "話って", hira: "はなって", note: "Sai quy tắc đuôi す" },
      { jp: "話いて", hira: "はないて", note: "Sai quy tắc đuôi す" },
      { jp: "話す", hira: "はなす", note: "Thể Từ điển" },
    ],
    translationVi: "Xin hãy nói chậm hơn một chút ạ.",
    explanation:
      "Nhóm I đuôi す → して: 話す → 話して (はなして) + ください.",
  },
  {
    id: "te-9",
    form: "te",
    pattern: "V(て形) + います",
    patternVi: "Đang làm gì",
    beforeJp: "山田さんはプールで",
    afterJp: "います。",
    beforeHira: "やまださんは ぷーるで ",
    afterHira: " います。",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳いで",
    answerHira: "およいで",
    distractors: [
      { jp: "泳いて", hira: "およいて", note: "Quên tenten (ぐ → いで)" },
      { jp: "泳んで", hira: "およんで", note: "Sai âm tiện" },
      { jp: "泳って", hira: "およって", note: "Sai âm tiện" },
    ],
    translationVi: "Anh Yamada đang bơi ở bể bơi.",
    explanation:
      "Nhóm I đuôi ぐ → いで (giữ biến âm đục): 泳ぐ → 泳いで (およいで) + います.",
  },
  {
    id: "te-10",
    form: "te",
    pattern: "V(て形) + ください",
    patternVi: "Xin hãy làm gì",
    beforeJp: "明日、9時にここへ",
    afterJp: "ください。",
    beforeHira: "あした、くじに ここへ ",
    afterHira: " ください。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来て",
    answerHira: "きて",
    distractors: [
      { jp: "くて", hira: "くて", note: "Sai cách đọc (phải là きて)" },
      { jp: "来って", hira: "くって", note: "Chia sai nhóm III" },
      { jp: "来る", hira: "くる", note: "Thể Từ điển" },
    ],
    translationVi: "Ngày mai 9 giờ xin hãy đến đây nhé.",
    explanation:
      "Nhóm III 来る (くる) chia Thể て là 来て (きて) + ください.",
  },
  {
    id: "te-11",
    form: "te",
    pattern: "V(て形) + います",
    patternVi: "Trạng thái kết quả",
    beforeJp: "姉はもう",
    afterJp: "います。",
    beforeHira: "あねは もう ",
    afterHira: " います。",
    verbDict: "結婚する",
    verbKana: "けっこんする",
    verbMeaning: "kết hôn",
    verbGroup: "III",
    answerJp: "結婚して",
    answerHira: "けっこんして",
    distractors: [
      { jp: "結婚すって", hira: "けっこんすって", note: "Chia sai nhóm III" },
      { jp: "結婚する", hira: "けっこんする", note: "Thể Từ điển" },
      { jp: "結婚した", hira: "けっこんした", note: "Thể た" },
    ],
    translationVi: "Chị gái tôi đã kết hôn rồi.",
    explanation:
      "Vて + います còn diễn tả trạng thái đang tồn tại (đã kết hôn). Nhóm III 結婚する → 結婚して (けっこんして).",
  },
  {
    id: "te-12",
    form: "te",
    pattern: "V(て形) + もいいですか",
    patternVi: "Xin phép làm gì",
    beforeJp: "この辞書を",
    afterJp: "もいいですか。",
    beforeHira: "この じしょを ",
    afterHira: " も いいですか。",
    verbDict: "借りる",
    verbKana: "かりる",
    verbMeaning: "mượn",
    verbGroup: "II",
    answerJp: "借りて",
    answerHira: "かりて",
    distractors: [
      { jp: "借りって", hira: "かりって", note: "Nhầm sang nhóm I" },
      { jp: "借りる", hira: "かりる", note: "Thể Từ điển" },
      { jp: "借りた", hira: "かりた", note: "Thể た" },
    ],
    translationVi: "Tôi mượn quyển từ điển này được không?",
    explanation:
      "借りる (かりる) là động từ NHÓM II (đuôi -iru) → bỏ る + て thành 借りて (かりて).",
  },
  {
    id: "te-13",
    form: "te",
    pattern: "V(て形) + Nối hành động",
    patternVi: "Làm A rồi làm B",
    beforeJp: "駅で電車を",
    afterJp: "、会社まで歩きます。",
    beforeHira: "えきで でんしゃを ",
    afterHira: "、かいしゃまで あるきます。",
    verbDict: "降りる",
    verbKana: "おりる",
    verbMeaning: "xuống (tàu/xe)",
    verbGroup: "II",
    answerJp: "降りて",
    answerHira: "おりて",
    distractors: [
      { jp: "降りって", hira: "おりって", note: "Nhầm nhóm I" },
      { jp: "降りる", hira: "おりる", note: "Thể Từ điển" },
      { jp: "降りた", hira: "おりた", note: "Thể た" },
    ],
    translationVi: "Tôi xuống tàu ở ga rồi đi bộ đến công ty.",
    explanation:
      "Thể て dùng để nối các hành động liên tiếp. 降りる thuộc nhóm II → bỏ る + て thành 降りて (おりて).",
  },
  {
    id: "te-14",
    form: "te",
    pattern: "V(て形) + ください",
    patternVi: "Hãy làm gì",
    beforeJp: "大切な書類ですから、よく",
    afterJp: "ください。",
    beforeHira: "たいせつな しょるいですから、よく ",
    afterHira: " ください。",
    verbDict: "調べる",
    verbKana: "しらべる",
    verbMeaning: "kiểm tra, tra cứu",
    verbGroup: "II",
    answerJp: "調べて",
    answerHira: "しらべて",
    distractors: [
      { jp: "調べって", hira: "しらべって", note: "Nhầm nhóm I" },
      { jp: "調べる", hira: "しらべる", note: "Thể Từ điển" },
      { jp: "調べた", hira: "しらべた", note: "Thể た" },
    ],
    translationVi: "Vì là tài liệu quan trọng nên xin hãy kiểm tra kỹ nhé.",
    explanation:
      "Nhóm II 調べる → bỏ る + て thành 調べて (しらべて) + ください.",
  },
  {
    id: "te-15",
    form: "te",
    pattern: "V(て形) + みます",
    patternVi: "Thử làm gì",
    beforeJp: "この靴を",
    afterJp: "みてもいいですか。",
    beforeHira: "この くつを ",
    afterHira: " みても いいですか。",
    verbDict: "履く",
    verbKana: "はく",
    verbMeaning: "đi (giày), mặc (quần)",
    verbGroup: "I",
    answerJp: "履いて",
    answerHira: "はいて",
    distractors: [
      { jp: "履って", hira: "はって", note: "Sai âm tiện (く → いて)" },
      { jp: "履いで", hira: "はいで", note: "Nhầm đuôi ぐ" },
      { jp: "履く", hira: "はく", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đi thử đôi giày này có được không?",
    explanation:
      "Mẫu Vて + みる (thử làm gì). Nhóm I đuôi く → いて: 履く → 履いて (はいて).",
  },
  {
    id: "te-16",
    form: "te",
    pattern: "V(て形) + います",
    patternVi: "Đang làm gì",
    beforeJp: "あそこで子供たちが",
    afterJp: "います。",
    beforeHira: "あそこで こどもたちが ",
    afterHira: " います。",
    verbDict: "遊ぶ",
    verbKana: "あそぶ",
    verbMeaning: "chơi đùa",
    verbGroup: "I",
    answerJp: "遊んで",
    answerHira: "あそんで",
    distractors: [
      { jp: "遊って", hira: "あそって", note: "Sai âm tiện (ぶ → んで)" },
      { jp: "遊いて", hira: "あそいて", note: "Sai âm tiện" },
      { jp: "遊ぶ", hira: "あそぶ", note: "Thể Từ điển" },
    ],
    translationVi: "Đám trẻ đang chơi đùa ở đằng kia.",
    explanation:
      "Nhóm I đuôi ぶ → んで: 遊ぶ → 遊んで (あそんで) + います.",
  },

  // =========================================================
  // 6. THỂ KHẢ NĂNG (potential — 可能形) — 16 câu
  // =========================================================
  {
    id: "pot-1",
    form: "potential",
    pattern: "N が + V(可能形)",
    patternVi: "Có thể làm gì (đổi を → が)",
    beforeJp: "私は漢字が",
    afterJp: "ます。",
    beforeHira: "わたしは かんじが ",
    afterHira: "ます。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書け",
    answerHira: "かけ",
    distractors: [
      { jp: "書き", hira: "かき", note: "Thể ます thường (không phải khả năng)" },
      { jp: "書かれ", hira: "かかれ", note: "Thể Bị động" },
      { jp: "書かせ", hira: "かかせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi có thể viết được chữ Hán.",
    explanation:
      "Trợ từ が đi với tân ngữ (漢字が) là dấu hiệu Thể Khả năng! Nhóm I 書く → hàng え + る thành 書ける → thể lịch sự 書けます (かけます).",
  },
  {
    id: "pot-2",
    form: "potential",
    pattern: "V(可能形) + ようになりました",
    patternVi: "Đã trở nên có thể làm gì",
    beforeJp: "練習して、自転車に",
    afterJp: "ようになりました。",
    beforeHira: "れんしゅうして、じてんしゃに ",
    afterHira: " ように なりました。",
    verbDict: "乗る",
    verbKana: "のる",
    verbMeaning: "đi, cưỡi (xe đạp)",
    verbGroup: "I",
    answerJp: "乗れる",
    answerHira: "のれる",
    distractors: [
      { jp: "乗る", hira: "のる", note: "Thể Từ điển" },
      { jp: "乗られる", hira: "のられる", note: "Thể Bị động" },
      { jp: "乗せる", hira: "のせる", note: "Động từ khác (chở lên)" },
    ],
    translationVi: "Nhờ luyện tập, tôi đã có thể đi xe đạp rồi.",
    explanation:
      "～ようになる diễn tả sự thay đổi năng lực, đi kèm Thể Khả năng. Nhóm I 乗る → る → れ + る thành 乗れる (のれる).",
  },
  {
    id: "pot-3",
    form: "potential",
    pattern: "N が + V(可能形) — Nhóm II",
    patternVi: "Có thể làm gì (chuẩn JLPT られる)",
    beforeJp: "辛い料理が",
    afterJp: "ますか。",
    beforeHira: "からい りょうりが ",
    afterHira: "ますか。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べられ",
    answerHira: "たべられ",
    distractors: [
      { jp: "食べ", hira: "たべ", note: "Thể ます thường" },
      { jp: "食べさせ", hira: "たべさせ", note: "Thể Sai khiến" },
      { jp: "食べれ", hira: "たべれ", note: "Văn nói lược ら (JLPT dùng られ)" },
    ],
    translationVi: "Bạn có ăn được đồ ăn cay không?",
    explanation:
      "Động từ nhóm II chia Thể Khả năng chuẩn: bỏ る + られる → 食べられる → lịch sự 食べられます (たべられます).",
  },
  {
    id: "pot-4",
    form: "potential",
    pattern: "N が + V(可能形) — Nhóm III",
    patternVi: "Có thể làm gì (する → できる)",
    beforeJp: "鈴木さんは英語と中国語が",
    afterJp: "ます。",
    beforeHira: "すずきさんは えいごと ちゅうごくごが ",
    afterHira: "ます。",
    verbDict: "する",
    verbKana: "する",
    verbMeaning: "làm, nói được",
    verbGroup: "III",
    answerJp: "でき",
    answerHira: "でき",
    distractors: [
      { jp: "しられ", hira: "しられ", note: "Chia sai nhóm III" },
      { jp: "すれ", hira: "すれ", note: "Chia sai nhóm III" },
      { jp: "され", hira: "され", note: "Thể Bị động" },
    ],
    translationVi: "Anh Suzuki có thể dùng được tiếng Anh và tiếng Trung.",
    explanation:
      "Động từ bất quy tắc nhóm III する có Thể Khả năng riêng là できる → lịch sự できます (できます).",
  },
  {
    id: "pot-5",
    form: "potential",
    pattern: "N が + V(可能形)",
    patternVi: "Có thể làm gì",
    beforeJp: "日本語の新聞が",
    afterJp: "ようになりました。",
    beforeHira: "にほんごの しんぶんが ",
    afterHira: " ように なりました。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読める",
    answerHira: "よめる",
    distractors: [
      { jp: "読む", hira: "よむ", note: "Thể Từ điển" },
      { jp: "読まれる", hira: "よまれる", note: "Thể Bị động" },
      { jp: "読ませる", hira: "よませる", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã trở nên đọc được báo tiếng Nhật rồi.",
    explanation:
      "Nhóm I 読む → đổi む → め + る thành 読める (よめる).",
  },
  {
    id: "pot-6",
    form: "potential",
    pattern: "V(可能形) — Phủ định khả năng",
    patternVi: "Không thể làm gì",
    beforeJp: "風邪でお酒が",
    afterJp: "ません。",
    beforeHira: "かぜで おさけが ",
    afterHira: "ません。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲め",
    answerHira: "のめ",
    distractors: [
      { jp: "飲み", hira: "のみ", note: "Thể ます thường" },
      { jp: "飲まれ", hira: "のまれ", note: "Thể Bị động" },
      { jp: "飲ませ", hira: "のませ", note: "Thể Sai khiến" },
    ],
    translationVi: "Vì bị cảm nên tôi không uống rượu được.",
    explanation:
      "Nhóm I 飲む → 飲める → phủ định lịch sự 飲めません (のめません).",
  },
  {
    id: "pot-7",
    form: "potential",
    pattern: "V(可能形) — Nhóm III 来る",
    patternVi: "Có thể đến được",
    beforeJp: "明日のパーティーに",
    afterJp: "ますか。",
    beforeHira: "あしたの ぱーてぃーに ",
    afterHira: "ますか。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来られ",
    answerHira: "こられ",
    distractors: [
      { jp: "きられ", hira: "きられ", note: "Sai cách đọc (phải là こられ)" },
      { jp: "来れ", hira: "くれ", note: "Sai dạng chuẩn" },
      { jp: "来させ", hira: "こさせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Ngày mai bạn có thể đến dự tiệc được không?",
    explanation:
      "Nhóm III 来る (くる) chia Thể Khả năng chuẩn là 来られる (こられる) → lịch sự 来られます (こられます).",
  },
  {
    id: "pot-8",
    form: "potential",
    pattern: "N が + V(可能形)",
    patternVi: "Có thể làm gì",
    beforeJp: "この店では安い野菜が",
    afterJp: "ます。",
    beforeHira: "この みせでは やすい やさいが ",
    afterHira: "ます。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買え",
    answerHira: "かえ",
    distractors: [
      { jp: "買い", hira: "かい", note: "Thể ます thường" },
      { jp: "買われ", hira: "かわれ", note: "Thể Bị động" },
      { jp: "買わせ", hira: "かわせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Ở cửa hàng này có thể mua được rau rẻ.",
    explanation:
      "Nhóm I 買う → đổi う → え + る thành 買える → lịch sự 買えます (かえます).",
  },
  {
    id: "pot-9",
    form: "potential",
    pattern: "V(可能形) + ようになりました",
    patternVi: "Đã có thể làm gì",
    beforeJp: "100メートル",
    afterJp: "ようになりました。",
    beforeHira: "ひゃくめーとる ",
    afterHira: " ように なりました。",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳げる",
    answerHira: "およげる",
    distractors: [
      { jp: "泳ぐ", hira: "およぐ", note: "Thể Từ điển" },
      { jp: "泳がれる", hira: "およがれる", note: "Thể Bị động" },
      { jp: "泳がせる", hira: "およがせる", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã có thể bơi được 100 mét rồi.",
    explanation:
      "Nhóm I 泳ぐ → đổi ぐ → げ + る thành 泳げる (およげる).",
  },
  {
    id: "pot-10",
    form: "potential",
    pattern: "V(可能形) — Nhóm II",
    patternVi: "Có thể xem được",
    beforeJp: "このサイトで無料の映画が",
    afterJp: "ます。",
    beforeHira: "この さいとで むりょうの えいがが ",
    afterHira: "ます。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見られ",
    answerHira: "みられ",
    distractors: [
      { jp: "見", hira: "み", note: "Thể ます thường" },
      { jp: "見させ", hira: "みさせ", note: "Thể Sai khiến" },
      { jp: "見れ", hira: "みれ", note: "Lược ら (không dùng chuẩn viết/JLPT)" },
    ],
    translationVi: "Trên trang web này có thể xem phim miễn phí.",
    explanation:
      "Nhóm II 見る chia Thể Khả năng chuẩn là 見られる → lịch sự 見られます (みられます).",
  },
  {
    id: "pot-11",
    form: "potential",
    pattern: "N が + V(可能形)",
    patternVi: "Có thể nói được",
    beforeJp: "少しずつ日本語が",
    afterJp: "ようになってきました。",
    beforeHira: "すこしずつ にほんごが ",
    afterHira: " ように なってきました。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話せる",
    answerHira: "はなせる",
    distractors: [
      { jp: "話す", hira: "はなす", note: "Thể Từ điển" },
      { jp: "話される", hira: "はなされる", note: "Thể Bị động" },
      { jp: "話させる", hira: "はなさせる", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã dần dần có thể nói được tiếng Nhật rồi.",
    explanation:
      "Nhóm I 話す → đổi す → せ + る thành 話せる (はなせる).",
  },
  {
    id: "pot-12",
    form: "potential",
    pattern: "V(可能形) — Nhóm II",
    patternVi: "Không thể ngủ được",
    beforeJp: "コーヒーを飲みすぎて、ぜんぜん",
    afterJp: "ませんでした。",
    beforeHira: "こーひーを のみすぎて、ぜんぜん ",
    afterHira: "ませんでした。",
    verbDict: "寝る",
    verbKana: "ねる",
    verbMeaning: "ngủ",
    verbGroup: "II",
    answerJp: "寝られ",
    answerHira: "ねられ",
    distractors: [
      { jp: "寝", hira: "ね", note: "Thể ます thường (đã không ngủ)" },
      { jp: "寝させ", hira: "ねさせ", note: "Thể Sai khiến" },
      { jp: "寝れ", hira: "ねれ", note: "Văn nói lược ら" },
    ],
    translationVi: "Vì uống quá nhiều cà phê nên tôi hoàn toàn không ngủ được.",
    explanation:
      "Nhóm II 寝る chia Thể Khả năng chuẩn: bỏ る + られる → 寝られる → quá khứ phủ định 寝られませんでした (ねられませんでした).",
  },
  {
    id: "pot-13",
    form: "potential",
    pattern: "V(可能形)",
    patternVi: "Có thể về sớm",
    beforeJp: "仕事が終わったら、早く",
    afterJp: "ます。",
    beforeHira: "しごとが おわったら、はやく ",
    afterHira: "ます。",
    verbDict: "帰る",
    verbKana: "かえる",
    verbMeaning: "về nhà",
    verbGroup: "I",
    answerJp: "帰れ",
    answerHira: "かえれ",
    distractors: [
      { jp: "帰り", hira: "かえり", note: "Thể ます thường" },
      { jp: "帰られ", hira: "かえられ", note: "Thể Bị động" },
      { jp: "帰らせ", hira: "かえらせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Nếu xong việc sớm thì tôi có thể về sớm.",
    explanation:
      "帰る thuộc nhóm I đặc biệt → đổi る → れ + る thành 帰れる → lịch sự 帰れます (かえれます).",
  },
  {
    id: "pot-14",
    form: "potential",
    pattern: "N が + V(可能形)",
    patternVi: "Có thể sử dụng",
    beforeJp: "ここではクレジットカードが",
    afterJp: "ますか。",
    beforeHira: "ここでは くれじっとかーどが ",
    afterHira: "ますか。",
    verbDict: "使う",
    verbKana: "つかう",
    verbMeaning: "sử dụng",
    verbGroup: "I",
    answerJp: "使え",
    answerHira: "つかえ",
    distractors: [
      { jp: "使い", hira: "つかい", note: "Thể ます thường" },
      { jp: "使われ", hira: "つかわれ", note: "Thể Bị động" },
      { jp: "使わせ", hira: "つかわせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Ở đây có dùng được thẻ tín dụng không ạ?",
    explanation:
      "Nhóm I 使う → đổi う → え + る thành 使える → lịch sự 使えます (つかえます).",
  },
  {
    id: "pot-15",
    form: "potential",
    pattern: "V(可能形)",
    patternVi: "Có thể đợi được",
    beforeJp: "あと10分ぐらいなら",
    afterJp: "ますよ。",
    beforeHira: "あと じゅっぷんぐらいなら ",
    afterHira: "ますよ。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待て",
    answerHira: "まて",
    distractors: [
      { jp: "待ち", hira: "まち", note: "Thể ます thường" },
      { jp: "待たれ", hira: "またれ", note: "Thể Bị động" },
      { jp: "待たせ", hira: "またせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Nếu khoảng 10 phút nữa thì tôi có thể đợi được đấy.",
    explanation:
      "Nhóm I 待つ → đổi つ → て + る thành 待てる → lịch sự 待てます (まてます).",
  },
  {
    id: "pot-16",
    form: "potential",
    pattern: "V(可能形) — Nhóm II",
    patternVi: "Có thể nhớ được",
    beforeJp: "1日に漢字を20個",
    afterJp: "ますか。",
    beforeHira: "いちにちに かんじを にじゅっこ ",
    afterHira: "ますか。",
    verbDict: "覚える",
    verbKana: "おぼえる",
    verbMeaning: "ghi nhớ",
    verbGroup: "II",
    answerJp: "覚えられ",
    answerHira: "おぼえられ",
    distractors: [
      { jp: "覚え", hira: "おぼえ", note: "Thể ます thường" },
      { jp: "覚えさせ", hira: "おぼえさせ", note: "Thể Sai khiến" },
      { jp: "覚えれ", hira: "おぼえれ", note: "Văn nói lược ら" },
    ],
    translationVi: "Một ngày bạn có thể nhớ được 20 chữ Hán không?",
    explanation:
      "Nhóm II 覚える → bỏ る + られる → 覚えられる → lịch sự 覚えられます (おぼえられます).",
  },

  // =========================================================
  // 7. THỂ Ý CHÍ (volitional — 意向形) — 16 câu
  // =========================================================
  {
    id: "vol-1",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang dự định sẽ làm gì",
    beforeJp: "週末は家でゆっくり",
    afterJp: "と思っています。",
    beforeHira: "しゅうまつは いえで ゆっくり ",
    afterHira: " と おもっています。",
    verbDict: "休む",
    verbKana: "やすむ",
    verbMeaning: "nghỉ ngơi",
    verbGroup: "I",
    answerJp: "休もう",
    answerHira: "やすもう",
    distractors: [
      { jp: "休む", hira: "やすむ", note: "Thể Từ điển" },
      { jp: "休め", hira: "やすめ", note: "Thể Mệnh lệnh" },
      { jp: "休みよう", hira: "やすみよう", note: "Chia nhầm nhóm II" },
    ],
    translationVi: "Cuối tuần tôi đang định sẽ nghỉ ngơi thư giãn ở nhà.",
    explanation:
      "Mẫu câu diễn tả dự định đã lên kế hoạch: V(意向形) + と思っています. Nhóm I 休む → む → も + う thành 休もう (やすもう).",
  },
  {
    id: "vol-2",
    form: "volitional",
    pattern: "V(意向形)？ — Rủ rê thân mật",
    patternVi: "Cùng làm gì nhé?",
    beforeJp: "明日、一緒に映画を",
    afterJp: "！",
    beforeHira: "あした、いっしょに えいがを ",
    afterHira: "！",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見よう",
    answerHira: "みよう",
    distractors: [
      { jp: "見ろう", hira: "みろう", note: "Chia nhầm nhóm I" },
      { jp: "見ろ", hira: "みろ", note: "Thể Mệnh lệnh" },
      { jp: "見る", hira: "みる", note: "Thể Từ điển" },
    ],
    translationVi: "Ngày mai cùng nhau đi xem phim nhé!",
    explanation:
      "Thể Ý chí dùng để rủ rê thân mật (dạng ngắn của ～ましょう). Nhóm II 見る → bỏ る + よう thành 見よう (みよう).",
  },
  {
    id: "vol-3",
    form: "volitional",
    pattern: "V(意向形) + と思います",
    patternVi: "Định sẽ làm gì (vừa quyết định)",
    beforeJp: "来月から日本語の勉強を",
    afterJp: "と思います。",
    beforeHira: "らいげつから にほんごの べんきょうを ",
    afterHira: " と おもいます。",
    verbDict: "始める",
    verbKana: "はじめる",
    verbMeaning: "bắt đầu",
    verbGroup: "II",
    answerJp: "始めよう",
    answerHira: "はじめよう",
    distractors: [
      { jp: "始めろう", hira: "はじめろう", note: "Nhầm nhóm I" },
      { jp: "始める", hira: "はじめる", note: "Thể Từ điển" },
      { jp: "始めろ", hira: "はじめろ", note: "Thể Mệnh lệnh" },
    ],
    translationVi: "Từ tháng sau tôi định sẽ bắt đầu học tiếng Nhật.",
    explanation:
      "Nhóm II 始める → bỏ る + よう thành 始めよう (はじめよう) + と思います.",
  },
  {
    id: "vol-4",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang dự định sẽ làm gì",
    beforeJp: "来年、日本の大学へ",
    afterJp: "と思っています。",
    beforeHira: "らいねん、にほんの だいがくへ ",
    afterHira: " と おもっています。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行こう",
    answerHira: "いこう",
    distractors: [
      { jp: "行よう", hira: "いよう", note: "Chia sai nhóm I" },
      { jp: "行け", hira: "いけ", note: "Thể Mệnh lệnh" },
      { jp: "行く", hira: "いく", note: "Thể Từ điển" },
    ],
    translationVi: "Năm sau tôi đang định sẽ sang học đại học ở Nhật.",
    explanation:
      "Nhóm I 行く → đổi く → こ + う thành 行こう (いこう) + と思っています.",
  },
  {
    id: "vol-5",
    form: "volitional",
    pattern: "V(意向形) + とする",
    patternVi: "Định làm / sắp sửa làm",
    beforeJp: "出かけ",
    afterJp: "としたとき、雨が降り出しました。",
    beforeHira: "でかけ",
    afterHira: " と した とき、あめが ふりだしました。",
    verbDict: "出かける",
    verbKana: "でかける",
    verbMeaning: "ra ngoài",
    verbGroup: "II",
    answerJp: "よう",
    answerHira: "よう",
    distractors: [
      { jp: "ろう", hira: "ろう", note: "Nhầm nhóm I" },
      { jp: "る", hira: "る", note: "Thể Từ điển" },
      { jp: "ろ", hira: "ろ", note: "Thể Mệnh lệnh" },
    ],
    translationVi: "Đúng lúc tôi vừa định ra ngoài thì trời đổ mưa.",
    explanation:
      "Mẫu V(意向形) + としたとき (đúng lúc định/sắp làm gì). Nhóm II 出かける → 出かけよう (でかけよう).",
  },
  {
    id: "vol-6",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang dự định sẽ làm gì",
    beforeJp: "夏休みにアルバイトを",
    afterJp: "と思っています。",
    beforeHira: "なつやすみに あるばいとを ",
    afterHira: " と おもっています。",
    verbDict: "する",
    verbKana: "する",
    verbMeaning: "làm",
    verbGroup: "III",
    answerJp: "しよう",
    answerHira: "しよう",
    distractors: [
      { jp: "すろう", hira: "すろう", note: "Chia sai nhóm III" },
      { jp: "そう", hira: "そう", note: "Chia sai nhóm III" },
      { jp: "しろ", hira: "しろ", note: "Thể Mệnh lệnh" },
    ],
    translationVi: "Kỳ nghỉ hè tôi đang định đi làm thêm.",
    explanation:
      "Động từ nhóm III する chia Thể Ý chí là しよう (しよう).",
  },
  {
    id: "vol-7",
    form: "volitional",
    pattern: "V(意向形) + と思います",
    patternVi: "Định sẽ làm gì",
    beforeJp: "新しいカメラを",
    afterJp: "と思います。",
    beforeHira: "あたらしい かめらを ",
    afterHira: " と おもいます。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買おう",
    answerHira: "かおう",
    distractors: [
      { jp: "買よう", hira: "かよう", note: "Nhầm nhóm II" },
      { jp: "買わう", hira: "かわう", note: "Nhầm hàng あ" },
      { jp: "買え", hira: "かえ", note: "Thể Mệnh lệnh" },
    ],
    translationVi: "Tôi định sẽ mua một chiếc máy ảnh mới.",
    explanation:
      "Nhóm I 買う → đổi う → お + う thành 買おう (かおう).",
  },
  {
    id: "vol-8",
    form: "volitional",
    pattern: "V(意向形) — Rủ rê thân mật",
    patternVi: "Cùng ăn đi!",
    beforeJp: "お腹がすいたね。ラーメンを",
    afterJp: "！",
    beforeHira: "おなかが すいたね。らーめんを ",
    afterHira: "！",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べよう",
    answerHira: "たべよう",
    distractors: [
      { jp: "食べろう", hira: "たべろう", note: "Nhầm nhóm I" },
      { jp: "食べろ", hira: "たべろ", note: "Thể Mệnh lệnh" },
      { jp: "食べた", hira: "たべた", note: "Thể た" },
    ],
    translationVi: "Đói bụng rồi nhỉ. Cùng ăn mì Ramen đi!",
    explanation:
      "Nhóm II 食べる → bỏ る + よう thành 食べよう (たべよう).",
  },
  {
    id: "vol-9",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Dự định sẽ làm gì",
    beforeJp: "もっと日本語で",
    afterJp: "と思っています。",
    beforeHira: "もっと にほんごで ",
    afterHira: " と おもっています。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói chuyện",
    verbGroup: "I",
    answerJp: "話そう",
    answerHira: "はなそう",
    distractors: [
      { jp: "話しよう", hira: "はなしよう", note: "Chia nhầm nhóm II" },
      { jp: "話せ", hira: "はなせ", note: "Thể Mệnh lệnh" },
      { jp: "話す", hira: "はなす", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đang dự định sẽ nói chuyện bằng tiếng Nhật nhiều hơn.",
    explanation:
      "Nhóm I 話す → đổi す → そ + う thành 話そう (はなそう).",
  },
  {
    id: "vol-10",
    form: "volitional",
    pattern: "V(意向形) + と思います",
    patternVi: "Định sẽ đến",
    beforeJp: "来年もまたこの町に",
    afterJp: "と思います。",
    beforeHira: "らいねんも また この まちに ",
    afterHira: " と おもいます。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来よう",
    answerHira: "こよう",
    distractors: [
      { jp: "きよう", hira: "きよう", note: "Sai cách đọc (phải là こよう)" },
      { jp: "来ろう", hira: "くろう", note: "Chia sai nhóm III" },
      { jp: "来い", hira: "こい", note: "Thể Mệnh lệnh" },
    ],
    translationVi: "Năm sau tôi định sẽ lại đến thành phố này nữa.",
    explanation:
      "Động từ bất quy tắc nhóm III 来る (くる) chia Thể Ý chí là 来よう (こよう).",
  },
  {
    id: "vol-11",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang định sẽ làm gì",
    beforeJp: "今夜は早めに",
    afterJp: "と思っています。",
    beforeHira: "こんやは はやめに ",
    afterHira: " と おもっています。",
    verbDict: "帰る",
    verbKana: "かえる",
    verbMeaning: "về nhà",
    verbGroup: "I",
    answerJp: "帰ろう",
    answerHira: "かえろう",
    distractors: [
      { jp: "帰よう", hira: "かえよう", note: "Nhầm sang nhóm II" },
      { jp: "帰れ", hira: "かえれ", note: "Thể Mệnh lệnh" },
      { jp: "帰る", hira: "かえる", note: "Thể Từ điển" },
    ],
    translationVi: "Tối nay tôi định sẽ về nhà sớm hơn thường lệ.",
    explanation:
      "帰る thuộc nhóm I đặc biệt → đổi る → ろ + う thành 帰ろう (かえろう).",
  },
  {
    id: "vol-12",
    form: "volitional",
    pattern: "V(意向形) + と思います",
    patternVi: "Định sẽ làm gì",
    beforeJp: "母の日に手紙を",
    afterJp: "と思います。",
    beforeHira: "ははの ひに てがみを ",
    afterHira: " と おもいます。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書こう",
    answerHira: "かこう",
    distractors: [
      { jp: "書きよう", hira: "かきよう", note: "Sai cách chia" },
      { jp: "書け", hira: "かけ", note: "Thể Mệnh lệnh" },
      { jp: "書く", hira: "かく", note: "Thể Từ điển" },
    ],
    translationVi: "Vào Ngày của Mẹ tôi định sẽ viết một bức thư.",
    explanation:
      "Nhóm I 書く → đổi く → こ + う thành 書こう (かこう).",
  },
  {
    id: "vol-13",
    form: "volitional",
    pattern: "V(意向形) + と思います",
    patternVi: "Định sẽ làm gì",
    beforeJp: "友達が来るまで、ここで",
    afterJp: "と思います。",
    beforeHira: "ともだちが くるまで、ここで ",
    afterHira: " と おもいます。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待とう",
    answerHira: "まとう",
    distractors: [
      { jp: "待ちよう", hira: "まちよう", note: "Sai cách chia" },
      { jp: "待て", hira: "まて", note: "Thể Mệnh lệnh" },
      { jp: "待つ", hira: "まつ", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi định sẽ đợi ở đây cho đến khi bạn tới.",
    explanation:
      "Nhóm I 待つ → đổi つ → と + う thành 待とう (まとう).",
  },
  {
    id: "vol-14",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang định sẽ làm gì",
    beforeJp: "毎日30分ぐらい",
    afterJp: "と思っています。",
    beforeHira: "まいにち さんじゅっぷんぐらい ",
    afterHira: " と おもっています。",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳ごう",
    answerHira: "およごう",
    distractors: [
      { jp: "泳こう", hira: "およこう", note: "Quên tenten (ぐ → ごう)" },
      { jp: "泳げ", hira: "およげ", note: "Thể Mệnh lệnh" },
      { jp: "泳ぐ", hira: "およぐ", note: "Thể Từ điển" },
    ],
    translationVi: "Tôi đang định mỗi ngày sẽ bơi khoảng 30 phút.",
    explanation:
      "Nhóm I 泳ぐ → đổi ぐ → ご + う thành 泳ごう (およごう).",
  },
  {
    id: "vol-15",
    form: "volitional",
    pattern: "V(意向形) — Rủ rê thân mật",
    patternVi: "Cùng làm nhé!",
    beforeJp: "公園で少し",
    afterJp: "よ。",
    beforeHira: "こうえんで すこし ",
    afterHira: "よ。",
    verbDict: "遊ぶ",
    verbKana: "あそぶ",
    verbMeaning: "chơi",
    verbGroup: "I",
    answerJp: "遊ぼう",
    answerHira: "あそぼう",
    distractors: [
      { jp: "遊ぽう", hira: "あそぽう", note: "Sai phụ âm (ぶ → ぼう)" },
      { jp: "遊べ", hira: "あそべ", note: "Thể Mệnh lệnh" },
      { jp: "遊ぶ", hira: "あそぶ", note: "Thể Từ điển" },
    ],
    translationVi: "Cùng chơi ở công viên một lát đi nào!",
    explanation:
      "Nhóm I 遊ぶ → đổi ぶ → ぼ + う thành 遊ぼう (あそぼう).",
  },
  {
    id: "vol-16",
    form: "volitional",
    pattern: "V(意向形) + と思っています",
    patternVi: "Đang dự định làm gì",
    beforeJp: "今晩はカレーを",
    afterJp: "と思っています。",
    beforeHira: "こんばんは かれーを ",
    afterHira: " と おもっています。",
    verbDict: "作る",
    verbKana: "つくる",
    verbMeaning: "nấu, làm",
    verbGroup: "I",
    answerJp: "作ろう",
    answerHira: "つくろう",
    distractors: [
      { jp: "作よう", hira: "つくよう", note: "Nhầm sang nhóm II" },
      { jp: "作れ", hira: "つくれ", note: "Thể Mệnh lệnh" },
      { jp: "作る", hira: "つくる", note: "Thể Từ điển" },
    ],
    translationVi: "Tối nay tôi định sẽ nấu món cà ri.",
    explanation:
      "Nhóm I 作る → đổi る → ろ + う thành 作ろう (つくろう).",
  },

  // =========================================================
  // 8. THỂ MỆNH LỆNH (imperative — 命令形) — 16 câu
  // =========================================================
  {
    id: "imp-1",
    form: "imperative",
    pattern: "Cổ vũ thể thao",
    patternVi: "Khích lệ mạnh mẽ",
    beforeJp: "あと少しだ！",
    afterJp: "！",
    beforeHira: "あと すこしだ！ ",
    afterHira: "！",
    verbDict: "頑張る",
    verbKana: "がんばる",
    verbMeaning: "cố gắng",
    verbGroup: "I",
    answerJp: "頑張れ",
    answerHira: "がんばれ",
    distractors: [
      { jp: "頑張ろ", hira: "がんばろ", note: "Nhầm nhóm II" },
      { jp: "頑張ろう", hira: "がんばろう", note: "Thể Ý chí (cùng cố)" },
      { jp: "頑張るな", hira: "がんばるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Còn một chút nữa thôi! Cố lên!",
    explanation:
      "Trong cổ vũ thể thao dùng Thể Mệnh lệnh. Nhóm I 頑張る → đổi hàng う sang hàng え (る → れ) thành 頑張れ (がんばれ).",
  },
  {
    id: "imp-2",
    form: "imperative",
    pattern: "Biển báo giao thông",
    patternVi: "Hiệu lệnh bắt buộc trên đường",
    beforeJp: "道路の標識に「",
    afterJp: "」と書いてあります。",
    beforeHira: "どうろの ひょうしきに「",
    afterHira: "」と かいてあります。",
    verbDict: "止まる",
    verbKana: "とまる",
    verbMeaning: "dừng lại",
    verbGroup: "I",
    answerJp: "止まれ",
    answerHira: "とまれ",
    distractors: [
      { jp: "止まろ", hira: "とまろ", note: "Nhầm nhóm II" },
      { jp: "止まる", hira: "とまる", note: "Thể Từ điển" },
      { jp: "止まるな", hira: "とまるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Trên biển báo giao thông có ghi chữ 'Dừng lại' (STOP).",
    explanation:
      "Biển báo giao thông STOP tại Nhật ghi Thể Mệnh lệnh 止まれ (とまれ) — Nhóm I 止まる → る → れ.",
  },
  {
    id: "imp-3",
    form: "imperative",
    pattern: "「～V(命令形)」と言いました",
    patternVi: "Trích dẫn lời ra lệnh",
    beforeJp: "先生は「もっと",
    afterJp: "」と言いました。",
    beforeHira: "せんせいは「もっと ",
    afterHira: "」と いいました。",
    verbDict: "勉強する",
    verbKana: "べんきょうする",
    verbMeaning: "học tập",
    verbGroup: "III",
    answerJp: "勉強しろ",
    answerHira: "べんきょうしろ",
    distractors: [
      { jp: "勉強すれ", hira: "べんきょうすれ", note: "Chia sai nhóm III" },
      { jp: "勉強しよう", hira: "べんきょうしよう", note: "Thể Ý chí" },
      { jp: "勉強するな", hira: "べんきょうするな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Thầy giáo đã bảo rằng: 'Hãy học hành chăm chỉ hơn đi!'",
    explanation:
      "Động từ nhóm III する chia Thể Mệnh lệnh là しろ (hoặc văn viết せよ): 勉強しろ (べんきょうしろ).",
  },
  {
    id: "imp-4",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp — Nhóm II",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "野菜もちゃんと",
    afterJp: "！",
    beforeHira: "やさいも ちゃんと ",
    afterHira: "！",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べろ",
    answerHira: "たべろ",
    distractors: [
      { jp: "食べれ", hira: "たべれ", note: "Nhầm sang nhóm I" },
      { jp: "食べよう", hira: "たべよう", note: "Thể Ý chí" },
      { jp: "食べるな", hira: "たべるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Ăn cả rau cho đàng hoàng đi!",
    explanation:
      "Nhóm II chia Thể Mệnh lệnh: bỏ る + ろ. 食べる → 食べろ (たべろ).",
  },
  {
    id: "imp-5",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp — Nhóm III 来る",
    patternVi: "Bất quy tắc 来る → 来い",
    beforeJp: "すぐここへ",
    afterJp: "！",
    beforeHira: "すぐ ここへ ",
    afterHira: "！",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来い",
    answerHira: "こい",
    distractors: [
      { jp: "来ろ", hira: "くろ", note: "Sai! Nhóm III 来る phải là 来い" },
      { jp: "来れ", hira: "くれ", note: "Sai dạng" },
      { jp: "来よう", hira: "こよう", note: "Thể Ý chí" },
    ],
    translationVi: "Đến đây ngay lập tức!",
    explanation:
      "Bất quy tắc đặc biệt của nhóm III: 来る (くる) chia Thể Mệnh lệnh là 来い (こい).",
  },
  {
    id: "imp-6",
    form: "imperative",
    pattern: "Cổ vũ thể thao",
    patternVi: "Hô hào cổ vũ",
    beforeJp: "もっと速く",
    afterJp: "！",
    beforeHira: "もっと はやく ",
    afterHira: "！",
    verbDict: "走る",
    verbKana: "はしる",
    verbMeaning: "chạy",
    verbGroup: "I",
    answerJp: "走れ",
    answerHira: "はしれ",
    distractors: [
      { jp: "走ろ", hira: "はしろ", note: "Nhầm nhóm II" },
      { jp: "走ろう", hira: "はしろう", note: "Thể Ý chí" },
      { jp: "走るな", hira: "はしるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Chạy nhanh hơn nữa đi!",
    explanation:
      "走る thuộc nhóm I đặc biệt → đổi る → れ thành 走れ (はしれ).",
  },
  {
    id: "imp-7",
    form: "imperative",
    pattern: "Tình huống khẩn cấp",
    patternVi: "Cảnh báo khẩn cấp",
    beforeJp: "火事だ！早く外へ",
    afterJp: "！",
    beforeHira: "かじだ！はやく そとへ ",
    afterHira: "！",
    verbDict: "逃げる",
    verbKana: "にげる",
    verbMeaning: "chạy trốn, thoát thân",
    verbGroup: "II",
    answerJp: "逃げろ",
    answerHira: "にげろ",
    distractors: [
      { jp: "逃げれ", hira: "にげれ", note: "Nhầm nhóm I" },
      { jp: "逃げよう", hira: "にげよう", note: "Thể Ý chí" },
      { jp: "逃げるな", hira: "にげるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Cháy rồi! Chạy thoát ra ngoài mau lên!",
    explanation:
      "Trong tình huống khẩn cấp cần ngắn gọn dứt khoát dùng Thể Mệnh lệnh. Nhóm II 逃げる → bỏ る + ろ thành 逃げろ (にげろ).",
  },
  {
    id: "imp-8",
    form: "imperative",
    pattern: "Khẩu lệnh ngắn gọn",
    patternVi: "Ra lệnh trực tiếp",
    beforeJp: "ちょっと",
    afterJp: "！忘れたものがあるよ。",
    beforeHira: "ちょっと ",
    afterHira: "！わすれた ものが あるよ。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待て",
    answerHira: "まて",
    distractors: [
      { jp: "待ろ", hira: "まろ", note: "Chia sai nhóm I" },
      { jp: "待とう", hira: "まとう", note: "Thể Ý chí" },
      { jp: "待つな", hira: "まつな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Đứng lại đã! Cậu để quên đồ kìa.",
    explanation:
      "Nhóm I 待つ → đổi つ → て thành 待て (まて).",
  },
  {
    id: "imp-9",
    form: "imperative",
    pattern: "「～V(命令形)」と言われました",
    patternVi: "Trích dẫn lời dặn dò nghiêm khắc",
    beforeJp: "父に「早く",
    afterJp: "」と言われました。",
    beforeHira: "ちちに「はやく ",
    afterHira: "」と いわれました。",
    verbDict: "寝る",
    verbKana: "ねる",
    verbMeaning: "ngủ",
    verbGroup: "II",
    answerJp: "寝ろ",
    answerHira: "ねろ",
    distractors: [
      { jp: "寝れ", hira: "ねれ", note: "Nhầm nhóm I" },
      { jp: "寝よう", hira: "ねよう", note: "Thể Ý chí" },
      { jp: "寝るな", hira: "ねるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Tôi bị bố bảo là 'Đi ngủ sớm đi!'.",
    explanation:
      "Nhóm II 寝る → bỏ る + ろ thành 寝ろ (ねろ).",
  },
  {
    id: "imp-10",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "黒板をよく",
    afterJp: "！",
    beforeHira: "こくばんを よく ",
    afterHira: "！",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "nhìn, xem",
    verbGroup: "II",
    answerJp: "見ろ",
    answerHira: "みろ",
    distractors: [
      { jp: "見れ", hira: "みれ", note: "Nhầm nhóm I" },
      { jp: "見よう", hira: "みよう", note: "Thể Ý chí" },
      { jp: "見るな", hira: "みるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Nhìn kỹ lên bảng đi!",
    explanation:
      "Nhóm II 見る → bỏ る + ろ thành 見ろ (みろ).",
  },
  {
    id: "imp-11",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "もう遅いから、早く",
    afterJp: "！",
    beforeHira: "もう おそいから、はやく ",
    afterHira: "！",
    verbDict: "起きる",
    verbKana: "おきる",
    verbMeaning: "thức dậy",
    verbGroup: "II",
    answerJp: "起きろ",
    answerHira: "おきろ",
    distractors: [
      { jp: "起きれ", hira: "おきれ", note: "Nhầm nhóm I" },
      { jp: "起きよう", hira: "おきよう", note: "Thể Ý chí" },
      { jp: "起きるな", hira: "おきるな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Muộn rồi đấy, dậy mau lên!",
    explanation:
      "起きる là động từ nhóm II → bỏ る + ろ thành 起きろ (おきろ).",
  },
  {
    id: "imp-12",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "漢字をきれいに",
    afterJp: "！",
    beforeHira: "かんじを きれいに ",
    afterHira: "！",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書け",
    answerHira: "かけ",
    distractors: [
      { jp: "書ろ", hira: "かろ", note: "Sai cách chia" },
      { jp: "書こう", hira: "かこう", note: "Thể Ý chí" },
      { jp: "書くな", hira: "かくな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Viết chữ Hán cho đẹp vào!",
    explanation:
      "Nhóm I 書く → đổi く → け thành 書け (かけ).",
  },
  {
    id: "imp-13",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "話をよく",
    afterJp: "！",
    beforeHira: "はなしを よく ",
    afterHira: "！",
    verbDict: "聞く",
    verbKana: "きく",
    verbMeaning: "nghe",
    verbGroup: "I",
    answerJp: "聞け",
    answerHira: "きけ",
    distractors: [
      { jp: "聞ろ", hira: "きろ", note: "Sai cách chia" },
      { jp: "聞こう", hira: "きこう", note: "Thể Ý chí" },
      { jp: "聞くな", hira: "きくな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Hãy lắng nghe câu chuyện cho kỹ đi!",
    explanation:
      "Nhóm I 聞く → đổi く → け thành 聞け (きけ).",
  },
  {
    id: "imp-14",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "遅刻するぞ！早く",
    afterJp: "！",
    beforeHira: "ちこくするぞ！はやく ",
    afterHira: "！",
    verbDict: "急ぐ",
    verbKana: "いそぐ",
    verbMeaning: "vội, nhanh lên",
    verbGroup: "I",
    answerJp: "急げ",
    answerHira: "いそげ",
    distractors: [
      { jp: "急け", hira: "いそけ", note: "Quên tenten (ぐ → げ)" },
      { jp: "急ごう", hira: "いそごう", note: "Thể Ý chí" },
      { jp: "急ぐな", hira: "いそぐな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Sắp muộn giờ rồi đấy! Nhanh lên đi!",
    explanation:
      "Nhóm I 急ぐ → đổi ぐ → げ thành 急げ (いそげ).",
  },
  {
    id: "imp-15",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "風邪薬を全部",
    afterJp: "！",
    beforeHira: "かぜぐすりを ぜんぶ ",
    afterHira: "！",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲め",
    answerHira: "のめ",
    distractors: [
      { jp: "飲ろ", hira: "のろ", note: "Sai cách chia" },
      { jp: "飲もう", hira: "のもう", note: "Thể Ý chí" },
      { jp: "飲むな", hira: "のむな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Uống hết thuốc cảm đi!",
    explanation:
      "Nhóm I 飲む → đổi む → め thành 飲め (のめ).",
  },
  {
    id: "imp-16",
    form: "imperative",
    pattern: "Khẩu lệnh trực tiếp",
    patternVi: "Ra lệnh ngắn gọn",
    beforeJp: "危ないから、前へ",
    afterJp: "！",
    beforeHira: "あぶないから、まえへ ",
    afterHira: "！",
    verbDict: "進む",
    verbKana: "すすむ",
    verbMeaning: "tiến lên",
    verbGroup: "I",
    answerJp: "進め",
    answerHira: "すすめ",
    distractors: [
      { jp: "進も", hira: "すすも", note: "Sai hàng" },
      { jp: "進もう", hira: "すすもう", note: "Thể Ý chí" },
      { jp: "進むな", hira: "すすむな", note: "Thể Cấm chỉ" },
    ],
    translationVi: "Nguy hiểm đấy, tiến thẳng lên phía trước đi!",
    explanation:
      "Nhóm I 進む → đổi む → め thành 進め (すすめ).",
  },

  // =========================================================
  // 9. THỂ CẤM CHỈ (prohibitive — 禁止形) — 16 câu
  // =========================================================
  {
    id: "proh-1",
    form: "prohibitive",
    pattern: "Biển cảnh báo nguy hiểm",
    patternVi: "Cấm vào!",
    beforeJp: "立入禁止！ここに",
    afterJp: "！",
    beforeHira: "たちいりきんし！ここに ",
    afterHira: "！",
    verbDict: "入る",
    verbKana: "はいる",
    verbMeaning: "vào",
    verbGroup: "I",
    answerJp: "入るな",
    answerHira: "はいるな",
    distractors: [
      { jp: "入らないな", hira: "はいらないな", note: "Sai! Dùng Thể Từ điển + な" },
      { jp: "入れ", hira: "はいれ", note: "Thể Mệnh lệnh (vào đi!)" },
      { jp: "入んな", hira: "はいんな", note: "Không phải dạng chuẩn" },
    ],
    translationVi: "Cấm phận sự! Không được vào đây!",
    explanation:
      "Thể Cấm chỉ rất dễ nhớ: TẤT CẢ 3 nhóm đều lấy Thể Từ điển + な. 入る → 入るな (はいるな).",
  },
  {
    id: "proh-2",
    form: "prohibitive",
    pattern: "Biển cảnh báo công cộng",
    patternVi: "Cấm chạm vào!",
    beforeJp: "危険ですから、機械に",
    afterJp: "！",
    beforeHira: "きけんですから、きかいに ",
    afterHira: "！",
    verbDict: "触る",
    verbKana: "さわる",
    verbMeaning: "chạm, sờ vào",
    verbGroup: "I",
    answerJp: "触るな",
    answerHira: "さわるな",
    distractors: [
      { jp: "触らないな", hira: "さわらないな", note: "Sai công thức" },
      { jp: "触れ", hira: "さわれ", note: "Thể Mệnh lệnh" },
      { jp: "触りな", hira: "さわりな", note: "Sai (không dùng gốc ます)" },
    ],
    translationVi: "Nguy hiểm! Cấm sờ vào máy móc!",
    explanation:
      "Thể Từ điển + な → 触るな (さわるな).",
  },
  {
    id: "proh-3",
    form: "prohibitive",
    pattern: "Khẩu ngữ khuyên ngăn thân mật",
    patternVi: "Đừng lo lắng!",
    beforeJp: "大丈夫だよ、",
    afterJp: "！",
    beforeHira: "だいじょうぶだよ、",
    afterHira: "！",
    verbDict: "心配する",
    verbKana: "しんぱいする",
    verbMeaning: "lo lắng",
    verbGroup: "III",
    answerJp: "心配するな",
    answerHira: "しんぱいするな",
    distractors: [
      { jp: "心配しな", hira: "しんぱいしな", note: "Gốc ます + な là ra lệnh nhẹ (làm đi)" },
      { jp: "心配しろ", hira: "しんぱいしろ", note: "Thể Mệnh lệnh" },
      { jp: "心配しないな", hira: "しんぱいしないな", note: "Sai công thức" },
    ],
    translationVi: "Không sao đâu mà, đừng lo lắng!",
    explanation:
      "Nhóm III 心配する + な thành 心配するな (しんぱいするな). Lưu ý: 心配しな lại mang nghĩa ngược lại ('lo đi')!",
  },
  {
    id: "proh-4",
    form: "prohibitive",
    pattern: "Khẩu ngữ động viên",
    patternVi: "Đừng bỏ cuộc!",
    beforeJp: "最後まで",
    afterJp: "！",
    beforeHira: "さいごまで ",
    afterHira: "！",
    verbDict: "諦める",
    verbKana: "あきらめる",
    verbMeaning: "bỏ cuộc",
    verbGroup: "II",
    answerJp: "諦めるな",
    answerHira: "あきらめるな",
    distractors: [
      { jp: "諦めな", hira: "あきらめな", note: "Quên giữ る (nhóm II vẫn giữ る + な)" },
      { jp: "諦めろ", hira: "あきらめろ", note: "Thể Mệnh lệnh" },
      { jp: "諦めないな", hira: "あきらめないな", note: "Sai công thức" },
    ],
    translationVi: "Đừng bỏ cuộc cho đến phút cuối cùng!",
    explanation:
      "Động từ nhóm II vẫn GIỮ NGUYÊN る rồi thêm な: 諦める → 諦めるな (あきらめるな).",
  },
  {
    id: "proh-5",
    form: "prohibitive",
    pattern: "「～V(禁止形)」と書いてあります",
    patternVi: "Trích dẫn biển cấm",
    beforeJp: "あそこに「ここで写真を",
    afterJp: "」と書いてあります。",
    beforeHira: "あそこに「ここで しゃしんを ",
    afterHira: "」と かいてあります。",
    verbDict: "撮る",
    verbKana: "とる",
    verbMeaning: "chụp ảnh",
    verbGroup: "I",
    answerJp: "撮るな",
    answerHira: "とるな",
    distractors: [
      { jp: "撮れ", hira: "とれ", note: "Thể Mệnh lệnh" },
      { jp: "撮りな", hira: "とりな", note: "Sai dạng" },
      { jp: "撮らないな", hira: "とらないな", note: "Sai công thức" },
    ],
    translationVi: "Ở đằng kia có ghi là 'Cấm chụp ảnh ở đây'.",
    explanation:
      "Thể Từ điển + な: 撮る → 撮るな (とるな).",
  },
  {
    id: "proh-6",
    form: "prohibitive",
    pattern: "Cấm chỉ — Nhóm III 来る",
    patternVi: "Đừng đến đây!",
    beforeJp: "危ないから、こっちへ",
    afterJp: "！",
    beforeHira: "あぶないから、こっちへ ",
    afterHira: "！",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来るな",
    answerHira: "くるな",
    distractors: [
      { jp: "来な", hira: "きな", note: "Nghĩa ngược lại ('đến đây đi')" },
      { jp: "来い", hira: "こい", note: "Thể Mệnh lệnh" },
      { jp: "来ないな", hira: "こないな", note: "Sai công thức" },
    ],
    translationVi: "Nguy hiểm lắm, đừng có lại gần phía này!",
    explanation:
      "Nhóm III 来る (くる) giữ nguyên Thể Từ điển + な thành 来るな (くるな).",
  },
  {
    id: "proh-7",
    form: "prohibitive",
    pattern: "Biển cấm công cộng",
    patternVi: "Cấm đỗ xe!",
    beforeJp: "この前に車を",
    afterJp: "！",
    beforeHira: "この まえに くるまを ",
    afterHira: "！",
    verbDict: "止める",
    verbKana: "とめる",
    verbMeaning: "đỗ xe",
    verbGroup: "II",
    answerJp: "止めるな",
    answerHira: "とめるな",
    distractors: [
      { jp: "止めろ", hira: "とめろ", note: "Thể Mệnh lệnh" },
      { jp: "止めな", hira: "とめな", note: "Quên giữ る" },
      { jp: "止めないな", hira: "とめないな", note: "Sai công thức" },
    ],
    translationVi: "Cấm đỗ xe trước cửa này!",
    explanation:
      "Nhóm II giữ nguyên る + な: 止める → 止めるな (とめるな).",
  },
  {
    id: "proh-8",
    form: "prohibitive",
    pattern: "Khẩu ngữ khuyên ngăn",
    patternVi: "Đừng quên nhé!",
    beforeJp: "明日のテストを",
    afterJp: "よ！",
    beforeHira: "あしたの てすとを ",
    afterHira: "よ！",
    verbDict: "忘れる",
    verbKana: "わすれる",
    verbMeaning: "quên",
    verbGroup: "II",
    answerJp: "忘れるな",
    answerHira: "わすれるな",
    distractors: [
      { jp: "忘れろ", hira: "わすれろ", note: "Thể Mệnh lệnh" },
      { jp: "忘れな", hira: "わすれな", note: "Quên giữ る" },
      { jp: "忘れないな", hira: "わすれないな", note: "Sai công thức" },
    ],
    translationVi: "Đừng có quên bài kiểm tra ngày mai đấy nhé!",
    explanation:
      "忘れる + な thành 忘れるな (わすれるな).",
  },
  {
    id: "proh-9",
    form: "prohibitive",
    pattern: "Khẩu ngữ ngăn cản",
    patternVi: "Đừng đi!",
    beforeJp: "外は台風だから、今は",
    afterJp: "！",
    beforeHira: "そとは たいふうだから、いまは ",
    afterHira: "！",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行くな",
    answerHira: "いくな",
    distractors: [
      { jp: "行け", hira: "いけ", note: "Thể Mệnh lệnh" },
      { jp: "行きな", hira: "いきな", note: "Nghĩa ngược lại ('đi đi')" },
      { jp: "行かないな", hira: "いかないな", note: "Sai công thức" },
    ],
    translationVi: "Ngoài trời đang bão đấy, bây giờ đừng đi!",
    explanation:
      "Thể Từ điển 行く + な thành 行くな (いくな).",
  },
  {
    id: "proh-10",
    form: "prohibitive",
    pattern: "Cảnh báo",
    patternVi: "Đừng ăn!",
    beforeJp: "それは古いから、",
    afterJp: "！",
    beforeHira: "それは ふるいから、",
    afterHira: "！",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べるな",
    answerHira: "たべるな",
    distractors: [
      { jp: "食べろ", hira: "たべろ", note: "Thể Mệnh lệnh" },
      { jp: "食べな", hira: "たべな", note: "Nghĩa ngược lại ('ăn đi')" },
      { jp: "食べないな", hira: "たべないな", note: "Sai công thức" },
    ],
    translationVi: "Cái đó để cũ rồi, đừng ăn!",
    explanation:
      "Nhóm II 食べる + な thành 食べるな (たべるな).",
  },
  {
    id: "proh-11",
    form: "prohibitive",
    pattern: "Cấm chỉ",
    patternVi: "Đừng nói dối!",
    beforeJp: "絶対にうそを",
    afterJp: "！",
    beforeHira: "ぜったいに うそを ",
    afterHira: "！",
    verbDict: "つく",
    verbKana: "つく",
    verbMeaning: "nói (dối)",
    verbGroup: "I",
    answerJp: "つくな",
    answerHira: "つくな",
    distractors: [
      { jp: "つけ", hira: "つけ", note: "Thể Mệnh lệnh" },
      { jp: "つきな", hira: "つきな", note: "Sai dạng" },
      { jp: "つかないな", hira: "つかないな", note: "Sai công thức" },
    ],
    translationVi: "Tuyệt đối không được nói dối!",
    explanation:
      "うそをつく (nói dối) chia Thể Cấm chỉ: Thể Từ điển + な → つくな (つくな).",
  },
  {
    id: "proh-12",
    form: "prohibitive",
    pattern: "Biển cảnh báo",
    patternVi: "Cấm bơi!",
    beforeJp: "この川は深いから、",
    afterJp: "！",
    beforeHira: "この かわは ふかいから、",
    afterHira: "！",
    verbDict: "泳ぐ",
    verbKana: "およぐ",
    verbMeaning: "bơi",
    verbGroup: "I",
    answerJp: "泳ぐな",
    answerHira: "およぐな",
    distractors: [
      { jp: "泳げ", hira: "およげ", note: "Thể Mệnh lệnh" },
      { jp: "泳ぎな", hira: "およぎな", note: "Sai dạng" },
      { jp: "泳がないな", hira: "およがないな", note: "Sai công thức" },
    ],
    translationVi: "Con sông này sâu lắm, cấm bơi!",
    explanation:
      "Thể Từ điển 泳ぐ + な thành 泳ぐな (およぐな).",
  },
  {
    id: "proh-13",
    form: "prohibitive",
    pattern: "Khẩu ngữ ngăn cản",
    patternVi: "Đừng mở ra!",
    beforeJp: "その箱はまだ",
    afterJp: "よ！",
    beforeHira: "その はこは まだ ",
    afterHira: "よ！",
    verbDict: "開ける",
    verbKana: "あける",
    verbMeaning: "mở",
    verbGroup: "II",
    answerJp: "開けるな",
    answerHira: "あけるな",
    distractors: [
      { jp: "開けろ", hira: "あけろ", note: "Thể Mệnh lệnh" },
      { jp: "開けな", hira: "あけな", note: "Quên giữ る" },
      { jp: "開けないな", hira: "あけないな", note: "Sai công thức" },
    ],
    translationVi: "Cái hộp đó khoan hãy mở ra nhé!",
    explanation:
      "Nhóm II 開ける + な thành 開けるな (あけるな).",
  },
  {
    id: "proh-14",
    form: "prohibitive",
    pattern: "Nội quy lớp học",
    patternVi: "Đừng nói chuyện trong giờ thi!",
    beforeJp: "テスト中に",
    afterJp: "！",
    beforeHira: "てすとちゅうに ",
    afterHira: "！",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói chuyện",
    verbGroup: "I",
    answerJp: "話すな",
    answerHira: "はなすな",
    distractors: [
      { jp: "話せ", hira: "はなせ", note: "Thể Mệnh lệnh" },
      { jp: "話しな", hira: "はなしな", note: "Sai dạng" },
      { jp: "話さないな", hira: "はなさないな", note: "Sai công thức" },
    ],
    translationVi: "Trong giờ kiểm tra không được nói chuyện!",
    explanation:
      "Thể Từ điển 話す + な thành 話すな (はなすな).",
  },
  {
    id: "proh-15",
    form: "prohibitive",
    pattern: "Nội quy",
    patternVi: "Không được vứt rác!",
    beforeJp: "道にゴミを",
    afterJp: "！",
    beforeHira: "みちに ごみを ",
    afterHira: "！",
    verbDict: "捨てる",
    verbKana: "すてる",
    verbMeaning: "vứt",
    verbGroup: "II",
    answerJp: "捨てるな",
    answerHira: "すてるな",
    distractors: [
      { jp: "捨てろ", hira: "すてろ", note: "Thể Mệnh lệnh" },
      { jp: "捨てな", hira: "すてな", note: "Quên giữ る" },
      { jp: "捨てないな", hira: "すてないな", note: "Sai công thức" },
    ],
    translationVi: "Cấm vứt rác ra đường!",
    explanation:
      "Nhóm II 捨てる + な thành 捨てるな (すてるな).",
  },
  {
    id: "proh-16",
    form: "prohibitive",
    pattern: "Khẩu ngữ ngăn cản",
    patternVi: "Đừng uống nhiều quá!",
    beforeJp: "明日も仕事だから、そんなに",
    afterJp: "よ。",
    beforeHira: "あしたも しごとだから、そんなに ",
    afterHira: "よ。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống (rượu)",
    verbGroup: "I",
    answerJp: "飲むな",
    answerHira: "のむな",
    distractors: [
      { jp: "飲め", hira: "のめ", note: "Thể Mệnh lệnh" },
      { jp: "飲みな", hira: "のみな", note: "Nghĩa ngược lại ('uống đi')" },
      { jp: "飲まないな", hira: "のまないな", note: "Sai công thức" },
    ],
    translationVi: "Ngày mai vẫn phải đi làm đấy, đừng uống nhiều thế chứ.",
    explanation:
      "Thể Từ điển 飲む + な thành 飲むな (のむな).",
  },

  // =========================================================
  // 10. THỂ ĐIỀU KIỆN (conditional — ば形) — 16 câu
  // =========================================================
  {
    id: "cond-1",
    form: "conditional",
    pattern: "V(ば形) + いいですか",
    patternVi: "Nên làm gì thì được ạ?",
    beforeJp: "すみません、どこへ",
    afterJp: "いいですか。",
    beforeHira: "すみません、どこへ ",
    afterHira: " いいですか。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行けば",
    answerHira: "いけば",
    distractors: [
      { jp: "行くば", hira: "いくば", note: "Chưa chuyển く → け" },
      { jp: "行ければ", hira: "いければ", note: "Dư れ (nhầm nhóm II)" },
      { jp: "行かば", hira: "いかば", note: "Nhầm hàng あ" },
    ],
    translationVi: "Xin lỗi, tôi nên đi đâu thì được ạ?",
    explanation:
      "Mẫu xin lời khuyên ～ばいいですか dùng Thể Điều kiện ば. Nhóm I 行く → く → け + ば thành 行けば (いけば).",
  },
  {
    id: "cond-2",
    form: "conditional",
    pattern: "V(ば形) + V(辞書形) + ほど",
    patternVi: "Càng... càng...",
    beforeJp: "日本語は",
    afterJp: "するほど面白いです。",
    beforeHira: "にほんごは ",
    afterHira: " するほど おもしろいです。",
    verbDict: "勉強する",
    verbKana: "べんきょうする",
    verbMeaning: "học",
    verbGroup: "III",
    answerJp: "勉強すれば",
    answerHira: "べんきょうすれば",
    distractors: [
      { jp: "勉強しば", hira: "べんきょうしば", note: "Chia sai nhóm III" },
      { jp: "勉強するば", hira: "べんきょうするば", note: "Chưa chia thể ば" },
      { jp: "勉強せれば", hira: "べんきょうせれば", note: "Chia sai nhóm III" },
    ],
    translationVi: "Tiếng Nhật càng học lại càng thấy thú vị.",
    explanation:
      "Mẫu ～ば～ほど (càng... càng...). Nhóm III する chia Thể Điều kiện là すれば → 勉強すれば (べんきょうすれば).",
  },
  {
    id: "cond-3",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu làm V thì...",
    beforeJp: "このボタンを押",
    afterJp: "、ドアが開きます。",
    beforeHira: "この ぼたんを お",
    afterHira: "、どあが あきます。",
    verbDict: "押す",
    verbKana: "おす",
    verbMeaning: "ấn, bấm",
    verbGroup: "I",
    answerJp: "せば",
    answerHira: "せば",
    distractors: [
      { jp: "すば", hira: "すば", note: "Chưa đổi す → せ" },
      { jp: "しば", hira: "しば", note: "Nhầm hàng い" },
      { jp: "されば", hira: "されば", note: "Sai dạng" },
    ],
    translationVi: "Nếu bấm nút này thì cửa sẽ mở ra.",
    explanation:
      "Nhóm I 押す → đổi す → せ + ば thành 押せば (おせば).",
  },
  {
    id: "cond-4",
    form: "conditional",
    pattern: "V(ば形) — Nhóm II",
    patternVi: "Nếu làm V thì...",
    beforeJp: "よく",
    afterJp: "、違いが分かりますよ。",
    beforeHira: "よく ",
    afterHira: "、ちがいが わかりますよ。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "nhìn, xem",
    verbGroup: "II",
    answerJp: "見れば",
    answerHira: "みれば",
    distractors: [
      { jp: "見ば", hira: "みば", note: "Thiếu れ (nhóm II: bỏ る + れば)" },
      { jp: "見るば", hira: "みるば", note: "Chưa đổi る → れ" },
      { jp: "見られば", hira: "みられば", note: "Dư ら" },
    ],
    translationVi: "Nếu nhìn kỹ thì bạn sẽ nhận ra điểm khác biệt đấy.",
    explanation:
      "Nhóm II chia Thể Điều kiện: bỏ る + れば. 見る → 見れば (みれば).",
  },
  {
    id: "cond-5",
    form: "conditional",
    pattern: "V(ば形) — Nhóm III 来る",
    patternVi: "Nếu đến thì...",
    beforeJp: "春が",
    afterJp: "、桜が咲きます。",
    beforeHira: "はるが ",
    afterHira: "、さくらが さきます。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来れば",
    answerHira: "くれば",
    distractors: [
      { jp: "きれば", hira: "きれば", note: "Sai cách đọc (phải là くれば)" },
      { jp: "来ば", hira: "こば", note: "Sai dạng" },
      { jp: "来るば", hira: "くるば", note: "Chưa chia thể ば" },
    ],
    translationVi: "Nếu mùa xuân đến thì hoa anh đào sẽ nở.",
    explanation:
      "Nhóm III 来る (くる) chia Thể Điều kiện là 来れば (くれば).",
  },
  {
    id: "cond-6",
    form: "conditional",
    pattern: "V(ば形) + よかった",
    patternVi: "Giá mà đã làm thì tốt biết mấy",
    beforeJp: "もっと早く",
    afterJp: "よかったです。",
    beforeHira: "もっと はやく ",
    afterHira: " よかったです。",
    verbDict: "起きる",
    verbKana: "おきる",
    verbMeaning: "thức dậy",
    verbGroup: "II",
    answerJp: "起きれば",
    answerHira: "おきれば",
    distractors: [
      { jp: "起きば", hira: "おきば", note: "Thiếu れ" },
      { jp: "起きるば", hira: "おきるば", note: "Chưa chia thể ば" },
      { jp: "起きたば", hira: "おきたば", note: "Sai cấu trúc" },
    ],
    translationVi: "Giá mà tôi dậy sớm hơn thì tốt biết mấy.",
    explanation:
      "Mẫu bày tỏ sự hối tiếc Vば + よかった. Nhóm II 起きる → bỏ る + れば thành 起きれば (おきれば).",
  },
  {
    id: "cond-7",
    form: "conditional",
    pattern: "V(ば形) + V(辞書形) + ほど",
    patternVi: "Càng đọc càng...",
    beforeJp: "この本は",
    afterJp: "読むほど好きになります。",
    beforeHira: "この ほんは ",
    afterHira: " よむほど すきに なります。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読めば",
    answerHira: "よめば",
    distractors: [
      { jp: "読むば", hira: "よむば", note: "Chưa đổi む → め" },
      { jp: "読みば", hira: "よみば", note: "Nhầm hàng い" },
      { jp: "読めれば", hira: "よめれば", note: "Dư れ" },
    ],
    translationVi: "Cuốn sách này càng đọc lại càng thấy thích.",
    explanation:
      "Nhóm I 読む → đổi む → め + ば thành 読めば (よめば).",
  },
  {
    id: "cond-8",
    form: "conditional",
    pattern: "V(ば形) + いいですか",
    patternVi: "Nên viết thế nào thì được?",
    beforeJp: "この書類はどう",
    afterJp: "いいですか。",
    beforeHira: "この しょるいは どう ",
    afterHira: " いいですか。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書けば",
    answerHira: "かけば",
    distractors: [
      { jp: "書くば", hira: "かくば", note: "Chưa đổi く → け" },
      { jp: "書きば", hira: "かきば", note: "Nhầm hàng い" },
      { jp: "書ければ", hira: "かければ", note: "Dư れ" },
    ],
    translationVi: "Tài liệu này tôi nên viết như thế nào thì được ạ?",
    explanation:
      "Nhóm I 書く → đổi く → け + ば thành 書けば (かけば) + いいですか.",
  },
  {
    id: "cond-9",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu uống thì...",
    beforeJp: "この薬を",
    afterJp: "、すぐ良くなりますよ。",
    beforeHira: "この くすりを ",
    afterHira: "、すぐ よくなりますよ。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲めば",
    answerHira: "のめば",
    distractors: [
      { jp: "飲むば", hira: "のむば", note: "Chưa đổi む → め" },
      { jp: "飲みば", hira: "のみば", note: "Nhầm hàng い" },
      { jp: "飲まば", hira: "のまば", note: "Nhầm hàng あ" },
    ],
    translationVi: "Nếu uống thuốc này thì sẽ nhanh khỏi thôi.",
    explanation:
      "Nhóm I 飲む → đổi む → め + ば thành 飲めば (のめば).",
  },
  {
    id: "cond-10",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu mua ở đó thì...",
    beforeJp: "インターネットで",
    afterJp: "、もっと安いです。",
    beforeHira: "いんたーねっとで ",
    afterHira: "、もっと やすいです。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買えば",
    answerHira: "かえば",
    distractors: [
      { jp: "買うば", hira: "かうば", note: "Chưa đổi う → え" },
      { jp: "買いば", hira: "かいば", note: "Nhầm hàng い" },
      { jp: "買わば", hira: "かわば", note: "Nhầm hàng あ" },
    ],
    translationVi: "Nếu mua qua mạng thì sẽ rẻ hơn nữa.",
    explanation:
      "Nhóm I 買う → đổi う → え + ば thành 買えば (かえば).",
  },
  {
    id: "cond-11",
    form: "conditional",
    pattern: "V(ば形) — Nhóm II",
    patternVi: "Nếu ăn thì...",
    beforeJp: "毎日野菜を",
    afterJp: "、体にいいです。",
    beforeHira: "まいにち やさいを ",
    afterHira: "、からだに いいです。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べれば",
    answerHira: "たべれば",
    distractors: [
      { jp: "食べば", hira: "たべば", note: "Thiếu れ" },
      { jp: "食べるば", hira: "たべるば", note: "Chưa đổi る → れ" },
      { jp: "食べられば", hira: "たべられば", note: "Dư ら" },
    ],
    translationVi: "Nếu ăn rau mỗi ngày thì rất tốt cho sức khỏe.",
    explanation:
      "Nhóm II 食べる → bỏ る + れば thành 食べれば (たべれば).",
  },
  {
    id: "cond-12",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu đợi thì...",
    beforeJp: "あと5分",
    afterJp: "、バスが来ますよ。",
    beforeHira: "あと ごふん ",
    afterHira: "、ばすが きますよ。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待てば",
    answerHira: "まてば",
    distractors: [
      { jp: "待つば", hira: "まつば", note: "Chưa đổi つ → て" },
      { jp: "待ちば", hira: "まちば", note: "Nhầm hàng い" },
      { jp: "待たば", hira: "またば", note: "Nhầm hàng あ" },
    ],
    translationVi: "Nếu đợi thêm 5 phút nữa thì xe buýt sẽ tới đấy.",
    explanation:
      "Nhóm I 待つ → đổi つ → て + ば thành 待てば (まてば).",
  },
  {
    id: "cond-13",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu có thời gian...",
    beforeJp: "時間が",
    afterJp: "、旅行に行きたいです。",
    beforeHira: "じかんが ",
    afterHira: "、りょこうに いきたいです。",
    verbDict: "ある",
    verbKana: "ある",
    verbMeaning: "có",
    verbGroup: "I",
    answerJp: "あれば",
    answerHira: "あれば",
    distractors: [
      { jp: "あるば", hira: "あるば", note: "Chưa đổi る → れ" },
      { jp: "ありば", hira: "ありば", note: "Nhầm hàng い" },
      { jp: "あば", hira: "あば", note: "Mất gốc" },
    ],
    translationVi: "Nếu có thời gian thì tôi muốn đi du lịch.",
    explanation:
      "Với động từ trạng thái ある, vế sau vẫn dùng được ～たいです! ある → あれば (あれば).",
  },
  {
    id: "cond-14",
    form: "conditional",
    pattern: "V(ば形) + V(辞書形) + ほど",
    patternVi: "Càng nói càng...",
    beforeJp: "外国語は",
    afterJp: "話すほど上手になります。",
    beforeHira: "がいこくごは ",
    afterHira: " はなすほど じょうずに なります。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話せば",
    answerHira: "はなせば",
    distractors: [
      { jp: "話すば", hira: "はなすば", note: "Chưa đổi す → せ" },
      { jp: "話しば", hira: "はなしば", note: "Nhầm hàng い" },
      { jp: "話さば", hira: "はなさば", note: "Nhầm hàng あ" },
    ],
    translationVi: "Ngoại ngữ càng nói nhiều thì càng giỏi lên.",
    explanation:
      "Nhóm I 話す → đổi す → せ + ば thành 話せば (はなせば).",
  },
  {
    id: "cond-15",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu vội thì...",
    beforeJp: "今から",
    afterJp: "、9時の電車に間に合います。",
    beforeHira: "いまから ",
    afterHira: "、くじの でんしゃに まにあいます。",
    verbDict: "急ぐ",
    verbKana: "いそぐ",
    verbMeaning: "vội, nhanh chân",
    verbGroup: "I",
    answerJp: "急げば",
    answerHira: "いそげば",
    distractors: [
      { jp: "急けば", hira: "いそけば", note: "Quên tenten (ぐ → げ)" },
      { jp: "急ぐば", hira: "いそぐば", note: "Chưa đổi ぐ → げ" },
      { jp: "急ぎば", hira: "いそぎば", note: "Nhầm hàng い" },
    ],
    translationVi: "Nếu bây giờ đi gấp thì sẽ kịp chuyến tàu lúc 9 giờ.",
    explanation:
      "Nhóm I 急ぐ → đổi ぐ → げ + ば thành 急げば (いそげば).",
  },
  {
    id: "cond-16",
    form: "conditional",
    pattern: "V(ば形) — Điều kiện giả định",
    patternVi: "Nếu tra từ điển...",
    beforeJp: "辞書で",
    afterJp: "、意味がすぐ分かります。",
    beforeHira: "じしょで ",
    afterHira: "、いみが すぐ わかります。",
    verbDict: "調べる",
    verbKana: "しらべる",
    verbMeaning: "tra cứu",
    verbGroup: "II",
    answerJp: "調べれば",
    answerHira: "しらべれば",
    distractors: [
      { jp: "調べば", hira: "しらべば", note: "Thiếu れ" },
      { jp: "調べるば", hira: "しらべるば", note: "Chưa chia thể ば" },
      { jp: "調べられば", hira: "しらべられば", note: "Dư ら" },
    ],
    translationVi: "Nếu tra trong từ điển thì sẽ hiểu nghĩa ngay lập tức.",
    explanation:
      "Nhóm II 調べる → bỏ る + れば thành 調べれば (しらべれば).",
  },

  // =========================================================
  // 11a. THỂ BỊ ĐỘNG (passive — 受身形) — 16 câu
  // =========================================================
  {
    id: "pas-1",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Bị ai đó làm gì (trực tiếp)",
    beforeJp: "昨日、私は母に",
    afterJp: "ました。",
    beforeHira: "きのう、わたしは ははに ",
    afterHira: "ました。",
    verbDict: "叱る",
    verbKana: "しかる",
    verbMeaning: "mắng",
    verbGroup: "I",
    answerJp: "叱られ",
    answerHira: "しかられ",
    distractors: [
      { jp: "叱り", hira: "しかり", note: "Chủ động (tôi mắng mẹ)" },
      { jp: "叱らせ", hira: "しからせ", note: "Thể Sai khiến" },
      { jp: "叱れ", hira: "しかれ", note: "Thể Khả năng" },
    ],
    translationVi: "Hôm qua tôi bị mẹ mắng.",
    explanation:
      "Cấu trúc bị động trực tiếp A は B に V(受身形). Nhóm I 叱る → る → ら + れる thành 叱られる → quá khứ 叱られました (しかられました).",
  },
  {
    id: "pas-2",
    form: "passive",
    pattern: "Bị động gián tiếp (phiền toái)",
    patternVi: "Bị ảnh hưởng bất lợi",
    beforeJp: "帰る途中、雨に",
    afterJp: "て、服が濡れました。",
    beforeHira: "かえる とちゅう、あめに ",
    afterHira: "て、ふくが ぬれました。",
    verbDict: "降る",
    verbKana: "ふる",
    verbMeaning: "rơi (mưa)",
    verbGroup: "I",
    answerJp: "降られ",
    answerHira: "ふられ",
    distractors: [
      { jp: "降っ", hira: "ふっ", note: "Chủ động (không đi với 雨に)" },
      { jp: "降らせ", hira: "ふらせ", note: "Thể Sai khiến" },
      { jp: "降れ", hira: "ふれ", note: "Thể Khả năng" },
    ],
    translationVi: "Trên đường về tôi bị dính mưa nên quần áo ướt hết.",
    explanation:
      "Bị động gián tiếp (phiền toái) đặc trưng của tiếng Nhật: 雨に降られる (bị mưa rơi trúng). Nhóm I 降る → 降られる (ふられる).",
  },
  {
    id: "pas-3",
    form: "passive",
    pattern: "A は B に V(受身形) — Nhóm II",
    patternVi: "Được ai đó khen",
    beforeJp: "私は先生に",
    afterJp: "ました。",
    beforeHira: "わたしは せんせいに ",
    afterHira: "ました。",
    verbDict: "褒める",
    verbKana: "ほめる",
    verbMeaning: "khen ngợi",
    verbGroup: "II",
    answerJp: "褒められ",
    answerHira: "ほめられ",
    distractors: [
      { jp: "褒め", hira: "ほめ", note: "Chủ động" },
      { jp: "褒めさせ", hira: "ほめさせ", note: "Thể Sai khiến" },
      { jp: "褒まれ", hira: "ほまれ", note: "Chia nhầm nhóm I" },
    ],
    translationVi: "Tôi đã được thầy giáo khen ngợi.",
    explanation:
      "Nhóm II chia Thể Bị động: bỏ る + られる. 褒める → 褒められる → quá khứ 褒められました (ほめられました).",
  },
  {
    id: "pas-4",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Bị giẫm lên chân",
    beforeJp: "電車の中で隣の人に足を",
    afterJp: "ました。",
    beforeHira: "でんしゃの なかで となりの ひとに あしを ",
    afterHira: "ました。",
    verbDict: "踏む",
    verbKana: "ふむ",
    verbMeaning: "giẫm lên",
    verbGroup: "I",
    answerJp: "踏まれ",
    answerHira: "ふまれ",
    distractors: [
      { jp: "踏み", hira: "ふみ", note: "Chủ động" },
      { jp: "踏ませ", hira: "ふませ", note: "Thể Sai khiến" },
      { jp: "踏め", hira: "ふめ", note: "Thể Khả năng" },
    ],
    translationVi: "Trong tàu điện tôi bị người đứng cạnh giẫm lên chân.",
    explanation:
      "Nhóm I 踏む → đổi む → ま + れる thành 踏まれる → quá khứ 踏まれました (ふまれました).",
  },
  {
    id: "pas-5",
    form: "passive",
    pattern: "A は B に V(受身形) — Nhóm III",
    patternVi: "Được mời / Bị làm gì",
    beforeJp: "友達にパーティーに",
    afterJp: "ました。",
    beforeHira: "ともだちに ぱーてぃーに ",
    afterHira: "ました。",
    verbDict: "招待する",
    verbKana: "しょうたいする",
    verbMeaning: "mời",
    verbGroup: "III",
    answerJp: "招待され",
    answerHira: "しょうたいされ",
    distractors: [
      { jp: "招待し", hira: "しょうたいし", note: "Chủ động" },
      { jp: "招待させ", hira: "しょうたいさせ", note: "Thể Sai khiến" },
      { jp: "招待しられ", hira: "しょうたいしられ", note: "Chia sai nhóm III" },
    ],
    translationVi: "Tôi đã được bạn mời tới dự tiệc.",
    explanation:
      "Nhóm III する chia Thể Bị động là される: 招待する → 招待される → 招待されました (しょうたいされました).",
  },
  {
    id: "pas-6",
    form: "passive",
    pattern: "A は B に V(受身形) — Ngoại lệ đuôi う",
    patternVi: "Được rủ (う → わ + れる)",
    beforeJp: "先輩に映画に",
    afterJp: "ました。",
    beforeHira: "せんぱいに えいがに ",
    afterHira: "ました。",
    verbDict: "誘う",
    verbKana: "さそう",
    verbMeaning: "rủ rê",
    verbGroup: "I",
    answerJp: "誘われ",
    answerHira: "さそわれ",
    distractors: [
      { jp: "誘あれ", hira: "さそあれ", note: "Sai! Đuôi う phải đổi thành わ" },
      { jp: "誘い", hira: "さそい", note: "Chủ động" },
      { jp: "誘わせ", hira: "さそわせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã được tiền bối rủ đi xem phim.",
    explanation:
      "Nhóm I đuôi う chuyển thành わ + れる (giống quy tắc Thể ない): 誘う → 誘われる → 誘われました (さそわれました).",
  },
  {
    id: "pas-7",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Bị cắn",
    beforeJp: "公園で犬に手を",
    afterJp: "ました。",
    beforeHira: "こうえんで いぬに てを ",
    afterHira: "ました。",
    verbDict: "噛む",
    verbKana: "かむ",
    verbMeaning: "cắn",
    verbGroup: "I",
    answerJp: "噛まれ",
    answerHira: "かまれ",
    distractors: [
      { jp: "噛み", hira: "かみ", note: "Chủ động" },
      { jp: "噛ませ", hira: "かませ", note: "Thể Sai khiến" },
      { jp: "噛め", hira: "かめ", note: "Thể Khả năng" },
    ],
    translationVi: "Tôi bị chó cắn vào tay ở công viên.",
    explanation:
      "Nhóm I 噛む → む → ま + れる thành 噛まれる → 噛まれました (かまれました).",
  },
  {
    id: "pas-8",
    form: "passive",
    pattern: "Bị động sở hữu (bị ăn mất)",
    patternVi: "Bị ai ăn mất đồ của mình",
    beforeJp: "弟に私のケーキを",
    afterJp: "ました。",
    beforeHira: "おとうとに わたしの けーきを ",
    afterHira: "ました。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べられ",
    answerHira: "たべられ",
    distractors: [
      { jp: "食べ", hira: "たべ", note: "Chủ động" },
      { jp: "食べさせ", hira: "たべさせ", note: "Thể Sai khiến" },
      { jp: "食べれ", hira: "たべれ", note: "Dạng khả năng rút gọn" },
    ],
    translationVi: "Tôi bị em trai ăn mất chiếc bánh ngọt của mình.",
    explanation:
      "Nhóm II 食べる → bỏ る + られる thành 食べられる → quá khứ 食べられました (たべられました).",
  },
  {
    id: "pas-9",
    form: "passive",
    pattern: "Bị động sáng tạo / công trình (によって)",
    patternVi: "Được viết bởi ai",
    beforeJp: "この小説は有名な作家によって",
    afterJp: "ました。",
    beforeHira: "この しょうせつは ゆうめいな さっかに よって ",
    afterHira: "ました。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書かれ",
    answerHira: "かかれ",
    distractors: [
      { jp: "書き", hira: "かき", note: "Chủ động" },
      { jp: "書け", hira: "かけ", note: "Thể Khả năng" },
      { jp: "書かせ", hira: "かかせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Cuốn tiểu thuyết này được viết bởi một nhà văn nổi tiếng.",
    explanation:
      "Tác phẩm/công trình được tạo bởi ai dùng ～によって + V(受身形). Nhóm I 書く → 書かれる → 書かれました (かかれました).",
  },
  {
    id: "pas-10",
    form: "passive",
    pattern: "Bị động khách quan",
    patternVi: "Được sử dụng rộng rãi",
    beforeJp: "英語は世界中で",
    afterJp: "ています。",
    beforeHira: "えいごは せかいじゅうで ",
    afterHira: "ています。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話され",
    answerHira: "はなされ",
    distractors: [
      { jp: "話し", hira: "はなし", note: "Chủ động" },
      { jp: "話せ", hira: "はなせ", note: "Thể Khả năng" },
      { jp: "話させ", hira: "はなさせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Tiếng Anh được sử dụng (nói) trên khắp thế giới.",
    explanation:
      "Nhóm I 話す → đổi す → さ + れる thành 話される → 話されています (はなされています).",
  },
  {
    id: "pas-11",
    form: "passive",
    pattern: "Bị động gián tiếp — Nhóm III 来る",
    patternVi: "Bị ai đó đến (gây bất tiện)",
    beforeJp: "忙しい時に急にお客さんに",
    afterJp: "て、困りました。",
    beforeHira: "いそがしい ときに きゅうに おきゃくさんに ",
    afterHira: "て、こまりました。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来られ",
    answerHira: "こられ",
    distractors: [
      { jp: "きられ", hira: "きられ", note: "Sai cách đọc (phải là こられ)" },
      { jp: "来", hira: "き", note: "Chủ động" },
      { jp: "来させ", hira: "こさせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Đúng lúc bận rộn lại có khách bất ngờ đến nên tôi rất bối rối.",
    explanation:
      "Nhóm III 来る (くる) chia Thể Bị động là 来られる (こられる) → dạng nối て là 来られて (こられて).",
  },
  {
    id: "pas-12",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Bị lấy trộm",
    beforeJp: "駅で財布を",
    afterJp: "ました。",
    beforeHira: "えきで さいふを ",
    afterHira: "ました。",
    verbDict: "盗む",
    verbKana: "ぬすむ",
    verbMeaning: "ăn trộm",
    verbGroup: "I",
    answerJp: "盗まれ",
    answerHira: "ぬすまれ",
    distractors: [
      { jp: "盗み", hira: "ぬすみ", note: "Chủ động" },
      { jp: "盗め", hira: "ぬすめ", note: "Thể Khả năng" },
      { jp: "盗ませ", hira: "ぬすませ", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã bị lấy trộm ví ở nhà ga.",
    explanation:
      "Nhóm I 盗む → む → ま + れる thành 盗まれる → 盗まれました (ぬすまれました).",
  },
  {
    id: "pas-13",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Được hỏi đường",
    beforeJp: "外国人に道を",
    afterJp: "ました。",
    beforeHira: "がいこくじんに みちを ",
    afterHira: "ました。",
    verbDict: "聞く",
    verbKana: "きく",
    verbMeaning: "hỏi",
    verbGroup: "I",
    answerJp: "聞かれ",
    answerHira: "きかれ",
    distractors: [
      { jp: "聞き", hira: "きき", note: "Chủ động" },
      { jp: "聞け", hira: "きけ", note: "Thể Khả năng" },
      { jp: "聞かせ", hira: "きかせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Tôi đã được một người nước ngoài hỏi đường.",
    explanation:
      "Nhóm I 聞く → く → か + れる thành 聞かれる → 聞かれました (きかれました).",
  },
  {
    id: "pas-14",
    form: "passive",
    pattern: "Bị động sự kiện",
    patternVi: "Được tổ chức",
    beforeJp: "来年、東京で国際会議が",
    afterJp: "ます。",
    beforeHira: "らいねん、とうきょうで こくさいかいぎが ",
    afterHira: "ます。",
    verbDict: "開く",
    verbKana: "ひらく",
    verbMeaning: "tổ chức, khai mạc",
    verbGroup: "I",
    answerJp: "開かれ",
    answerHira: "ひらかれ",
    distractors: [
      { jp: "開き", hira: "ひらき", note: "Chủ động" },
      { jp: "開け", hira: "ひらけ", note: "Thể Khả năng" },
      { jp: "開かせ", hira: "ひらかせ", note: "Thể Sai khiến" },
    ],
    translationVi: "Năm sau một hội nghị quốc tế sẽ được tổ chức tại Tokyo.",
    explanation:
      "Nhóm I 開く (ひらく) → く → か + れる thành 開かれる → 開かれます (ひらかれます).",
  },
  {
    id: "pas-15",
    form: "passive",
    pattern: "Bị động gián tiếp (bị xem trộm)",
    patternVi: "Bị nhìn thấy nhật ký",
    beforeJp: "妹に日記を",
    afterJp: "てしまいました。",
    beforeHira: "いもうとに にっきを ",
    afterHira: "て しまいました。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見られ",
    answerHira: "みられ",
    distractors: [
      { jp: "見", hira: "み", note: "Chủ động" },
      { jp: "見させ", hira: "みさせ", note: "Thể Sai khiến" },
      { jp: "見れ", hira: "みれ", note: "Dạng khả năng rút gọn" },
    ],
    translationVi: "Tôi bị em gái lỡ xem mất quyển nhật ký rồi.",
    explanation:
      "Nhóm II 見る → bỏ る + られる thành 見られる → 見られてしまいました (みられてしまいました).",
  },
  {
    id: "pas-16",
    form: "passive",
    pattern: "A は B に V(受身形)",
    patternVi: "Được nhờ vả",
    beforeJp: "部長に翻訳の仕事を",
    afterJp: "ました。",
    beforeHira: "ぶちょうに ほんやくの しごとを ",
    afterHira: "ました。",
    verbDict: "頼む",
    verbKana: "たのむ",
    verbMeaning: "nhờ cậy",
    verbGroup: "I",
    answerJp: "頼まれ",
    answerHira: "たのまれ",
    distractors: [
      { jp: "頼み", hira: "たのみ", note: "Chủ động" },
      { jp: "頼ませ", hira: "たのませ", note: "Thể Sai khiến" },
      { jp: "頼め", hira: "たのめ", note: "Thể Khả năng" },
    ],
    translationVi: "Tôi được trưởng phòng nhờ làm công việc biên dịch.",
    explanation:
      "Nhóm I 頼む → む → ま + れる thành 頼まれる → 頼まれました (たのまれました).",
  },

  // =========================================================
  // 11b. THỂ SAI KHIẾN (causative — 使役形) — 16 câu
  // =========================================================
  {
    id: "caus-1",
    form: "causative",
    pattern: "Sai khiến bắt buộc (Nhóm III)",
    patternVi: "Bắt ai đó làm gì",
    beforeJp: "部長は私に出張",
    afterJp: "ました。",
    beforeHira: "ぶちょうは わたしに しゅっちょう",
    afterHira: "ました。",
    verbDict: "出張する",
    verbKana: "しゅっちょうする",
    verbMeaning: "đi công tác",
    verbGroup: "III",
    answerJp: "させ",
    answerHira: "させ",
    distractors: [
      { jp: "され", hira: "され", note: "Thể Bị động" },
      { jp: "し", hira: "し", note: "Chủ động thường" },
      { jp: "しさせ", hira: "しさせ", note: "Dư し (する → させる)" },
    ],
    translationVi: "Trưởng phòng đã cử (bắt) tôi đi công tác.",
    explanation:
      "Động từ nhóm III する chia Thể Sai khiến là させる → quá khứ 出張させました (しゅっちょうさせました).",
  },
  {
    id: "caus-2",
    form: "causative",
    pattern: "V(使役て形) + ください",
    patternVi: "Xin phép cho tôi được làm gì",
    beforeJp: "頭が痛いので、少し",
    afterJp: "ください。",
    beforeHira: "あたまが いたいので、すこし ",
    afterHira: " ください。",
    verbDict: "休む",
    verbKana: "やすむ",
    verbMeaning: "nghỉ ngơi",
    verbGroup: "I",
    answerJp: "休ませて",
    answerHira: "やすませて",
    distractors: [
      { jp: "休んで", hira: "やすんで", note: "Nghĩa là 'Anh hãy nghỉ đi' (sai đối tượng)" },
      { jp: "休まれて", hira: "やすまれて", note: "Thể Bị động" },
      { jp: "休めさせて", hira: "やすめさせて", note: "Chia sai nhóm I" },
    ],
    translationVi: "Vì bị đau đầu nên xin hãy cho phép tôi nghỉ ngơi một chút ạ.",
    explanation:
      "Mẫu xin phép lịch sự ～させてください (hãy cho tôi được làm...). Nhóm I 休む → む → ま + せる thành 休ませる → 休ませてください (やすませてください).",
  },
  {
    id: "caus-3",
    form: "causative",
    pattern: "Sai khiến bắt buộc (Nhóm II)",
    patternVi: "Bắt con ăn rau",
    beforeJp: "母は子供に毎日野菜を",
    afterJp: "ます。",
    beforeHira: "ははは こどもに まいにち やさいを ",
    afterHira: "ます。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べさせ",
    answerHira: "たべさせ",
    distractors: [
      { jp: "食べられ", hira: "たべられ", note: "Thể Bị động" },
      { jp: "食べ", hira: "たべ", note: "Chủ động thường" },
      { jp: "食べせ", hira: "たべせ", note: "Thiếu さ (nhóm II: bỏ る + させる)" },
    ],
    translationVi: "Mẹ bắt con ăn rau mỗi ngày.",
    explanation:
      "Nhóm II chia Thể Sai khiến: bỏ る + させる. 食べる → 食べさせる → 食べさせます (たべさせます).",
  },
  {
    id: "caus-4",
    form: "causative",
    pattern: "Sai khiến cho phép",
    patternVi: "Cho phép ai đi đâu",
    beforeJp: "両親は私を日本へ",
    afterJp: "てくれました。",
    beforeHira: "りょうしんは わたしを にほんへ ",
    afterHira: "て くれました。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行かせ",
    answerHira: "いかせ",
    distractors: [
      { jp: "行かれ", hira: "いかれ", note: "Thể Bị động" },
      { jp: "行っ", hira: "いっ", note: "Chủ động thường" },
      { jp: "行け", hira: "いけ", note: "Thể Khả năng" },
    ],
    translationVi: "Bố mẹ đã cho phép tôi đi Nhật.",
    explanation:
      "Khi kết hợp với てくれる, Thể Sai khiến mang sắc thái 'cho phép'. Nhóm I 行く → く → か + せる thành 行かせる → 行かせてくれました (いかせてくれました).",
  },
  {
    id: "caus-5",
    form: "causative",
    pattern: "Sai khiến bắt buộc (Nhóm I)",
    patternVi: "Bắt viết bài",
    beforeJp: "先生は学生に作文を",
    afterJp: "ました。",
    beforeHira: "せんせいは がくせいに さくぶんを ",
    afterHira: "ました。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書かせ",
    answerHira: "かかせ",
    distractors: [
      { jp: "書かれ", hira: "かかれ", note: "Thể Bị động" },
      { jp: "書き", hira: "かき", note: "Chủ động thường" },
      { jp: "書け", hira: "かけ", note: "Thể Khả năng" },
    ],
    translationVi: "Thầy giáo đã bắt học sinh viết bài tập làm văn.",
    explanation:
      "Nhóm I 書く → đổi く → か + せる thành 書かせる → 書かせました (かかせました).",
  },
  {
    id: "caus-6",
    form: "causative",
    pattern: "V(使役て形) + いただけませんか",
    patternVi: "Xin phép cho tôi về sớm",
    beforeJp: "用事があるので、今日は早く",
    afterJp: "いただけませんか。",
    beforeHira: "ようじが あるので、きょうは はやく ",
    afterHira: " いただけませんか。",
    verbDict: "帰る",
    verbKana: "かえる",
    verbMeaning: "về",
    verbGroup: "I",
    answerJp: "帰らせて",
    answerHira: "かえらせて",
    distractors: [
      { jp: "帰って", hira: "かえって", note: "Nghĩa là 'Anh về sớm đi'" },
      { jp: "帰られて", hira: "かえられて", note: "Thể Bị động" },
      { jp: "帰させて", hira: "かえさせて", note: "Nhầm nhóm II (帰る là nhóm I)" },
    ],
    translationVi: "Vì có việc bận nên hôm nay xin anh cho phép tôi về sớm có được không ạ?",
    explanation:
      "帰る thuộc nhóm I đặc biệt → る → ら + せる thành 帰らせる → 帰らせていただけませんか (かえらせていただけませんか).",
  },
  {
    id: "caus-7",
    form: "causative",
    pattern: "Sai khiến — Ngoại lệ đuôi う",
    patternVi: "Bắt đi mua (う → わ + せる)",
    beforeJp: "兄は私にジュースを",
    afterJp: "ました。",
    beforeHira: "あには わたしに じゅーすを ",
    afterHira: "ました。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買わせ",
    answerHira: "かわせ",
    distractors: [
      { jp: "買あせ", hira: "かあせ", note: "Sai! Đuôi う phải thành わ" },
      { jp: "買われ", hira: "かわれ", note: "Thể Bị động" },
      { jp: "買い", hira: "かい", note: "Chủ động thường" },
    ],
    translationVi: "Anh trai bắt tôi đi mua nước hoa quả.",
    explanation:
      "Nhóm I đuôi う → わ + せる: 買う → 買わせる → 買わせました (かわせました).",
  },
  {
    id: "caus-8",
    form: "causative",
    pattern: "Sai khiến — Nhóm III 来る",
    patternVi: "Gọi / yêu cầu ai đến",
    beforeJp: "社長は明日、担当者を会社に",
    afterJp: "ます。",
    beforeHira: "しゃちょうは あした、たんとうしゃを かいしゃに ",
    afterHira: "ます。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来させ",
    answerHira: "こさせ",
    distractors: [
      { jp: "きさせ", hira: "きさせ", note: "Sai cách đọc (phải là こさせ)" },
      { jp: "来られ", hira: "こられ", note: "Thể Bị động" },
      { jp: "来", hira: "き", note: "Chủ động thường" },
    ],
    translationVi: "Giám đốc yêu cầu người phụ trách ngày mai đến công ty.",
    explanation:
      "Nhóm III 来る (くる) chia Thể Sai khiến là 来させる (こさせる) → 来させます (こさせます).",
  },
  {
    id: "caus-9",
    form: "causative",
    pattern: "Sai khiến (làm ai phải đợi)",
    patternVi: "Xin lỗi vì đã để bạn đợi",
    beforeJp: "お",
    afterJp: "しました！遅れてすみません。",
    beforeHira: "お",
    afterHira: "しました！おくれて すみません。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待たせ",
    answerHira: "またせ",
    distractors: [
      { jp: "待たれ", hira: "またれ", note: "Thể Bị động" },
      { jp: "待ち", hira: "まち", note: "Không mang nghĩa 'để ai đợi'" },
      { jp: "待て", hira: "まて", note: "Thể Mệnh lệnh / Khả năng" },
    ],
    translationVi: "Xin lỗi đã để anh/chị phải chờ lâu! Tôi đến muộn quá.",
    explanation:
      "Cụm giao tiếp kinh điển お待たせしました (Xin lỗi đã để quý khách chờ) dùng Thể Sai khiến của 待つ: つ → た + せる → 待たせる (またせる).",
  },
  {
    id: "caus-10",
    form: "causative",
    pattern: "V(使役て形) + ください",
    patternVi: "Cho phép tôi xem",
    beforeJp: "その写真をちょっと",
    afterJp: "ください。",
    beforeHira: "その しゃしんを ちょっと ",
    afterHira: " ください。",
    verbDict: "見る",
    verbKana: "みる",
    verbMeaning: "xem",
    verbGroup: "II",
    answerJp: "見させて",
    answerHira: "みさせて",
    distractors: [
      { jp: "見られて", hira: "みられて", note: "Thể Bị động" },
      { jp: "見て", hira: "みて", note: "Nghĩa là 'Bạn hãy xem đi'" },
      { jp: "見せて", hira: "みせて", note: "Động từ khác (cho xem — không phải thể sai khiến của 見る)" },
    ],
    translationVi: "Hãy cho phép tôi xem bức ảnh đó một chút nhé.",
    explanation:
      "Nhóm II 見る chia Thể Sai khiến là 見させる → 見させてください (みさせてください).",
  },
  {
    id: "caus-11",
    form: "causative",
    pattern: "Sai khiến bắt buộc",
    patternVi: "Bắt uống thuốc",
    beforeJp: "母は弟に苦い薬を",
    afterJp: "ました。",
    beforeHira: "ははは おとうとに にがい くすりを ",
    afterHira: "ました。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲ませ",
    answerHira: "のませ",
    distractors: [
      { jp: "飲まれ", hira: "のまれ", note: "Thể Bị động" },
      { jp: "飲み", hira: "のみ", note: "Chủ động thường" },
      { jp: "飲め", hira: "のめ", note: "Thể Khả năng" },
    ],
    translationVi: "Mẹ bắt em trai uống thuốc đắng.",
    explanation:
      "Nhóm I 飲む → む → ま + せる thành 飲ませる → 飲ませました (のませました).",
  },
  {
    id: "caus-12",
    form: "causative",
    pattern: "Sai khiến cho phép",
    patternVi: "Cho phép làm công việc yêu thích",
    beforeJp: "父は私に好きな仕事を",
    afterJp: "てくれました。",
    beforeHira: "ちちは わたしに すきな しごとを ",
    afterHira: "て くれました。",
    verbDict: "選ぶ",
    verbKana: "えらぶ",
    verbMeaning: "chọn lựa",
    verbGroup: "I",
    answerJp: "選ばせ",
    answerHira: "えらばせ",
    distractors: [
      { jp: "選ばれ", hira: "えらばれ", note: "Thể Bị động" },
      { jp: "選ん", hira: "えらん", note: "Chủ động thường" },
      { jp: "選べ", hira: "えらべ", note: "Thể Khả năng" },
    ],
    translationVi: "Bố đã cho phép tôi tự chọn công việc mình yêu thích.",
    explanation:
      "Nhóm I 選ぶ → ぶ → ば + せる thành 選ばせる → 選ばせてくれました (えらばせてくれました).",
  },
  {
    id: "caus-13",
    form: "causative",
    pattern: "V(使役て形) + ください",
    patternVi: "Cho tôi suy nghĩ thêm một chút",
    beforeJp: "大切なことですから、もう少し",
    afterJp: "ください。",
    beforeHira: "たいせつな ことですから、もう すこし ",
    afterHira: " ください。",
    verbDict: "考える",
    verbKana: "かんがえる",
    verbMeaning: "suy nghĩ",
    verbGroup: "II",
    answerJp: "考えさせて",
    answerHira: "かんがえさせて",
    distractors: [
      { jp: "考えて", hira: "かんがえて", note: "Nghĩa là 'Anh hãy nghĩ đi'" },
      { jp: "考えられて", hira: "かんがえられて", note: "Thể Bị động" },
      { jp: "考えせて", hira: "かんがえせて", note: "Thiếu さ" },
    ],
    translationVi: "Vì là chuyện quan trọng nên xin hãy cho tôi suy nghĩ thêm một chút.",
    explanation:
      "Nhóm II 考える → bỏ る + させる thành 考えさせる → 考えさせてください (かんがえさせてください).",
  },
  {
    id: "caus-14",
    form: "causative",
    pattern: "Sai khiến bắt buộc",
    patternVi: "Bắt đọc to bài khóa",
    beforeJp: "先生は学生に本文を大きな声で",
    afterJp: "ました。",
    beforeHira: "せんせいは がくせいに ほんぶんを おおきな こえで ",
    afterHira: "ました。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読ませ",
    answerHira: "よませ",
    distractors: [
      { jp: "読まれ", hira: "よまれ", note: "Thể Bị động" },
      { jp: "読み", hira: "よみ", note: "Chủ động thường" },
      { jp: "読め", hira: "よめ", note: "Thể Khả năng" },
    ],
    translationVi: "Thầy giáo cho (bắt) học sinh đọc to bài khóa.",
    explanation:
      "Nhóm I 読む → む → ま + せる thành 読ませる → 読ませました (よませました).",
  },
  {
    id: "caus-15",
    form: "causative",
    pattern: "Sai khiến bắt buộc",
    patternVi: "Bắt tự nói bằng tiếng Nhật",
    beforeJp: "先生はクラスのみんなに日本語で",
    afterJp: "ます。",
    beforeHira: "せんせいは くらすの みんなに にほんごで ",
    afterHira: "ます。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話させ",
    answerHira: "はなさせ",
    distractors: [
      { jp: "話され", hira: "はなされ", note: "Thể Bị động" },
      { jp: "話し", hira: "はなし", note: "Chủ động thường" },
      { jp: "話せ", hira: "はなせ", note: "Thể Khả năng" },
    ],
    translationVi: "Thầy giáo cho mọi người trong lớp nói bằng tiếng Nhật.",
    explanation:
      "Nhóm I 話す → す → さ + せる thành 話させる → 話させます (はなさせます).",
  },
  {
    id: "caus-16",
    form: "causative",
    pattern: "Sai khiến cho phép",
    patternVi: "Cho phép nghỉ ngơi",
    beforeJp: "子供を公園で自由に",
    afterJp: "ています。",
    beforeHira: "こどもを こうえんで じゆうに ",
    afterHira: "ています。",
    verbDict: "遊ぶ",
    verbKana: "あそぶ",
    verbMeaning: "chơi",
    verbGroup: "I",
    answerJp: "遊ばせ",
    answerHira: "あそばせ",
    distractors: [
      { jp: "遊ばれ", hira: "あそばれ", note: "Thể Bị động" },
      { jp: "遊ん", hira: "あそん", note: "Chủ động thường" },
      { jp: "遊べ", hira: "あそべ", note: "Thể Khả năng" },
    ],
    translationVi: "Tôi cho bọn trẻ tự do vui chơi ở công viên.",
    explanation:
      "Nhóm I 遊ぶ → ぶ → ば + せる thành 遊ばせる → 遊ばせています (あそばせています).",
  },

  // =========================================================
  // 11c. SAI KHIẾN – BỊ ĐỘNG (causativePassive — 使役受身形) — 16 câu
  // =========================================================
  {
    id: "cp-1",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm II",
    patternVi: "Bị bắt phải ăn (miễn cưỡng)",
    beforeJp: "子供の頃、嫌いな野菜を",
    afterJp: "ました。",
    beforeHira: "こどもの ころ、きらいな やさいを ",
    afterHira: "ました。",
    verbDict: "食べる",
    verbKana: "たべる",
    verbMeaning: "ăn",
    verbGroup: "II",
    answerJp: "食べさせられ",
    answerHira: "たべさせられ",
    distractors: [
      { jp: "食べさせ", hira: "たべさせ", note: "Thể Sai khiến (bắt người khác ăn)" },
      { jp: "食べられ", hira: "たべられ", note: "Thể Bị động (bị ăn mất)" },
      { jp: "食べされ", hira: "たべされ", note: "Thiếu せ (nhóm II không rút gọn)" },
    ],
    translationVi: "Hồi nhỏ tôi từng bị bắt ăn loại rau mình ghét.",
    explanation:
      "Nhóm II chia Sai khiến–Bị động: bỏ る + させられる (KHÔNG rút gọn). 食べる → 食べさせられる → 食べさせられました (たべさせられました).",
  },
  {
    id: "cp-2",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm I rút gọn",
    patternVi: "Bị bắt phải viết",
    beforeJp: "先生に漢字を100回も",
    afterJp: "ました。",
    beforeHira: "せんせいに かんじを ひゃっかいも ",
    afterHira: "ました。",
    verbDict: "書く",
    verbKana: "かく",
    verbMeaning: "viết",
    verbGroup: "I",
    answerJp: "書かされ",
    answerHira: "かかされ",
    distractors: [
      { jp: "書かせ", hira: "かかせ", note: "Thể Sai khiến (tôi bắt người khác)" },
      { jp: "書かれ", hira: "かかれ", note: "Thể Bị động" },
      { jp: "書きさせられ", hira: "かきさせられ", note: "Sai hàng い" },
    ],
    translationVi: "Tôi bị thầy giáo bắt chép chữ Hán tới tận 100 lần.",
    explanation:
      "Nhóm I (trừ đuôi す) thường rút gọn せられる → される: 書く → 書かせられる → 書かされる → 書かされました (かかされました).",
  },
  {
    id: "cp-3",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm I rút gọn",
    patternVi: "Bị ép uống",
    beforeJp: "飲み会で先輩にお酒をたくさん",
    afterJp: "ました。",
    beforeHira: "のみかいで せんぱいに おさけを たくさん ",
    afterHira: "ました。",
    verbDict: "飲む",
    verbKana: "のむ",
    verbMeaning: "uống",
    verbGroup: "I",
    answerJp: "飲まされ",
    answerHira: "のまされ",
    distractors: [
      { jp: "飲ませ", hira: "のませ", note: "Thể Sai khiến" },
      { jp: "飲まれ", hira: "のまれ", note: "Thể Bị động" },
      { jp: "飲みされ", hira: "のみされ", note: "Sai hàng い" },
    ],
    translationVi: "Ở buổi tiệc nhậu tôi bị tiền bối ép uống rất nhiều rượu.",
    explanation:
      "Nhóm I 飲む → 飲ませられる rút gọn thành 飲まされる → 飲まされました (のまされました).",
  },
  {
    id: "cp-4",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Ngoại lệ đuôi す",
    patternVi: "Bị bắt nói (KHÔNG rút gọn)",
    beforeJp: "みんなの前で日本語で",
    afterJp: "ました。",
    beforeHira: "みんなの まえで にほんごで ",
    afterHira: "ました。",
    verbDict: "話す",
    verbKana: "はなす",
    verbMeaning: "nói",
    verbGroup: "I",
    answerJp: "話させられ",
    answerHira: "はなさせられ",
    distractors: [
      { jp: "話さされ", hira: "はなさされ", note: "Sai! Đuôi す KHÔNG được rút gọn thành さされる" },
      { jp: "話させ", hira: "はなさせ", note: "Thể Sai khiến" },
      { jp: "話され", hira: "はなされ", note: "Thể Bị động" },
    ],
    translationVi: "Tôi bị bắt phải phát biểu bằng tiếng Nhật trước mặt mọi người.",
    explanation:
      "Ngoại lệ cực kỳ hay ra thi JLPT: động từ nhóm I đuôi す KHÔNG rút gọn thành さされる mà giữ nguyên させられる → 話させられました (はなさせられました).",
  },
  {
    id: "cp-5",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm III",
    patternVi: "Bị bắt làm việc / tăng ca",
    beforeJp: "昨日、上司に夜遅くまで残業",
    afterJp: "ました。",
    beforeHira: "きのう、じょうしに よる おそくまで ざんぎょう",
    afterHira: "ました。",
    verbDict: "残業する",
    verbKana: "ざんぎょうする",
    verbMeaning: "làm thêm giờ",
    verbGroup: "III",
    answerJp: "させられ",
    answerHira: "させられ",
    distractors: [
      { jp: "させ", hira: "させ", note: "Thể Sai khiến" },
      { jp: "され", hira: "され", note: "Thể Bị động" },
      { jp: "さされ", hira: "さされ", note: "Sai! Nhóm III phải là させられる" },
    ],
    translationVi: "Hôm qua tôi bị cấp trên bắt tăng ca đến tận đêm khuya.",
    explanation:
      "Nhóm III する chia Sai khiến–Bị động là させられる → 残業させられました (ざんぎょうさせられました).",
  },
  {
    id: "cp-6",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形)",
    patternVi: "Bị bắt chờ đợi",
    beforeJp: "駅で友達に1時間も",
    afterJp: "ました。",
    beforeHira: "えきで ともだちに いちじかんも ",
    afterHira: "ました。",
    verbDict: "待つ",
    verbKana: "まつ",
    verbMeaning: "đợi",
    verbGroup: "I",
    answerJp: "待たされ",
    answerHira: "またされ",
    distractors: [
      { jp: "待たせ", hira: "またせ", note: "Thể Sai khiến (tôi để bạn đợi)" },
      { jp: "待たれ", hira: "またれ", note: "Thể Bị động" },
      { jp: "待ちされ", hira: "まちされ", note: "Sai hàng い" },
    ],
    translationVi: "Tôi bị bạn bắt đứng đợi ở nhà ga tận 1 tiếng đồng hồ.",
    explanation:
      "Nhóm I 待つ → 待たせられる rút gọn thành 待たされる → 待たされました (またされました).",
  },
  {
    id: "cp-7",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Đuôi う",
    patternVi: "Bị bắt đi mua (う → わされる)",
    beforeJp: "兄にコンビニまでパンを",
    afterJp: "ました。",
    beforeHira: "あにに こんびにまで ぱんを ",
    afterHira: "ました。",
    verbDict: "買う",
    verbKana: "かう",
    verbMeaning: "mua",
    verbGroup: "I",
    answerJp: "買わされ",
    answerHira: "かわされ",
    distractors: [
      { jp: "買わせ", hira: "かわせ", note: "Thể Sai khiến" },
      { jp: "買われ", hira: "かわれ", note: "Thể Bị động" },
      { jp: "買あされ", hira: "かあされ", note: "Sai! う phải đổi thành わ" },
    ],
    translationVi: "Tôi bị anh trai sai ra cửa hàng tiện lợi mua bánh mì.",
    explanation:
      "Nhóm I đuôi う → わ + される: 買う → 買わされる → 買わされました (かわされました).",
  },
  {
    id: "cp-8",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm III 来る",
    patternVi: "Bị bắt phải đến",
    beforeJp: "日曜日なのに、部長に会社へ",
    afterJp: "ました。",
    beforeHira: "にちようびなのに、ぶちょうに かいしゃへ ",
    afterHira: "ました。",
    verbDict: "来る",
    verbKana: "くる",
    verbMeaning: "đến",
    verbGroup: "III",
    answerJp: "来させられ",
    answerHira: "こさせられ",
    distractors: [
      { jp: "きさせられ", hira: "きさせられ", note: "Sai cách đọc (phải là こさせられ)" },
      { jp: "来させ", hira: "こさせ", note: "Thể Sai khiến" },
      { jp: "来られ", hira: "こられ", note: "Thể Bị động" },
    ],
    translationVi: "Dù là Chủ nhật nhưng tôi vẫn bị trưởng phòng bắt đến công ty.",
    explanation:
      "Nhóm III 来る (くる) chia Sai khiến–Bị động là 来させられる (こさせられる) → 来させられました (こさせられました).",
  },
  {
    id: "cp-9",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形)",
    patternVi: "Bị bắt đi",
    beforeJp: "行きたくなかったのに、母に買い物に",
    afterJp: "ました。",
    beforeHira: "いきたくなかったのに、ははに かいものに ",
    afterHira: "ました。",
    verbDict: "行く",
    verbKana: "いく",
    verbMeaning: "đi",
    verbGroup: "I",
    answerJp: "行かされ",
    answerHira: "いかされ",
    distractors: [
      { jp: "行かせ", hira: "いかせ", note: "Thể Sai khiến" },
      { jp: "行かれ", hira: "いかれ", note: "Thể Bị động" },
      { jp: "行きされ", hira: "いきされ", note: "Sai hàng い" },
    ],
    translationVi: "Dù chẳng muốn đi nhưng tôi vẫn bị mẹ bắt đi mua sắm.",
    explanation:
      "Nhóm I 行く → 行かせられる rút gọn thành 行かされる → 行かされました (いかされました).",
  },
  {
    id: "cp-10",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm II",
    patternVi: "Bị bắt thức dậy sớm",
    beforeJp: "休みの日なのに、朝6時に",
    afterJp: "ました。",
    beforeHira: "やすみの ひなのに、あさ ろくじに ",
    afterHira: "ました。",
    verbDict: "起きる",
    verbKana: "おきる",
    verbMeaning: "thức dậy",
    verbGroup: "II",
    answerJp: "起きさせられ",
    answerHira: "おきさせられ",
    distractors: [
      { jp: "起きさせ", hira: "おきさせ", note: "Thể Sai khiến" },
      { jp: "起きられ", hira: "おきられ", note: "Thể Bị động / Khả năng" },
      { jp: "起きされ", hira: "おきされ", note: "Nhóm II không rút gọn" },
    ],
    translationVi: "Dù là ngày nghỉ nhưng tôi vẫn bị bắt thức dậy từ 6 giờ sáng.",
    explanation:
      "Nhóm II 起きる → bỏ る + させられる → 起きさせられました (おきさせられました).",
  },
  {
    id: "cp-11",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形)",
    patternVi: "Bị bắt hát",
    beforeJp: "パーティーでみんなの前で歌を",
    afterJp: "ました。",
    beforeHira: "ぱーてぃーで みんなの まえで うたを ",
    afterHira: "ました。",
    verbDict: "歌う",
    verbKana: "うたう",
    verbMeaning: "hát",
    verbGroup: "I",
    answerJp: "歌わされ",
    answerHira: "うたわされ",
    distractors: [
      { jp: "歌わせ", hira: "うたわせ", note: "Thể Sai khiến" },
      { jp: "歌われ", hira: "うたわれ", note: "Thể Bị động" },
      { jp: "歌いされ", hira: "うたいされ", note: "Sai hàng い" },
    ],
    translationVi: "Trong bữa tiệc tôi bị bắt lên hát trước mặt mọi người.",
    explanation:
      "Nhóm I đuôi う → わ + される: 歌う → 歌わされる → 歌わされました (うたわされました).",
  },
  {
    id: "cp-12",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形)",
    patternVi: "Bị bắt đọc",
    beforeJp: "授業で難しい文章を",
    afterJp: "ました。",
    beforeHira: "じゅぎょうで むずかしい ぶんしょうを ",
    afterHira: "ました。",
    verbDict: "読む",
    verbKana: "よむ",
    verbMeaning: "đọc",
    verbGroup: "I",
    answerJp: "読まされ",
    answerHira: "よまされ",
    distractors: [
      { jp: "読ませ", hira: "よませ", note: "Thể Sai khiến" },
      { jp: "読まれ", hira: "よまれ", note: "Thể Bị động" },
      { jp: "読みされ", hira: "よみされ", note: "Sai hàng い" },
    ],
    translationVi: "Trong giờ học tôi bị bắt đọc một đoạn văn rất khó.",
    explanation:
      "Nhóm I 読む → 読ませられる rút gọn thành 読まされる → 読まされました (よまされました).",
  },
  {
    id: "cp-13",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm II",
    patternVi: "Bị bắt học thuộc lòng",
    beforeJp: "1週間で単語を300個も",
    afterJp: "ました。",
    beforeHira: "いっしゅうかんで たんごを さんびゃっこも ",
    afterHira: "ました。",
    verbDict: "覚える",
    verbKana: "おぼえる",
    verbMeaning: "nhớ, thuộc lòng",
    verbGroup: "II",
    answerJp: "覚えさせられ",
    answerHira: "おぼえさせられ",
    distractors: [
      { jp: "覚えさせ", hira: "おぼえさせ", note: "Thể Sai khiến" },
      { jp: "覚えられ", hira: "おぼえられ", note: "Thể Khả năng / Bị động" },
      { jp: "覚えされ", hira: "おぼえされ", note: "Nhóm II không rút gọn" },
    ],
    translationVi: "Tôi bị bắt học thuộc tới 300 từ vựng chỉ trong 1 tuần.",
    explanation:
      "Nhóm II 覚える → bỏ る + させられる → 覚えさせられました (おぼえさせられました).",
  },
  {
    id: "cp-14",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形)",
    patternVi: "Bị bắt chạy",
    beforeJp: "部活でグラウンドを10周も",
    afterJp: "ました。",
    beforeHira: "ぶかつで ぐらうんどを じゅっしゅうも ",
    afterHira: "ました。",
    verbDict: "走る",
    verbKana: "はしる",
    verbMeaning: "chạy",
    verbGroup: "I",
    answerJp: "走らされ",
    answerHira: "はしらされ",
    distractors: [
      { jp: "走らせ", hira: "はしらせ", note: "Thể Sai khiến" },
      { jp: "走られ", hira: "はしられ", note: "Thể Bị động" },
      { jp: "走りさせられ", hira: "はしりさせられ", note: "Nhầm nhóm II (走る là nhóm I)" },
    ],
    translationVi: "Ở câu lạc bộ thể thao tôi bị bắt chạy tận 10 vòng sân.",
    explanation:
      "走る là động từ nhóm I đặc biệt → る → ら + される → 走らされる → 走らされました (はしらされました).",
  },
  {
    id: "cp-15",
    form: "causativePassive",
    pattern: "A は B に V(使役受身形) — Nhóm III",
    patternVi: "Bị bắt dọn dẹp",
    beforeJp: "母に自分の部屋を",
    afterJp: "ました。",
    beforeHira: "ははに じぶんの へやを ",
    afterHira: "ました。",
    verbDict: "掃除する",
    verbKana: "そうじする",
    verbMeaning: "dọn dẹp",
    verbGroup: "III",
    answerJp: "掃除させられ",
    answerHira: "そうじさせられ",
    distractors: [
      { jp: "掃除させ", hira: "そうじさせ", note: "Thể Sai khiến" },
      { jp: "掃除され", hira: "そうじされ", note: "Thể Bị động" },
      { jp: "掃除さされ", hira: "そうじさされ", note: "Sai dạng nhóm III" },
    ],
    translationVi: "Tôi bị mẹ bắt dọn dẹp phòng của mình.",
    explanation:
      "Nhóm III 掃除する → 掃除させられる → 掃除させられました (そうじさせられました).",
  },
  {
    id: "cp-16",
    form: "causativePassive",
    level: "N3",
    pattern: "Bị buộc bởi hoàn cảnh (立たされる)",
    patternVi: "Bị bắt đứng suốt",
    beforeJp: "電車が混んでいて、1時間ずっと",
    afterJp: "ました。",
    beforeHira: "でんしゃが こんでいて、いちじかん ずっと ",
    afterHira: "ました。",
    verbDict: "立つ",
    verbKana: "たつ",
    verbMeaning: "đứng",
    verbGroup: "I",
    answerJp: "立たされ",
    answerHira: "たたされ",
    distractors: [
      { jp: "立たせ", hira: "たたせ", note: "Thể Sai khiến" },
      { jp: "立たれ", hira: "たたれ", note: "Thể Bị động" },
      { jp: "立ちされ", hira: "たちされ", note: "Sai hàng い" },
    ],
    translationVi: "Tàu điện đông nghẹt nên tôi bị bắt đứng suốt 1 tiếng liền.",
    explanation:
      "Nhóm I 立つ → つ → た + される → 立たされる → 立たされました (たたされました).",
  },
];

export interface ResolvedSentenceQuizItem extends RawSentenceQuizItem {
  level: JlptLevel;
}

export interface QuizPatternSummary {
  form: VerbFormKey;
  pattern: string;
  patternVi: string;
  level: JlptLevel;
  count: number;
}

const RAW_SENTENCE_QUIZ_ALL: RawSentenceQuizItem[] = [
  ...SENTENCE_QUIZ_BANK_BASE,
  ...SENTENCE_QUIZ_BANK_EXTRA,
  ...SENTENCE_QUIZ_BANK_N3_N2,
  ...SENTENCE_QUIZ_PLUS_CORE,
  ...SENTENCE_QUIZ_PLUS_ADV1,
  ...SENTENCE_QUIZ_PLUS_ADV2,
];

/**
 * Strict, deterministic JLPT level classifier scoped by `item.form` so patterns in one form
 * NEVER accidentally match substrings in another form (e.g. `ことができます`/`に行きます`/`ことがあります`
 * stay strictly N5 and NEVER match `te`'s `きます`/`あります`).
 */
export function getQuestionLevel(item: RawSentenceQuizItem): JlptLevel {
  if (item.level) return item.level;
  const p = item.pattern;

  // 1. N3 patterns across all forms
  if (
    p.includes("うちに") ||
    p.includes("合う") ||
    p.includes("だけ") ||
    p.includes("とする") ||
    p.includes("とした") ||
    p.includes("としない") ||
    p.includes("じゃないか") ||
    p.includes("としても") ||
    p.includes("せよ") ||
    p.includes("～よ") ||
    p.includes("命じた") ||
    p.includes("Tục ngữ") ||
    p.includes("という注意") ||
    p.includes("ほど") ||
    p.includes("さえ") ||
    p.includes("言われている") ||
    p.includes("cảm xúc") ||
    p.includes("vô tình") ||
    p.includes("Cảm xúc tự nhiên") ||
    p.includes("hoàn cảnh")
  ) {
    return "N3";
  }

  // 2. All 8 advanced verb forms start at N4 minimum (never appear in N5)
  if (
    item.form === "potential" ||
    item.form === "volitional" ||
    item.form === "imperative" ||
    item.form === "prohibitive" ||
    item.form === "conditional" ||
    item.form === "passive" ||
    item.form === "causative" ||
    item.form === "causativePassive"
  ) {
    return "N4";
  }

  // 3. Per-form N4 patterns inside the 5 core forms (strictly scoped by item.form!)
  if (item.form === "dict") {
    if (
      p === "Vる + と" ||
      p.includes("つもり") ||
      p.includes("ように") ||
      p.includes("ために") ||
      p.includes("ことに") ||
      p.includes("予定") ||
      p.includes("ところ") ||
      p.includes("はず")
    ) {
      return "N4";
    }
    return "N5";
  }

  if (item.form === "masu") {
    if (
      p.includes("ながら") ||
      p.includes("やすい") ||
      p.includes("にくい") ||
      p.includes("すぎる") ||
      p.includes("始める") ||
      p.includes("続ける") ||
      p.includes("方") ||
      p.includes("なさい") ||
      p.includes("そうだ") ||
      (p.includes("ください") && p.includes("お +")) ||
      p.includes("忘れる") ||
      p.includes("間違える")
    ) {
      return "N4";
    }
    return "N5";
  }

  if (item.form === "nai") {
    if (
      p.includes("ほうがいい") ||
      p.includes("V1ない + で") ||
      (p.includes("ないで") && !p.includes("でください")) ||
      p.includes("ように") ||
      p.includes("ことに") ||
      p.includes("つもり") ||
      p.includes("かもしれない") ||
      p.includes("なきゃ") ||
      p.includes("くちゃ")
    ) {
      return "N4";
    }
    return "N5";
  }

  if (item.form === "ta") {
    if (
      p.includes("ほうがいい") ||
      p.includes("あとで") ||
      p.includes("ところ") ||
      p.includes("ばかり") ||
      p.includes("まま") ||
      p.includes("らどうですか") ||
      p.includes("とおりに") ||
      p.includes("ら (")
    ) {
      return "N4";
    }
    return "N5";
  }

  // item.form === "te"
  if (
    p.includes("みます") ||
    p.includes("しまいます") ||
    p.includes("おきます") ||
    p.includes("あります") ||
    p.includes("くれます") ||
    p.includes("もらいます") ||
    p.includes("きます") ||
    p.includes("Vて + も") ||
    p.includes("いただけませんか") ||
    p.includes("ほしい") ||
    p.includes("すみません")
  ) {
    return "N4";
  }

  return "N5";
}

/**
 * Full resolved bank where every question carries its explicit, verified JLPT level.
 */
export const SENTENCE_QUIZ_BANK: ResolvedSentenceQuizItem[] = RAW_SENTENCE_QUIZ_ALL.map(
  (item) => ({
    ...item,
    level: getQuestionLevel(item),
  })
);

/**
 * Strictly partitioned question banks per JLPT level (N5 / N4 / N3 / N2).
 */
export const SENTENCE_QUIZ_BY_LEVEL: Record<JlptLevel, ResolvedSentenceQuizItem[]> = {
  N5: SENTENCE_QUIZ_BANK.filter((q) => q.level === "N5"),
  N4: SENTENCE_QUIZ_BANK.filter((q) => q.level === "N4"),
  N3: SENTENCE_QUIZ_BANK.filter((q) => q.level === "N3"),
  N2: SENTENCE_QUIZ_BANK.filter((q) => q.level === "N2"),
};

export type LevelSelection = "ALL" | JlptLevel | JlptLevel[];

function normalizeLevelSelection(sel: LevelSelection): Set<JlptLevel> {
  if (sel === "ALL") return new Set<JlptLevel>(["N5", "N4", "N3", "N2"]);
  if (Array.isArray(sel)) {
    return sel.length > 0
      ? new Set<JlptLevel>(sel)
      : new Set<JlptLevel>(["N5", "N4", "N3", "N2"]);
  }
  return new Set<JlptLevel>([sel]);
}

export function getQuizBankForLevels(
  levelSelection: LevelSelection = "ALL"
): ResolvedSentenceQuizItem[] {
  const set = normalizeLevelSelection(levelSelection);
  if (set.size === 4) return SENTENCE_QUIZ_BANK;
  return SENTENCE_QUIZ_BANK.filter((q) => set.has(q.level));
}

export function getQuizBankForLevel(
  levelFilter: LevelSelection = "ALL"
): ResolvedSentenceQuizItem[] {
  return getQuizBankForLevels(levelFilter);
}

export function getFormsForLevel(levelFilter: LevelSelection = "ALL"): VerbFormKey[] {
  const bank = getQuizBankForLevels(levelFilter);
  const available = new Set<VerbFormKey>();
  for (const item of bank) {
    available.add(item.form);
  }
  return (Object.keys(FORM_GUIDES) as VerbFormKey[]).filter((fk) => available.has(fk));
}

export function getPatternCountByFormForLevel(
  levelFilter: LevelSelection = "ALL"
): Record<VerbFormKey, number> {
  const map = {} as Record<VerbFormKey, Set<string>>;
  for (const item of getQuizBankForLevels(levelFilter)) {
    if (!map[item.form]) map[item.form] = new Set();
    map[item.form].add(`${item.level}::${item.pattern}`);
  }
  const counts = {} as Record<VerbFormKey, number>;
  for (const fk of Object.keys(FORM_GUIDES) as VerbFormKey[]) {
    counts[fk] = map[fk]?.size ?? 0;
  }
  return counts;
}

export function getPatternsForQuizSelection(
  levelFilter: LevelSelection,
  selectedForms: VerbFormKey[]
): QuizPatternSummary[] {
  const formSet = new Set(selectedForms);
  const grouped = new Map<string, QuizPatternSummary>();

  for (const item of getQuizBankForLevels(levelFilter)) {
    if (!formSet.has(item.form)) continue;
    const key = `${item.form}::${item.level}::${item.pattern}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(key, {
        form: item.form,
        pattern: item.pattern,
        patternVi: item.patternVi,
        level: item.level,
        count: 1,
      });
    }
  }

  const levelRank: Record<JlptLevel, number> = { N5: 0, N4: 1, N3: 2, N2: 3 };
  return Array.from(grouped.values()).sort((a, b) => levelRank[a.level] - levelRank[b.level]);
}

export function getSentenceCountByForm(
  levelFilter: LevelSelection = "ALL"
): Record<VerbFormKey, number> {
  const counts = {} as Record<VerbFormKey, number>;
  for (const item of getQuizBankForLevels(levelFilter)) {
    counts[item.form] = (counts[item.form] ?? 0) + 1;
  }
  return counts;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Interleaves questions across distinct grammar patterns inside a form
 * so every newly learned pattern appears before any pattern repeats.
 */
function diversifyByPattern(items: ResolvedSentenceQuizItem[]): ResolvedSentenceQuizItem[] {
  const byPattern = new Map<string, ResolvedSentenceQuizItem[]>();
  for (const item of shuffleArray(items)) {
    const key = `${item.level}::${item.pattern}`;
    const list = byPattern.get(key) ?? [];
    list.push(item);
    byPattern.set(key, list);
  }
  const patternKeys = shuffleArray(Array.from(byPattern.keys()));
  const result: ResolvedSentenceQuizItem[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const pk of patternKeys) {
      const bucket = byPattern.get(pk);
      if (bucket && bucket.length > 0) {
        result.push(bucket.shift()!);
        added = true;
      }
    }
  }
  return result;
}

/**
 * Re-hydrates specific questions by ID (used when retrying wrong answers from quiz history).
 */
export function hydrateQuestionsByIds(ids: string[]): GeneratedSentenceQuestion[] {
  const idSet = new Set(ids);
  const matched = SENTENCE_QUIZ_BANK.filter((q) => idSet.has(q.id));
  return shuffleArray(matched).map(hydrateQuestion);
}

function hydrateQuestion(raw: ResolvedSentenceQuizItem): GeneratedSentenceQuestion {
  const guide = FORM_GUIDES[raw.form];
  const answerOpt: SentenceQuizOption = {
    jp: raw.answerJp,
    hira: raw.answerHira,
    romaji: kanaToRomaji(raw.answerHira),
    note: `Đáp án đúng (${guide.label})`,
  };

  const distractorOpts: SentenceQuizOption[] = raw.distractors.slice(0, 3).map((d) => ({
    jp: d.jp,
    hira: d.hira,
    romaji: kanaToRomaji(d.hira),
    note: d.note,
  }));

  const shuffled = shuffleArray([answerOpt, ...distractorOpts]);
  const correctIndex = shuffled.findIndex(
    (o) => o.jp === answerOpt.jp && o.hira === answerOpt.hira
  );

  const fullJp = `${raw.beforeJp}${raw.answerJp}${raw.afterJp}`;
  const fullHira = `${raw.beforeHira}${raw.answerHira}${raw.afterHira}`
    .replace(/\s+/g, " ")
    .trim();

  return {
    id: raw.id,
    form: raw.form,
    level: raw.level,
    formLabel: guide.label,
    formJpName: guide.jpName,
    pattern: raw.pattern,
    patternVi: raw.patternVi,
    beforeJp: raw.beforeJp,
    afterJp: raw.afterJp,
    beforeHira: raw.beforeHira,
    afterHira: raw.afterHira,
    fullJp,
    fullHira,
    fullRomaji: kanaToRomaji(fullHira),
    verbDict: raw.verbDict,
    verbKana: raw.verbKana,
    verbRomaji: kanaToRomaji(raw.verbKana),
    verbMeaning: raw.verbMeaning,
    verbGroup: raw.verbGroup,
    answerJp: raw.answerJp,
    answerHira: raw.answerHira,
    answerRomaji: kanaToRomaji(raw.answerHira),
    options: shuffled,
    correctIndex,
    translationVi: raw.translationVi,
    explanation: raw.explanation,
  };
}

/**
 * Generates a balanced random sentence quiz strictly isolated to the chosen JLPT level
 * (and optional verb forms, verb groups, and specific grammar patterns).
 */
export function generateSentenceQuiz(
  selectedForms: VerbFormKey[],
  requestedCount: number,
  groupFilter: "ALL" | "I" | "II" | "III" = "ALL",
  levelFilter: LevelSelection = "ALL",
  selectedPatterns?: string[]
): GeneratedSentenceQuestion[] {
  const levelBank = getQuizBankForLevels(levelFilter);
  const availableForms = getFormsForLevel(levelFilter);
  const activeForms = selectedForms.filter((f) => availableForms.includes(f));
  const formsToUse = activeForms.length > 0 ? activeForms : availableForms;
  const patternSet =
    selectedPatterns && selectedPatterns.length > 0 ? new Set(selectedPatterns) : null;

  // Bucket items strictly from the partitioned levelBank
  const buckets = new Map<VerbFormKey, ResolvedSentenceQuizItem[]>();
  for (const fk of formsToUse) {
    let items = levelBank.filter((q) => q.form === fk);
    if (patternSet) {
      items = items.filter(
        (q) =>
          patternSet.has(`${q.form}::${q.level}::${q.pattern}`) ||
          patternSet.has(`${q.form}::${q.pattern}`)
      );
    }
    if (groupFilter !== "ALL") {
      const filtered = items.filter((q) => q.verbGroup === groupFilter);
      if (filtered.length > 0) {
        items = filtered;
      }
    }
    buckets.set(fk, diversifyByPattern(items));
  }

  // Round-robin stratified pick so every chosen form gets balanced coverage
  const picked: ResolvedSentenceQuizItem[] = [];
  const usedIds = new Set<string>();
  const orderedForms = shuffleArray(formsToUse);

  let progress = true;
  while (picked.length < requestedCount && progress) {
    progress = false;
    for (const fk of orderedForms) {
      if (picked.length >= requestedCount) break;
      const list = buckets.get(fk);
      if (list && list.length > 0) {
        const next = list.shift()!;
        if (!usedIds.has(next.id)) {
          usedIds.add(next.id);
          picked.push(next);
          progress = true;
        }
      }
    }
  }

  return shuffleArray(picked).map(hydrateQuestion);
}
