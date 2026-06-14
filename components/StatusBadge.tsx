"use client";

import { motion } from "framer-motion";

export type StatusVariant = "online" | "offline" | "stale" | "cutoff";

const VARIANT_STYLES: Record<StatusVariant, { dot: string; text: string; label: string }> = {
  online: { dot: "bg-emerald-400", text: "text-emerald-300", label: "Online" },
  stale: { dot: "bg-amber-400", text: "text-amber-300", label: "Stale" },
  offline: { dot: "bg-slate-500", text: "text-slate-400", label: "No data yet" },
  cutoff: { dot: "bg-red-400", text: "text-red-300", label: "Cut off" },
};

export default function StatusBadge({ variant, label }: { variant: StatusVariant; label?: string }) {
  const style = VARIANT_STYLES[variant];
  const pulse = variant === "online";

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text}`}>
      <motion.span
        className={`inline-block h-2 w-2 rounded-full ${style.dot}`}
        animate={pulse ? { opacity: [1, 0.3, 1] } : undefined}
        transition={pulse ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : undefined}
      />
      {label ?? style.label}
    </span>
  );
}
