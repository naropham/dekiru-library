/**
 * BỘ CÔNG CỤ SINH BẪY CHUẨN JLPT (PHONETIC TRAPS + KANJI LOOK-ALIKES + GRAMMAR CONFUSABLES)
 * Dùng chung cho ngân hàng 200 câu Từ vựng, Kanji và Ngữ pháp của mỗi bài học.
 */

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function seededShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildShuffledOptions(
  correct: string,
  distractors: string[],
  rng: () => number
): { options: string[]; correctIndex: number } {
  const normCorrect = correct.trim();
  const picked: string[] = [];
  const seen = new Set<string>([normCorrect]);

  for (const d of distractors) {
    const t = d.trim();
    if (t && !seen.has(t)) {
      picked.push(t);
      seen.add(t);
      if (picked.length === 3) break;
    }
  }

  while (picked.length < 3) {
    picked.push(`Phương án nhiễu ${picked.length + 1}`);
  }

  const combined = seededShuffle([normCorrect, ...picked], rng);
  return {
    options: combined,
    correctIndex: combined.indexOf(normCorrect),
  };
}

// ============================================================================
// 1. BỘ SINH BẪY NGỮ ÂM JLPT (TRƯỜNG ÂM / XÚC ÂM / BIẾN ÂM / ẢO ÂM)
// ============================================================================

const DAKUTEN_TOGGLE: Record<string, string[]> = {
  か: ["が"], が: ["か"], き: ["ぎ"], ぎ: ["き"], く: ["ぐ"], ぐ: ["く"], け: ["げ"], げ: ["け"], こ: ["ご"], ご: ["こ"],
  さ: ["ざ"], ざ: ["さ"], し: ["じ"], じ: ["し"], す: ["ず"], ず: ["す"], せ: ["ぜ"], ぜ: ["せ"], そ: ["ぞ"], ぞ: ["そ"],
  た: ["だ"], だ: ["た"], ち: ["じ", "ぢ"], つ: ["づ", "ず"], づ: ["つ"], て: ["で"], で: ["て"], と: ["ど"], ど: ["と"],
  は: ["ば", "ぱ"], ば: ["は", "ぱ"], ぱ: ["ば", "は"],
  ひ: ["び", "ぴ"], び: ["ひ", "ぴ"], ぴ: ["び", "ひ"],
  ふ: ["ぶ", "ぷ"], ぶ: ["ふ", "ぷ"], ぷ: ["ぶ", "ふ"],
  へ: ["べ", "ぺ"], べ: ["へ", "ぺ"], ぺ: ["べ", "へ"],
  ほ: ["ぼ", "ぽ"], ぼ: ["ほ", "ぽ"], ぽ: ["ぼ", "ほ"],
};

const O_ROW = new Set(["お", "こ", "ご", "そ", "ぞ", "と", "ど", "の", "ほ", "ぼ", "ぽ", "も", "よ", "ょ", "ろ"]);
const U_ROW = new Set(["う", "く", "ぐ", "す", "ず", "つ", "づ", "ぬ", "ふ", "ぶ", "ぷ", "む", "ゆ", "ゅ", "る"]);
const E_ROW = new Set(["え", "け", "げ", "せ", "ぜ", "て", "で", "ね", "へ", "べ", "ぺ", "め", "れ"]);
const SOKUON_NEXT = new Set(["か", "き", "く", "け", "こ", "さ", "し", "す", "せ", "そ", "た", "ち", "つ", "て", "と", "ぱ", "ぴ", "ぷ", "ぺ", "ぽ"]);

export function cleanReadingBase(reading: string): string {
  return reading
    .replace(/［[^］]*］/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[～〜・\s]/g, "")
    .trim();
}

/**
 * Sinh ra danh sách cách đọc nhiễu cực giống thật theo đúng kiểu bẫy JLPT 問題1:
 * - Bẫy thêm / bớt trường âm (りょこう ↔ りょうこう ↔ りょこ)
 * - Bẫy thêm / bớt xúc âm っ (がっこう ↔ がこう, きっぷ ↔ きぷ)
 * - Bẫy ảo âm nhỏ ゃゅょ ↔ chữ thường やゆよ (びょういん ↔ びよういん)
 * - Bẫy đục âm / bán đục âm (が↔か, じ↔し, ぱ↔ば↔は, だ↔た)
 */
