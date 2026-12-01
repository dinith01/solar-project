"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { NODE_IDS, STALE_AFTER_MS } from "@/lib/utils/constants";
import { isStale } from "@/lib/utils/format";
import type { Reading, RelayStatus } from "@/types/domain";

interface PowerFlowDiagramProps {
  latestByNode: Record<string, Reading | undefined>;
  relayStatus: Record<string, RelayStatus>;
}

// SVG layout constants: 2 Generation houses on top -> 1 Demand house on bottom
const GENERATORS = [
  { id: NODE_IDS.HOUSE_1, cx: 112, cy: 36, label: "H1", role: "Generation" },
  { id: NODE_IDS.HOUSE_2, cx: 288, cy: 36, label: "H2", role: "Generation" },
];

const DEMAND = {
  id: NODE_IDS.HOUSE_3,
  cx: 200,
  cy: 114,
  label: "H3",
  role: "Demand",
};

export default function PowerFlowDiagram({ latestByNode, relayStatus }: PowerFlowDiagramProps) {
  // Re-check staleness every 5s so animations stop automatically when a device disconnects
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5_000);
    return () => clearInterval(id);
  }, []);

  const hasLiveData = (nodeId: string) => {
    const reading = latestByNode[nodeId];
    return !!reading && !isStale(reading.recorded_at, STALE_AFTER_MS);
  };

  const isDemandCutoff = relayStatus[DEMAND.id]?.actual_state === "cutoff";
  const hasDemandData = hasLiveData(DEMAND.id);

  const anyGeneratorActive = GENERATORS.some((gen) => {
    const genCutoff = relayStatus[gen.id]?.actual_state === "cutoff";
    return hasLiveData(gen.id) && !genCutoff;
  });

  const demandActive = (hasDemandData || anyGeneratorActive) && !isDemandCutoff;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut", delay: 0.05 }}
      className="rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3 shadow-lg shadow-black/10"
    >
      <p className="mb-1 text-xs text-slate-500">Power Flow</p>
      <svg viewBox="0 0 400 156" className="w-full" aria-label="Power flow diagram">
        <defs>
          <filter id="glow-amber">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="glow-sky">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Flow lines + animated dots from H1 & H2 (Generation) -> H3 (Demand) */}
        {GENERATORS.map((gen, i) => {
          const isGenCutoff = relayStatus[gen.id]?.actual_state === "cutoff";
          const hasGenData = hasLiveData(gen.id);
          const pathCutoff = isGenCutoff || isDemandCutoff;
          const active = hasGenData && !pathCutoff;

          const lineColor = pathCutoff ? "#ef4444" : active ? "#fbbf24" : "#334155";
          const lineOpacity = pathCutoff ? 0.35 : active ? 0.65 : 0.25;

          const x1 = gen.cx;
          const y1 = gen.cy + 15;
          const x2 = DEMAND.cx;
          const y2 = DEMAND.cy - 14;

          return (
            <g key={gen.id}>
              {/* Static connection line */}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={lineColor}
                strokeWidth={1.5}
                strokeOpacity={lineOpacity}
                strokeDasharray={pathCutoff ? "4 3" : undefined}
              />

              {/* Animated travelling dot from generator -> H3 only when live data is arriving */}
              {active && (
                <motion.circle
                  r={3}
                  fill="#fbbf24"
                  filter="url(#glow-amber)"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    cx: [x1, x2],
                    cy: [y1, y2],
                  }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    delay: i * 1.1,
                    ease: "linear",
                    times: [0, 0.1, 0.9, 1],
                  }}
                />
              )}
            </g>
          );
        })}

        {/* Generation nodes: H1 and H2 */}
        {GENERATORS.map((gen) => {
          const isCutoff = relayStatus[gen.id]?.actual_state === "cutoff";
          const hasData = hasLiveData(gen.id);
          const active = hasData && !isCutoff;

          return (
            <g key={gen.id}>
              <circle
                cx={gen.cx}
                cy={gen.cy}
                r={14}
                fill={isCutoff ? "#1c0a0a" : "#451a03"}
                stroke={isCutoff ? "#ef4444" : active ? "#fbbf24" : "#44403c"}
                strokeWidth={active ? 2 : 1}
                filter={active ? "url(#glow-amber)" : undefined}
              />
              {/* Subtle sun rays around active generator nodes */}
              {!isCutoff &&
                [0, 45, 90, 135].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={deg}
                      x1={gen.cx + Math.cos(rad) * 17}
                      y1={gen.cy + Math.sin(rad) * 17}
                      x2={gen.cx + Math.cos(rad) * 20}
                      y2={gen.cy + Math.sin(rad) * 20}
                      stroke={active ? "#fbbf24" : "#44403c"}
                      strokeWidth={1.3}
                      strokeLinecap="round"
                      opacity={active ? 0.8 : 0.35}
                    />
                  );
                })}
              <text
                x={gen.cx}
                y={gen.cy + 4}
                textAnchor="middle"
                fontSize={9}
                fill={isCutoff ? "#f87171" : active ? "#fbbf24" : "#78716c"}
                fontWeight="600"
              >
                {isCutoff ? "■" : "☀"}
              </text>
              <text
                x={gen.cx}
                y={gen.cy - 22}
                textAnchor="middle"
                fontSize={9}
                fill="#94a3b8"
                fontWeight="500"
              >
                {gen.label} · {gen.role}
              </text>
            </g>
          );
        })}

        {/* Demand node: H3 */}
        <g>
          <circle
            cx={DEMAND.cx}
            cy={DEMAND.cy}
            r={14}
            fill={isDemandCutoff ? "#1c0a0a" : "#0c1a29"}
            stroke={isDemandCutoff ? "#ef4444" : demandActive ? "#38bdf8" : "#1e3a5f"}
            strokeWidth={demandActive ? 1.8 : 1}
            filter={demandActive ? "url(#glow-sky)" : undefined}
          />
          <text
            x={DEMAND.cx}
            y={DEMAND.cy + 4}
            textAnchor="middle"
            fontSize={9}
            fill={isDemandCutoff ? "#f87171" : demandActive ? "#38bdf8" : "#334155"}
            fontWeight="600"
          >
            {isDemandCutoff ? "■" : "⌂"}
          </text>
          <text
            x={DEMAND.cx}
            y={DEMAND.cy + 27}
            textAnchor="middle"
            fontSize={9}
            fill="#94a3b8"
            fontWeight="500"
          >
            {DEMAND.label} · {DEMAND.role}
          </text>
        </g>
      </svg>
    </motion.div>
  );
}