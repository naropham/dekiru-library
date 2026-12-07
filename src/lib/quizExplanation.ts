import type { KanjiItem } from "@/types/dekiru";
import { getBookWordKanjiAnatomy, hasKanji } from "@/data/kanjiAnatomy";

export interface OptionAnalysisItem {
  /** Nội dung phương án */
  option: string;
  /** Có phải đáp án đúng không */
  isCorrect: boolean;
  /** Cách đọc Hiragana / Hán Việt bổ trợ (nếu có) */
  reading?: string;
  /** Nghĩa & lý do chọn hoặc lý do loại phương án này */
  reason: string;
}

export interface StructuredExplanation {
  /** Câu tiếng Nhật hoàn chỉnh (đã điền đáp án đúng) */
  fullSentenceJp?: string;
  /** Cách đọc câu hoặc từ trọng tâm */
  readingGuide?: string;
  /** Dịch nghĩa tiếng Việt của cả câu */
  sentenceMeaningVi?: string;
  /** Lý do cốt lõi chọn đáp án đúng */
  coreReason: string;
  /** Phân tích chi tiết từng phương án 1–4 (tại sao đúng / tại sao loại) */
  optionAnalyses: OptionAnalysisItem[];
}

/**
 * Chẩn đoán chính xác lỗi sai ngữ âm giữa cách đọc đúng và phương án nhiễu
 * (trường âm う/い, xúc âm っ, ảo âm nhỏ ゃゅょ, biến âm đục/bán đục).
 */
export function diagnosePhoneticTrapError(correctReading: string, wrongReading: string): string {
  const c = correctReading.trim();
  const w = wrongReading.trim();
  if (!c || !w) return "Không khớp cách đọc chuẩn của từ.";

  // Check っ difference
  const cSoku = (c.match(/っ/g) ?? []).length;
  const wSoku = (w.match(/っ/g) ?? []).length;
  if (wSoku > cSoku) return `Sai vì thêm thừa xúc âm 「っ」 (đọc chuẩn là 「${c}」).`;
  if (wSoku < cSoku) return `Sai vì bị thiếu xúc âm 「っ」 (đọc chuẩn là 「${c}」).`;

  // Check small ゃゅょ vs full やゆよ
  const cSmall = (c.match(/[ゃゅょ]/g) ?? []).length;
  const wSmall = (w.match(/[ゃゅょ]/g) ?? []).length;
  if (cSmall !== wSmall) {
    return `Sai ở ảo âm nhỏ ゃ/ゅ/ょ và chữ thường や/ゆ/よ (đọc chuẩn là 「${c}」).`;
  }

  // Check length (long vowel う/い added or dropped)
  if (w.length > c.length && (w.includes("う") || w.includes("い") || w.includes("ー"))) {
    return `Sai vì thêm thừa trường âm (đọc chuẩn là 「${c}」).`;
  }
  if (w.length < c.length && (c.includes("う") || c.includes("い") || c.includes("ー"))) {
    return `Sai vì thiếu trường âm (đọc chuẩn là 「${c}」).`;
  }

  // Check same length -> dakuten / kana mismatch
  if (w.length === c.length) {
    const diffs: string[] = [];
    const cArr = Array.from(c);
    const wArr = Array.from(w);
    for (let i = 0; i < cArr.length; i += 1) {
      if (cArr[i] !== wArr[i]) diffs.push(`「${wArr[i]}」≠「${cArr[i]}」`);
    }
    if (diffs.length > 0 && diffs.length <= 2) {
      return `Sai biến âm / mặt chữ kana: ${diffs.join(", ")} (chuẩn là 「${c}」).`;
    }
  }

  return `Không phải cách đọc của từ này (cách đọc đúng là 「${c}」).`;
}

/**
 * Chẩn đoán chính xác chữ Kanji bị tráo sai trong một từ ghép (dùng cho bẫy 問題2).
 */