export function generatePhoneticTraps(rawReading: string, rng: () => number): string[] {
  const reading = cleanReadingBase(rawReading);
  if (!reading || reading.length < 2) return [];

  const candidates = new Set<string>();
  const chars = Array.from(reading);

  // 1. Toggle small ゃ/ゅ/ょ <-> full や/ゆ/よ (e.g. びょういん <-> びよういん)
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === "ゃ") candidates.add(chars.slice(0, i).join("") + "や" + chars.slice(i + 1).join(""));
    else if (ch === "ゅ") candidates.add(chars.slice(0, i).join("") + "ゆ" + chars.slice(i + 1).join(""));
    else if (ch === "ょ") candidates.add(chars.slice(0, i).join("") + "よ" + chars.slice(i + 1).join(""));
    else if (ch === "や" && i > 0) candidates.add(chars.slice(0, i).join("") + "ゃ" + chars.slice(i + 1).join(""));
    else if (ch === "ゆ" && i > 0) candidates.add(chars.slice(0, i).join("") + "ゅ" + chars.slice(i + 1).join(""));
    else if (ch === "よ" && i > 0) candidates.add(chars.slice(0, i).join("") + "ょ" + chars.slice(i + 1).join(""));
  }

  // 2. Remove existing long vowel う / い / ー or sokuon っ
  for (let i = 1; i < chars.length; i += 1) {
    const prev = chars[i - 1];
    const curr = chars[i];
    if (curr === "っ") {
      candidates.add(chars.slice(0, i).join("") + chars.slice(i + 1).join(""));
    }
    if (curr === "う" && (O_ROW.has(prev) || U_ROW.has(prev))) {
      candidates.add(chars.slice(0, i).join("") + chars.slice(i + 1).join(""));
    }
    if (curr === "い" && E_ROW.has(prev)) {
      candidates.add(chars.slice(0, i).join("") + chars.slice(i + 1).join(""));
    }
  }

  // 3. Insert deceptive long vowel う / い
  for (let i = 0; i < chars.length; i += 1) {
    const curr = chars[i];
    const next = chars[i + 1];
    if ((O_ROW.has(curr) || U_ROW.has(curr)) && next !== "う" && next !== "っ") {
      candidates.add(chars.slice(0, i + 1).join("") + "う" + chars.slice(i + 1).join(""));
    }
    if (E_ROW.has(curr) && next !== "い" && next !== "っ") {
      candidates.add(chars.slice(0, i + 1).join("") + "い" + chars.slice(i + 1).join(""));
    }
  }

  // 4. Insert deceptive sokuon っ before k/s/t/p consonant
  for (let i = 1; i < chars.length; i += 1) {
    if (SOKUON_NEXT.has(chars[i]) && chars[i - 1] !== "っ" && chars[i - 1] !== "ん") {
      candidates.add(chars.slice(0, i).join("") + "っ" + chars.slice(i).join(""));
    }
  }

  // 5. Toggle dakuten / handakuten on each eligible kana
  for (let i = 0; i < chars.length; i += 1) {
    const alts = DAKUTEN_TOGGLE[chars[i]];
    if (alts) {
      for (const alt of alts) {
        candidates.add(chars.slice(0, i).join("") + alt + chars.slice(i + 1).join(""));
      }
    }
  }

  // 6. Combo trap (dakuten + long vowel shift) for extra tricky options
  const baseList = Array.from(candidates).filter((c) => c !== reading && c.length >= 2);
  if (baseList.length < 3) {
    // Swap adjacent kana or alter final vowel softly
    for (let i = 0; i < chars.length - 1; i += 1) {
      const swapped = [...chars];
      [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
      const s = swapped.join("");
      if (s !== reading) candidates.add(s);
    }
  }

  candidates.delete(reading);
  return seededShuffle(Array.from(candidates), rng);
}

// ============================================================================
// 2. MA TRẬN KANJI ANH EM SINH ĐÔI (LOOK-ALIKE KANJI CONFUSION MATRIX)
// ============================================================================

