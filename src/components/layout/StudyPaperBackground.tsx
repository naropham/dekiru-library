"use client";

import React from "react";

export const StudyPaperBackground = React.memo(function StudyPaperBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none print:hidden"
      style={{
        backgroundColor: "#F6F2EA",
        backgroundImage:
          "radial-gradient(circle at 20% 15%, rgba(255, 254, 250, 0.9) 0%, rgba(246, 242, 234, 0.5) 55%, rgba(235, 227, 213, 0.65) 100%)",
      }}
    >
      {/* Lightweight Tactile Washi Paper Grain (2 octaves for fast compositing) */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.3] mix-blend-multiply">
        <filter id="beige-paper-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.72"
            numOctaves={2}
            stitchTiles="stitch"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.56
                    0 0 0 0 0.48
                    0 0 0 0 0.36
                    0 0 0 0.28 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#beige-paper-grain)" />
      </svg>

      {/* Subtle Warm Notebook Lines */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 31px, rgba(160, 140, 110, 0.14) 32px)",
        }}
      />

      {/* LEFT MARGIN: "Học đi em" — smooth unbroken vertical brush calligraphy */}
      <div className="fixed inset-y-0 left-1.5 hidden items-center lg:flex xl:left-3">
        <div className="flex flex-col items-center gap-4 text-zinc-900/80">
          <span className="h-16 w-[1.2px] rounded-full bg-gradient-to-b from-transparent via-zinc-800/45 to-zinc-800/60" />

          {/* Tiny cute ink sparkle */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-70">
            <path
              d="M12 3C13.3 8 16 10.7 21 12C16 13.3 13.3 16 12 21C10.7 16 8 13.3 3 12C8 10.7 10.7 8 12 3Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <p
            className="font-script whitespace-nowrap text-[28px] font-semibold leading-none tracking-wide text-zinc-900 xl:text-[32px]"
            style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
            }}
          >
            Học đi em
          </p>

          {/* Tiny cute black-ink kitty doodle */}
          <svg width="24" height="24" viewBox="0 0 48 48" fill="none" className="opacity-75">
            <path
              d="M12 20L14 10L21 16C23 15.5 25 15.5 27 16L34 10L36 20C38.5 23 39 27.5 37 32C35 36.5 30 39 24 39C18 39 13 36.5 11 32C9 27.5 9.5 23 12 20Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="19" cy="26" r="1.8" fill="currentColor" />
            <circle cx="29" cy="26" r="1.8" fill="currentColor" />
            <path
              d="M22 30.5C23 31.8 25 31.8 26 30.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          <span className="h-16 w-[1.2px] rounded-full bg-gradient-to-t from-transparent via-zinc-800/45 to-zinc-800/60" />
        </div>
      </div>

      {/* RIGHT MARGIN: "Sau này không ai nuôi em đâu!" — mirrored smooth vertical brush calligraphy */}
      <div className="fixed inset-y-0 right-1.5 hidden items-center lg:flex xl:right-3">
        <div className="flex flex-col items-center gap-4 text-zinc-900/80">
          <span className="h-14 w-[1.2px] rounded-full bg-gradient-to-b from-transparent via-zinc-800/45 to-zinc-800/60" />

          {/* Tiny cute ink sparkle */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-70">
            <path
              d="M12 3C13.3 8 16 10.7 21 12C16 13.3 13.3 16 12 21C10.7 16 8 13.3 3 12C8 10.7 10.7 8 12 3Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <p
            className="font-script whitespace-nowrap text-[26px] font-semibold leading-none tracking-wide text-zinc-900 xl:text-[30px]"
            style={{
              writingMode: "vertical-rl",
            }}
          >
            Sau này không ai nuôi em đâu!
          </p>

          <span className="h-14 w-[1.2px] rounded-full bg-gradient-to-t from-transparent via-zinc-800/45 to-zinc-800/60" />
        </div>
      </div>

      {/* MOBILE / TABLET FALLBACK (< lg): neat balanced bottom bar */}
      <div className="fixed inset-x-4 bottom-2.5 flex items-center justify-between text-zinc-900/75 lg:hidden">
        <span className="font-script text-lg font-semibold">Học đi em</span>
        <span className="font-script text-lg font-semibold">
          Sau này không ai nuôi em đâu!
        </span>
      </div>
    </div>
  );
});
