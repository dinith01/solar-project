"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "framer-motion";

export interface ChartPoint {
  time: string;
  generation: number | null;
  demand: number | null;
}

export default function PowerChart({ data }: { data: ChartPoint[] }) {
  // Only render ResponsiveContainer after mount — it calls ResizeObserver which
  // requires a real DOM and will log width/height = -1 errors if run during SSR.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", delay: 0.1 }}
      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 shadow-lg shadow-black/10"
    >
      <h3 className="mb-4 text-sm font-medium text-slate-400">Generation vs. Demand (W)</h3>
      <div className="h-64 w-full min-h-0">
        {!mounted || data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No data yet — readings will appear here in real time.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="genGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="demandGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8 }}
                labelStyle={{ color: "#cbd5e1" }}
              />
              <Area
                type="monotone"
                dataKey="generation"
                stroke="#34d399"
                fill="url(#genGradient)"
                strokeWidth={2}
                name="Generation"
                isAnimationActive={false}
                connectNulls
              />
              <Area
                type="monotone"
                dataKey="demand"
                stroke="#38bdf8"
                fill="url(#demandGradient)"
                strokeWidth={2}
                name="Total Demand"
                isAnimationActive={false}
                connectNulls
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.div>
  );
}