const LOOKALIKE_GROUPS: string[] = [
  "人入八大太犬天夫",
  "日目白自田由旧百申",
  "本木体休末未来米",
  "見貝買現観親覚視",
  "聞間開閉問関門閃",
  "待持特時寺詩侍",
  "話語読説記計訳談調試証",
  "行後復得徒街従律",
  "飲飯館食飼養飾",
  "買売員負貸質費賞貯",
  "銀眼限根退良食浪",
  "週通道運進選連遅遠近返過送途迷",
  "休体作住仕使借便信働保停低倍個健修",
  "右左石名古若有名友",
  "午牛年半千干平年",
  "妹姉婦娘好嫌始婚",
  "暑著都煮緒諸者",
  "暖晴暗晩映昨時明",
  "洗先浅消泳泣治活流海池湯温満混渡漢注",
  "紙細組結終続絵経練緑約給線絶絡紅統",
  "部都郵駅降院階隣際限険障除",
  "電雪曇震雲露",
  "新親切近折断所",
  "薬楽葉花茶菜菓落若苦英蔵",
  "験険検駅駐騒",
  "宿室家安字守定実客容寒寝完官寂寮宅",
  "習復羽白百",
  "転伝運軽車輪輸連",
  "発登祭廃",
  "決快冷減済",
  "病痛疲疾",
  "帰掃婦帯席帽布",
  "教数散故改放敬敵",
  "働動重量勤助努勝勉協募勢",
  "広店度席座庫庭康床応",
  "起走越趣足路踊踏",
  "着差美義養洋鮮様",
  "答算笑筆節簡符築",
  "意音暗思感念忘忙怖悩慣情性悲必",
  "貸借代賃袋貨",
  "校交効較絞",
  "社吐土杜壮",
  "会合念今全命",
  "学字孝教",
  "国園図団困因囲回",
  "先洗光元完",
  "生主王玉全",
  "高京景涼就",
  "早草章朝",
  "昼書画尽",
  "春青清晴静精",
  "夏復優愛",
  "秋和科種利私移税",
  "冬終寒各",
  "東車重動",
  "西要票配酒酔",
  "南北比背",
  "長張帳",
  "短知矢族",
  "強弱弾引張",
  "多夕名外",
  "少小歩砂妙秒",
  "安案宴字",
  "古苦固故居",
  "悪亜心悲",
  "有友右布希",
  "無舞燃熱",
  "同向問間円内",
  "違偉韓緯",
  "別割利則制",
  "正止定足走",
  "直真具置値",
  "写与考老者",
  "撮最取趣",
  "買置署暑",
  "売読続",
  "開関聞間",
  "閉問閃",
  "立位泣音意",
  "座広度廊",
  "使便更硬",
  "持待特時",
  "思恩息意",
  "忘忙亡望",
  "決快塊壊",
  "始治台怠",
  "終冬絡",
  "急念思感",
  "探深菜採",
  "並普業",
  "受愛授",
  "届屋居局",
  "押抽指持拾捨",
  "引強張弾",
  "落薬楽葉",
  "壊懐還環",
  "切七刀分初",
  "取最職聴",
  "送逆迷追",
  "迎仰抑",
  "混温湿溶",
  "乾韓幹朝",
  "焼鏡境暁",
  "冷令領鈴",
  "煮著暑都",
  "厚原願歴",
  "薄博縛",
  "濃農",
  "顔願類頭題額",
  "髪長友",
  "歯止歩",
  "鼻自息",
  "腕碗宛",
  "肩戸戻房",
  "腹複復",
  "胃田思",
  "腰要西",
  "血皿監",
  "圧庄床広",
  "表裏衣袋製",
  "複腹履",
  "雑離難",
  "計記訂討",
  "調周週",
  "身射謝",
  "返反坂板飯販",
  "退追送",
  "通勇痛踊",
  "知和短",
  "刊利別",
  "誌志話",
  "遅選達違",
  "過鍋禍",
  "去法",
  "選異共",
  "手毛年",
  "預領頭顔",
  "駐柱注住",
  "価個借働",
  "品晶器",
  "乗垂郵",
  "予矛序",
  "想相箱",
  "約納細給",
  "流硫琉",
  "他地池",
  "費貴遺",
  "伝転芸",
  "位立泣",
  "置直真",
  "信言倍",
  "個固国",
  "倍部陪",
  "借昔錯",
  "値直植",
  "段投設",
  "健建鍵",
  "康庸唐",
  "共具黄",
  "出山缶",
  "勤動働",
  "分類米",
  "券巻勝",
  "割害轄",
  "加賀架",
  "助組祖",
  "協脇脅",
  "単戦弾",
  "印象卵",
  "原源願",
  "因困固",
  "料科斜",
  "可何河荷",
  "能態熊",
  "図団国",
  "地震農",
  "増贈層",
  "減感喊",
  "変恋赤",
  "化花貨",
  "完成元",
  "実宝定",
  "干千十",
  "均釣約",
  "配酒酸",
  "応広度",
  "募暮幕",
  "性格姓",
  "格客落",
  "悲非罪",
  "績責積",
  "術述迷",
  "払仏私",
  "投役設",
  "支技枝",
  "給結絵",
  "欠次吹欲",
  "残浅銭",
  "汚汗池",
  "治始台",
  "浴容谷",
  "消硝肖",
  "深探",
  "測則側",
  "満両",
  "熱勢熟",
  "燃然",
  "独虫触",
  "狭挟",
  "禁林森",
  "移多",
  "税説脱",
  "観勧権",
  "解角触",
  "訓川順",
  "貯財貼",
  "輸愉",
  "郵垂",
  "集進雑",
  "難嘆漢",
  "首道",
  "資格貨",
  "許可計",
  "面接押",
  "履歴復",
  "希望忘",
  "失夫矢",
  "礼札社",
  "建健鍵",
  "史使吏",
  "寄奇椅",
  "棚明朝",
  "壁避癖",
  "世界葉",
  "盛成感",
  "額客頭",
  "量重里",
  "専門博",
  "聴職恥",
  "懸県心",
  "将奨奨",
  "標票漂",
  "翻訳番",
  "案安桜",
  "攻功工",
  "悩脳",
  "就蹴京",
  "職織識",
  "築筑竹",
  "夢草暮",
  "務霧",
  "頑元頭",
  "民眠氏",
  "種重動",
  "役投没",
  "質買賃",
  "紹介招",
  "修条",
  "鍵建健",
  "途余除",
  "革靴",
  "警敬驚",
  "官管館",
  "形刑型",
  "換喚",
  "刻亥核",
  "坊防訪放",
  "雰囲気",
  "街行衛",
  "代伐貸",
  "統続充",
  "議義儀",
  "課果菓",
  "存存在",
  "召招照",
  "皮彼破疲被",
  "根銀限",
  "汁計十",
  "巡延",
  "瓶餅",
  "碗腕",
  "机凡",
  "隅偶遇",
  "床麻座",
  "様洋養",
  "片版",
  "丁寧",
  "絶対",
  "鍋過",
  "焦集",
  "破彼皮",
  "憩息",
  "係系孫",
  "泥尼",
  "棒奉",
  "商適摘",
  "影景京",
  "敷数",
  "鉛船沿",
  "筆律",
  "際祭察",
  "麦表青",
  "博薄",
  "江工紅",
  "戸所戻",
  "造告",
  "興与",
  "敬警",
  "障章",
  "研究",
  "湿温",
  "酔卒",
  "脂肪",
  "率卒",
  "栄労営",
  "養美",
  "塾熟熱",
  "騒魚",
  "賀加",
  "状犬",
  "豆頭短",
  "至室到",
  "盆分",
  "勢熱",
  "型形",
  "感減",
  "菊米",
  "葬蔵",
  "恥耳",
  "貿易",
  "極木",
  "賃貸",
  "堂常当",
  "缶出",
  "各名客",
  "認忍",
  "要西",
  "営栄",
  "期其欺",
];