export function diagnoseKanjiWordTrapError(
  correctWord: string,
  wrongWord: string,
  lessonKanji?: KanjiItem[]
): string {
  const cChars = Array.from(correctWord);
  const wChars = Array.from(wrongWord);

  if (cChars.length === wChars.length) {
    const diffs: string[] = [];
    for (let i = 0; i < cChars.length; i += 1) {
      if (cChars[i] !== wChars[i]) {
        const wrongAn = hasKanji(wChars[i])
          ? getBookWordKanjiAnatomy(wChars[i], undefined, lessonKanji)[0]
          : null;
        const rightAn = hasKanji(cChars[i])
          ? getBookWordKanjiAnatomy(cChars[i], undefined, lessonKanji)[0]
          : null;

        if (wrongAn && rightAn && wrongAn.hanViet !== "KANJI") {
          diffs.push(
            `dùng sai 「${wChars[i]}」(${wrongAn.hanViet}) thay vì 「${cChars[i]}」(${rightAn.hanViet})`
          );
        } else {
          diffs.push(`sai chữ 「${wChars[i]}」 thay vì 「${cChars[i]}」`);
        }
      }
    }
    if (diffs.length > 0 && diffs.length <= 2) {
      return `Bị bẫy mặt chữ: ${diffs.join("; ")}.`;
    }
  }

  if (hasKanji(wrongWord)) {
    const an = getBookWordKanjiAnatomy(wrongWord, undefined, lessonKanji);
    const hv = an.map((a) => `${a.char}(${a.hanViet})`).join(" + ");
    return `Chữ ghép này là ${hv} — không khớp nghĩa từ cần tìm 「${correctWord}」.`;
  }

  return `Không khớp mặt chữ Kanji của từ 「${correctWord}」.`;
}

/**
 * Từ điển giải thích ngắn gọn công dụng của các trợ từ & mẫu ngữ pháp phổ biến
 * để phân tích rõ lý do LOẠI các phương án nhiễu trong Trắc nghiệm Ngữ pháp.
 */
