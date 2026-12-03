import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export async function GET() {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ synced: false, reason: "local-only" });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ synced: false, reason: "unauthenticated" });
  }

  const [user, progress, mistakes] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { xp: true, streak: true, name: true, email: true },
    }),
    prisma.userProgress.findMany({ where: { userId: session.user.id } }),
    prisma.mistakeItem.findMany({
      where: { userId: session.user.id, resolved: false },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return NextResponse.json({ synced: true, user, progress, mistakes });
}

export async function POST(req: Request) {
  if (!isDatabaseConfigured) {
    return NextResponse.json({ synced: false });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ synced: false }, { status: 401 });
  }

  const body = await req.json();
  const { bookSlug, lessonNumber, xpDelta = 0, section, testScore } = body;

  if (xpDelta > 0) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        xp: { increment: Number(xpDelta) },
        lastStudyDate: new Date(),
      },
    });
  }

  if (bookSlug && lessonNumber) {
    const updateData: Record<string, unknown> = {};
    if (section === "vocab") updateData.vocabDone = true;
    if (section === "kanji") updateData.kanjiDone = true;
    if (section === "grammar") updateData.grammarDone = true;
    if (section === "practice") updateData.practiceDone = true;
    if (typeof testScore === "number") {
      updateData.testScore = testScore;
      updateData.stars = testScore >= 90 ? 3 : testScore >= 70 ? 2 : 1;
    }

    await prisma.userProgress.upsert({
      where: {
        userId_bookSlug_lessonNumber: {
          userId: session.user.id,
          bookSlug: String(bookSlug),
          lessonNumber: Number(lessonNumber),
        },
      },
      create: {
        userId: session.user.id,
        bookSlug: String(bookSlug),
        lessonNumber: Number(lessonNumber),
        ...updateData,
      },
      update: updateData,
    });
  }

  return NextResponse.json({ synced: true });
}
