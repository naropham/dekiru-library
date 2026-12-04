"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";

export interface SeraDocTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  done?: boolean;
}

interface SeraDocTabsProps<T extends string> {
  items: SeraDocTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  className?: string;
}

/**
 * Sera UI DocTabs-inspired interactive tab bar:
 * - Slim glass dock container with subtle bottom border
 * - Smooth spring-animated hover highlight + active gradient underline & pill
 * - Compact typography with crisp count badges & completion dots
 */
export function SeraDocTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId = "sera-doc-tabs",
  className = "",
}: SeraDocTabsProps<T>) {
  const [hoveredId, setHoveredId] = useState<T | null>(null);

  return (
    <div
      onMouseLeave={() => setHoveredId(null)}
      className={`relative flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200/80 bg-white/75 px-1.5 py-1 shadow-sm backdrop-blur-md ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        const hovered = hoveredId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            onMouseEnter={() => setHoveredId(item.id)}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "text-zinc-950"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {/* Hover translucent backdrop */}
            {hovered && !active && (
              <motion.span
                layoutId={`${layoutId}-hover`}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-lg bg-zinc-900/[0.05]"
              />
            )}

            {/* Active soft elevated card + Sera gradient bottom accent bar */}
            {active && (
              <>
                <motion.span
                  layoutId={`${layoutId}-active-bg`}
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-lg border border-zinc-200/90 bg-white shadow-sm"
                />
                <motion.span
                  layoutId={`${layoutId}-active-bar`}
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute bottom-0 left-2.5 right-2.5 h-[2.5px] rounded-full bg-gradient-to-r from-rose-500 via-purple-500 to-sky-500"
                />
              </>
            )}

            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon && (
                <span className={active ? "text-rose-600" : "text-zinc-500"}>
                  {item.icon}
                </span>
              )}
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-200/70 text-zinc-600"
                  }`}
                >
                  {item.count}
                </span>
              )}
              {item.done && (
                <span
                  title="Đã hoàn thành"
                  className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100"
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