export const GRAMMAR_MARKER_GLOSS: Record<string, string> = {
  "は": "chỉ chủ đề của câu (hoặc nhấn mạnh sự đối lập)",
  "が": "chỉ chủ ngữ trực tiếp / đối tượng của わかります・できます・好き・ある・いる",
  "を": "chỉ tân ngữ chịu tác động trực tiếp hoặc điểm đi qua/rời khỏi (降りる)",
  "に": "chỉ đích đến, thời điểm cố định, nơi tồn tại đồ vật hoặc đối tượng tiếp nhận",
  "で": "chỉ nơi diễn ra hành động/sự kiện, phương tiện, công cụ hoặc nguyên nhân",
  "へ": "chỉ phương hướng di chuyển (hướng về phía...)",
  "と": "liệt kê 'và', cùng với ai, hoặc trích dẫn nội dung câu nói",
  "も": "nghĩa là 'cũng' (tương đồng với đối tượng khác)",
  "の": "nối sở hữu/bổ nghĩa giữa hai danh từ hoặc danh từ hóa",
  "から": "chỉ mốc xuất phát 'từ...' hoặc nguyên nhân 'vì...'",
  "まで": "chỉ mốc kết thúc 'cho đến...'",
  "より": "dùng trong câu so sánh 'hơn là...'",
  "では": "tại địa điểm/phạm vi đó thì...",
  "には": "đối với / ở tại đó thì...",
  "ために": "để (mục đích dùng với động từ CÓ ý chí Vる / Nの) hoặc vì nguyên nhân",
  "ために、": "để (mục đích với động từ có ý chí) / vì nguyên nhân",
  "ように": "để (mục đích dùng với động từ PHI ý chí / thể khả năng / Vない) hoặc 'giống như'",
  "ように、": "để đạt trạng thái (dùng với động từ khả năng / phi ý chí)",
  "のに": "mặc dù... thế mà lại... (diễn tả sự trái ngược, bất mãn; N/な-adj + なのに)",
  "のに、": "mặc dù... thế mà lại... (sắc thái bất ngờ/tiếc nuối)",
  "ので": "vì... nên... (nguyên nhân khách quan, lịch sự; N/な-adj + なので)",
  "ので、": "vì... nên... (nguyên nhân khách quan, nhẹ nhàng)",
  "から、": "vì... nên... (nguyên nhân mang tính chủ quan/ý chí người nói)",
  "ながら": "vừa làm A vừa làm B cùng lúc (Vます + ながら)",
  "たら": "nếu / sau khi A xảy ra thì B (điều kiện dùng rộng rãi nhất)",
  "たら、": "nếu / khi A xong thì B",
  "なら": "nếu là chủ đề đối phương vừa nhắc tới thì... (đưa lời khuyên)",
  "なら、": "nếu là... thì (dựa trên thông tin vừa nghe)",
  "れば": "nếu A thì B (điều kiện giả định chung)",
  "れば、": "nếu A thì B (điều kiện chung)",
  "てあげる": "mình (hoặc phe mình) làm ơn cho người khác",
  "てあげました": "đã làm giúp cho người khác",
  "てくれる": "người khác làm ơn cho MÌNH (chủ ngữ là người làm)",
  "てくれました": "người khác đã làm giúp cho mình",
  "てもらう": "mình nhờ/nhận được việc người khác làm giúp (chủ ngữ là mình)",
  "てもらいました": "mình đã được người khác làm giúp",
  "ていただく": "khiêm nhường ngữ của てもらう (được cấp trên làm giúp)",
  "ていただきました": "đã vinh dự được cấp trên làm giúp",
  "てくださる": "tôn kính ngữ của てくれる (cấp trên làm giúp cho mình)",
  "てくださいました": "cấp trên đã làm giúp cho mình",
  "ておく": "làm sẵn từ trước để chuẩn bị cho việc sắp tới",
  "ておきます": "làm sẵn từ trước để chuẩn bị",
  "ておきました": "đã làm sẵn từ trước rồi",
  "てしまう": "làm xong hoàn toàn hoặc lỡ làm điều đáng tiếc",
  "てしまいました": "đã lỡ làm mất rồi / đã làm hết sạch",
  "てみる": "làm thử xem sao",
  "てみます": "thử làm xem thế nào",
  "てある": "trạng thái kết quả do ai đó cố ý làm sẵn còn lưu lại",
  "てあります": "đang ở trạng thái đã được ai đó chuẩn bị sẵn",
  "ている": "hành động đang diễn ra hoặc trạng thái/thói quen kéo dài",
  "ています": "đang làm / trạng thái hiện tại",
  "ようになる": "trở nên có thể / chuyển biến trạng thái tự nhiên",
  "ようになりました": "đã trở nên (thay đổi năng lực/trạng thái)",
  "ようにする": "cố gắng làm / tập thói quen có chủ ý",
  "ようにしています": "đang cố gắng duy trì thói quen hàng ngày",
  "なくなりました": "đã trở nên không còn... nữa",
  "やすいです": "dễ làm... (Vます + やすい)",
  "にくいです": "khó làm... (Vます + にくい)",
  "すぎます": "quá mức... (Vます / bỏ い + すぎる)",
  "そうです": "nghe nói là (thể thông thường + そうだ) / trông có vẻ (Vます + そうだ)",
  "かもしれません": "có lẽ / không chừng (khả năng thấp ~30-50%)",
  "はずです": "chắc chắn là / lẽ ra phải là (suy đoán có căn cứ)",
  "つもりです": "dự định sẽ làm (Vる/Vない + つもり)",
  "ほうがいいです": "nên làm (Vた + ほうがいい) / không nên làm (Vない + ほうがいい)",
  "なければなりません": "phải làm (nghĩa vụ bắt buộc)",
  "なくてもいいです": "không cần phải làm cũng được",
  "てはいけません": "không được phép làm (cấm đoán)",
  "てもいいです": "được phép làm...",
  "ことができます": "có thể làm được (Vる + ことができます)",
  "によって": "tùy theo từng đối tượng / bởi / nhờ vào",
  "によると": "theo nguồn tin từ... (thường đi với そうだ cuối câu)",
  "について": "về chủ đề/vấn đề...",
  "にとって": "đối với lập trường/quan điểm của ai đó",
  "に対して": "đối với / ngược lại với",
  "かどうか": "liệu có... hay không (câu hỏi lồng trong câu)",
  "という": "gọi là / mang tên là / nội dung là...",
  "し、": "vừa... lại vừa... (liệt kê nhiều lý do/đặc điểm)",
  "たり、": "lúc thì... lúc thì... (liệt kê hành động tiêu biểu)",
  "いらっしゃいます": "tôn kính ngữ của います・行きます・来ます (dùng cho cấp trên/khách)",
  "おっしゃいます": "tôn kính ngữ của 言います (cấp trên nói)",
  "なさいます": "tôn kính ngữ của します (cấp trên làm)",
  "ご覧になりました": "tôn kính ngữ của 見ました (cấp trên đã xem)",
  "召し上がります": "tôn kính ngữ của 食べます・飲みます (cấp trên ăn/uống)",
  "申します": "khiêm nhường ngữ của 言います (tự nói về mình/tên mình)",
  "まいります": "khiêm nhường ngữ của 行きます・来ます (tự hạ mình khi đi/đến)",
  "拝見しました": "khiêm nhường ngữ của 見ました (mình xin phép xem của cấp trên)",
  "じゃありません": "phủ định lịch sự của danh từ / tính từ đuôi -na",
  "ではありません": "phủ định trang trọng của danh từ / tính từ đuôi -na",
};

export function describeGrammarMarker(marker: string): string {
  const clean = marker.trim();
  if (GRAMMAR_MARKER_GLOSS[clean]) return GRAMMAR_MARKER_GLOSS[clean];
  const noComma = clean.replace(/[、。]$/g, "");
  if (GRAMMAR_MARKER_GLOSS[noComma]) return GRAMMAR_MARKER_GLOSS[noComma];
  return "mẫu ngữ pháp / dạng chia khác không khớp ngữ cảnh hoặc cấu trúc câu này";
}
