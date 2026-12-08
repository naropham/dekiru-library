import type { SpeakingItemKind } from "@/lib/lessonSpeakingBank20";

export interface SpeakingEvaluationInput {
  kind: SpeakingItemKind;
  spokenText: string;
  expectedJp: string;
  expectedKana?: string;
  vietnamese: string;
  targetGrammar?: string;
  focusKeywords?: string[];
  acceptedVariants?: string[];
  aiReplyJp?: string;
  aiReplyVi?: string;
  lessonTitle?: string;
}

export interface SpeakingDiffToken {
  text: string;
  matched: boolean;
}

export interface SpeakingEvaluationResult {
  score: number;
  pronunciationScore: number;
  grammarScore: number;
  naturalnessScore: number;
  verdict: "Xuất sắc" | "Khá tốt" | "Cần luyện thêm" | "Chưa khớp";
  /** Phản hồi hội thoại tiếng Nhật từ AI Sensei */
  aiReplyJp: string;
  aiReplyVi: string;
  /** Nhận xét chi tiết bằng tiếng Việt */
  feedbackVi: string;
  /** Câu tiếng Nhật chuẩn mẫu & cách đọc */
  correctedJp: string;
  correctedKana?: string;
  /** Các từ khóa/ngữ pháp đã nói trúng vs bị thiếu */
  matchedKeywords: string[];
  missingKeywords: string[];
  /** So khớp trực quan từng đoạn câu mẫu (cho Đọc to) */
  diffTokens: SpeakingDiffToken[];
  /** Nguồn chấm điểm: Gemini AI thật hay Bộ chấm thông minh nội bộ */
  engine: "gemini" | "local-nlp";
}

