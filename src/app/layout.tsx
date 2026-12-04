import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { BackgroundManager } from "@/components/layout/BackgroundManager";
import { NavigationProgress } from "@/components/layout/NavigationProgress";

export const metadata: Metadata = {
  title: "Dekiru 3D — Nền Tảng Luyện Tập Tiếng Nhật",
  description:
    "Học tiếng Nhật hiện đại theo bộ sách Dekiru Nihongo (Sơ cấp, Sơ trung cấp, Trung cấp) trên không gian 3D toàn màn hình: Bảng chữ cái, Từ vựng phát âm, Kanji, Ngữ pháp, Luyện tập & Đề PDF tự luận.",
};

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Dancing+Script:wght@500;600;700&family=Klee+One:wght@400;600&family=Noto+Sans+JP:wght@400;500;700&display=swap";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
      </head>
      <body>
        <AuthSessionProvider>
          <AppProvider>
            <NavigationProgress />
            <BackgroundManager />
            <Navbar />
            <main className="relative z-10 mx-auto w-full max-w-[1600px] px-3 pb-10 pt-2.5 sm:px-5 lg:px-14 xl:px-16">
              {children}
            </main>
          </AppProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
