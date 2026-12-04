"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Flame,
  Zap,
  Languages,
  FileDown,
  Dumbbell,
  LayoutDashboard,
  User,
  SlidersHorizontal,
} from "lucide-react";
import { useApp, TimeMode, TimeOfDay } from "@/context/AppContext";
import { SeraModal } from "@/components/ui/SeraModal";
import { SeraButton } from "@/components/ui/SeraButton";

const TIME_LABELS: Record<TimeOfDay, { icon: string; label: string }> = {
  morning: { icon: "🌅", label: "Sáng" },
  noon: { icon: "☀️", label: "Trưa" },
  sunset: { icon: "🌇", label: "Chiều" },
  night: { icon: "🌙", label: "Tối" },
};

const NAV_LINKS = [
  { href: "/alphabet", label: "Bảng chữ cái", icon: Languages, iconColor: "text-rose-500" },
  { href: "/books", label: "3 Quyển Dekiru", icon: BookOpen, iconColor: "text-violet-600" },
  { href: "/conjugation", label: "Chia thể", icon: Dumbbell, iconColor: "text-sky-600" },
  { href: "/pdf-exam", label: "Đề PDF", icon: FileDown, iconColor: "text-pink-600" },
  { href: "/dashboard", label: "Tiến độ", icon: LayoutDashboard, iconColor: "text-indigo-600" },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    xp,
    streak,
    showFurigana,
    toggleFurigana,
    bgMode,
    setBgMode,
    timeMode,
    setTimeMode,
    resolvedTimeOfDay,
    speechRate,
    setSpeechRate,
    userName,
  } = useApp();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currentTimeMeta = TIME_LABELS[resolvedTimeOfDay];

  return (
    <>
      <header className="sticky top-2 z-40 px-3 print:hidden sm:px-5 lg:px-14 xl:px-16">
        <div className="sera-navbar relative mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/80 bg-white/75 px-3 py-1.5 shadow-sm backdrop-blur-md">
          {/* Sera UI Aurora Flowing Backdrop Layer */}
          <div
            aria-hidden="true"
            className="sera-aurora-layer pointer-events-none absolute -inset-3 z-0 opacity-40"
          />

          {/* Brand */}
          <Link href="/" className="group relative z-10 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 font-jp text-sm font-bold text-white shadow-sm transition-transform group-hover:scale-105">
              鳥
            </div>
            <span className="text-sm font-bold leading-none tracking-tight text-zinc-900">
              Dekiru<span className="sera-aurora-text font-extrabold">3D</span>
            </span>
          </Link>

          {/* Center Nav */}
          <nav className="relative z-10 hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition-all duration-200 ${
                    active
                      ? "bg-zinc-900 font-semibold text-white shadow-[0_0_14px_rgba(147,51,234,0.32)]"
                      : "font-bold hover:bg-white/80 hover:shadow-sm"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-white" : item.iconColor}`} />
                  <span className={active ? "text-white" : "sera-aurora-text font-extrabold"}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Compact Right HUD */}
          <div className="relative z-10 flex items-center gap-1.5">
            <div
              title="Chuỗi ngày học"
              className="flex items-center gap-1 rounded-lg border border-zinc-200/70 bg-white/80 px-2 py-1 text-xs font-semibold text-zinc-700"
            >
              <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
              <span>{streak}</span>
            </div>

            <div
              title="Điểm kinh nghiệm XP"
              className="flex items-center gap-1 rounded-lg border border-zinc-200/70 bg-white/80 px-2 py-1 text-xs font-semibold text-zinc-700"
            >
              <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              <span>{xp}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Đổi khung thời gian trời & cài đặt nền 3D"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/85 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-all duration-200 hover:border-sky-300 hover:bg-white"
            >
              <span>{currentTimeMeta.icon}</span>
              <span>{currentTimeMeta.label}</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Cài đặt hiển thị & 3D"
              className="rounded-lg border border-zinc-200/80 bg-white/85 p-1.5 text-zinc-600 transition-all duration-200 hover:border-sky-300 hover:bg-white hover:text-zinc-950 hover:shadow-[0_0_14px_rgba(56,189,248,0.32)]"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-all duration-200 hover:bg-zinc-950 hover:shadow-[0_0_16px_rgba(244,63,94,0.42),0_0_12px_rgba(14,165,233,0.32)]"
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{userName || "Đăng nhập"}</span>
            </Link>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="mx-auto mt-2 flex max-w-6xl items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200/80 bg-white/80 p-1 backdrop-blur-md lg:hidden">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
                  active ? "bg-zinc-900 font-semibold text-white" : "font-bold"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-white" : item.iconColor}`} />
                <span className={active ? "text-white" : "sera-aurora-text font-extrabold"}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </header>

      {/* Sera UI Quick Settings Modal */}
      <SeraModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Cài đặt trải nghiệm học"
        description="Tùy chỉnh hiệu ứng nền 3D, hiển thị Furigana và tốc độ phát âm tiếng Nhật."
        size="sm"
        footer={
          <SeraButton size="sm" onClick={() => setSettingsOpen(false)}>
            Xong
          </SeraButton>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200/80 p-3.5">
            <p className="text-sm font-medium text-zinc-900">Hình nền toàn trang</p>
            <p className="text-xs text-zinc-500">
              Mặc định dùng nền hoa nghệ thuật kết hợp kính lỏng Liquid Glass ở các trang học
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBgMode("floral")}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  bgMode === "floral"
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                🌸 Hoa 3D + Tuyết
              </button>
              <button
                type="button"
                onClick={() => setBgMode("3d")}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  bgMode === "3d"
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                ⛩️ Đảo 3D Nhật Bản
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/80 p-3.5">
            <p className="text-sm font-medium text-zinc-900">Bầu trời theo thời gian thực</p>
            <p className="text-xs text-zinc-500">
              Tự động theo đồng hồ máy tính (Sáng: sương đọng • Trưa: chim đậu cành • Tối: trăng sao)
            </p>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {(
                [
                  { id: "auto", label: "Tự động" },
                  { id: "morning", label: "🌅 Sáng" },
                  { id: "noon", label: "☀️ Trưa" },
                  { id: "sunset", label: "🌇 Chiều" },
                  { id: "night", label: "🌙 Tối" },
                ] as { id: TimeMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeMode(opt.id)}
                  className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                    timeMode === opt.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 p-3.5">
            <div>
              <p className="text-sm font-medium text-zinc-900">Hiển thị Furigana (あ)</p>
              <p className="text-xs text-zinc-500">Hiện cách đọc Hiragana bên dưới chữ Kanji</p>
            </div>
            <button
              type="button"
              onClick={toggleFurigana}
              className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                showFurigana ? "bg-emerald-600" : "bg-zinc-300"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  showFurigana ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="rounded-xl border border-zinc-200/80 p-3.5">
            <p className="text-sm font-medium text-zinc-900">Tốc độ đọc từ vựng</p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { val: 0.75, label: "Chậm 0.75x" },
                { val: 0.95, label: "Chuẩn 1.0x" },
                { val: 1.2, label: "Nhanh 1.2x" },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  onClick={() => setSpeechRate(s.val)}
                  className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                    speechRate === s.val
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </SeraModal>
    </>
  );
}
