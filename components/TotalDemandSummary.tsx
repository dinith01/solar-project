"use client";

import { motion } from "framer-motion";
import { formatPower } from "@/lib/utils/format";

interface TotalDemandSummaryProps {
  generationPower: number | null;
  totalDemandPower: number | null;
}

export default function TotalDemandSummary({ generationPower, totalDemandPower }: TotalDemandSummaryProps) {
  const balance = generationPower !== null && totalDemandPower !== null ? generationPower - totalDemandPower : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/40 p-6 shadow-lg shadow-black/10 sm:grid-cols-3"
    >
      <Stat label="Generation" value={generationPower} accent="text-emerald-400" />
      <Stat label="Total Demand" value={totalDemandPower} accent="text-sky-400" />
      <Stat
        label="Balance"
        value={balance}
        accent={balance === null ? "text-slate-400" : balance >= 0 ? "text-emerald-400" : "text-red-400"}
        signed
      />
    </motion.div>
  );
}

function Stat({ label, value, accent, signed }: { label: string; value: number | null; accent: string; signed?: boolean }) {
  const display = value === null ? "—" : `${signed && value > 0 ? "+" : ""}${formatPower(value)}`;
  return (
    <div>
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${accent}`}>{display}</p>
    </div>
  );
}
