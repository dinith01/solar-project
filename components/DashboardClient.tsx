"use client";

import { useRealtimeGrid } from "@/lib/hooks/useRealtimeGrid";
import { HOUSE_NODE_IDS, NODE_IDS } from "@/lib/utils/constants";
import HouseCard from "@/components/HouseCard";
import TotalDemandSummary from "@/components/TotalDemandSummary";
import PowerChart from "@/components/PowerChart";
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
  const generationNode = nodesById[NODE_IDS.GENERATION];
  const houseNodes = HOUSE_NODE_IDS.map((id) => nodesById[id]).filter(Boolean);

  const generationPower = latestByNode[NODE_IDS.GENERATION]?.power ?? null;
  const houseReadings = HOUSE_NODE_IDS.map((id) => latestByNode[id]);
  const totalDemandPower = houseReadings.some((r) => r)
    ? houseReadings.reduce((sum: number, r) => sum + (r?.power ?? 0), 0)
    : null;

  return (
    <div className="flex flex-col gap-6">
      <TotalDemandSummary generationPower={generationPower} totalDemandPower={totalDemandPower} />

      {generationNode && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <HouseCard
            node={generationNode}
            role={role}
            reading={latestByNode[generationNode.id] ?? null}
            relayCommand={relayCommands[generationNode.id]}
            relayStatus={relayStatus[generationNode.id]}
            accent="emerald"
          />
          {houseNodes.map((node) => (
            <HouseCard
              key={node.id}
              node={node}
              role={role}
              reading={latestByNode[node.id] ?? null}
              relayCommand={relayCommands[node.id]}
              relayStatus={relayStatus[node.id]}
              accent="sky"
            />
          ))}
        </div>
      )}

      <PowerChart data={chartData} />
    </div>
  );
}
