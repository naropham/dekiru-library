#!/usr/bin/env python3
"""
Dekiru 3D — Studio-Quality Multi-Voice Japanese Audio Generator
===============================================================
Tạo trọn bộ 150 file âm thanh hội thoại & luyện nghe JLPT cho 30 bài học
(60 bài Kaiwa + 90 bài nghe chuẩn JLPT) vào `public/audio/listening/{bookSlug}/l{lessonNumber}/`.

Hỗ trợ 2 engine:
  1) --engine voicevox (KHUYÊN DÙNG — Mượt chuẩn CD Minna no Nihongo, 5 diễn viên lồng tiếng Nhật thật!)
     - Miễn phí 100%, không cần pip install, không cần ffmpeg (nếu có ffmpeg tự nén MP3; không có sẽ xuất WAV chuẩn phòng thu).
     - Chỉ cần cài & mở ứng dụng VOICEVOX (https://voicevox.hiroshiba.jp/) chạy nền ở cổng 50021.
     - 5 diễn viên lồng tiếng Nhật tách bạch hoàn toàn (pitch = 0.0, không bóp méo giọng):
         * narrator : もち子(cv 明日葉よもぎ) (Phát thanh viên dẫn đề JLPT điềm tĩnh)
         * F1       : 春日部つむぎ (Nữ trẻ trung, tự nhiên)
         * F2       : 四国めたん (Nữ lịch sự — cô giáo / nhân viên / chị gái)
         * M1       : 玄野武宏 (Nam thanh niên chuẩn CD Minna!)
         * M2       : 剣崎雌雄 / 青山龍星 (Nam trầm ấm — bác sĩ / giáo sư / trưởng phòng)

  2) --engine edge (Dự phòng trực tuyến bằng Microsoft Edge Neural TTS, cần `pip install edge-tts`)

Cách chạy nhanh với VOICEVOX trên Windows (cmd.exe):
    python scripts/generate-listening-mp3.py --engine voicevox --book so-cap --lesson 1 --overwrite
    python scripts/generate-listening-mp3.py --engine voicevox --overwrite
"""

import argparse
import asyncio
import io
import json
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path


# =============================================================================
# SHARED MANIFEST LOADER
# =============================================================================

