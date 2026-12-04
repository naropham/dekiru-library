import { GROUP_1_RAW, GROUP_2_RAW, GROUP_3_RAW, RawVerbRow } from "./conjugationVerbsRaw";

export type VerbFormKey =
  | "dict"
  | "masu"
  | "nai"
  | "ta"
  | "te"
  | "potential"
  | "volitional"
  | "imperative"
  | "prohibitive"
  | "conditional"
  | "passive"
  | "causative"
  | "causativePassive";

export interface VerbFormAnswer {
  kana: string;
  kanji: string;
  accepted?: string[]; // optional alternate valid forms (e.g. shortened causative-passive)
}

export interface VerbEntry {
  id: string;
  dict: string;
  kana: string;
  meaning: string;
  group: "I" | "II" | "III";
  endingHint?: string;
  forms: Record<VerbFormKey, VerbFormAnswer>;
}

export interface VerbFormGuide {
  order: string;
  label: string;
  jpName: string;
  desc: string;
  usage: string;
  rules: {
    group1: string[];
    group2: string;
    group3: string;
  };
  note?: string;
}

export const FORM_GUIDES: Record<VerbFormKey, VerbFormGuide> = {
  dict: {
    order: "1",
    label: "Thể Từ điển",
    jpName: "辞書形 (Jishokei)",
    desc: "Dạng nguyên mẫu thân mật (hiện tại / tương lai)",
    usage:
      "Dạng nguyên mẫu của động từ, dùng trong giao tiếp thân mật (hiện tại / tương lai) và trước các mẫu ngữ pháp như ～ことができる, ～つもりだ, ～前に.",
    rules: {
      group1: [
        "Đuôi nằm ở hàng う (VD: 書く - kaku, 飲む - nomu, 買う - kau). Từ thể ます: bỏ ます, chuyển âm hàng い → hàng う (書きます → 書く).",
      ],
      group2: "Đuôi là ～る (VD: 食べる - taberu, 見る - miru). Từ thể ます: bỏ ます + る.",
      group3: "する (します → する) | 来る・くる (きます → くる).",
    },
    note: "Khi luyện tập Thể Từ điển bên dưới, hệ thống sẽ cho đề ở Thể ます để bạn chuyển ngược về Thể Từ điển.",
  },
  masu: {
    order: "2",
    label: "Thể ます",
    jpName: "ます形 (Masukei)",
    desc: "Lịch sự dùng trong giao tiếp hằng ngày",
    usage: "Dùng trong giao tiếp lịch sự hằng ngày và làm gốc ghép các mẫu như ～たい, ～ながら, ～やすい / ～にくい.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng い + ます (VD: 書く → 書きます, 飲む → 飲みます, 買う → 買います).",
      ],
      group2: "Bỏ る + ます (VD: 食べる → 食べます, 見る → 見ます).",
      group3: "する → します | 来る (くる) → 来ます (きます).",
    },
  },
  nai: {
    order: "3",
    label: "Thể ない",
    jpName: "ない形 (Naikei)",
    desc: "Phủ định ngắn thông thường",
    usage:
      "Dùng để phủ định ở dạng thông thường (thân mật) và cấu tạo nhiều mẫu câu quan trọng (～ないでください, ～なければならない).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + ない (VD: 書く → 書かない, 飲む → 飲まない).",
        "Đặc biệt: Đuôi う chuyển thành わ + ない (VD: 買う → 買わない, 会う → 会わない).",
      ],
      group2: "Bỏ る + ない (VD: 食べる → 食べない, 見る → 見ない).",
      group3: "する → しない | 来る (くる) → 来ない (こない).",
    },
  },
  ta: {
    order: "4",
    label: "Thể た",
    jpName: "た形 (Takei)",
    desc: "Quá khứ ngắn thông thường",
    usage:
      "Diễn tả hành động đã xảy ra ở dạng thông thường (thân mật), hoặc dùng trong các mẫu ～たことがある (đã từng), ～たほうがいい (nên), ～たり～たり.",
    rules: {
      group1: [
        "Đuôi う, つ, る → った (買う → 買った, 待つ → 待った, 作る → 作った).",
        "Đuôi む, ぶ, ぬ → んだ (飲む → 飲んだ, 遊ぶ → 遊んだ, 死ぬ → 死んだ).",
        "Đuôi く → いた (書く → 書いた) • Ngoại lệ: 行く → 行った.",
        "Đuôi ぐ → いだ (泳ぐ → 泳いだ).",
        "Đuôi す → した (話す → 話した).",
      ],
      group2: "Bỏ る + た (VD: 食べる → 食べた, 見る → 見た).",
      group3: "する → した | 来る (くる) → 来た (きた).",
    },
  },
  te: {
    order: "5",
    label: "Thể て",
    jpName: "て形 (Tekei)",
    desc: "Nối hành động, yêu cầu, xin phép, tiếp diễn",
    usage:
      "Dùng để nối nhiều hành động liên tiếp, nhờ vả (～てください), xin phép (～てもいいですか) hoặc diễn tả trạng thái đang tiếp diễn (～ている).",
    rules: {
      group1: [
        "Chia giống hệt Thể た, chỉ thay た → て và だ → で:",
        "う, つ, る → って (買う → 買って) | む, ぶ, ぬ → んで (飲む → 飲んで).",
        "く → いて (書く → 書いて) • Ngoại lệ: 行く → 行って.",
        "ぐ → いで (泳ぐ → 泳いで) | す → して (話す → 話して).",
      ],
      group2: "Bỏ る + て (VD: 食べる → 食べて, 見る → 見て).",
      group3: "する → して | 来る (くる) → 来て (きて).",
    },
  },
  potential: {
    order: "6",
    label: "Thể Khả năng",
    jpName: "可能形 (Kanoukei)",
    desc: "Có thể làm việc gì đó",
    usage:
      "Diễn tả năng lực hoặc khả năng có thể làm việc gì đó. Khi chia sang thể này, tất cả động từ đều hoạt động như động từ Nhóm 2.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え + る (VD: 書く → 書ける, 飲む → 飲める, 買う → 買える).",
      ],
      group2: "Bỏ る + られる (VD: 食べる → 食べられる, 見る → 見られる).",
      group3: "する → できる | 来る (くる) → 来られる (こられる).",
    },
    note: "Trong văn nói thân mật của giới trẻ Nhật thường lược bỏ 「ら」 thành 食べれる / 見れる (gọi là ら抜き言葉), nhưng trong kỳ thi nên dùng chuẩn られる.",
  },
  volitional: {
    order: "7",
    label: "Thể Ý chí",
    jpName: "意向形 (Ikoukei)",
    desc: "Rủ rê thân mật / dự định bản thân",
    usage:
      "Dùng để rủ rê thân mật ('cùng làm nhé') hoặc bày tỏ ý định bản thân (～ようと思う / ～ようと思っている). Đây là dạng ngắn của thể ～ましょう.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng お + う (VD: 書く → 書こう, 飲む → 飲もう, 買う → 買おう).",
      ],
      group2: "Bỏ る + よう (VD: 食べる → 食べよう, 見る → 見よう).",
      group3: "する → しよう | 来る (くる) → 来よう (こよう).",
    },
  },
  imperative: {
    order: "8",
    label: "Thể Mệnh lệnh",
    jpName: "命令形 (Meireikei)",
    desc: "Ra lệnh trực tiếp, dứt khoát",
    usage:
      "Dùng để ra lệnh trực tiếp, dứt khoát (thường gặp trong tình huống khẩn cấp, cổ vũ thể thao, biển báo giao thông hoặc trích dẫn nội quy).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え (VD: 書く → 書け, 飲む → 飲め, 買う → 買え, 行く → 行け).",
      ],
      group2: "Bỏ る + ろ (VD: 食べる → 食べろ, 見る → 見ろ; văn viết cổ dùng よ).",
      group3: "する → しろ (văn viết: せよ) | 来る (くる) → 来い (こい).",
    },
  },
  prohibitive: {
    order: "9",
    label: "Thể Cấm chỉ",
    jpName: "禁止形 (Kinshikei)",
    desc: "Cấm đoán trực tiếp ('Không được làm!')",
    usage:
      "Dùng để ra lệnh cấm đoán trực tiếp ('không được làm...'), sắc thái rất mạnh — hay xuất hiện trên biển cảnh báo hoặc trích dẫn quy tắc.",
    rules: {
      group1: ["Lấy Thể Từ điển + な (VD: 書くな, 飲むな, 買うな, 行くな)."],
      group2: "Lấy Thể Từ điển + な (VD: 食べるな, 見るな).",
      group3: "する → するな | 来る (くる) → 来るな (くるな).",
    },
  },
  conditional: {
    order: "10",
    label: "Thể Điều kiện (ば)",
    jpName: "条件形 / ば形 (Joukenkei)",
    desc: "Điều kiện giả định ('Nếu... thì...')",
    usage: "Diễn tả điều kiện giả định ('Nếu làm V thì...'), đưa ra lời khuyên hoặc quy luật tất yếu.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え + ば (VD: 書く → 書けば, 飲む → 飲めば, 買う → 買えば).",
      ],
      group2: "Bỏ る + れば (VD: 食べる → 食べれば, 見る → 見れば).",
      group3: "する → すれば | 来る (くる) → 来れば (くれば).",
    },
  },
  passive: {
    order: "11a",
    label: "Thể Bị động",
    jpName: "受身形 (Ukemikei)",
    desc: "Bị / Được làm gì",
    usage:
      "Diễn tả việc chịu tác động từ người/vật khác ('bị mắng, bị giẫm chân, được khen') hoặc công trình/tác phẩm được tạo ra (～によって).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + れる (VD: 書く → 書かれる, 飲む → 飲まれる).",
        "Đặc biệt: Đuôi う → わ + れる (VD: 買う → 買われる).",
      ],
      group2: "Bỏ る + られる (VD: 食べる → 食べられる, 見る → 見られる).",
      group3: "する → される | 来る (くる) → 来られる (こられる).",
    },
  },
  causative: {
    order: "11b",
    label: "Thể Sai khiến",
    jpName: "使役形 (Shiekikei)",
    desc: "Bắt / Cho phép ai làm gì",
    usage:
      "Diễn tả việc bắt buộc hoặc cho phép ai đó làm việc gì, đồng thời dùng trong mẫu xin phép lịch sự ～させてください.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + せる (VD: 書く → 書かせる, 飲む → 飲ませる).",
        "Đặc biệt: Đuôi う → わ + せる (VD: 買う → 買わせる).",
      ],
      group2: "Bỏ る + させる (VD: 食べる → 食べさせる, 見る → 見させる).",
      group3: "する → させる | 来る (くる) → 来させる (こさせる).",
    },
  },
  causativePassive: {
    order: "11c",
    label: "Sai khiến–Bị động",
    jpName: "使役受身形",
    desc: "Bị bắt phải làm gì (miễn cưỡng)",
    usage:
      "Dạng kết hợp giữa Sai khiến và Bị động: diễn tả người nói bị ai đó (bố mẹ, sếp, thầy cô) bắt phải làm việc gì một cách miễn cưỡng.",
    rules: {
      group1: [
        "Hàng あ + せられる (thường rút gọn thành Hàng あ + される: 書く → 書かされる, 飲む → 飲まされる, 買う → 買わされる).",
        "Ngoại lệ đuôi す: KHÔNG rút gọn, giữ nguyên させられる (話す → 話させられる).",
      ],
      group2: "Bỏ る + させられる (VD: 食べる → 食べさせられる, 見る → 見させられる).",
      group3: "する → させられる | 来る (くる) → 来させられる (こさせられる).",
    },
    note: "Với động từ Nhóm 1 (trừ đuôi す), hệ thống chấp nhận cả dạng đầy đủ (書かせられる) lẫn dạng rút gọn phổ biến (書かされる).",
  },
};

