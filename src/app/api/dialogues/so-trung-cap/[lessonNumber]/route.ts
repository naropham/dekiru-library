import { NextResponse } from "next/server";
import fs from "node:fs";
import { discoverSoTrungCapAudio, extractZipEntryBuffer } from "@/lib/slideAudio";

export async function GET(
  req: Request,
  context: { params: Promise<{ lessonNumber: string }> }
) {
  const { lessonNumber: rawLesson } = await context.params;
  const lessonNumber = Number(rawLesson);
  if (!Number.isFinite(lessonNumber) || lessonNumber < 1 || lessonNumber > 15) {
    return NextResponse.json({ error: "Invalid lesson number" }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const trackId = searchParams.get("track");
  const { folder, slidesFound, tracks, availableFilesSample } =
    discoverSoTrungCapAudio(lessonNumber);

  // Stream audio bytes when ?track=<id> is requested
  if (trackId) {
    const track = tracks.find((t) => t.id === trackId);
    if (!track) {
      return NextResponse.json({ error: "Track not found" }, { status: 404 });
    }

    const audioBuffer =
      track.kind === "file"
        ? fs.readFileSync(track.filePath)
        : track.zipEntry
        ? extractZipEntryBuffer(track.filePath, track.zipEntry)
        : null;

    if (!audioBuffer) {
      return NextResponse.json({ error: "Unable to read audio stream" }, { status: 500 });
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": track.mimeType,
        "Content-Length": String(audioBuffer.length),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  // Otherwise return discovered track metadata & slide filenames
  return NextResponse.json({
    lessonNumber,
    folder,
    slidesFound,
    availableFilesSample,
    tracks: tracks.map((t) => ({
      id: t.id,
      title: t.title,
      slideNum: t.slideNum,
      slideHint: t.slideHint,
      sourceFile: t.sourceFile,
      mimeType: t.mimeType,
      scriptSections: t.scriptSections,
      streamUrl: `/api/dialogues/so-trung-cap/${lessonNumber}?track=${encodeURIComponent(t.id)}`,
    })),
  });
}
