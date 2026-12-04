import { NextResponse } from "next/server";
import fs from "node:fs";
import { Readable } from "node:stream";
import { auth } from "@/lib/auth";
import { jsonError } from "@/lib/apiSecurity";
import { discoverSoTrungCapAudio, extractZipEntryBuffer } from "@/lib/slideAudio";

const TRACK_ID_REGEX = /^trk_[0-9a-f]{16}$/;

export async function GET(
  req: Request,
  context: { params: Promise<{ lessonNumber: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Bạn cần đăng nhập để nghe hội thoại bài học.", 401);
  }

  const { lessonNumber: rawLesson } = await context.params;
  const lessonNumber = Number(rawLesson);
  if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > 15) {
    return jsonError("Số bài học không hợp lệ (1–15).", 400);
  }

  const { searchParams } = new URL(req.url);
  const trackId = searchParams.get("track");
  const { folder, slidesFound, tracks } = discoverSoTrungCapAudio(lessonNumber);

  // Stream audio bytes when ?track=<opaque-id> is requested
  if (trackId) {
    if (!TRACK_ID_REGEX.test(trackId)) {
      return jsonError("Mã bản ghi âm thanh không hợp lệ.", 400);
    }

    const track = tracks.find((t) => t.id === trackId);
    if (!track) {
      return jsonError("Không tìm thấy bản ghi âm thanh.", 404);
    }

    if (track.kind === "file") {
      try {
        const { size } = fs.statSync(track.filePath);
        const webStream = Readable.toWeb(
          fs.createReadStream(track.filePath)
        ) as unknown as ReadableStream<Uint8Array>;
        return new NextResponse(webStream, {
          status: 200,
          headers: {
            "Content-Type": track.mimeType,
            "Content-Length": String(size),
            "Accept-Ranges": "bytes",
            "Cache-Control": "private, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return jsonError("Không thể đọc tệp âm thanh.", 500);
      }
    }

    const audioBuffer = track.zipEntry
      ? extractZipEntryBuffer(track.filePath, track.zipEntry)
      : null;

    if (!audioBuffer) {
      return jsonError("Không thể giải mã tệp âm thanh.", 500);
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        "Content-Type": track.mimeType,
        "Content-Length": String(audioBuffer.length),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json(
    {
      lessonNumber,
      folder,
      slidesFound,
      tracks: tracks.map((t, idx) => ({
        id: t.id,
        title: `Hội thoại ${idx + 1}`,
        mimeType: t.mimeType,
        streamUrl: `/api/dialogues/so-trung-cap/${lessonNumber}?track=${encodeURIComponent(t.id)}`,
      })),
    },
    { headers: { "Cache-Control": "private, max-age=600" } }
  );
}
