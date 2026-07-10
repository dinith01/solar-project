"use client";

import { useEffect, useRef } from "react";
import { animate } from "framer-motion";

interface AnimatedValueProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export default function AnimatedValue({ value, decimals = 1, suffix = "", className }: AnimatedValueProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const controls = animate(prev.current, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => {
        node.textContent = v.toFixed(decimals) + suffix;
      },
    });
    prev.current = value;
    return controls.stop;
  }, [value, decimals, suffix]);

  return (
    <span ref={ref} className={className}>
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
