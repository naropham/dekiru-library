"use client";

import React from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "coral" | "emerald";
type Size = "sm" | "md" | "lg";

interface SeraButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  glow?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-zinc-900 text-white hover:bg-zinc-950 border border-zinc-800",
  secondary:
    "bg-zinc-100 text-zinc-900 hover:bg-white border border-zinc-200/90",
  outline:
    "bg-white/90 text-zinc-800 hover:bg-white hover:text-zinc-950 border border-zinc-200/90 hover:border-sky-300/80",
  ghost:
    "bg-transparent text-zinc-600 hover:bg-white/80 hover:text-zinc-950 border border-transparent hover:border-zinc-200/70",
  coral:
    "bg-rose-600 text-white hover:bg-rose-500 border border-rose-500",
  emerald:
    "bg-emerald-600 text-white hover:bg-emerald-500 border border-emerald-500",
};

const GLOW_GRADIENTS: Record<Variant, string> = {
  primary: "from-rose-500 via-fuchsia-500 to-sky-500",
  secondary: "from-sky-400 via-indigo-400 to-purple-400",
  outline: "from-sky-400 via-cyan-400 to-indigo-400",
  ghost: "from-sky-300 via-indigo-300 to-rose-300",
  coral: "from-rose-500 via-orange-400 to-pink-500",
  emerald: "from-emerald-400 via-teal-400 to-sky-400",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2 text-sm rounded-xl gap-2",
  lg: "px-5 py-2.5 text-sm rounded-xl gap-2",
};

export function SeraButton({
  variant = "primary",
  size = "md",
  glow = true,
  fullWidth = false,
  className = "",
  children,
  ...props
}: SeraButtonProps) {
  return (
    <span className={`group/glow relative ${fullWidth ? "flex w-full" : "inline-flex"}`}>
      {glow && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[2px] rounded-xl bg-gradient-to-r ${GLOW_GRADIENTS[variant]} opacity-0 blur-[7px] transition-opacity duration-200 group-hover/glow:opacity-75 group-active/glow:opacity-50`}
        />
      )}
      <button
        {...props}
        className={`relative z-10 inline-flex items-center justify-center font-medium shadow-sm transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${fullWidth ? "w-full" : ""} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      >
        {children}
      </button>
    </span>
  );
}