/** Chuyển Katakana → Hiragana, chuẩn hóa số & bỏ dấu câu để so khớp tiếng Nhật chính xác */
export function normalizeJapaneseForMatch(raw: string): string {
  const half = raw
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/　/g, " ");

  // Chuyển Katakana (U+30A1..U+30F6) sang Hiragana (U+3041..U+3096)
  const hira = Array.from(half)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 0x30a1 && code <= 0x30f6) {
        return String.fromCharCode(code - 0x60);
      }
      return ch;
    })
    .join("");

  return hira
    .toLowerCase()
    .replace(/[\s。、.,!！?？「」『』（）()・〜～\-…ー—―:：;；'"`]/g, "")
    .trim();
}

/** Chuyển số đơn giản sang Hiragana để khớp Web Speech API khi đọc giờ/số */
function normalizeDigitsToKana(str: string): string {
  return str
    .replace(/10/g, "じゅう")
    .replace(/0/g, "ぜろ")
    .replace(/1/g, "いち")
    .replace(/2/g, "に")
    .replace(/3/g, "さん")
    .replace(/4/g, "よん")
    .replace(/5/g, "ご")
    .replace(/6/g, "ろく")
    .replace(/7/g, "なな")
    .replace(/8/g, "はち")
    .replace(/9/g, "きゅう");
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function similarityRatio(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const dist = levenshteinDistance(a, b);
  const maxLen = Math.max(a.length, b.length);
  return Math.max(0, 1 - dist / maxLen);
}

/** Xây dựng danh sách token tô xanh/đỏ trực quan dựa trên so khớp LCS trên từng ký tự */
function buildDiffTokens(expectedJp: string, spokenRaw: string): SpeakingDiffToken[] {
  const spokenNorm = normalizeJapaneseForMatch(spokenRaw);
  const spokenChars = Array.from(spokenNorm);
  const expectedChars = Array.from(expectedJp);

  // So khớp greedy theo thứ tự (cho phép bỏ qua dấu câu)
  let sPtr = 0;
  const rawMatches: Array<{ ch: string; ok: boolean }> = [];

  for (const ch of expectedChars) {
    const normCh = normalizeJapaneseForMatch(ch);
    if (!normCh) {
      // Dấu câu luôn giữ trung tính/đúng
      rawMatches.push({ ch, ok: true });
      continue;
    }
    const foundAt = spokenChars.indexOf(normCh, sPtr);
    if (foundAt !== -1 && foundAt - sPtr <= 6) {
      rawMatches.push({ ch, ok: true });
      sPtr = foundAt + 1;
    } else if (spokenNorm.includes(normCh)) {
      rawMatches.push({ ch, ok: true });
    } else {
      rawMatches.push({ ch, ok: false });
    }
  }

  // Gộp các ký tự liên tiếp có cùng trạng thái matched để render gọn
  const merged: SpeakingDiffToken[] = [];
  for (const item of rawMatches) {
    const prev = merged[merged.length - 1];
    if (prev && prev.matched === item.ok) {
      prev.text += item.ch;
    } else {
      merged.push({ text: item.ch, matched: item.ok });
    }
  }
  return merged;
}

export function evaluateSpeakingLocal(input: SpeakingEvaluationInput): SpeakingEvaluationResult {
  const spokenRaw = input.spokenText.trim();
  const normSpoken = normalizeJapaneseForMatch(spokenRaw);
  const normSpokenDigits = normalizeDigitsToKana(normSpoken);

  if (!normSpoken) {
    return {
      score: 0,
      pronunciationScore: 0,
      grammarScore: 0,
      naturalnessScore: 0,
      verdict: "Chưa khớp",
      aiReplyJp: "すみません、よく聞き取れませんでした。もう一度はっきり言ってみてくださいね。",
      aiReplyVi: "Xin lỗi, Sensei chưa nghe rõ. Bạn hãy nói lại to và rõ hơn một chút nhé.",
      feedbackVi: "Hệ thống chưa thu được tiếng Nhật. Hãy kiểm tra micro và nói to, rõ từng âm tiết.",
      correctedJp: input.expectedJp,
      correctedKana: input.expectedKana,
      matchedKeywords: [],
      missingKeywords: input.focusKeywords ?? [],
      diffTokens: [{ text: input.expectedJp, matched: false }],
      engine: "local-nlp",
    };
  }

  const candidateTargets = Array.from(
    new Set([
      input.expectedJp,
      ...(input.expectedKana ? [input.expectedKana] : []),
      ...(input.acceptedVariants ?? []),
    ])
  );

  let bestSim = 0;
  for (const target of candidateTargets) {
    const normTarget = normalizeJapaneseForMatch(target);
    const normTargetDigits = normalizeDigitsToKana(normTarget);
    const sim1 = similarityRatio(normSpoken, normTarget);
    const sim2 = similarityRatio(normSpokenDigits, normTargetDigits);
    bestSim = Math.max(bestSim, sim1, sim2);
  }

  // Kiểm tra các từ khóa trọng tâm của bài học
  const keywords = input.focusKeywords ?? [];
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const kw of keywords) {
    const normKw = normalizeJapaneseForMatch(kw);
    if (!normKw) continue;
    if (normSpoken.includes(normKw) || normSpokenDigits.includes(normalizeDigitsToKana(normKw))) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const keywordRatio =
    keywords.length > 0 ? matchedKeywords.length / keywords.length : bestSim;

  // Công thức điểm hợp lý theo dạng bài:
  // - Đọc to: ưu tiên độ khớp phát âm + độ đầy đủ cả câu/đoạn
  // - Dịch nói Việt→Nhật: kết hợp độ khớp nghĩa + đúng từ khóa/ngữ pháp mục tiêu
  const pronunciationScore = Math.min(100, Math.round(bestSim * 100));
  const grammarScore = Math.min(
    100,
    Math.round((bestSim * 0.55 + keywordRatio * 0.45) * 100)
  );
  const lengthRatio = Math.min(
    1,
    normSpoken.length / Math.max(1, normalizeJapaneseForMatch(input.expectedJp).length)
  );
  const naturalnessScore = Math.min(
    100,
    Math.round((bestSim * 0.7 + lengthRatio * 0.3) * 100)
  );

  let totalScore =
    input.kind === "vi_to_jp"
      ? Math.round(pronunciationScore * 0.45 + grammarScore * 0.4 + naturalnessScore * 0.15)
      : Math.round(pronunciationScore * 0.6 + grammarScore * 0.25 + naturalnessScore * 0.15);

  // Thưởng nhẹ nếu khớp gần như hoàn hảo (>= 92%) để khuyến khích người học
  if (bestSim >= 0.92) totalScore = Math.max(totalScore, 95);
  if (bestSim >= 0.97) totalScore = 100;
  totalScore = Math.max(0, Math.min(100, totalScore));

  let verdict: SpeakingEvaluationResult["verdict"];
  let aiReplyJp: string;
  let aiReplyVi: string;
  let feedbackVi: string;

  if (totalScore >= 85) {
    verdict = "Xuất sắc";
    aiReplyJp =
      input.aiReplyJp ||
      "とても上手ですね！自然な日本語でしっかり伝わりましたよ。";
    aiReplyVi =
      input.aiReplyVi ||
      "Rất xuất sắc! Bạn nói tiếng Nhật tự nhiên và truyền đạt rõ ràng lắm.";
    feedbackVi =
      input.kind === "vi_to_jp"
        ? `Tuyệt vời! Bạn đã phản xạ dịch sang tiếng Nhật rất chuẩn xác${
            matchedKeywords.length > 0 ? ` và dùng trúng các từ trọng tâm (${matchedKeywords.join("・")})` : ""
          }.`
        : `Phát âm và nhịp đọc rất chuẩn! Hệ thống nhận diện khớp ${pronunciationScore}% so với câu mẫu của bài.`;
  } else if (totalScore >= 65) {
    verdict = "Khá tốt";
    aiReplyJp =
      "だいたい伝わりましたよ！もう少しはっきり発音するともっと自然になりますよ。";
    aiReplyVi =
      "Sensei đã hiểu ý bạn rồi! Chỉ cần phát âm rõ thêm vài chỗ nữa là cực kỳ tự nhiên.";
    feedbackVi =
      missingKeywords.length > 0
        ? `Ý chính đã tốt, nhưng bạn còn thiếu hoặc phát âm chưa rõ phần: 「${missingKeywords.join("・")}」. Hãy nghe câu mẫu rồi đọc lại 1 lần nữa nhé.`
        : `Bạn đã nói đúng phần lớn nội dung (${totalScore} điểm). Chú ý các cụm tô đỏ/cam ở phần đối chiếu và ngắt nhịp rõ trợ từ nhé.`;
  } else if (totalScore >= 40) {
    verdict = "Cần luyện thêm";
    aiReplyJp = "惜しいですね！お手本を聞いてから、もう一度一緒に練習しましょう。";
    aiReplyVi = "Hơi tiếc một chút! Hãy nghe câu mẫu rồi tập nói lại cùng Sensei nhé.";
    feedbackVi =
      input.kind === "vi_to_jp"
        ? `Câu dịch mới khớp khoảng ${totalScore}%. Hãy đối chiếu mẫu câu chuẩn 「${input.expectedJp}」${
            input.targetGrammar ? ` (mẫu ngữ pháp: ${input.targetGrammar})` : ""
          } rồi thử nói lại.`
        : `Còn khá nhiều chỗ bị nhận diện lệch hoặc thiếu chữ (${totalScore}%). Hãy bấm "Nghe câu mẫu" tốc độ 0.85x và đọc chậm rõ từng chữ nhé.`;
  } else {
    verdict = "Chưa khớp";
    aiReplyJp = "うーん、少し違っていたようです。お手本を確認して、もう一度言ってみましょう！";
    aiReplyVi = "Ừm, có vẻ hơi khác mất rồi. Hãy xem câu mẫu và thử nói lại nhé!";
    feedbackVi =
      input.kind === "vi_to_jp"
        ? `Câu nói chưa khớp với nghĩa tiếng Việt yêu cầu. Câu mẫu chuẩn là 「${input.expectedJp}」${
            input.expectedKana ? ` (${input.expectedKana})` : ""
          }.`
        : `Hệ thống nghe thấy 「${spokenRaw}」, khá khác với câu mẫu. Hãy bấm nghe mẫu và nói sát micro hơn nhé.`;
  }

  return {
    score: totalScore,
    pronunciationScore,
    grammarScore,
    naturalnessScore,
    verdict,
    aiReplyJp,
    aiReplyVi,
    feedbackVi,
    correctedJp: input.expectedJp,
    correctedKana: input.expectedKana,
    matchedKeywords,
    missingKeywords,
    diffTokens: buildDiffTokens(input.expectedJp, spokenRaw),
    engine: "local-nlp",
  };
}
