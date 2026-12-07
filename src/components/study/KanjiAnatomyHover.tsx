"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { KanjiItem } from "@/types/dekiru";
import { getBookWordKanjiAnatomy, hasKanji } from "@/data/kanjiAnatomy";

interface KanjiAnatomyHoverProps {
  /** Từ vựng tiếng Nhật cần hiển thị (có thể chứa Kanji lẫn Kana) */
  word: string;
  /** Cách đọc Hiragana đi kèm (nếu có) */
  reading?: string;
  /** Nghĩa tiếng Việt của từ (nếu có) */
  meaning?: string;
  /** Danh sách Kanji của bài học hiện tại để bổ sung thêm âm On/Kun/số nét nếu khớp */
  lessonKanji?: KanjiItem[];
  /** Class tùy chỉnh cho thẻ hiển thị chữ */
  className?: string;
  /** Cho phép bấm/chạm để bật tắt popover (đặt false trên Flashcard để bấm vẫn lật thẻ) */
  toggleOnClick?: boolean;
  /** Hiển thị gạch chân chấm mờ khi di chuột để báo hiệu có thể tra cứu */
  subtleUnderline?: boolean;
}

interface PopoverPos {
  x: number;
  y: number;
  placeAbove: boolean;
}

/**
 * Component tái sử dụng hiển thị cấu tạo từng chữ Hán (Hán Việt • Bộ thủ • Cách nhớ)
 * dưới dạng popover nổi đồng bộ với Phòng luyện đề JLPT N3.
 * Dùng React Portal gắn trực tiếp vào document.body để không bao giờ bị cắt bởi
 * overflow-hidden hay 3D transform (như Flashcard3D).
 */
export function KanjiAnatomyHover({
  word,
  reading,
  meaning,
  lessonKanji,
  className = "",
  toggleOnClick = true,
  subtleUnderline = true,
}: KanjiAnatomyHoverProps) {
  const containsKanji = useMemo(() => hasKanji(word), [word]);
  const [pos, setPos] = useState<PopoverPos | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setPos(null);
  }, [word]);

  const breakdown = useMemo(() => {
    if (!containsKanji || !pos) return [];
    return getBookWordKanjiAnatomy(word, meaning, lessonKanji);
  }, [containsKanji, pos, word, meaning, lessonKanji]);

  const combinedHanViet = useMemo(() => {
    if (breakdown.length === 0) return "";
    const parts = breakdown.map((b) => b.hanViet).filter((hv) => hv && hv !== "KANJI");
    return parts.join(" ");
  }, [breakdown]);

  useEffect(() => {
    if (!pos) return;
    const dismiss = () => setPos(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPos(null);
    };
    window.addEventListener("scroll", dismiss, { passive: true });
    window.addEventListener("resize", dismiss, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pos]);

  if (!containsKanji) {
    return <span className={className}>{word}</span>;
  }

  const openFromEl = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceBelow < 270 && rect.top > 270;
    const clampedX = Math.min(Math.max(rect.left, 16), Math.max(16, window.innerWidth - 376));
    setPos({
      x: clampedX,
      y: placeAbove ? rect.top - 10 : rect.bottom + 10,
      placeAbove,
    });
  };

  return (
    <>
      <span
        tabIndex={0}
        onMouseEnter={(e) => openFromEl(e.currentTarget)}
        onMouseLeave={() => setPos(null)}
        onFocus={(e) => openFromEl(e.currentTarget)}
        onBlur={() => setPos(null)}
        onClick={(e) => {
          if (!toggleOnClick) {
            setPos(null);
            return;
          }
          e.stopPropagation();
          if (pos) {
            setPos(null);
          } else {
            openFromEl(e.currentTarget);
          }
        }}
        className={`cursor-help outline-none transition-colors ${
          subtleUnderline
            ? "decoration-sky-400/70 decoration-dotted underline-offset-4 hover:text-sky-700 hover:underline focus-visible:text-sky-700 focus-visible:underline"
            : ""
        } ${className}`}
      >
        {word}
      </span>

      {mounted &&
        pos &&
        breakdown.length > 0 &&
        createPortal(
          <div
            style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              transform: pos.placeAbove ? "translateY(-100%)" : "none",
            }}
            className="pointer-events-none fixed z-[70] w-[356px] max-w-[calc(100vw-32px)] rounded-2xl border-2 border-zinc-900 bg-white/95 p-3.5 text-left shadow-2xl backdrop-blur-md"
          >
            {/* Header */}
            <div className="mb-2 border-b border-zinc-100 pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-jp text-lg font-black text-zinc-950">{word}</span>
                    {reading && reading !== word && (
                      <span className="font-jp text-xs font-bold text-sky-700">({reading})</span>
                    )}
                  </div>
                  {meaning && (
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">{meaning}</p>
                  )}
                </div>
                {combinedHanViet && (
                  <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black uppercase text-amber-900">
                    {combinedHanViet}
                  </span>
                )}
              </div>
            </div>

            {/* Per-Kanji Anatomy List */}
            <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-0.5">
              {breakdown.map((part) => (
                <div key={part.char} className="flex items-start gap-2 text-xs">
                  <span className="font-jp flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-base font-black text-white">
                    {part.char}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-zinc-900">
                      {part.hanViet}{" "}
                      <span className="font-jp font-semibold text-sky-800">
                        • {part.components}
                      </span>
                    </p>
                    {(part.onyomi?.length || part.kunyomi?.length) ? (
                      <p className="font-jp mt-0.5 text-[10px] font-semibold text-zinc-400">
                        {part.onyomi?.length ? `On: ${part.onyomi.join("・")}` : ""}
                        {part.onyomi?.length && part.kunyomi?.length ? "  |  " : ""}
                        {part.kunyomi?.length ? `Kun: ${part.kunyomi.join("・")}` : ""}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-600">
                      {part.mnemonic}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

const KANJI_CHUNK_SPLIT_REGEX = /([\u4e00-\u9faf]+)/g;

interface KanjiTextWithHoverProps {
  text: string;
  lessonKanji?: KanjiItem[];
  className?: string;
  toggleOnClick?: boolean;
}

/**
 * Tự động tách mọi cụm chữ Kanji bên trong một câu văn (ví dụ câu ví dụ, phần giải thích)
 * để người học di chuột vào bất kỳ cụm Kanji nào cũng xem được cấu tạo & cách nhớ.
 */
export function KanjiTextWithHover({
  text,
  lessonKanji,
  className = "",
  toggleOnClick = true,
}: KanjiTextWithHoverProps) {
  if (!hasKanji(text)) {
    return <span className={className}>{text}</span>;
  }

  const segments = text.split(KANJI_CHUNK_SPLIT_REGEX);

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg && hasKanji(seg) ? (
          <KanjiAnatomyHover
            key={`${idx}-${seg}`}
            word={seg}
            lessonKanji={lessonKanji}
            toggleOnClick={toggleOnClick}
          />
        ) : (
          <React.Fragment key={idx}>{seg}</React.Fragment>
        )
      )}
    </span>
  );
}

