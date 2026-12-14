import React from "react";

type BadgeVariant = "neutral" | "accent" | "warning" | "demo";

const STYLES: Record<BadgeVariant, string> = {
  neutral: "bg-[#f3f1ec] text-[#525866] border-[#e5e2dc]",
  accent: "bg-[#eaf4ee] text-[#1b4332] border-[#c8e0d2]",
  warning: "bg-[#fef3c7] text-[#92400e] border-[#fde68a]",
  demo: "bg-[#eef2ff] text-[#3730a3] border-[#c7d2fe]",
};

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${STYLES[variant]}`}
    >
      {children}
    </span>
  );
}
