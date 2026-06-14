"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * Subscribes to Supabase Realtime changes on `readings`, `relay_commands`,
 * and `relay_status`, merging them into the initial server-fetched state.
 */
export function useRealtimeGrid(initial: InitialGridData): GridState {
  const [latestByNode, setLatestByNode] = useState(initial.latestByNode);
  const [relayCommands, setRelayCommands] = useState(initial.relayCommands);
  const [relayStatus, setRelayStatus] = useState(initial.relayStatus);
  const [chartData, setChartData] = useState<ChartPoint[]>(() => [snapshotPoint(initial.latestByNode)]);

  const latestByNodeRef = useRef(latestByNode);
  useEffect(() => {
    latestByNodeRef.current = latestByNode;
  }, [latestByNode]);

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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { latestByNode, relayCommands, relayStatus, chartData };
}
