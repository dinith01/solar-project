"use client";

import { useRealtimeGrid } from "@/lib/hooks/useRealtimeGrid";
import { DEMAND_NODE_IDS, GENERATION_NODE_IDS } from "@/lib/utils/constants";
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

  const nodesById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const generationNodes = GENERATION_NODE_IDS.map((id) => nodesById[id]).filter(Boolean);
  const demandNodes = DEMAND_NODE_IDS.map((id) => nodesById[id]).filter(Boolean);

  // Generation = House 1 + House 2
  const generationReadings = GENERATION_NODE_IDS.map((id) => latestByNode[id]);
  const generationPower = generationReadings.some((r) => r)
    ? generationReadings.reduce((sum: number, r) => sum + (r?.power ?? 0), 0)
    : null;

  // Demand = House 3
  const demandReadings = DEMAND_NODE_IDS.map((id) => latestByNode[id]);
  const totalDemandPower = demandReadings.some((r) => r)
    ? demandReadings.reduce((sum: number, r) => sum + (r?.power ?? 0), 0)
    : null;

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