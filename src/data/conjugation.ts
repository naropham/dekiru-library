export interface VerbEntry {
  id: string;
  dict: string;
  kana: string;
  meaning: string;
  group: "I" | "II" | "III";
  forms: {
    masu: string;
    te: string;
    ta: string;
    nai: string;
    potential: string;
  };
}

export const CONJUGATION_VERBS: VerbEntry[] = [
  {
    id: "v-taberu",
    dict: "食べる",
    kana: "たべる",
    meaning: "Ăn",
    group: "II",
    forms: {
      masu: "たべます",
      te: "たべて",
      ta: "たべた",
      nai: "たべない",
      potential: "たべられる",
    },
  },
  {
    id: "v-nomu",
    dict: "飲む",
    kana: "のむ",
    meaning: "Uống",
    group: "I",
    forms: {
      masu: "のみます",
      te: "のんで",
      ta: "のんだ",
      nai: "のまない",
      potential: "のめる",
    },
  },
  {
    id: "v-iku",
    dict: "行く",
    kana: "いく",
    meaning: "Đi",
    group: "I",
    forms: {
      masu: "いきます",
      te: "いって",
      ta: "いった",
      nai: "いかない",
      potential: "いける",
    },
  },
  {
    id: "v-kau",
    dict: "買う",
    kana: "かう",
    meaning: "Mua",
    group: "I",
    forms: {
      masu: "かいます",
      te: "かって",
      ta: "かった",
      nai: "かわない",
      potential: "かえる",
    },
  },
  {
    id: "v-kaku",
    dict: "書く",
    kana: "かく",
    meaning: "Viết",
    group: "I",
    forms: {
      masu: "かきます",
      te: "かいて",
      ta: "かいた",
      nai: "かかない",
      potential: "かける",
    },
  },
  {
    id: "v-hanasu",
    dict: "話す",
    kana: "はなす",
    meaning: "Nói chuyện",
    group: "I",
    forms: {
      masu: "はなします",
      te: "はなして",
      ta: "はなした",
      nai: "はなさない",
      potential: "はなせる",
    },
  },
  {
    id: "v-miru",
    dict: "見る",
    kana: "みる",
    meaning: "Xem, nhìn",
    group: "II",
    forms: {
      masu: "みます",
      te: "みて",
      ta: "みた",
      nai: "みない",
      potential: "みられる",
    },
  },
  {
    id: "v-suru",
    dict: "する",
    kana: "する",
    meaning: "Làm",
    group: "III",
    forms: {
      masu: "します",
      te: "して",
      ta: "した",
      nai: "しない",
      potential: "できる",
    },
  },
  {
    id: "v-kuru",
    dict: "来る",
    kana: "くる",
    meaning: "Đến",
    group: "III",
    forms: {
      masu: "きます",
      te: "きて",
      ta: "きた",
      nai: "こない",
      potential: "こられる",
    },
  },
  {
    id: "v-matsu",
    dict: "待つ",
    kana: "まつ",
    meaning: "Chờ đợi",
    group: "I",
    forms: {
      masu: "まちます",
      te: "まって",
      ta: "まった",
      nai: "またない",
      potential: "まてる",
    },
  },
];

export const FORM_LABELS: Record<keyof VerbEntry["forms"], { label: string; desc: string }> = {
  masu: { label: "Thể ます", desc: "Lịch sự hiện tại / tương lai" },
  te: { label: "Thể て", desc: "Nối câu, nhờ vả (てください), đang làm (ています)" },
  ta: { label: "Thể た", desc: "Quá khứ thông thường, kinh nghiệm (たことがある)" },
  nai: { label: "Thể ない", desc: "Phủ định thông thường, xin đừng (ないでください)" },
  potential: { label: "Thể Khả năng", desc: "Có thể làm gì đó (N4)" },
};
