import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/authRateLimit";
import {
  jsonError,
  readJsonBodyWithLimit,
  verifySameOrigin,
} from "@/lib/apiSecurity";

const ALLOWED_BOOK_SLUGS = new Set(["so-cap", "so-trung-cap", "trung-cap"]);
const ALLOWED_SECTIONS = new Set(["vocab", "kanji", "grammar", "practice", "dialogue", "dokkai", "speaking"]);
const MAX_BODY_BYTES = 4 * 1024; // 4 KB
const MAX_XP_PER_REQUEST = 100;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Bạn cần đăng nhập để xem tiến độ học tập.", 401);
  }

  if (!isDatabaseConfigured) {
    return NextResponse.json(
      { synced: false, reason: "local-only" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (session.user.id === "admin-root") {
    return NextResponse.json(
      { synced: false, reason: "env-admin" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const [user, progress, mistakes] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { xp: true, streak: true, name: true },
      }),
      prisma.userProgress.findMany({ where: { userId: session.user.id } }),
      prisma.mistakeItem.findMany({
        where: { userId: session.user.id, resolved: false },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json(
      { synced: true, user, progress, mistakes },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Progress GET error:", err);
    return jsonError("Không thể tải dữ liệu tiến độ lúc này.", 500);
  }
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return jsonError("Yêu cầu không hợp lệ (nguồn gốc không được phép).", 403);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Bạn cần đăng nhập để lưu tiến độ học tập.", 401);
  }

  if (!isDatabaseConfigured) {
    return NextResponse.json(
      { synced: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (session.user.id === "admin-root") {
    return NextResponse.json(
      { synced: false, reason: "env-admin" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  // Per-user throttling (max 60 progress updates per minute)
  const rate = consumeRateLimit(`progress:${session.user.id}`, 60, 60_000);
  if (!rate.allowed) {
    return jsonError("Bạn đang đồng bộ quá nhanh. Vui lòng thử lại sau ít phút.", 429);
  }

  const parsed = await readJsonBodyWithLimit<Record<string, unknown>>(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonError(parsed.error, parsed.status);
  }

  const { bookSlug, lessonNumber, xpDelta, section, testScore } = parsed.data;

  // Validate XP delta (strict finite integer in [0, 100])
  let safeXpDelta = 0;
  if (xpDelta !== undefined) {
    const numXp = Number(xpDelta);
    if (!Number.isInteger(numXp) || numXp < 0 || numXp > MAX_XP_PER_REQUEST) {
      return jsonError("Giá trị điểm kinh nghiệm (xpDelta) không hợp lệ.", 400);
    }
    safeXpDelta = numXp;
  }

  // Validate optional bookSlug + lessonNumber pair
  let validBookSlug: string | null = null;
  let validLessonNumber: number | null = null;
  if (bookSlug !== undefined || lessonNumber !== undefined) {
    const slugStr = typeof bookSlug === "string" ? bookSlug.trim() : "";
    const lessonNum = Number(lessonNumber);
    if (
      !ALLOWED_BOOK_SLUGS.has(slugStr) ||
      !Number.isInteger(lessonNum) ||
      lessonNum < 1 ||
      lessonNum > 15
    ) {
      return jsonError("Thông tin sách hoặc số bài học không hợp lệ.", 400);
    }
    validBookSlug = slugStr;
    validLessonNumber = lessonNum;
  }

  // Validate optional section
  let validSection: string | null = null;
  if (section !== undefined) {
    if (typeof section !== "string" || !ALLOWED_SECTIONS.has(section)) {
      return jsonError("Mục học tập không hợp lệ.", 400);
    }
    validSection = section;
  }

  // Validate optional testScore in [0, 100]
  let validTestScore: number | null = null;
  if (testScore !== undefined) {
    const scoreNum = Number(testScore);
    if (!Number.isFinite(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      return jsonError("Điểm kiểm tra không hợp lệ (0–100).", 400);
    }
    validTestScore = Math.round(scoreNum);
  }

  try {
    if (safeXpDelta > 0) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          xp: { increment: safeXpDelta },
          lastStudyDate: new Date(),
        },
      });
    }

    if (validBookSlug && validLessonNumber !== null) {
      const updateData: Record<string, unknown> = {};
      if (validSection === "vocab") updateData.vocabDone = true;
      if (validSection === "kanji") updateData.kanjiDone = true;
      if (validSection === "grammar") updateData.grammarDone = true;
      if (validSection === "practice") updateData.practiceDone = true;
      if (validTestScore !== null) {
        updateData.testScore = validTestScore;
        updateData.stars = validTestScore >= 90 ? 3 : validTestScore >= 70 ? 2 : 1;
      }

      await prisma.userProgress.upsert({
        where: {
          userId_bookSlug_lessonNumber: {
            userId: session.user.id,
            bookSlug: validBookSlug,
            lessonNumber: validLessonNumber,
          },
        },
        create: {
          userId: session.user.id,
          bookSlug: validBookSlug,
          lessonNumber: validLessonNumber,
          ...updateData,
        },
        update: updateData,
      });
    }

    return NextResponse.json(
      { synced: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Progress POST error:", err);
    return jsonError("Không thể lưu tiến độ học tập lúc này.", 500);
  }
}
