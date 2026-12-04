/**
 * Exact 512-Kanji index from "(Gojapan - VN) Kanji Look and Learn _ PDF.pdf"
 * Verified against Contents pages (Lessons 1-32, 16 Kanji per lesson = 512 Kanji).
 */

export interface KanjiKllCrop {
  topPct: number;
  heightPct: number;
  leftPct: number;
  widthPct: number;
}

export interface KanjiKllEntry {
  char: string;
  num: number; // 1..512
  lesson: number; // 1..32
  pdfPage: number; // 1-based page number inside the PDF
  crop: KanjiKllCrop;
}

const LESSONS_512: string[] = [
  // Part 1 (Lessons 1-10)
  "一二三四五六七八九十百千万円口目", // L1 (1-16)
  "日月火水木金土曜本人今寺時半刀分", // L2 (17-32)
  "上下中外右工左前後午門間東西南北", // L3 (33-48)
  "田力男女子学生先何父母年去毎王国", // L4 (49-64)
  "見行米来良食飲会耳聞言話立待周週", // L5 (65-80)
  "大小高安新古元気多少広早長明好友", // L6 (81-96)
  "入出市町村雨電車馬駅社校店銀病院", // L7 (97-112)
  "休走起貝買売読書帰勉弓虫強持名語", // L8 (113-128)
  "春夏秋冬朝昼夕方晩夜心手足体首道", // L9 (129-144)
  "山川林森空海化花天赤青白黒色魚犬", // L10 (145-160)
  // Part 2 (Lessons 11-20)
  "料理反飯牛豚鳥肉茶予野菜切作未味", // L11 (161-176)
  "音楽歌自転乗写真台央映画羊洋服着", // L12 (177-192)
  "家矢族親兄姉弟妹私夫妻主住糸氏紙", // L13 (193-208)
  "教室羽習漢字式試験宿題文英質問説", // L14 (209-224)
  "遠近者暑寒重軽低弱悪暗太豆短光風", // L15 (225-240)
  "運動止歩使送洗急開閉押引思知考死", // L16 (241-256)
  "医始終石研究留有産業薬働員士仕事", // L17 (257-272)
  "図官館昔借代貸地世界度回用民注意", // L18 (273-288)
  "頭顔声特別竹合答正同計京集不便以", // L19 (289-304)
  "場戸所屋堂都県区池発建物品旅通進", // L20 (305-320)
  // Part 3 (Lessons 21-32)
  "丸熱冷甘汚果卵皿酒塩付片焼消固個", // L21 (321-336)
  "笑泣怒幸悲苦痛恥配困辛眠残念感情", // L22 (337-352)
  "覚忘決定比受授徒練復表卒違役皆彼", // L23 (353-368)
  "全部必要荷由届利払濯寝踊活末宅祭", // L24 (369-384)
  "平和戦争政治経済法律際関係義議党", // L25 (385-400)
  "遊泳疲暖涼静公園込連窓側葉景記形", // L26 (401-416)
  "吉結婚共供両若老息娘奥将祖育性招", // L27 (417-432)
  "取最初番歳枚冊億点階段号倍次々他", // L28 (433-448)
  "勝負賛成絶対続辞投選約束守過夢的", // L29 (449-464)
  "飛機失鉄速遅駐泊船座席島陸港橋交", // L30 (465-480)
  "申神様信調査相談案内君達星雪降直", // L31 (481-496)
  "危険拾捨戻吸放変歯髪絵横当伝細無", // L32 (497-512)
];

function getLessonStartPdfPage(lesson: number): number {
  if (lesson <= 10) return 30 + (lesson - 1) * 6;
  if (lesson <= 20) return 91 + (lesson - 11) * 6;
  return 152 + (lesson - 21) * 6;
}

function computePositionLayout(posInLesson: number, isEvenPdfPage: boolean): {
  pageOffset: number;
  crop: KanjiKllCrop;
} {
  // Horizontal framing handles the slight left/right scan gutter nicely
  const leftPct = isEvenPdfPage ? 0.045 : 0.015;
  const widthPct = 0.935;

  // First page of each lesson has 2 Kanji under the lesson header grid
  if (posInLesson === 0) {
    return {
      pageOffset: 0,
      crop: { topPct: 0.325, heightPct: 0.328, leftPct, widthPct },
    };
  }
  if (posInLesson === 1) {
    return {
      pageOffset: 0,
      crop: { topPct: 0.642, heightPct: 0.322, leftPct, widthPct },
    };
  }

  // Remaining 14 Kanji span 5 pages: 3 + 3 + 3 + 3 + 2
  const rem = posInLesson - 2; // 0..13
  const pageOffset = 1 + Math.floor(rem / 3); // 1..5
  const slot = rem % 3; // 0 (top), 1 (middle), 2 (bottom)

  if (slot === 0) {
    return {
      pageOffset,
      crop: { topPct: 0.032, heightPct: 0.322, leftPct, widthPct },
    };
  }
  if (slot === 1) {
    return {
      pageOffset,
      crop: { topPct: 0.345, heightPct: 0.318, leftPct, widthPct },
    };
  }
  return {
    pageOffset,
    crop: { topPct: 0.652, heightPct: 0.318, leftPct, widthPct },
  };
}

const KANJI_MAP: Record<string, KanjiKllEntry> = {};

LESSONS_512.forEach((chars, lIdx) => {
  const lesson = lIdx + 1;
  const startPdfPage = getLessonStartPdfPage(lesson);

  Array.from(chars).forEach((char, posInLesson) => {
    const num = lIdx * 16 + posInLesson + 1;
    const rem = posInLesson < 2 ? 0 : 1 + Math.floor((posInLesson - 2) / 3);
    const pdfPage = startPdfPage + rem;
    const { crop } = computePositionLayout(posInLesson, pdfPage % 2 === 0);

    KANJI_MAP[char] = {
      char,
      num,
      lesson,
      pdfPage,
      crop,
    };
  });
});

export const ALL_KLL_ENTRIES: KanjiKllEntry[] = Object.values(KANJI_MAP).sort(
  (a, b) => a.num - b.num
);

export function lookupKanjiLookAndLearn(char: string): KanjiKllEntry | null {
  if (!char) return null;
  const trimmed = char.trim();
  return KANJI_MAP[trimmed] ?? null;
}
