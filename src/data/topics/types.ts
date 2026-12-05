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

export interface ParticleEntry {
  id: string;
  particle: string;
  reading: string;
  level: JlptLevel;
  roleTitle: string;
  usage: string;
  tip?: string;
  exampleJp: string;
  exampleHira: string;
  exampleVi: string;
}

export interface ParticleVsCard {
  id: string;
  pair: string;
  level: JlptLevel;
  summary: string;
  left: { label: string; rule: string; exampleJp: string; exampleHira: string; exampleVi: string };
  right: { label: string; rule: string; exampleJp: string; exampleHira: string; exampleVi: string };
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
