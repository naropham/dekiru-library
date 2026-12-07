import type { KanjiItem } from "@/types/dekiru";
import {
  SINGLE_KANJI_MAP,
  type RawAnatomy,
  type SingleKanjiAnatomy,
} from "./jlpt/n3KanjiAnatomy";
import { CORE_KANJI_ANATOMY_MAP } from "./kanjiAnatomyCore";
import { EXTENDED_KANJI_ANATOMY_MAP } from "./kanjiAnatomyExtended";

export interface DetailedKanjiAnatomy extends SingleKanjiAnatomy {
  meaning?: string;
  onyomi?: string[];
  kunyomi?: string[];
  strokes?: number;
}

const CJK_REGEX = /[\u4e00-\u9faf]/;

/**
 * Từ điển tổng hợp cấu tạo chữ Hán (Hán Việt + Bộ thủ + Cách nhớ)
 * gộp trọn bộ N3 + Dekiru Sơ cấp + Dekiru Sơ trung cấp (>620 chữ Kanji).
 */
const MASTER_KANJI_ANATOMY: Record<string, RawAnatomy> = {
  ...EXTENDED_KANJI_ANATOMY_MAP,
  ...CORE_KANJI_ANATOMY_MAP,
  ...SINGLE_KANJI_MAP,
};

export function hasKanji(text: string): boolean {
  return CJK_REGEX.test(text);
}

/**
 * Trích xuất các chữ Kanji duy nhất xuất hiện trong một từ/cụm từ (giữ nguyên thứ tự xuất hiện).
 * Ví dụ: "着ます［着る］" → ["着"], "日本語学校" → ["日", "本", "語", "学", "校"].
 */
export function extractUniqueKanji(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const ch of Array.from(text)) {
    if (CJK_REGEX.test(ch) && !seen.has(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result;
}

/**
 * Tra cứu cấu tạo & cách nhớ cho từng chữ Kanji trong từ vựng bất kỳ của sách Dekiru.
 * Ưu tiên từ điển bộ thủ chuẩn, tự động bổ sung thêm âm On/Kun/số nét nếu có trong `lessonKanji`.
 */
export function getBookWordKanjiAnatomy(
  word: string,
  wordMeaning?: string,
  lessonKanji?: KanjiItem[]
): DetailedKanjiAnatomy[] {
  const chars = extractUniqueKanji(word);
  if (chars.length === 0) return [];

  const lessonMap = new Map<string, KanjiItem>();
  if (lessonKanji) {
    for (const k of lessonKanji) {
      lessonMap.set(k.char, k);
    }
  }

  return chars.map((ch) => {
    const master = MASTER_KANJI_ANATOMY[ch];
    const fromLesson = lessonMap.get(ch);

    if (master) {
      return {
        char: ch,
        hanViet: master[0],
        components: master[1],
        mnemonic: master[2],
        meaning: fromLesson?.meaning,
        onyomi: fromLesson?.onyomi,
        kunyomi: fromLesson?.kunyomi,
        strokes: fromLesson?.strokes,
      };
    }

    if (fromLesson) {
      return {
        char: ch,
        hanViet: fromLesson.hanViet,
        components: fromLesson.meaning
          ? `Nghĩa gốc: ${fromLesson.meaning} (${fromLesson.strokes} nét)`
          : `${fromLesson.strokes} nét`,
        mnemonic: fromLesson.mnemonic,
        meaning: fromLesson.meaning,
        onyomi: fromLesson.onyomi,
        kunyomi: fromLesson.kunyomi,
        strokes: fromLesson.strokes,
      };
    }

    return {
      char: ch,
      hanViet: "KANJI",
      components: `Chữ Hán trong từ 「${word}」`,
      mnemonic: wordMeaning
        ? `Gắn hình mặt chữ 「${ch}」 trực tiếp với nghĩa "${wordMeaning}" của từ 「${word}」.`
        : `Quan sát các nét cấu thành chữ 「${ch}」 khi học cùng từ 「${word}」.`,
    };
  });
}
