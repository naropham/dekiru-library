"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useAppSettings } from "@/context/AppContext";
import { StudyPaperBackground } from "@/components/layout/StudyPaperBackground";

// Lazy-load heavy 3D / full-screen animated Canvas backgrounds ONLY when needed on "/"
const GlobalGhibliBackground = dynamic(
  () =>
    import("@/components/three/GlobalGhibliBackground").then(
      (mod) => mod.GlobalGhibliBackground
    ),
  { ssr: false }
);

const LivingFloral3DBackground = dynamic(
  () =>
    import("@/components/three/LivingFloral3DBackground").then(
      (mod) => mod.LivingFloral3DBackground
    ),
  { ssr: false }
);

export function BackgroundManager() {
  const pathname = usePathname();
  const { bgMode, resolvedTimeOfDay } = useAppSettings();

  const isSubpage = pathname !== "/";

  useEffect(() => {
    document.documentElement.dataset.liquidGlass = isSubpage ? "true" : "false";
    document.documentElement.dataset.timeOfDay = resolvedTimeOfDay;
    return () => {
      document.documentElement.dataset.liquidGlass = "false";
    };
  }, [isSubpage, resolvedTimeOfDay]);

  if (isSubpage) {
    return <StudyPaperBackground />;
  }

  return bgMode === "3d" ? (
    <GlobalGhibliBackground />
  ) : (
    <LivingFloral3DBackground timeOfDay={resolvedTimeOfDay} isSubpage={false} />
  );
}
