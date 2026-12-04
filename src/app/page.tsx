"use client";

import React from "react";
import { DEKIRU_BOOKS_META } from "@/data/booksMeta";
import { useApp } from "@/context/AppContext";
import { DekiruOrbitCarousel } from "@/components/study/DekiruOrbitCarousel";

export default function HomePage() {
  const { progress } = useApp();

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-4xl flex-col items-center justify-center py-2">
      {/* Sera UI Orbit Carousel for 3 Dekiru Books */}
      <DekiruOrbitCarousel books={DEKIRU_BOOKS_META} progress={progress} />
    </div>
  );
}
