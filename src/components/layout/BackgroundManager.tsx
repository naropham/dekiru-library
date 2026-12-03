"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { GlobalGhibliBackground } from "@/components/three/GlobalGhibliBackground";
import { LivingFloral3DBackground } from "@/components/three/LivingFloral3DBackground";
import { StudyPaperBackground } from "@/components/layout/StudyPaperBackground";
import { LiquidGlassFilter } from "@/components/ui/LiquidGlassFilter";

export function BackgroundManager() {
  const pathname = usePathname();
  const { bgMode, resolvedTimeOfDay } = useApp();

  const isSubpage = pathname !== "/";

  useEffect(() => {
    document.documentElement.dataset.liquidGlass = isSubpage ? "true" : "false";
    document.documentElement.dataset.timeOfDay = resolvedTimeOfDay;
    return () => {
      document.documentElement.dataset.liquidGlass = "false";
    };
  }, [isSubpage, resolvedTimeOfDay]);

  return (
    <>
      <LiquidGlassFilter />

      {isSubpage ? (
        <StudyPaperBackground />
      ) : bgMode === "3d" ? (
        <GlobalGhibliBackground />
      ) : (
        <LivingFloral3DBackground
          timeOfDay={resolvedTimeOfDay}
          isSubpage={false}
        />
      )}
    </>
  );
}
