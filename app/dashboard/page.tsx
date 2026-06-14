import { createClient } from "@/lib/supabase/server";
import { getSessionWithRole } from "@/lib/auth/getSession";
import DashboardClient from "@/components/DashboardClient";
import type { Reading, RelayCommand, RelayStatus } from "@/types/domain";

export default async function DashboardPage() {
  const session = await getSessionWithRole();
  const supabase = await createClient();

  const [{ data: nodes }, { data: recentReadings }, { data: relayCommands }, { data: relayStatus }] =
    await Promise.all([
      supabase.from("nodes").select("id, name, type, has_relay, created_at").order("type"),
      supabase.from("readings").select("*").order("recorded_at", { ascending: false }).limit(200),
      supabase.from("relay_commands").select("*"),
      supabase.from("relay_status").select("*"),
    ]);

  const latestByNode: Record<string, Reading | undefined> = {};
  for (const reading of recentReadings ?? []) {
    const existing = latestByNode[reading.node_id];
    if (!existing || new Date(reading.recorded_at) > new Date(existing.recorded_at)) {
      latestByNode[reading.node_id] = reading;
    }
  }

  const relayCommandsByNode: Record<string, RelayCommand> = {};
  for (const command of relayCommands ?? []) {
    relayCommandsByNode[command.node_id] = command;
  }

  const relayStatusByNode: Record<string, RelayStatus> = {};
  for (const status of relayStatus ?? []) {
    relayStatusByNode[status.node_id] = status;
  }

  return (
    <DashboardClient
      role={session?.role ?? "viewer"}
      nodes={nodes ?? []}
      latestByNode={latestByNode}
      relayCommands={relayCommandsByNode}
      relayStatus={relayStatusByNode}
    />
  );
}
