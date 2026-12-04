import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans_JP, Klee_One, Dancing_Script } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/layout/Navbar";
import { BackgroundManager } from "@/components/layout/BackgroundManager";
import { NavigationProgress } from "@/components/layout/NavigationProgress";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-bevietnam",
});

const notoJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-notojp",
});

const kleeOne = Klee_One({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-klee",
});

const dancingScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-script",
});

export const metadata: Metadata = {
  title: "Dekiru 3D — Nền Tảng Luyện Tập Tiếng Nhật N5 → N2",
  description:
    "Học tiếng Nhật hiện đại theo bộ sách Dekiru Nihongo (Sơ cấp, Sơ trung cấp, Trung cấp) trên không gian 3D toàn màn hình: Bảng chữ cái, Từ vựng phát âm, Kanji, Ngữ pháp, Luyện tập & Đề PDF tự luận.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnam.variable} ${notoJp.variable} ${kleeOne.variable} ${dancingScript.variable}`}
    >
      <body>
        <AppProvider>
          <NavigationProgress />
          <BackgroundManager />
          <Navbar />
          <main className="relative z-10 mx-auto w-full max-w-[1600px] px-3 pb-10 pt-2.5 sm:px-5 lg:px-14 xl:px-16">
            {children}
          </main>
        </AppProvider>
      </body>
    </html>
  );
}
