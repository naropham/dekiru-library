import React from "react";

export default function Loading() {
  return (
    <div className="space-y-3.5 py-2">
      <div className="h-11 w-full animate-pulse rounded-xl bg-white/75 border border-zinc-200/70" />
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-zinc-200/70 bg-white/70"
          />
        ))}
      </div>
    </div>
  );
}
