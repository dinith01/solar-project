"use client";

import { useEffect, useId, useRef, useState } from "react";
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
  const channelId = useId(); // unique per mount — prevents name collisions on fast refresh
  const [latestByNode, setLatestByNode] = useState(initial.latestByNode);
  const [relayCommands, setRelayCommands] = useState(initial.relayCommands);
  const [relayStatus, setRelayStatus] = useState(initial.relayStatus);
  // Start empty so the useState initializer never calls toLocaleTimeString() during SSR.
  // Seeded after mount via useEffect to avoid the server/client time mismatch (#418).
  const [chartData, setChartData] = useState<ChartPoint[]>([]);

  const latestByNodeRef = useRef(latestByNode);
  useEffect(() => {
    latestByNodeRef.current = latestByNode;
  }, [latestByNode]);

  // Seed the first chart point after mount (safe to call toLocaleTimeString client-side).
  useEffect(() => {
    setChartData([snapshotPoint(initial.latestByNode)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh server data when the tab becomes visible again after being hidden (e.g. user
  // switched tabs). Using visibilitychange rather than focus so it does NOT fire on
  // initial page load — a focus event fires on load and would race the subscription setup.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`grid-realtime-${channelId}`)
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
        // Do NOT call router.refresh() here. The channel briefly hits CLOSED during
        // the initial WebSocket handshake after every page load; triggering
        // router.refresh() at that point races the subscription setup, causes cookie
        // updates that rotate the auth token, and creates a freeze loop.
        // Supabase reconnects the WebSocket automatically on transient failures.
        if (status === "SUBSCRIBED") {
          console.debug("[Realtime] subscribed");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId]); // channelId is stable per mount; router removed (no longer used inside)

  return { latestByNode, relayCommands, relayStatus, chartData };
}