def load_manifest(root_dir: Path) -> list[dict]:
    exporter = root_dir / "scripts" / "export-listening-manifest.mjs"
    proc = subprocess.run(
        ["node", str(exporter)],
        cwd=str(root_dir),
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    data = json.loads(proc.stdout)
    return data["tracks"]


def remove_sibling_audio(mp3_path: Path, keep_ext: str) -> None:
    """Xóa file đuôi cũ (.mp3 hoặc .wav) khi ghi đè bằng định dạng mới để tránh phát nhầm bản cũ."""
    for ext in (".mp3", ".wav"):
        if ext == keep_ext:
            continue
        sibling = mp3_path.with_suffix(ext)
        if sibling.exists():
            sibling.unlink()


# =============================================================================
# ENGINE 1: VOICEVOX (5 DIỄN VIÊN LỒNG TIẾNG NHẬT CHUẨN CD)
# =============================================================================

VOICEVOX_ROLE_PREFERENCES: dict[str, list[tuple[str, str]]] = {
    "narrator": [
        ("もち子", "ノーマル"),
        ("冥鳴ひまり", "ノーマル"),
        ("四国めたん", "ノーマル"),
        ("波音リツ", "ノーマル"),
    ],
    "F1": [
        ("春日部つむぎ", "ノーマル"),
        ("雨晴はう", "ノーマル"),
        ("小夜/SAYO", "ノーマル"),
        ("四国めたん", "ノーマル"),
    ],
    "F2": [
        ("四国めたん", "ノーマル"),
        ("冥鳴ひまり", "ノーマル"),
        ("もち子", "ノーマル"),
        ("九州そら", "ノーマル"),
    ],
    "M1": [
        ("玄野武宏", "ノーマル"),
        ("白上虎太郎", "ふつう"),
        ("雀松朱司", "ノーマル"),
        ("青山龍星", "ノーマル"),
    ],
    "M2": [
        ("剣崎雌雄", "ノーマル"),
        ("青山龍星", "ノーマル"),
        ("麒ヶ島宗麟", "ノーマル"),
        ("玄野武宏", "ノーマル"),
    ],
}

VOICEVOX_ROLE_SPEED: dict[str, float] = {
    "narrator": 0.92,
    "F1": 0.96,
    "F2": 0.94,
    "M1": 0.96,
    "M2": 0.93,
}


def http_json(url: str, method: str = "GET", payload: bytes | None = None, timeout: int = 30) -> object:
    headers = {"Content-Type": "application/json"} if payload is not None else {}
    req = urllib.request.Request(url, data=payload, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def http_bytes(url: str, method: str = "POST", payload: bytes | None = None, timeout: int = 60) -> bytes:
    headers = {"Content-Type": "application/json"} if payload is not None else {}
    req = urllib.request.Request(url, data=payload, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def resolve_voicevox_speakers(base_url: str) -> dict[str, dict]:
    try:
        speakers = http_json(f"{base_url}/speakers")
    except Exception as err:
        print(f"\n[!] Không kết nối được tới VOICEVOX tại {base_url} ({err}).")
        print("    Hãy kiểm tra:")
        print("    1. Đã tải & cài VOICEVOX tại https://voicevox.hiroshiba.jp/")
        print("    2. Đã MỞ ứng dụng VOICEVOX (để nó chạy nền, sau đó giữ nguyên cửa sổ đó).")
        print("    3. Chạy lại lệnh này.")
        sys.exit(1)

    assert isinstance(speakers, list)
    # Index tất cả (speaker_name, style_name) -> style_id
    flat_styles: list[tuple[str, str, int]] = []
    for sp in speakers:
        sp_name = sp.get("name", "")
        for st in sp.get("styles", []):
            flat_styles.append((sp_name, st.get("name", ""), int(st["id"])))

    if not flat_styles:
        print("[!] VOICEVOX không trả về danh sách diễn viên lồng tiếng nào.")
        sys.exit(1)

    used_ids: set[int] = set()
    resolved: dict[str, dict] = {}

    for role, prefs in VOICEVOX_ROLE_PREFERENCES.items():
        chosen = None
        # Pass 1: chọn ưu tiên nhân vật chưa dùng cho vai khác
        for name_sub, style_sub in prefs:
            for sp_name, st_name, st_id in flat_styles:
                if name_sub in sp_name and style_sub in st_name and st_id not in used_ids:
                    chosen = (sp_name, st_name, st_id)
                    break
            if chosen:
                break
        # Pass 2: nếu ít voice quá thì chấp nhận khớp tên không cần style
        if not chosen:
            for name_sub, _ in prefs:
                for sp_name, st_name, st_id in flat_styles:
                    if name_sub in sp_name and st_id not in used_ids:
                        chosen = (sp_name, st_name, st_id)
                        break
                if chosen:
                    break
        # Pass 3: fallback an toàn lấy diễn viên bất kỳ chưa dùng
        if not chosen:
            for item in flat_styles:
                if item[2] not in used_ids:
                    chosen = item
                    break
        if not chosen:
            chosen = flat_styles[0]

        used_ids.add(chosen[2])
        resolved[role] = {
            "id": chosen[2],
            "name": f"{chosen[0]} ({chosen[1]})",
            "speedScale": VOICEVOX_ROLE_SPEED[role],
        }

    print(f"[Dekiru 3D • VOICEVOX] Đã kết nối {base_url} — 5 diễn viên lồng tiếng Nhật:", flush=True)
    for role, info in resolved.items():
        print(f"  - {role:<8}: ID={info['id']:<3} | {info['name']} (speed={info['speedScale']})", flush=True)
    return resolved


def voicevox_synthesize_wav_frames(
    base_url: str,
    text: str,
    speaker_id: int,
    speed_scale: float,
) -> tuple[tuple[int, int, int], bytes]:
    q_text = urllib.parse.quote(text, safe="")
    query = http_json(
        f"{base_url}/audio_query?text={q_text}&speaker={speaker_id}",
        method="POST",
    )
    assert isinstance(query, dict)
    # Giữ nguyên pitchScale = 0.0 để giọng 100% mượt tự nhiên như diễn viên phòng thu!
    query["speedScale"] = speed_scale
    query["pitchScale"] = 0.0
    query["intonationScale"] = 1.05
    query["volumeScale"] = 1.05
    query["prePhonemeLength"] = 0.08
    query["postPhonemeLength"] = 0.12

    wav_bytes = http_bytes(
        f"{base_url}/synthesis?speaker={speaker_id}",
        method="POST",
        payload=json.dumps(query, ensure_ascii=False).encode("utf-8"),
    )

    with wave.open(io.BytesIO(wav_bytes), "rb") as wf:
        params = (wf.getnchannels(), wf.getsampwidth(), wf.getframerate())
        frames = wf.readframes(wf.getnframes())
    return params, frames


def build_voicevox_track(
    base_url: str,
    track: dict,
    mp3_target: Path,
    speaker_map: dict[str, dict],
    speed_multiplier: float,
    ffmpeg_bin: str | None,
) -> Path:
    pcm_chunks: list[bytes] = []
    audio_params: tuple[int, int, int] | None = None
    total_segs = len(track["segments"])

    for seg_i, seg in enumerate(track["segments"], start=1):
        role_slot = seg.get("roleSlot") or (
            "narrator"
            if seg.get("speaker") == "narrator"
            else ("M1" if seg.get("speaker") == "M" else "F1")
        )
        sp = speaker_map.get(role_slot, speaker_map["F1"])
        eff_speed = round(sp["speedScale"] * speed_multiplier, 3)

        print(f"    -> {track['id']}: câu {seg_i}/{total_segs} ({role_slot})...", end="\r", flush=True)
        params, frames = voicevox_synthesize_wav_frames(
            base_url, seg["text"], sp["id"], eff_speed
        )
        if audio_params is None:
            audio_params = params
        pcm_chunks.append(frames)

        pause_ms = int(seg.get("pauseMs", 420))
        if pause_ms > 0:
            nchannels, sampwidth, framerate = audio_params
            silence_frames = int(framerate * (pause_ms / 1000.0))
            pcm_chunks.append(b"\x00" * (silence_frames * nchannels * sampwidth))

    assert audio_params is not None
    nchannels, sampwidth, framerate = audio_params
    mp3_target.parent.mkdir(parents=True, exist_ok=True)

    # Nếu máy có ffmpeg -> nén thành MP3 gọn nhẹ 128kbps; nếu không -> xuất WAV chuẩn phòng thu
    if ffmpeg_bin:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav = Path(tmp.name)
        try:
            with wave.open(str(tmp_wav), "wb") as out_w:
                out_w.setnchannels(nchannels)
                out_w.setsampwidth(sampwidth)
                out_w.setframerate(framerate)
                out_w.writeframes(b"".join(pcm_chunks))

            subprocess.run(
                [
                    ffmpeg_bin,
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    str(tmp_wav),
                    "-codec:a",
                    "libmp3lame",
                    "-b:a",
                    "128k",
                    str(mp3_target),
                ],
                check=True,
            )
            remove_sibling_audio(mp3_target, ".mp3")
            return mp3_target
        finally:
            if tmp_wav.exists():
                tmp_wav.unlink()
    else:
        wav_target = mp3_target.with_suffix(".wav")
        with wave.open(str(wav_target), "wb") as out_w:
            out_w.setnchannels(nchannels)
            out_w.setsampwidth(sampwidth)
            out_w.setframerate(framerate)
            out_w.writeframes(b"".join(pcm_chunks))
        remove_sibling_audio(mp3_target, ".wav")
        return wav_target


def run_voicevox(
    tracks: list[dict],
    root_dir: Path,
    base_url: str,
    speed_multiplier: float,
    overwrite: bool,
) -> None:
    speaker_map = resolve_voicevox_speakers(base_url)
    ffmpeg_bin = shutil.which("ffmpeg")
    if ffmpeg_bin:
        print(f"[Dekiru 3D] Phát hiện ffmpeg → sẽ nén MP3 128kbps gọn nhẹ.")
    else:
        print(
            "[Dekiru 3D] Không cần ffmpeg → sẽ xuất WAV 24kHz chuẩn phòng thu (web tự động nhận và phát!)."
        )

    print(f"[Dekiru 3D] Tổng số track cần tạo bằng VOICEVOX: {len(tracks)}")
    done = 0
    skipped = 0
    failed = 0

    for idx, track in enumerate(tracks, start=1):
        rel_path = track["audioPath"].lstrip("/")
        mp3_target = root_dir / "public" / rel_path
        wav_target = mp3_target.with_suffix(".wav")

        if not overwrite and (mp3_target.exists() or wav_target.exists()):
            skipped += 1
            continue

        try:
            saved_path = build_voicevox_track(
                base_url, track, mp3_target, speaker_map, speed_multiplier, ffmpeg_bin
            )
            done += 1
            rel_saved = saved_path.relative_to(root_dir / "public").as_posix()
            print(f"  [OK {idx}/{len(tracks)}] {rel_saved}                         ", flush=True)
        except Exception as err:
            failed += 1
            print(f"  [LỖI {idx}/{len(tracks)}] {rel_path}: {err}             ", flush=True)

    print(f"\n[Hoàn tất VOICEVOX] Tạo mới: {done} | Bỏ qua: {skipped} | Lỗi: {failed}")
    if failed == 0:
        print("Hãy F5 lại trình duyệt — web sẽ tự động phát giọng diễn viên VOICEVOX chuẩn CD!")


# =============================================================================
# ENGINE 2: EDGE TTS (DỰ PHÒNG TRỰC TUYẾN)
# =============================================================================

SILENT_FRAME_24KHZ_48KBPS = bytes([0xFF, 0xF3, 0x64, 0xC4]) + bytes(140)


def build_silence_mp3(duration_ms: int) -> bytes:
    return SILENT_FRAME_24KHZ_48KBPS * max(1, round(duration_ms / 24))


def strip_id3v2(mp3_bytes: bytes) -> bytes:
    if len(mp3_bytes) >= 10 and mp3_bytes[:3] == b"ID3":
        size = (
            ((mp3_bytes[6] & 0x7F) << 21)
            | ((mp3_bytes[7] & 0x7F) << 14)
            | ((mp3_bytes[8] & 0x7F) << 7)
            | (mp3_bytes[9] & 0x7F)
        )
        return mp3_bytes[10 + size :]
    return mp3_bytes


async def run_edge_tts(
    tracks: list[dict],
    root_dir: Path,
    rate_offset: int,
    overwrite: bool,
    concurrency: int,
) -> None:
    try:
        import edge_tts
    except ImportError:
        print("[!] Chưa cài đặt `edge-tts`. Chạy: pip install edge-tts")
        sys.exit(1)

    all_voices = await edge_tts.list_voices()
    ja_voices = [v for v in all_voices if v.get("Locale", "").lower() == "ja-jp"]
    female_names = [v["ShortName"] for v in ja_voices if v.get("Gender") == "Female"]
    male_names = [v["ShortName"] for v in ja_voices if v.get("Gender") == "Male"]

    f1 = female_names[0] if len(female_names) >= 1 else "ja-JP-NanamiNeural"
    f2 = female_names[1] if len(female_names) >= 2 else f1
    narr = female_names[2] if len(female_names) >= 3 else f1
    m1 = male_names[0] if len(male_names) >= 1 else "ja-JP-KeitaNeural"
    m2 = male_names[1] if len(male_names) >= 2 else m1

    def fmt_rate(delta: int) -> str:
        return f"{rate_offset + delta:+d}%"

    profiles = {
        "narrator": {"voice": narr, "pitch": "-6Hz" if narr == f1 else "+0Hz", "rate": fmt_rate(-4)},
        "F1": {"voice": f1, "pitch": "+4Hz", "rate": fmt_rate(0)},
        "F2": {"voice": f2, "pitch": "-12Hz" if f2 == f1 else "+0Hz", "rate": fmt_rate(-4)},
        "M1": {"voice": m1, "pitch": "+3Hz", "rate": fmt_rate(0)},
        "M2": {"voice": m2, "pitch": "-12Hz" if m2 == m1 else "+0Hz", "rate": fmt_rate(-5)},
    }

    sem = asyncio.Semaphore(max(1, concurrency))
    done = 0
    skipped = 0
    failed = 0

    async def synth_seg(text: str, role_slot: str) -> bytes:
        cfg = profiles.get(role_slot, profiles["F1"])
        last_err: Exception | None = None
        for attempt in range(1, 4):
            try:
                comm = edge_tts.Communicate(
                    text=text, voice=cfg["voice"], rate=cfg["rate"], pitch=cfg["pitch"]
                )
                chunks = [c["data"] async for c in comm.stream() if c["type"] == "audio"]
                data = strip_id3v2(b"".join(chunks))
                if data:
                    return data
                raise RuntimeError("Empty audio received")
            except Exception as err:
                last_err = err
                await asyncio.sleep(0.8 * attempt)
        raise RuntimeError(str(last_err))

    async def worker(track: dict) -> None:
        nonlocal done, skipped, failed
        rel_path = track["audioPath"].lstrip("/")
        mp3_target = root_dir / "public" / rel_path
        if not overwrite and mp3_target.exists():
            skipped += 1
            return
        async with sem:
            try:
                parts = []
                for seg in track["segments"]:
                    role = seg.get("roleSlot") or (
                        "narrator"
                        if seg.get("speaker") == "narrator"
                        else ("M1" if seg.get("speaker") == "M" else "F1")
                    )
                    parts.append(await synth_seg(seg["text"], role))
                    pause_ms = int(seg.get("pauseMs", 420))
                    if pause_ms > 0:
                        parts.append(build_silence_mp3(pause_ms))
                mp3_target.parent.mkdir(parents=True, exist_ok=True)
                mp3_target.write_bytes(b"".join(parts))
                remove_sibling_audio(mp3_target, ".mp3")
                done += 1
                print(f"  [OK {done + skipped + failed}/{len(tracks)}] {rel_path}")
            except Exception as err:
                failed += 1
                print(f"  [LỖI] {rel_path}: {err}")

    await asyncio.gather(*(worker(t) for t in tracks))
    print(f"\n[Hoàn tất Edge TTS] Tạo mới: {done} | Bỏ qua: {skipped} | Lỗi: {failed}")


# =============================================================================
# CLI ENTRYPOINT
# =============================================================================

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate 150 Multi-Voice Japanese Listening Tracks (VOICEVOX or Edge TTS)."
    )
    parser.add_argument(
        "--engine",
        choices=["voicevox", "edge"],
        default="voicevox",
        help="Chọn bộ đọc: `voicevox` (khuyên dùng, mượt như CD Minna) hoặc `edge`",
    )
    parser.add_argument(
        "--voicevox-url",
        default="http://127.0.0.1:50021",
        help="Địa chỉ VOICEVOX Engine cục bộ (mặc định http://127.0.0.1:50021)",
    )
    parser.add_argument("--book", choices=["so-cap", "so-trung-cap"], help="Chỉ tạo cho 1 quyển sách")
    parser.add_argument("--lesson", type=int, help="Chỉ tạo cho 1 bài học cụ thể (1–15)")
    parser.add_argument(
        "--speed",
        type=float,
        default=1.0,
        help="Hệ số tốc độ cho VOICEVOX (mặc định 1.0 — giảm xuống 0.9 nếu muốn chậm hơn)",
    )
    parser.add_argument("--rate-offset", type=int, default=-4, help="Độ lệch tốc độ (%%) cho Edge TTS")
    parser.add_argument("--overwrite", action="store_true", help="Ghi đè file âm thanh đã có")
    parser.add_argument("--concurrency", type=int, default=3, help="Số track chạy song song (Edge TTS)")
    args = parser.parse_args()

    root_dir = Path(__file__).resolve().parent.parent
    tracks = load_manifest(root_dir)

    if args.book:
        tracks = [t for t in tracks if t["bookSlug"] == args.book]
    if args.lesson:
        tracks = [t for t in tracks if t["lessonNumber"] == args.lesson]

    if args.engine == "voicevox":
        run_voicevox(tracks, root_dir, args.voicevox_url.rstrip("/"), args.speed, args.overwrite)
    else:
        asyncio.run(run_edge_tts(tracks, root_dir, args.rate_offset, args.overwrite, args.concurrency))


if __name__ == "__main__":
    main()
