"use client";

import React from "react";
import Link from "next/link";
import { FileDown, Languages, Dumbbell, Star, Sparkles } from "lucide-react";
import { DEKIRU_BOOKS_META } from "@/data/booksMeta";
import { useApp } from "@/context/AppContext";
import { DekiruOrbitCarousel } from "@/components/study/DekiruOrbitCarousel";

export default function HomePage() {
  const { progress } = useApp();

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-4xl flex-col items-center justify-center gap-4 py-2">
      {/* Compact Cute Frosted Title Pill */}
      <div className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 py-1.5 text-xs font-semibold text-zinc-800 shadow-sm backdrop-blur-md">
        <Sparkles className="h-3.5 w-3.5 text-rose-500" />
        <span>Dekiru Nihongo • Chọn quyển sách để bắt đầu</span>
      </div>

      {/* Sera UI Orbit Carousel for 3 Dekiru Books */}
      <DekiruOrbitCarousel books={DEKIRU_BOOKS_META} progress={progress} />

      {/* Cute Translucent Glass Pills Row */}
      <section className="flex flex-wrap items-center justify-center gap-2.5">
        {[
          {
            href: "/alphabet",
            label: "Bảng chữ cái",
            icon: Languages,
            accent: "text-rose-500",
          },
          {
            href: "/conjugation",
            label: "Chia thể động từ",
            icon: Dumbbell,
            accent: "text-violet-500",
          },
          {
            href: "/pdf-exam",
            label: "Xuất đề PDF tự luận",
            icon: FileDown,
            accent: "text-sky-600",
          },
          {
            href: "/dashboard",
            label: "Tiến độ & Lỗi sai",
            icon: Star,
            accent: "text-amber-500",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 py-2 text-xs font-semibold text-zinc-800 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_16px_rgba(56,189,248,0.3)]"
            >
              <Icon className={`h-3.5 w-3.5 ${item.accent}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