export const FORM_KEYS: VerbFormKey[] = [
  "dict",
  "masu",
  "nai",
  "ta",
  "te",
  "potential",
  "volitional",
  "imperative",
  "prohibitive",
  "conditional",
  "passive",
  "causative",
  "causativePassive",
];

// Backward-compatible export
export const FORM_LABELS: Record<VerbFormKey, { label: string; desc: string }> = Object.fromEntries(
  FORM_KEYS.map((k) => [k, { label: FORM_GUIDES[k].label, desc: FORM_GUIDES[k].desc }])
) as Record<VerbFormKey, { label: string; desc: string }>;

// Helper to cleanly build complete 13-form conjugation table for Group I / II / III verbs
const U_TO_I: Record<string, string> = {
  う: "い", つ: "ち", る: "り", む: "み", ぶ: "び", ぬ: "に", く: "き", ぐ: "ぎ", す: "し",
};
const U_TO_A: Record<string, string> = {
  う: "わ", つ: "た", る: "ら", む: "ま", ぶ: "ば", ぬ: "な", く: "か", ぐ: "が", す: "さ",
};
const U_TO_E: Record<string, string> = {
  う: "え", つ: "て", る: "れ", む: "め", ぶ: "べ", ぬ: "ね", く: "け", ぐ: "げ", す: "せ",
};
const U_TO_O: Record<string, string> = {
  う: "お", つ: "と", る: "ろ", む: "も", ぶ: "ぼ", ぬ: "の", く: "こ", ぐ: "ご", す: "そ",
};

