"use client";

import { useEffect, useState } from "react";
import { useRealtimeGrid } from "@/lib/hooks/useRealtimeGrid";
import { DEMAND_NODE_IDS, GENERATION_NODE_IDS, STALE_AFTER_MS } from "@/lib/utils/constants";
import { isStale } from "@/lib/utils/format";
import HouseCard from "@/components/HouseCard";
import TotalDemandSummary from "@/components/TotalDemandSummary";
import PowerChart from "@/components/PowerChart";
import PowerFlowDiagram from "@/components/PowerFlowDiagram";
import type { Node, Reading, RelayCommand, RelayStatus, UserRole } from "@/types/domain";

interface DashboardClientProps {
  role: UserRole;
  nodes: Node[];
  latestByNode: Record<string, Reading | undefined>;
  relayCommands: Record<string, RelayCommand>;
  relayStatus: Record<string, RelayStatus>;
}

export default function DashboardClient({ role, nodes, ...initial }: DashboardClientProps) {
  const { latestByNode, relayCommands, relayStatus, chartData } = useRealtimeGrid(initial);

  // Re-evaluate staleness every 5s so stale nodes drop to 0 even when no new readings arrive
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5_000);
    return () => clearInterval(id);
  }, []);

  const nodesById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const generationNodes = GENERATION_NODE_IDS.map((id) => nodesById[id]).filter(Boolean);
  const demandNodes = DEMAND_NODE_IDS.map((id) => nodesById[id]).filter(Boolean);

  const getLivePower = (nodeId: string): number => {
    const reading = latestByNode[nodeId];
    if (!reading || isStale(reading.recorded_at, STALE_AFTER_MS)) return 0;
    if (relayStatus[nodeId]?.actual_state === "cutoff") return 0;
    return reading.power;
  };

  // Generation = House 1 + House 2 (0 when no live incoming data)
  const generationPower = GENERATION_NODE_IDS.reduce((sum, id) => sum + getLivePower(id), 0);

  // Demand = House 3 (0 when no live incoming data)
  const totalDemandPower = DEMAND_NODE_IDS.reduce((sum, id) => sum + getLivePower(id), 0);

  return (
    <div className="flex flex-col gap-6">
      <TotalDemandSummary generationPower={generationPower} totalDemandPower={totalDemandPower} />

      <PowerFlowDiagram latestByNode={latestByNode} relayStatus={relayStatus} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {generationNodes.map((node, i) => (
          <HouseCard
            key={node.id}
            node={node}
            role={role}
            reading={latestByNode[node.id] ?? null}
            relayCommand={relayCommands[node.id]}
            relayStatus={relayStatus[node.id]}
            accent="amber"
            index={i}
          />
        ))}
        {demandNodes.map((node, i) => (
          <HouseCard
            key={node.id}
            node={node}
            role={role}
            reading={latestByNode[node.id] ?? null}
            relayCommand={relayCommands[node.id]}
            relayStatus={relayStatus[node.id]}
            accent="sky"
            index={generationNodes.length + i}
          />
        ))}
      </div>

      <PowerChart data={chartData} />
    </div>
  );
}