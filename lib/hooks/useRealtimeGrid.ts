"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CHART_MAX_POINTS, HOUSE_NODE_IDS, NODE_IDS } from "@/lib/utils/constants";
import type { Reading, RelayCommand, RelayStatus } from "@/types/domain";
import type { ChartPoint } from "@/components/PowerChart";

export interface GridState {
  latestByNode: Record<string, Reading | undefined>;
  relayCommands: Record<string, RelayCommand>;
  relayStatus: Record<string, RelayStatus>;
  chartData: ChartPoint[];
}

interface InitialGridData {
  latestByNode: Record<string, Reading | undefined>;
  relayCommands: Record<string, RelayCommand>;
  relayStatus: Record<string, RelayStatus>;
}

function snapshotPoint(latestByNode: Record<string, Reading | undefined>): ChartPoint {
  const generation = latestByNode[NODE_IDS.GENERATION]?.power ?? null;
  const demandReadings = HOUSE_NODE_IDS.map((id) => latestByNode[id]?.power);
  const demand = demandReadings.some((p) => p !== undefined)
    ? demandReadings.reduce((sum: number, p) => sum + (p ?? 0), 0)
    : null;

  return {
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    generation,
    demand,
  };
}

export function useRealtimeGrid(initial: InitialGridData): GridState {
  const router = useRouter();
  const [latestByNode, setLatestByNode] = useState(initial.latestByNode);
  const [relayCommands, setRelayCommands] = useState(initial.relayCommands);
  const [relayStatus, setRelayStatus] = useState(initial.relayStatus);
  const [chartData, setChartData] = useState<ChartPoint[]>(() => [snapshotPoint(initial.latestByNode)]);

  const latestByNodeRef = useRef(latestByNode);
  useEffect(() => {
    latestByNodeRef.current = latestByNode;
  }, [latestByNode]);

  // Refresh server data when the tab regains focus (catches stale session after role changes)
  useEffect(() => {
    const onFocus = () => router.refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [router]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("grid-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "readings" },
        (payload) => {
          const reading = payload.new as Reading;
          const next = { ...latestByNodeRef.current, [reading.node_id]: reading };
          setLatestByNode(next);
          setChartData((prev) => {
            const updated = [...prev, snapshotPoint(next)];
            return updated.length > CHART_MAX_POINTS ? updated.slice(-CHART_MAX_POINTS) : updated;
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "relay_status" },
        (payload) => {
          const status = payload.new as RelayStatus;
          setRelayStatus((prev) => ({ ...prev, [status.node_id]: status }));
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "relay_commands" },
        (payload) => {
          const command = payload.new as RelayCommand;
          setRelayCommands((prev) => ({ ...prev, [command.node_id]: command }));
        },
      )
      .subscribe((status, err) => {
        if (err) console.error("[Realtime] subscription error:", err);
        // If the channel drops (e.g. after a session refresh), reload server data
        // so Next.js re-mounts the component with a fresh subscription
        if (status === "CHANNEL_ERROR" || status === "CLOSED") {
          router.refresh();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  return { latestByNode, relayCommands, relayStatus, chartData };
}
