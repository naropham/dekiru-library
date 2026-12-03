import React from "react";

interface SeraCardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  solid?: boolean;
}

export function SeraCard({
  hoverable = false,
  solid = false,
  className = "",
  children,
  ...props
}: SeraCardProps) {
  return (
    <div
      {...props}
      className={`sera-glass-card rounded-2xl border border-zinc-200/80 ${
        solid ? "bg-white/95" : "bg-white/80 backdrop-blur-md"
      } shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(15,23,42,0.1)] transition-all duration-200 ${
        hoverable ? "hover:-translate-y-0.5 hover:border-white hover:shadow-lg" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
