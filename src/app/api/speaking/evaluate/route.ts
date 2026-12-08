import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/lib/authRateLimit";
import {
  getClientIp,
  jsonError,
  readJsonBodyWithLimit,
  verifySameOrigin,
} from "@/lib/apiSecurity";
import {
  evaluateSpeakingLocal,
  type SpeakingEvaluationInput,
  type SpeakingEvaluationResult,
} from "@/lib/speakingEvaluator";
import type { SpeakingItemKind } from "@/lib/lessonSpeakingBank20";

const MAX_BODY_BYTES = 8 * 1024;
const ALLOWED_KINDS = new Set<SpeakingItemKind>([
  "read_sentence",
  "read_passage",
  "vi_to_jp",
]);

interface GeminiEvalPayload {
  score: number;
  pronunciationScore: number;
  grammarScore: number;
  naturalnessScore: number;
  verdict: SpeakingEvaluationResult["verdict"];
  aiReplyJp: string;
  aiReplyVi: string;
  feedbackVi: string;
  matchedKeywords?: string[];
  missingKeywords?: string[];
}

function clampScore(v: unknown, fallback: number): number {
  if (typeof v !== "number" && (typeof v !== "string" || v.trim() === "")) {
    return fallback;
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function normalizeVerdict(
  raw: unknown,
  score: number
): SpeakingEvaluationResult["verdict"] {
  if (
    raw === "Xuất sắc" ||
    raw === "Khá tốt" ||
    raw === "Cần luyện thêm" ||
    raw === "Chưa khớp"
  ) {
    return raw;
  }
  if (score >= 85) return "Xuất sắc";
  if (score >= 65) return "Khá tốt";
  if (score >= 40) return "Cần luyện thêm";
  return "Chưa khớp";
}

async function evaluateWithGemini(
  input: SpeakingEvaluationInput,
  baseline: SpeakingEvaluationResult
): Promise<SpeakingEvaluationResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_SPEAKING_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const taskDesc =
    input.kind === "vi_to_jp"
      ? "Người học nhìn câu TIẾNG VIỆT và tự dịch nói sang TIẾNG NHẬT. Nếu câu tiếng Nhật người học nói đúng nghĩa, tự nhiên và đúng ngữ pháp (dù khác từ đồng nghĩa hoặc lược chủ ngữ 私は), hãy chấm điểm cao công bằng (85-100)."
      : "Người học ĐỌC TO câu/đoạn văn TIẾNG NHẬT mẫu. Lưu ý: Web Speech API có thể ghi chữ Hiragana thay cho Kanji (VD: たべました thay cho 食べました) — đó là ĐÚNG phát âm, KHÔNG trừ điểm Kanji vs Hiragana!";

  const prompt = [
    "Bạn là AI Sensei tiếng Nhật (giáo viên bản xứ thân thiện, chấm điểm chuẩn sư phạm JLPT).",
    taskDesc,
    "",
    `Chủ đề bài học: ${input.lessonTitle || "Dekiru Nihongo"}`,
    `Ngữ pháp mục tiêu: ${input.targetGrammar || "N/A"}`,
    `Từ khóa trọng tâm: ${(input.focusKeywords ?? []).join("、") || "N/A"}`,
    `Đề tiếng Việt: ${input.vietnamese}`,
    `Câu tiếng Nhật mẫu: ${input.expectedJp}`,
    input.expectedKana ? `Cách đọc mẫu: ${input.expectedKana}` : "",
    `Câu người học đã nói (Speech-to-Text): ${input.spokenText}`,
    "",
    "Hãy trả về DUY NHẤT một JSON object hợp lệ với đúng các trường sau:",
    `{
  "score": number (0-100),
  "pronunciationScore": number (0-100),
  "grammarScore": number (0-100),
  "naturalnessScore": number (0-100),
  "verdict": "Xuất sắc" | "Khá tốt" | "Cần luyện thêm" | "Chưa khớp",
  "aiReplyJp": "1 câu phản hồi hội thoại tiếng Nhật tự nhiên của Sensei (ngắn gọn 15-35 chữ)",
  "aiReplyVi": "Dịch tiếng Việt của aiReplyJp",
  "feedbackVi": "Nhận xét chi tiết, thân thiện bằng tiếng Việt (2-3 câu ngắn: khen điểm tốt + chỉ rõ chỗ sai trợ từ/chia thể/phát âm nếu có)",
  "matchedKeywords": string[],
  "missingKeywords": string[]
}`,
  ]
    .filter(Boolean)
    .join("\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsedRaw: unknown = JSON.parse(rawText);
    if (!parsedRaw || typeof parsedRaw !== "object" || Array.isArray(parsedRaw)) {
      return null;
    }
    const parsed = parsedRaw as Partial<GeminiEvalPayload>;
    const score = clampScore(parsed.score, baseline.score);

    const dedupeList = (arr: unknown, fallback: string[]): string[] =>
      Array.isArray(arr)
        ? Array.from(
            new Set(arr.filter((x): x is string => typeof x === "string" && x.trim().length > 0))
          ).slice(0, 6)
        : fallback;

    return {
      score,
      pronunciationScore: clampScore(parsed.pronunciationScore, baseline.pronunciationScore),
      grammarScore: clampScore(parsed.grammarScore, baseline.grammarScore),
      naturalnessScore: clampScore(parsed.naturalnessScore, baseline.naturalnessScore),
      verdict: normalizeVerdict(parsed.verdict, score),
      aiReplyJp:
        typeof parsed.aiReplyJp === "string" && parsed.aiReplyJp.trim()
          ? parsed.aiReplyJp.trim()
          : baseline.aiReplyJp,
      aiReplyVi:
        typeof parsed.aiReplyVi === "string" && parsed.aiReplyVi.trim()
          ? parsed.aiReplyVi.trim()
          : baseline.aiReplyVi,
      feedbackVi:
        typeof parsed.feedbackVi === "string" && parsed.feedbackVi.trim()
          ? parsed.feedbackVi.trim()
          : baseline.feedbackVi,
      correctedJp: input.expectedJp,
      correctedKana: input.expectedKana,
      matchedKeywords: dedupeList(parsed.matchedKeywords, baseline.matchedKeywords),
      missingKeywords: dedupeList(parsed.missingKeywords, baseline.missingKeywords),
      diffTokens: baseline.diffTokens,
      engine: "gemini",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return jsonError("Yêu cầu không hợp lệ.", 403);
  }

  const ip = getClientIp(req);
  const limit = consumeRateLimit(`speaking-eval:${ip}`, 35, 60_000);
  if (!limit.allowed) {
    return jsonError("Bạn thao tác quá nhanh, vui lòng thử lại sau vài giây.", 429);
  }

  const bodyResult = await readJsonBodyWithLimit<Record<string, unknown>>(req, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonError(bodyResult.error, bodyResult.status);
  }

  const b = bodyResult.data;
  const kind = b.kind as SpeakingItemKind;
  if (!ALLOWED_KINDS.has(kind)) {
    return jsonError("Loại bài luyện nói không hợp lệ.", 400);
  }

  const spokenText = typeof b.spokenText === "string" ? b.spokenText.slice(0, 500) : "";
  const expectedJp = typeof b.expectedJp === "string" ? b.expectedJp.slice(0, 500) : "";
  const vietnamese = typeof b.vietnamese === "string" ? b.vietnamese.slice(0, 500) : "";

  if (!expectedJp || !vietnamese) {
    return jsonError("Thiếu nội dung câu hỏi mẫu.", 400);
  }

  const input: SpeakingEvaluationInput = {
    kind,
    spokenText,
    expectedJp,
    expectedKana: typeof b.expectedKana === "string" ? b.expectedKana.slice(0, 500) : undefined,
    vietnamese,
    targetGrammar:
      typeof b.targetGrammar === "string" ? b.targetGrammar.slice(0, 200) : undefined,
    focusKeywords: Array.isArray(b.focusKeywords)
      ? b.focusKeywords.filter((x): x is string => typeof x === "string").slice(0, 8)
      : [],
    acceptedVariants: Array.isArray(b.acceptedVariants)
      ? b.acceptedVariants.filter((x): x is string => typeof x === "string").slice(0, 8)
      : [],
    aiReplyJp: typeof b.aiReplyJp === "string" ? b.aiReplyJp.slice(0, 300) : undefined,
    aiReplyVi: typeof b.aiReplyVi === "string" ? b.aiReplyVi.slice(0, 300) : undefined,
    lessonTitle: typeof b.lessonTitle === "string" ? b.lessonTitle.slice(0, 200) : undefined,
  };

  const localBaseline = evaluateSpeakingLocal(input);
  const geminiResult = input.spokenText.trim()
    ? await evaluateWithGemini(input, localBaseline)
    : null;

  return NextResponse.json(geminiResult ?? localBaseline, {
    headers: { "Cache-Control": "no-store" },
  });
}
