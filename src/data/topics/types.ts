import type { JlptLevel } from "@/data/conjugation";

export type TopicId = "particles" | "transitivity" | "keigo" | "confusables";

export interface TopicMeta {
  id: TopicId;
  order: string;
  label: string;
  jpLabel: string;
  shortDesc: string;
  accentClass: string;
  supportedLevels: JlptLevel[];
}

export type ParticleCategoryId =
  | "case"
  | "binding"
  | "adverbial"
  | "listing"
  | "conjunctive"
  | "sentence-end";

export interface ParticleCategoryMeta {
  id: ParticleCategoryId;
  label: string;
  jpLabel: string;
  shortDesc: string;
}

export const PARTICLE_CATEGORIES: ParticleCategoryMeta[] = [
  {
    id: "case",
    label: "Chỉ cách",
    jpLabel: "格助詞",
    shortDesc: "Xác định vai trò danh từ trong câu (chủ ngữ, tân ngữ, nơi chốn, thời gian…)",
  },
  {
    id: "binding",
    label: "Ràng buộc & Nhấn mạnh",
    jpLabel: "係助詞",
    shortDesc: "Chủ đề, tương phản, nhấn mạnh hay ràng buộc với phủ định cuối câu",
  },
  {
    id: "adverbial",
    label: "Mức độ & Giới hạn",
    jpLabel: "副助詞",
    shortDesc: "Chỉ phạm vi, mức độ, ước lượng, lặp lại thiên lệch",
  },
  {
    id: "listing",
    label: "Liệt kê & Lựa chọn",
    jpLabel: "並立助詞",
    shortDesc: "Nối song song các danh từ, hành động hoặc phương án chọn lựa",
  },
  {
    id: "conjunctive",
    label: "Nối mệnh đề & Trợ từ ghép",
    jpLabel: "接続助詞・複合",
    shortDesc: "Liên kết nguyên nhân, nghịch lý, điều kiện và mẫu ngữ pháp ghép",
  },
  {
    id: "sentence-end",
    label: "Cuối câu & Cảm thán",
    jpLabel: "終助詞",
    shortDesc: "Thể hiện thái độ, xác nhận, tự hỏi và sắc thái giao tiếp tự nhiên",
  },
];

export interface ParticleUsage {
  id: string;
  level: JlptLevel;
  title: string;
  formula?: string;
  explanation: string;
  tip?: string;
  exampleJp: string;
  exampleHira: string;
  exampleVi: string;
}

export interface ParticleEntry {
  id: string;
  particle: string;
  reading: string;
  category: ParticleCategoryId;
  coreSummary: string;
  levels: JlptLevel[];
  isCrossLevel: boolean;
  usages: ParticleUsage[];
}

export interface ParticleVsSide {
  label: string;
  rule: string;
  exampleJp: string;
  exampleHira: string;
  exampleVi: string;
}

export interface ParticleVsCard {
  id: string;
  pair: string;
  levels: JlptLevel[];
  summary: string;
  quickRule: string;
  sides: ParticleVsSide[];
}

export interface TransitivityPair {
  id: string;
  level: JlptLevel;
  ruleGroup: string;
  meaningVi: string;
  intransitive: {
    jp: string;
    hira: string;
    exampleJp: string;
    exampleHira: string;
    exampleVi: string;
  };
  transitive: {
    jp: string;
    hira: string;
    exampleJp: string;
    exampleHira: string;
    exampleVi: string;
  };
}

export interface KeigoEntry {
  id: string;
  level: JlptLevel;
  meaningVi: string;
  plainJp: string;
  plainHira: string;
  sonkeigoJp: string;
  sonkeigoHira: string;
  kenjougoJp: string;
  kenjougoHira: string;
  exampleJp: string;
  exampleHira: string;
  exampleVi: string;
}

export interface ConfusableItem {
  id: string;
  category: "grammar" | "adverb";
  level: JlptLevel;
  title: string;
  summary: string;
  points: Array<{
    label: string;
    nuance: string;
    exampleJp: string;
    exampleHira: string;
    exampleVi: string;
  }>;
}

export interface TopicQuizItem {
  id: string;
  topic: TopicId;
  level: JlptLevel;
  tag: string;
  beforeJp: string;
  afterJp: string;
  beforeHira: string;
  afterHira: string;
  answerJp: string;
  answerHira: string;
  distractors: Array<{ jp: string; hira: string; note?: string }>;
  translationVi: string;
  explanation: string;
}

export const TOPIC_METAS: TopicMeta[] = [
  {
    id: "particles",
    order: "01",
    label: "Trợ từ",
    jpLabel: "助詞",
    shortDesc: "は・が・に・で・を・のに・しか… và cặp dễ nhầm",
    accentClass: "text-rose-600",
    supportedLevels: ["N5", "N4", "N3", "N2"],
  },
  {
    id: "transitivity",
    order: "02",
    label: "Tự – Tha động từ",
    jpLabel: "自動詞・他動詞",
    shortDesc: "Ghép cặp theo quy luật âm, trợ từ が vs を",
    accentClass: "text-emerald-600",
    supportedLevels: ["N5", "N4", "N3", "N2"],
  },
  {
    id: "keigo",
    order: "03",
    label: "Kính ngữ",
    jpLabel: "敬語",
    shortDesc: "Bảng 3 cột Thường ↔ Tôn kính ↔ Khiêm nhường",
    accentClass: "text-violet-600",
    supportedLevels: ["N4", "N3", "N2"],
  },
  {
    id: "confusables",
    order: "04",
    label: "Dễ nhầm & Phó từ",
    jpLabel: "類似文法・副詞",
    shortDesc: "So sánh mẫu tương đồng & cặp phó từ hô ứng",
    accentClass: "text-sky-600",
    supportedLevels: ["N5", "N4", "N3", "N2"],
  },
];
