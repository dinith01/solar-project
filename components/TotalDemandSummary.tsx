"use client";

import { motion } from "framer-motion";
import { Sun, Home, Activity, Zap } from "lucide-react";
import AnimatedValue from "@/components/AnimatedValue";

interface TotalDemandSummaryProps {
  generationPower: number | null;
  totalDemandPower: number | null;
}

export default function TotalDemandSummary({ generationPower, totalDemandPower }: TotalDemandSummaryProps) {
  const balance = generationPower !== null && totalDemandPower !== null ? generationPower - totalDemandPower : null;
  const efficiency =
    generationPower !== null && totalDemandPower !== null && totalDemandPower > 0
      ? Math.min((generationPower / totalDemandPower) * 100, 999)
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-amber-950/30 via-slate-900 to-sky-950/20 p-6 shadow-lg shadow-black/20 sm:grid-cols-4"
    >
      <Stat
        label="Generation"
        value={generationPower}
        accent="text-amber-400"
        icon={<Sun size={14} className="text-amber-400" />}
        unit="W"
      />
      <Stat
        label="Total Demand"
        value={totalDemandPower}
        accent="text-sky-400"
        icon={<Home size={14} className="text-sky-400" />}
        unit="W"
      />
      <Stat
        label="Balance"
        value={balance}
        accent={balance === null ? "text-slate-400" : balance >= 0 ? "text-amber-400" : "text-red-400"}
        icon={<Zap size={14} className={balance === null ? "text-slate-400" : balance >= 0 ? "text-amber-400" : "text-red-400"} />}
        signed
        unit="W"
      />
      <Stat
        label="Efficiency"
        value={efficiency}
        accent={efficiency === null ? "text-slate-400" : efficiency >= 100 ? "text-amber-400" : "text-sky-400"}
        icon={<Activity size={14} className={efficiency === null ? "text-slate-400" : efficiency >= 100 ? "text-amber-400" : "text-sky-400"} />}
        unit="%"
        decimals={0}
      />
    </motion.div>
  );
}

function Stat({
  label,
  value,
  accent,
  icon,
  signed,
  unit,
  decimals = 1,
}: {
  label: string;
  value: number | null;
  accent: string;
  icon: React.ReactNode;
  signed?: boolean;
  unit?: string;
  decimals?: number;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-sm text-slate-400">
        {icon}
        {label}
      </div>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${accent}`}>
        {value === null ? (
          "—"
        ) : (
          <>
            {signed && value > 0 && "+"}
            {signed && value < 0 && "−"}
            <AnimatedValue value={Math.abs(value)} decimals={decimals} />
            {unit && <span className="ml-0.5 text-base font-normal text-slate-500">{unit}</span>}
          </>
        )}
      </p>
    </div>
  );
}
