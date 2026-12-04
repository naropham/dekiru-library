"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { DEKIRU_BOOKS } from "@/data/books";
import {
  ALL_KLL_ENTRIES,
  KanjiKllEntry,
  lookupKanjiLookAndLearn,
} from "@/data/kanjiLookAndLearnMap";

export default function ExportKanjiImagesPage() {
  const [savedNums, setSavedNums] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    fetch("/api/kanji-look-and-learn/save")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { saved?: number[] } | null) => {
        if (data?.saved) {
          setSavedNums(data.saved);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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
              Trạng thái thư viện ảnh tĩnh Kanji Look and Learn
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600">
              Toàn bộ ảnh đã được cố định thành tệp tĩnh tại{" "}
              <code>public/kanji-kll/&lt;số&gt;.jpg</code> để tải tức thì và không cần nạp mã JavaScript ngoài từ CDN.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50/90 p-4">
            <p className="text-xs font-bold text-emerald-700">Kanji trong các bài Dekiru hiện có</p>
            <p className="mt-1 text-2xl font-black text-emerald-900">
              {loading ? "..." : `${dekiruSavedCount} / ${dekiruKllEntries.length}`} ảnh đã cố định
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/90 p-4">
            <p className="text-xs font-bold text-amber-700">Trọn bộ sách Kanji Look and Learn</p>
            <p className="mt-1 text-2xl font-black text-amber-900">
              {loading ? "..." : `${savedNums.length} / ${ALL_KLL_ENTRIES.length}`} ảnh đã cố định
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs font-semibold text-emerald-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Chế độ bảo mật tĩnh đã kích hoạt
            </p>
            <p className="font-medium text-emerald-700">
              Trình cắt ảnh PDF động từ CDN ngoài đã được gỡ bỏ để đảm bảo chính sách Content-Security-Policy (CSP) an toàn tuyệt đối.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
