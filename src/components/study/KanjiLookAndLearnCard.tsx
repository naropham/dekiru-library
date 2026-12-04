"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Eye, EyeOff, Maximize2, Info } from "lucide-react";
import { lookupKanjiLookAndLearn } from "@/data/kanjiLookAndLearnMap";
import { SeraModal } from "@/components/ui/SeraModal";

interface KanjiLookAndLearnCardProps {
  char: string;
}

export function KanjiLookAndLearnCard({ char }: KanjiLookAndLearnCardProps) {
  const entry = lookupKanjiLookAndLearn(char);
  const [visible, setVisible] = useState(true);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Load strictly from same-origin pre-extracted static assets (/kanji-kll/{num}.jpg)
  // Never execute external CDN scripts via new Function() or dynamic remote imports.
  useEffect(() => {
    if (!entry) return;
    setUnavailable(false);
    setImgSrc(`/kanji-kll/${entry.num}.jpg`);
  }, [entry]);

  const handleStaticImageError = () => {
    setImgSrc(null);
    setUnavailable(true);
  };

  if (!entry) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-zinc-200/70 bg-white/65 px-4 py-3 text-xs font-medium text-zinc-500">
        <Info className="h-4 w-4 shrink-0 text-zinc-400" />
        <span>
          Chữ <strong className="font-jp text-zinc-700">「{char}」</strong> không nằm trong bộ
          512 chữ của sách <em>Kanji Look and Learn</em> nên không có ảnh minh họa từ sách này.
        </span>
      </div>
    );
  }

  return (
    <div className="card-3d space-y-3 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-black text-slate-800">
                Mở rộng từ sách Kanji Look and Learn
              </h3>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                #{entry.num} • Bài {entry.lesson}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Hình ảnh minh họa, câu chuyện nhớ, thứ tự nét và từ ghép mở rộng của chữ 「{entry.char}」.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {visible && imgSrc && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="btn-3d-white px-3 py-1.5 text-xs"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Phóng to
            </button>
          )}
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="btn-3d-white px-3 py-1.5 text-xs"
          >
            {visible ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Ẩn ảnh sách
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Hiện ảnh sách
              </>
            )}
          </button>
        </div>
      </div>

      {visible && (
        <div>
          {unavailable ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs font-semibold text-amber-800">
              Chữ 「{entry.char}」 (#{entry.num}) hiện chưa có ảnh minh họa cố định trong thư viện.
            </div>
          ) : imgSrc ? (
            <div
              onClick={() => setZoomOpen(true)}
              className="group relative cursor-zoom-in overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-white p-2 shadow-sm transition-all hover:border-amber-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgSrc}
                alt={`Kanji Look and Learn #${entry.num} - ${entry.char}`}
                onError={handleStaticImageError}
                className="mx-auto w-full max-w-4xl rounded-xl object-contain"
              />
            </div>
          ) : null}
        </div>
      )}

      <SeraModal
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`Kanji Look and Learn — 「${entry.char}」 (#${entry.num} • Bài ${entry.lesson})`}
        size="xl"
      >
        {imgSrc && (
          <div className="overflow-auto rounded-xl bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt={`Kanji Look and Learn #${entry.num} - ${entry.char}`}
              className="w-full rounded-lg object-contain"
            />
          </div>
        )}
      </SeraModal>
    </div>
  );
}
