"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import StatusBadge, { type StatusVariant } from "@/components/StatusBadge";
import RelayToggle from "@/components/RelayToggle";
import { formatVoltage, formatCurrent, formatPower, formatTimestamp, isStale } from "@/lib/utils/format";
import { STALE_AFTER_MS } from "@/lib/utils/constants";
import type { Node, Reading, RelayCommand, RelayStatus, UserRole } from "@/types/domain";

interface HouseCardProps {
  node: Node;
  role: UserRole;
  reading: Reading | null;
  relayCommand?: RelayCommand;
  relayStatus?: RelayStatus;
  accent?: "emerald" | "sky";
}

export default function HouseCard({ node, role, reading, relayCommand, relayStatus, accent = "sky" }: HouseCardProps) {
  const hasData = !!reading;
  const cutoff = relayStatus?.actual_state === "cutoff";

  // isStale calls Date.now() — must be client-only to avoid SSR/hydration mismatch.
  const [stale, setStale] = useState(false);
  useEffect(() => {
    setStale(hasData && isStale(reading!.recorded_at, STALE_AFTER_MS));
  }, [hasData, reading]);

  let variant: StatusVariant = "offline";
  if (cutoff) variant = "cutoff";
  else if (stale) variant = "stale";
  else if (hasData) variant = "online";

  const accentColor = accent === "emerald" ? "text-emerald-400" : "text-sky-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 shadow-lg shadow-black/10"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium text-slate-400">{node.name}</h3>
          <p className={`mt-1 text-2xl font-semibold tabular-nums ${accentColor}`}>
            {hasData ? formatPower(reading!.power) : "—"}
          </p>
        </div>
        <StatusBadge variant={variant} />
      </div>

      {hasData ? (
        <motion.dl
          key={reading!.id}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          className="mt-4 grid grid-cols-2 gap-3 text-sm"
        >
          <div>
            <dt className="text-slate-500">Voltage</dt>
            <dd className="font-medium tabular-nums text-slate-200">{formatVoltage(reading!.voltage)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Current</dt>
            <dd className="font-medium tabular-nums text-slate-200">{formatCurrent(reading!.current)}</dd>
          </div>
        </motion.dl>
      ) : (
        <motion.p
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="mt-4 text-sm text-slate-500"
        >
          No data received yet
        </motion.p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
        <span suppressHydrationWarning>Updated {formatTimestamp(reading?.recorded_at ?? null)}</span>
        {node.has_relay && relayCommand && relayStatus && (
          <RelayToggle
            nodeId={node.id}
            nodeName={node.name}
            role={role}
            desiredState={relayCommand.desired_state}
            actualState={relayStatus.actual_state}
          />
        )}
      </div>
    </motion.div>
  );
}