const LOOKALIKE_MAP: Map<string, string[]> = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of LOOKALIKE_GROUPS) {
    const chars = Array.from(group);
    for (const ch of chars) {
      let set = map.get(ch);
      if (!set) {
        set = new Set<string>();
        map.set(ch, set);
      }
      for (const other of chars) {
        if (other !== ch) set.add(other);
      }
    }
  }
  const out = new Map<string, string[]>();
  for (const [k, v] of map.entries()) {
    out.set(k, Array.from(v));
  }
  return out;
})();

export function getLookAlikeKanji(char: string, rng: () => number, fallbackPool: string[] = []): string[] {
  const direct = LOOKALIKE_MAP.get(char) ?? [];
  const merged = [...seededShuffle(direct, rng), ...seededShuffle(fallbackPool, rng)];
  const out: string[] = [];
  const seen = new Set<string>([char]);
  for (const c of merged) {
    if (c && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
  }
  return out;
}

const CJK_CHAR_RE = /[\u4e00-\u9faf]/;

/**
 * Tạo 3 từ ghép Kanji GIẢ cực lừa (thay đúng 1 chữ Kanji bằng chữ anh em sinh đôi nhìn thoáng tưởng thật!).
 * Ví dụ: "病院" → ["痛院", "疲院", "病完"], "勉強" → ["免強", "勉張", "勉弱"].
 */
export function generateCompoundKanjiTraps(
  word: string,
  rng: () => number,
  fallbackKanjiPool: string[] = []
): string[] {
  const chars = Array.from(word);
  const kanjiPositions: number[] = [];
  chars.forEach((ch, idx) => {
    if (CJK_CHAR_RE.test(ch)) kanjiPositions.push(idx);
  });
  if (kanjiPositions.length === 0) return [];

  const traps = new Set<string>();

  // Pass 1: mutate one kanji at a time using direct look-alikes
  for (const pos of seededShuffle(kanjiPositions, rng)) {
    const orig = chars[pos];
    const lookalikes = getLookAlikeKanji(orig, rng, fallbackKanjiPool).slice(0, 5);
    for (const alt of lookalikes) {
      const next = [...chars];
      next[pos] = alt;
      const mutated = next.join("");
      if (mutated !== word) traps.add(mutated);
      if (traps.size >= 6) break;
    }
  }

  // Pass 2: if 2+ kanji, also create a swapped-order trap (e.g. 会社 → 社会) if unique
  if (kanjiPositions.length >= 2) {
    const swapped = [...chars];
    const p0 = kanjiPositions[0];
    const p1 = kanjiPositions[1];
    [swapped[p0], swapped[p1]] = [swapped[p1], swapped[p0]];
    const s = swapped.join("");
    if (s !== word) traps.add(s);
  }

  return seededShuffle(Array.from(traps), rng);
}

// ============================================================================
// 3. CẶP BẪY NGỮ PHÁP & TRỢ TỪ HAY GÂY NHẦM LẪN TRONG ĐỀ JLPT
// ============================================================================

export const GRAMMAR_TRAP_FAMILIES: string[][] = [
  ["は", "が", "を", "に", "で", "へ", "と", "も", "の", "から", "まで"],
  ["ために", "ように", "のに", "ので", "ながら"],
  ["てあげる", "てくれる", "てもらう", "てあげました", "てくれました", "てもらいました"],
  ["ていただく", "てくださる", "ていただきました", "てくださいました"],
  ["ておく", "てしまう", "てみる", "てある"],
  ["ておきます", "てしまいました", "てみます", "てあります"],
  ["ています", "ていません", "ていました", "ていませんでした"],
  ["ようになる", "ようにする", "ようになりました", "ようにしています", "なくなりました"],
  ["やすいです", "にくいです", "すぎます", "そうです", "みたいです"],
  ["かもしれません", "はずです", "つもりです"],
  ["たら", "なら", "れば", "ても", "のに"],
  ["ことができます", "てはいけません", "てもいいです", "なくてもいいです", "なければなりません", "ほうがいいです"],
  ["いらっしゃいます", "おっしゃいます", "なさいます", "召し上がります", "ご覧になります", "申します", "まいります"],
  ["によって", "によると", "について", "にとって", "に対して", "として"],
  ["かどうか", "という", "ということ", "というのは", "みたいに"],
  ["し、", "たり、", "ので、", "のに、", "なら、", "たら、"],
  ["じゃありません", "ではありません", "でした", "じゃありませんでした"],
];

export function getConfusableGrammarDistractors(
  target: string,
  extraPool: string[],
  rng: () => number
): string[] {
  const cleanTarget = target.trim();
  const matchedFamily: string[] = [];

  for (const fam of GRAMMAR_TRAP_FAMILIES) {
    const isHit = fam.some((item) => {
      if (item === cleanTarget) return true;
      // Chỉ cho phép khớp chuỗi con với cụm ngữ pháp dài (>= 3 ký tự) — tuyệt đối KHÔNG khớp trợ từ đơn は/に/で/と vào mẫu N4/N3!
      if (item.length >= 3 && cleanTarget.length >= 3) {
        return cleanTarget.includes(item) || item.includes(cleanTarget);
      }
      return false;
    });
    if (isHit) {
      for (const item of fam) {
        if (item !== cleanTarget) matchedFamily.push(item);
      }
    }
  }

  return [
    ...seededShuffle(matchedFamily, rng),
    ...seededShuffle(extraPool.filter((x) => x !== cleanTarget), rng),
  ];
}
