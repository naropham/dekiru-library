"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  BookOpen,
  Compass,
  Flame,
  GraduationCap,
  Zap,
  Languages,
  FileDown,
  Dumbbell,
  LayoutDashboard,
  User,
  SlidersHorizontal,
  Lock,
  LogOut,
  ShieldCheck,
  ChevronDown,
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
  { href: "/alphabet", label: "Bảng chữ cái", icon: Languages, requiresAuth: false },
  { href: "/books", label: "3 Quyển Dekiru", icon: BookOpen, requiresAuth: true },
  { href: "/conjugation", label: "Chia thể", icon: Dumbbell, requiresAuth: true },
  { href: "/topics", label: "Chuyên đề", icon: Compass, requiresAuth: true },
  { href: "/jlpt", label: "Thi JLPT", icon: GraduationCap, requiresAuth: true },
  { href: "/pdf-exam", label: "Đề PDF", icon: FileDown, requiresAuth: true },
  { href: "/dashboard", label: "Tiến độ", icon: LayoutDashboard, requiresAuth: true },
];

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated" && Boolean(session?.user);
  const isAdmin = session?.user?.role === "admin";
  const displayName =
    session?.user?.name || session?.user?.username || session?.user?.email || null;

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
  } = useApp();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const currentTimeMeta = TIME_LABELS[resolvedTimeOfDay];

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [accountMenuOpen]);

  return (
    <>
      <header className="sticky top-2 z-40 px-3 print:hidden sm:px-6 lg:px-14 xl:px-16">
        <div className="sera-navbar relative mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]/95 px-3 py-1.5 backdrop-blur-sm">
          {/* Brand — traditional Japanese vermilion Hanko seal */}
          <Link href="/" className="group relative z-10 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#9E2E31] bg-[#B83B3E] font-jp text-sm font-bold text-white transition-colors group-hover:bg-[#A13033]">
              鳥
            </div>
            <div className="leading-none">
              <span className="text-sm font-bold tracking-tight text-stone-900">
                Dekiru<span className="ml-0.5 text-[#B83B3E]">3D</span>
              </span>
              <span className="font-jp hidden text-[10px] font-medium text-stone-400 sm:block">
                できる日本語
              </span>
            </div>
          </Link>

          {/* Center Nav — calm Sumi ink typography, zero rainbow gradients */}
          <nav className="relative z-10 hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const locked = item.requiresAuth && !isAuthenticated;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  title={locked ? "Đăng nhập để mở khóa tính năng này" : item.label}
                  className={`group relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] transition-colors duration-150 ${
                    active
                      ? "bg-[#1C1917] font-semibold text-white"
                      : "font-medium text-stone-600 hover:bg-[#F3EEE4] hover:text-stone-950"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 transition-colors ${
                      active ? "text-stone-200" : "text-stone-400 group-hover:text-stone-700"
                    }`}
                  />
                  <span>{item.label}</span>
                  {locked && <Lock className="h-3 w-3 text-stone-400" />}
                </Link>
              );
            })}
          </nav>

          {/* Compact Right HUD */}
          <div className="relative z-10 flex items-center gap-1.5">
            <div
              title="Chuỗi ngày học"
              className="flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-1 text-xs font-semibold text-stone-700"
            >
              <Flame className="h-3.5 w-3.5 text-[#C53D43]" />
              <span>{streak}</span>
            </div>

            <div
              title="Điểm kinh nghiệm XP"
              className="flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-1 text-xs font-semibold text-stone-700"
            >
              <Zap className="h-3.5 w-3.5 text-[#B07A28]" />
              <span>{xp}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Đổi khung thời gian trời & cài đặt nền 3D"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              <span>{currentTimeMeta.icon}</span>
              <span>{currentTimeMeta.label}</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Cài đặt hiển thị & 3D"
              className="rounded-lg border border-[#E5DFD3] bg-white p-1.5 text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-950"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E2925]"
              >
                {isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <User className="h-3.5 w-3.5 text-stone-300" />
                )}
                <span className="hidden max-w-[115px] truncate sm:inline">
                  {displayName || "Tài khoản"}
                </span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </button>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E2925]"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>

        {/* Account Popover Menu */}
        {isAuthenticated && accountMenuOpen && (
          <div className="relative mx-auto w-full max-w-[1440px]">
            <div
              ref={accountMenuRef}
              className="absolute right-0 top-2 z-50 w-64 rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-3 shadow-lg"
            >
              <div className="flex items-start gap-2.5 border-b border-[#EFEAE0] pb-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${
                    isAdmin ? "bg-[#B83B3E]" : "bg-[#1C1917]"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-zinc-900">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] font-medium text-zinc-500">
                    {session?.user?.username
                      ? `@${session.user.username}`
                      : session?.user?.email}
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      isAdmin
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {isAdmin ? "Quản trị viên • Toàn quyền" : "Thành viên • Đã mở khóa"}
                  </span>
                </div>
              </div>

              <div className="mt-2 space-y-1">
                <Link
                  href="/dashboard"
                  onClick={() => setAccountMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-indigo-500" />
                  Tiến độ & Sổ tay lỗi sai
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setAccountMenuOpen(false);
                    await signOut({ callbackUrl: "/alphabet" });
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất an toàn
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Nav */}
        <div className="mx-auto mt-2 flex max-w-[1440px] items-center gap-1 overflow-x-auto rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]/95 p-1 lg:hidden">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const locked = item.requiresAuth && !isAuthenticated;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "bg-[#1C1917] font-semibold text-white"
                    : "font-medium text-stone-600 hover:bg-[#F3EEE4] hover:text-stone-950"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-stone-200" : "text-stone-400"}`} />
                <span>{item.label}</span>
                {locked && <Lock className="h-3 w-3 text-stone-400" />}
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
            <p className="text-xs text-stone-500">
              Trang chủ hiển thị cảnh quan 3D; các trang học dùng nền giấy Washi dịu mắt.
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
