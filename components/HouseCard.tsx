"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Sun, Home, Zap } from "lucide-react";
import StatusBadge, { type StatusVariant } from "@/components/StatusBadge";
import RelayToggle from "@/components/RelayToggle";
import AnimatedValue from "@/components/AnimatedValue";
import { formatTimestamp, isStale } from "@/lib/utils/format";
import { STALE_AFTER_MS } from "@/lib/utils/constants";
import type { Node, Reading, RelayCommand, RelayStatus, UserRole } from "@/types/domain";

interface HouseCardProps {
  node: Node;
  role: UserRole;
  reading: Reading | null;
  relayCommand?: RelayCommand;
  relayStatus?: RelayStatus;
  accent?: "amber" | "sky";
  index?: number;
}

export default function HouseCard({
  node,
  role,
  reading,
  relayCommand,
  relayStatus,
  accent = "sky",
  index = 0,
}: HouseCardProps) {
  const hasData = !!reading;
  const cutoff = relayStatus?.actual_state === "cutoff";

  const [stale, setStale] = useState(false);
  useEffect(() => {
    const check = () => setStale(hasData && isStale(reading?.recorded_at ?? null, STALE_AFTER_MS));
    check();
    const id = setInterval(check, 5_000);
    return () => clearInterval(id);
  }, [hasData, reading]);

  let variant: StatusVariant = "offline";
  if (cutoff) variant = "cutoff";
  else if (stale) variant = "stale";
  else if (hasData) variant = "online";

  const isAmber = accent === "amber";
  const accentColor = isAmber ? "text-amber-400" : "text-sky-400";
  const cardBg = isAmber
    ? "bg-amber-950/20 border-amber-800/40"
    : "bg-sky-950/10 border-sky-800/30";
  const Icon = isAmber ? Sun : Home;
  const iconColor = isAmber ? "text-amber-400" : "text-sky-400";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut", delay: index * 0.12 }}
      className={`rounded-2xl border p-5 shadow-lg shadow-black/20 ${cardBg}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 rounded-lg p-1.5 ${isAmber ? "bg-amber-400/10" : "bg-sky-400/10"}`}>
            <Icon size={16} className={iconColor} />
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-400">{node.name}</h3>
            <p className={`mt-0.5 flex items-baseline gap-1 text-2xl font-semibold tabular-nums ${accentColor}`}>
              {hasData ? (
                <>
                  <AnimatedValue value={reading!.power} decimals={1} />
                  <span className="text-sm font-normal text-slate-500">W</span>
                </>
              ) : (
                "—"
              )}
            </p>
          </div>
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
            <dt className="flex items-center gap-1 text-slate-500">
              <Zap size={10} />
              Voltage
            </dt>
            <dd className="mt-0.5 font-medium tabular-nums text-slate-200">
              <AnimatedValue value={reading!.voltage} decimals={1} suffix=" V" />
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Zap size={10} />
              Current
            </dt>
            <dd className="mt-0.5 font-medium tabular-nums text-slate-200">
              <AnimatedValue value={reading!.current} decimals={3} suffix=" A" />
            </dd>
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

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/60 pt-3 text-xs text-slate-500">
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
