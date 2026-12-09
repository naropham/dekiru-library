import type { BookSlug } from "@/types/dekiru";

/**
 * Lightweight Kanji curriculum index (~2 KB) for all 30 active lessons.
 * Replaces heavy static imports of `@/data/books` inside quiz banks so each lesson
 * stays isolated in its 3-lesson dynamic chunk (~90% smaller client JS bundle).
 */
export const TAUGHT_KANJI_INDEX: Record<BookSlug, Record<number, string[]>> = {
  "so-cap": {
    1: ["人", "日", "本", "私", "名", "前", "国", "語", "先", "生", "学", "大", "会", "社", "員"],
    2: ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "百", "千", "万", "円", "何"],
    3: ["今", "時", "分", "半", "午", "後", "朝", "昼", "晩", "夜", "毎", "休", "月", "火", "水", "木", "金", "土", "曜"],
    4: ["行", "来", "帰", "駅", "電", "車", "校", "週", "年", "友", "達"],
    5: ["食", "飲", "見", "聞", "読", "書", "買", "撮", "写", "真", "魚", "肉", "茶", "酒"],
    6: ["上", "下", "中", "外", "右", "左", "近", "遠", "店", "銀", "郵", "局", "図", "館", "男", "女", "子"],
    7: ["映", "画", "音", "楽", "歌", "花", "山", "川", "海", "空", "天", "気", "雨", "雪"],
    8: ["家", "族", "父", "母", "兄", "弟", "姉", "妹", "住", "仕", "事", "新", "古", "高", "安", "小", "長", "短", "白", "黒", "赤", "青"],
    9: ["好", "嫌", "料", "理", "作", "文", "化", "運", "動", "物", "旅", "多", "少", "早", "速", "遅"],
    10: ["部", "屋", "広", "狭", "明", "暗", "静", "便", "利", "入", "出", "開", "閉", "立", "座"],
    11: ["春", "夏", "秋", "冬", "暑", "寒", "暖", "涼", "忙", "楽", "登", "泳", "遊", "泊"],
    12: ["病", "院", "薬", "痛", "頭", "腹", "熱", "体", "目", "口", "耳", "手", "足", "医", "者"],
    13: ["使", "止", "禁", "持", "待", "教", "習", "話", "言", "思", "知", "売"],
    14: ["働", "住", "結", "婚", "着", "穿", "脱", "洗", "掃", "除", "濯", "起", "寝", "疲"],
    15: ["道", "通", "渡", "曲", "歩", "走", "乗", "降", "橋", "角", "信", "号", "方"],
  },
  "so-trung-cap": {
    1: ["仕", "事", "働", "教", "泳", "英", "運", "転", "方", "留", "給"],
    2: ["服", "品", "電", "別", "引", "送", "切", "安", "開", "閉", "税"],
    3: ["進", "試", "験", "卒", "業", "説", "明", "写", "真", "願", "部", "科"],
    4: ["住", "所", "民", "役", "知", "問", "合", "定", "員", "無", "集", "友"],
    5: ["急", "特", "線", "回", "遅", "忘", "待", "取", "消", "残", "各", "停", "証"],
    6: ["心", "主", "子", "親", "代", "屋", "自", "由", "発", "着", "遠"],
    7: ["牛", "魚", "飯", "菜", "味", "色", "少", "茶", "弱", "洗", "暗"],
    8: ["広", "便", "利", "建", "近", "空", "室", "和", "洋", "有", "階", "賃"],
    9: ["足", "手", "元", "作", "返", "者", "林", "森", "村", "山", "川", "様"],
    10: ["場", "動", "公", "園", "鳥", "遊", "池", "店", "売", "産", "軽", "美", "術"],
    11: ["工", "医", "紙", "町", "南", "以", "初", "借", "貸", "押", "燃", "缶"],
    12: ["頭", "顔", "首", "走", "声", "重", "太", "計", "不", "痛", "両", "秒"],
    13: ["文", "研", "究", "課", "題", "習", "堂", "席", "欠", "全", "宿", "実"],
    14: ["都", "県", "北", "西", "正", "花", "祭", "青", "黒", "白", "赤", "関", "祝"],
    15: ["漢", "字", "暑", "寒", "去", "質", "答", "同", "思", "考", "銀", "悪", "過"],
  },
  "trung-cap": {},
};

/**
 * Returns the cumulative set of all Kanji characters taught up to and including
 * `(bookSlug, lessonNumber)`. Automatically includes all `so-cap` Kanji when studying
 * `so-trung-cap` or `trung-cap`.
 */
export function getTaughtKanjiUpTo(
  bookSlug: BookSlug,
  lessonNumber: number,
  extraLessonKanji: string[] = []
): Set<string> {
  const result = new Set<string>(extraLessonKanji);

  if (bookSlug === "so-trung-cap" || bookSlug === "trung-cap") {
    for (const chars of Object.values(TAUGHT_KANJI_INDEX["so-cap"])) {
      for (const ch of chars) result.add(ch);
    }
  }
  if (bookSlug === "trung-cap") {
    for (const chars of Object.values(TAUGHT_KANJI_INDEX["so-trung-cap"])) {
      for (const ch of chars) result.add(ch);
    }
  }

  const bookMap = TAUGHT_KANJI_INDEX[bookSlug] ?? {};
  for (const [numStr, chars] of Object.entries(bookMap)) {
    if (Number(numStr) <= lessonNumber) {
      for (const ch of chars) result.add(ch);
    }
  }

  return result;
}
