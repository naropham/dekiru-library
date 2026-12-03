"use client";

import React from "react";
import { motion } from "framer-motion";

export interface SeraTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

interface SeraTabsProps<T extends string> {
  items: SeraTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}

export function SeraTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  className = "",
}: SeraTabsProps<T>) {
  return (
    <div
      className={`sera-tabs inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/80 bg-white/80 p-1 shadow-sm backdrop-blur-md ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-[13px] ${
              active ? "text-white" : "text-zinc-600 hover:text-zinc-950"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-lg bg-zinc-900 shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon}
              <span>{item.label}</span>
              {item.badge}
            </span>
          </button>
        );
      })}
    </div>
  );
}
