"use client";

import { motion } from "framer-motion";
import { HOUSE_NODE_IDS, NODE_IDS } from "@/lib/utils/constants";
import type { Reading, RelayStatus } from "@/types/domain";

interface PowerFlowDiagramProps {
  latestByNode: Record<string, Reading | undefined>;
  relayStatus: Record<string, RelayStatus>;
}

// SVG layout constants
const CX = 200; // sun center x
const SY = 32;  // sun center y
const HOUSES = [
  { id: HOUSE_NODE_IDS[0], cx: 72,  cy: 110, label: "H1" },
  { id: HOUSE_NODE_IDS[1], cx: 200, cy: 110, label: "H2" },
  { id: HOUSE_NODE_IDS[2], cx: 328, cy: 110, label: "H3" },
];

export default function PowerFlowDiagram({ latestByNode, relayStatus }: PowerFlowDiagramProps) {
  const hasGenData = !!latestByNode[NODE_IDS.GENERATION];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut", delay: 0.05 }}
      className="rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3 shadow-lg shadow-black/10"
    >
      <p className="mb-1 text-xs text-slate-500">Power Flow</p>
      <svg viewBox="0 0 400 148" className="w-full" aria-label="Power flow diagram">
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

        {/* Flow lines + dots for each house */}
        {HOUSES.map((house, i) => {
          const isCutoff = relayStatus[house.id]?.actual_state === "cutoff";
          const hasHouseData = !!latestByNode[house.id];
          const active = hasGenData && hasHouseData && !isCutoff;

          const lineColor = isCutoff ? "#ef4444" : active ? "#fbbf24" : "#334155";
          const lineOpacity = isCutoff ? 0.35 : active ? 0.6 : 0.2;
          const dotColor = isCutoff ? "#ef4444" : "#fbbf24";

          return (
            <g key={house.id}>
              {/* Static line */}
              <line
                x1={CX} y1={SY + 14}
                x2={house.cx} y2={house.cy - 14}
                stroke={lineColor}
                strokeWidth={1.5}
                strokeOpacity={lineOpacity}
                strokeDasharray={isCutoff ? "4 3" : undefined}
              />

              {/* Animated travelling dot — only when active */}
              {active && (
                <motion.circle
                  r={3}
                  fill={dotColor}
                  filter="url(#glow-amber)"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    cx: [CX, house.cx],
                    cy: [SY + 14, house.cy - 14],
                  }}
                  transition={{
                    duration: 2.4,
                    repeat: Infinity,
                    delay: i * 0.8,
                    ease: "linear",
                    times: [0, 0.1, 0.9, 1],
                  }}
                />
              )}
            </g>
          );
        })}

        {/* Sun node */}
        <circle
          cx={CX} cy={SY} r={14}
          fill="#451a03"
          stroke={hasGenData ? "#fbbf24" : "#44403c"}
          strokeWidth={hasGenData ? 2 : 1}
          filter={hasGenData ? "url(#glow-amber)" : undefined}
        />
        {/* Sun rays (simple cross + diagonals) */}
        {[0, 45, 90, 135].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={CX + Math.cos(rad) * 17}
              y1={SY + Math.sin(rad) * 17}
              x2={CX + Math.cos(rad) * 21}
              y2={SY + Math.sin(rad) * 21}
              stroke={hasGenData ? "#fbbf24" : "#44403c"}
              strokeWidth={1.5}
              strokeLinecap="round"
              opacity={hasGenData ? 0.8 : 0.4}
            />
          );
        })}
        <text x={CX} y={SY + 4} textAnchor="middle" fontSize={8} fill={hasGenData ? "#fbbf24" : "#78716c"} fontWeight="600">
          ☀
        </text>
        <text x={CX} y={SY + 26} textAnchor="middle" fontSize={9} fill="#64748b">
          Solar
        </text>

        {/* House nodes */}
        {HOUSES.map((house) => {
          const isCutoff = relayStatus[house.id]?.actual_state === "cutoff";
          const hasHouseData = !!latestByNode[house.id];
          const active = hasHouseData && !isCutoff;

          return (
            <g key={house.id}>
              <circle
                cx={house.cx} cy={house.cy} r={13}
                fill={isCutoff ? "#1c0a0a" : "#0c1a29"}
                stroke={isCutoff ? "#ef4444" : active ? "#38bdf8" : "#1e3a5f"}
                strokeWidth={active ? 1.5 : 1}
                filter={active ? "url(#glow-sky)" : undefined}
              />
              <text
                x={house.cx} y={house.cy + 4}
                textAnchor="middle"
                fontSize={9}
                fill={isCutoff ? "#f87171" : active ? "#38bdf8" : "#334155"}
                fontWeight="600"
              >
                {isCutoff ? "✕" : "⌂"}
              </text>
              <text x={house.cx} y={house.cy + 25} textAnchor="middle" fontSize={9} fill="#64748b">
                {house.label}
              </text>
            </g>
          );
        })}
      </svg>
    </motion.div>
  );
}
