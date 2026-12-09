import type { Metadata } from "next";
import {
  Be_Vietnam_Pro,
  Dancing_Script,
  Klee_One,
  Noto_Sans_JP,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { BackgroundManager } from "@/components/layout/BackgroundManager";
import { NavigationProgress } from "@/components/layout/NavigationProgress";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bevietnam",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-notojp",
  display: "swap",
});

const kleeOne = Klee_One({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-klee",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dekiru 3D — Nền Tảng Luyện Tập Tiếng Nhật",
  description:
    "Học tiếng Nhật theo bộ giáo trình Dekiru Nihongo (Sơ cấp, Sơ trung cấp, Trung cấp): Từ vựng, Kanji, Ngữ pháp, Nghe hội thoại, Đọc hiểu JLPT, Luyện nói AI & Đề PDF tự luận.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontVars = `${beVietnamPro.variable} ${notoSansJp.variable} ${kleeOne.variable} ${dancingScript.variable}`;
  return (
    <html lang="vi" className={fontVars}>
      <body>
        <AuthSessionProvider>
          <AppProvider>
            <NavigationProgress />
            <BackgroundManager />
            <Navbar />
            <main className="relative z-10 mx-auto w-full max-w-[1440px] px-3 pb-12 pt-3 sm:px-6 lg:px-14 xl:px-16">
              {children}
            </main>
          </AppProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