function teTaSuffix(ending: string, isIku: boolean): { te: string; ta: string } {
  if (isIku) return { te: "って", ta: "った" };
  if ("うつる".includes(ending)) return { te: "って", ta: "った" };
  if ("むぶぬ".includes(ending)) return { te: "んで", ta: "んだ" };
  if (ending === "く") return { te: "いて", ta: "いた" };
  if (ending === "ぐ") return { te: "いで", ta: "いだ" };
  return { te: "して", ta: "した" };
}

function makeGroup1(
  id: string,
  dict: string,
  kana: string,
  meaning: string,
  tag?: RawVerbRow[3]
): VerbEntry {
  const isIku = tag === "iku";
  const isAru = tag === "aru";
  const isHonorificAru = tag === "honorific-aru";

  const end = kana.slice(-1);
  const kStem = kana.slice(0, -1);
  const jStem = dict.slice(0, -1);
  const { te, ta } = teTaSuffix(end, isIku);
  const iCh = U_TO_I[end] ?? "";
  const aCh = U_TO_A[end] ?? "";
  const eCh = U_TO_E[end] ?? "";
  const oCh = U_TO_O[end] ?? "";

  const isSu = end === "す";
  const cpKana = isSu ? `${kStem}させられる` : `${kStem}${aCh}される`;
  const cpKanji = isSu ? `${jStem}させられる` : `${jStem}${aCh}される`;
  const cpAccepted = isSu
    ? [cpKana, cpKanji]
    : [cpKana, cpKanji, `${kStem}${aCh}せられる`, `${jStem}${aCh}せられる`];

  const masuAnswer: VerbFormAnswer = isHonorificAru
    ? {
        kana: `${kStem}います`,
        kanji: `${jStem}います`,
        accepted: [`${kStem}います`, `${jStem}います`, `${kStem}ります`, `${jStem}ります`],
      }
    : { kana: `${kStem}${iCh}ます`, kanji: `${jStem}${iCh}ます` };

  const naiAnswer: VerbFormAnswer = isAru
    ? { kana: "ない", kanji: "ない" }
    : { kana: `${kStem}${aCh}ない`, kanji: `${jStem}${aCh}ない` };

  const imperativeAnswer: VerbFormAnswer = isHonorificAru
    ? {
        kana: `${kStem}い`,
        kanji: `${jStem}い`,
        accepted: [`${kStem}い`, `${jStem}い`, `${kStem}れ`, `${jStem}れ`],
      }
    : { kana: `${kStem}${eCh}`, kanji: `${jStem}${eCh}` };

  const endingHint = isIku
    ? "Đuôi く (Ngoại lệ て/た)"
    : isAru
      ? "Đuôi る (Ngoại lệ ない)"
      : isHonorificAru
        ? "Tôn kính ngữ (～います)"
        : `Đuôi ${end}`;

  return {
    id,
    dict,
    kana,
    meaning,
    group: "I",
    endingHint,
    forms: {
      dict: { kana, kanji: dict },
      masu: masuAnswer,
      nai: naiAnswer,
      ta: { kana: `${kStem}${ta}`, kanji: `${jStem}${ta}` },
      te: { kana: `${kStem}${te}`, kanji: `${jStem}${te}` },
      potential: { kana: `${kStem}${eCh}る`, kanji: `${jStem}${eCh}る` },
      volitional: { kana: `${kStem}${oCh}う`, kanji: `${jStem}${oCh}う` },
      imperative: imperativeAnswer,
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kStem}${eCh}ば`, kanji: `${jStem}${eCh}ば` },
      passive: { kana: `${kStem}${aCh}れる`, kanji: `${jStem}${aCh}れる` },
      causative: { kana: `${kStem}${aCh}せる`, kanji: `${jStem}${aCh}せる` },
      causativePassive: { kana: cpKana, kanji: cpKanji, accepted: cpAccepted },
    },
  };
}

function makeGroup2(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const kStem = kana.slice(0, -1);
  const jStem = dict.slice(0, -1);
  const isKureru = kana === "くれる";

  return {
    id,
    dict,
    kana,
    meaning,
    group: "II",
    endingHint: isKureru ? "Đuôi る (Nhóm 2 • Mệnh lệnh: くれ)" : "Đuôi る (Nhóm 2)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kStem}ます`, kanji: `${jStem}ます` },
      nai: { kana: `${kStem}ない`, kanji: `${jStem}ない` },
      ta: { kana: `${kStem}た`, kanji: `${jStem}た` },
      te: { kana: `${kStem}て`, kanji: `${jStem}て` },
      potential: {
        kana: `${kStem}られる`,
        kanji: `${jStem}られる`,
        accepted: [`${kStem}られる`, `${jStem}られる`, `${kStem}れる`, `${jStem}れる`],
      },
      volitional: { kana: `${kStem}よう`, kanji: `${jStem}よう` },
      imperative: isKureru
        ? {
            kana: "くれ",
            kanji: `${jStem}`,
            accepted: ["くれ", `${jStem}`, "くれろ", `${jStem}ろ`],
          }
        : {
            kana: `${kStem}ろ`,
            kanji: `${jStem}ろ`,
            accepted: [`${kStem}ろ`, `${jStem}ろ`, `${kStem}よ`, `${jStem}よ`],
          },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kStem}れば`, kanji: `${jStem}れば` },
      passive: { kana: `${kStem}られる`, kanji: `${jStem}られる` },
      causative: { kana: `${kStem}させる`, kanji: `${jStem}させる` },
      causativePassive: { kana: `${kStem}させられる`, kanji: `${jStem}させられる` },
    },
  };
}

function makeGroup3Suru(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const jPre = dict.endsWith("する") ? dict.slice(0, -2) : dict;
  const kPre = kana.endsWith("する") ? kana.slice(0, -2) : kana;

  return {
    id,
    dict,
    kana,
    meaning,
    group: "III",
    endingHint: dict === "する" ? "Bất quy tắc (する)" : "Danh động từ (～する)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kPre}します`, kanji: `${jPre}します` },
      nai: { kana: `${kPre}しない`, kanji: `${jPre}しない` },
      ta: { kana: `${kPre}した`, kanji: `${jPre}した` },
      te: { kana: `${kPre}して`, kanji: `${jPre}して` },
      potential: {
        kana: `${kPre}できる`,
        kanji: `${jPre}できる`,
        accepted: [`${kPre}できる`, `${jPre}できる`, `${kPre}出来る`, `${jPre}出来る`],
      },
      volitional: { kana: `${kPre}しよう`, kanji: `${jPre}しよう` },
      imperative: {
        kana: `${kPre}しろ`,
        kanji: `${jPre}しろ`,
        accepted: [`${kPre}しろ`, `${jPre}しろ`, `${kPre}せよ`, `${jPre}せよ`],
      },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kPre}すれば`, kanji: `${jPre}すれば` },
      passive: { kana: `${kPre}される`, kanji: `${jPre}される` },
      causative: { kana: `${kPre}させる`, kanji: `${jPre}させる` },
      causativePassive: { kana: `${kPre}させられる`, kanji: `${jPre}させられる` },
    },
  };
}

function makeGroup3Kuru(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const jPre = dict.endsWith("来る")
    ? dict.slice(0, -2)
    : dict.endsWith("くる")
      ? dict.slice(0, -2)
      : "";
  const kPre = kana.endsWith("くる") ? kana.slice(0, -2) : "";

  return {
    id,
    dict,
    kana,
    meaning,
    group: "III",
    endingHint: dict === "来る" ? "Bất quy tắc (来る)" : "Động từ ghép (～来る)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kPre}きます`, kanji: `${jPre}来ます` },
      nai: { kana: `${kPre}こない`, kanji: `${jPre}来ない` },
      ta: { kana: `${kPre}きた`, kanji: `${jPre}来た` },
      te: { kana: `${kPre}きて`, kanji: `${jPre}来て` },
      potential: {
        kana: `${kPre}こられる`,
        kanji: `${jPre}来られる`,
        accepted: [
          `${kPre}こられる`,
          `${jPre}来られる`,
          `${kPre}これる`,
          `${jPre}来れる`,
        ],
      },
      volitional: { kana: `${kPre}こよう`, kanji: `${jPre}来よう` },
      imperative: { kana: `${kPre}こい`, kanji: `${jPre}来い` },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kPre}くれば`, kanji: `${jPre}来れば` },
      passive: { kana: `${kPre}こられる`, kanji: `${jPre}来られる` },
      causative: { kana: `${kPre}こさせる`, kanji: `${jPre}来させる` },
      causativePassive: { kana: `${kPre}こさせられる`, kanji: `${jPre}来させられる` },
    },
  };
}

export const CONJUGATION_VERBS: VerbEntry[] = [
  ...GROUP_1_RAW.map(([dict, kana, meaning, tag], idx) =>
    makeGroup1(`v-g1-${idx + 1}`, dict, kana, meaning, tag)
  ),
  ...GROUP_2_RAW.map(([dict, kana, meaning], idx) =>
    makeGroup2(`v-g2-${idx + 1}`, dict, kana, meaning)
  ),
  ...GROUP_3_RAW.map(([dict, kana, meaning, tag], idx) =>
    tag === "kuru"
      ? makeGroup3Kuru(`v-g3-${idx + 1}`, dict, kana, meaning)
      : makeGroup3Suru(`v-g3-${idx + 1}`, dict, kana, meaning)
  ),
];
