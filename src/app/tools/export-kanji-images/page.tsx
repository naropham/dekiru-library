"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, Loader2, Square, Sparkles } from "lucide-react";
import { DEKIRU_BOOKS } from "@/data/books";
import {
  ALL_KLL_ENTRIES,
  KanjiKllEntry,
  lookupKanjiLookAndLearn,
} from "@/data/kanjiLookAndLearnMap";
import { renderCroppedKanjiFromPdf } from "@/components/study/KanjiLookAndLearnCard";

export default function ExportKanjiImagesPage() {
  const [savedNums, setSavedNums] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [totalTarget, setTotalTarget] = useState(0);
  const [skippedBlanks, setSkippedBlanks] = useState<string[]>([]);
  const [currentLabel, setCurrentLabel] = useState("");
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const stopRef = useRef(false);

  // Unique Kanji currently used across all Dekiru books that exist in the 512 KLL book
  const dekiruKllEntries = useMemo(() => {
    const map = new Map<number, KanjiKllEntry>();
    for (const book of DEKIRU_BOOKS) {
      for (const lesson of book.lessons) {
        for (const k of lesson.kanji) {
          const e = lookupKanjiLookAndLearn(k.char);
          if (e) map.set(e.num, e);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.num - b.num);
  }, []);

  const refreshSaved = async () => {
    try {
      const res = await fetch("/api/kanji-look-and-learn/save");
      if (!res.ok) return;
      const data = (await res.json()) as { saved: number[] };
      setSavedNums(data.saved ?? []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshSaved();
  }, []);

  const runBatchExport = async (targets: KanjiKllEntry[]) => {
    stopRef.current = false;
    setRunning(true);
    setSkippedBlanks([]);

    const savedSet = new Set(savedNums);
    const pending = targets.filter((t) => !savedSet.has(t.num));
    setTotalTarget(pending.length);
    setDoneCount(0);

    for (let i = 0; i < pending.length; i++) {
      if (stopRef.current) break;
      const entry = pending[i];
      setCurrentLabel(`#${entry.num} 「${entry.char}」 (Trang PDF ${entry.pdfPage})`);

      try {
        const result = await renderCroppedKanjiFromPdf(entry);
        if (result === "BLANK") {
          setSkippedBlanks((prev) => [...prev, `#${entry.num} ${entry.char}`]);
        } else {
          setPreviewImg(result);
          const res = await fetch("/api/kanji-look-and-learn/save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ num: entry.num, dataUrl: result }),
          });
          if (res.ok) {
            savedSet.add(entry.num);
            setSavedNums(Array.from(savedSet).sort((a, b) => a - b));
          }
        }
      } catch {
        // continue with next character
      }

      setDoneCount(i + 1);
    }

    await fetch("/api/kanji-look-and-learn/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writeManifest: true }),
    }).catch(() => {});

    setRunning(false);
    setCurrentLabel("Hoàn tất!");
  };

  const dekiruSavedCount = dekiruKllEntries.filter((e) => savedNums.includes(e.num)).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="card-3d space-y-4 p-6">
        <Link
          href="/books"
          className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại 3 quyển Dekiru
        </Link>

        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">
              Xuất & Cố định ảnh Kanji Look and Learn vào thư mục web
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600">
              Tự động cắt toàn bộ ảnh từ PDF và lưu vĩnh viễn thành ảnh tĩnh{" "}
              <code>public/kanji-kll/&lt;số&gt;.jpg</code>. Sau khi xuất xong, mỗi chữ Kanji sẽ
              hiển thị ảnh có sẵn tức thì (không cần đọc ngược từ PDF 70MB nữa và đẩy được thẳng lên GitHub/Vercel).
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50/90 p-4">
            <p className="text-xs font-bold text-emerald-700">Kanji trong 30 bài Dekiru hiện có</p>
            <p className="mt-1 text-2xl font-black text-emerald-900">
              {dekiruSavedCount} / {dekiruKllEntries.length} ảnh đã cố định
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/90 p-4">
            <p className="text-xs font-bold text-amber-700">Trọn bộ sách Kanji Look and Learn</p>
            <p className="mt-1 text-2xl font-black text-amber-900">
              {savedNums.length} / {ALL_KLL_ENTRIES.length} ảnh đã cố định
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {!running ? (
            <>
              <button
                type="button"
                onClick={() => runBatchExport(dekiruKllEntries)}
                className="btn-3d-meadow text-sm"
              >
                <Download className="h-4 w-4" />
                Xuất cố định {dekiruKllEntries.length} chữ đang học trong Dekiru
              </button>
              <button
                type="button"
                onClick={() => runBatchExport(ALL_KLL_ENTRIES)}
                className="btn-3d-sky text-sm"
              >
                <Download className="h-4 w-4" />
                Xuất trọn bộ 512 chữ (cả Quyển 3 sau này)
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                stopRef.current = true;
              }}
              className="btn-3d-torii text-sm"
            >
              <Square className="h-4 w-4" /> Dừng lại
            </button>
          )}
        </div>

        {(running || doneCount > 0) && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white/90 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                )}
                {currentLabel}
              </span>
              <span>
                {doneCount} / {totalTarget}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#58CC02] to-[#1CB0F6] transition-all"
                style={{
                  width: `${totalTarget ? (doneCount / totalTarget) * 100 : 100}%`,
                }}
              />
            </div>

            {previewImg && (
              <div className="pt-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImg}
                  alt="Preview"
                  className="mx-auto max-h-48 rounded-xl border border-amber-200 object-contain"
                />
              </div>
            )}

            {skippedBlanks.length > 0 && (
              <p className="text-[11px] font-medium text-amber-800">
                Bỏ qua {skippedBlanks.length} chữ thuộc trang scan trắng trong PDF gốc:{" "}
                {skippedBlanks.join(", ")}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
