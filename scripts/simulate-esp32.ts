/**
 * ESP32 simulator.
 *
 * Stands in for the real ESP32 firmware (generation node + 3 house nodes)
 * during development. Every `SIMULATE_INTERVAL_MS` it:
 *
 *  1. POSTs a randomized {voltage, current, power} reading for each node to
 *     `/api/ingest`, authenticated with that node's device token.
 *  2. GETs `/api/relay/[nodeId]` to read the admin-set desired relay state.
 *  3. If the desired state differs from what was last reported, PATCHes
 *     `/api/relay/[nodeId]` with the new actual state (simulating the relay
 *     having physically switched).
 *
 * This file intentionally mirrors the exact HTTP contract real firmware
 * must implement — see app/api/ingest/route.ts and
 * app/api/relay/[nodeId]/route.ts for the authoritative definitions.
 *
 * Run with: npm run simulate
 */

const BASE_URL = process.env.SIMULATE_BASE_URL ?? "http://localhost:3000";
const INTERVAL_MS = Number(process.env.SIMULATE_INTERVAL_MS ?? 5000);

type RelayState = "connected" | "cutoff";

interface NodeConfig {
  id: string;
  token: string;
  kind: "generation" | "house";
}

const NODES: NodeConfig[] = [
  { id: "gen-01", token: process.env.DEVICE_TOKEN_GEN_01 ?? "", kind: "generation" },
  { id: "house-01", token: process.env.DEVICE_TOKEN_HOUSE_01 ?? "", kind: "house" },
  { id: "house-02", token: process.env.DEVICE_TOKEN_HOUSE_02 ?? "", kind: "house" },
  { id: "house-03", token: process.env.DEVICE_TOKEN_HOUSE_03 ?? "", kind: "house" },
];

// Tracks the last reported actual relay state per node, so we only PATCH
// when it changes (mimicking a real relay that doesn't flip every tick).
const lastReported = new Map<string, RelayState>();

function randomReading(kind: NodeConfig["kind"]) {
  if (kind === "generation") {
    const voltage = 230 + (Math.random() - 0.5) * 4;
    const current = 8 + Math.random() * 4;
    return { voltage, current, power: voltage * current };
  }
  const voltage = 228 + (Math.random() - 0.5) * 6;
  const current = 1 + Math.random() * 3;
  return { voltage, current, power: voltage * current };
}

async function postReading(node: NodeConfig) {
  const reading = randomReading(node.kind);

  const res = await fetch(`${BASE_URL}/api/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${node.token}`,
    },
    body: JSON.stringify({ node_id: node.id, ...reading }),
  });

  if (!res.ok) {
    console.error(`[${node.id}] ingest failed: ${res.status} ${await res.text()}`);
    return;
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    console.error(`[${node.id}] ingest: unexpected response (deployment protection active? got ${contentType})`);
    return;
  }

  console.log(
    `[${node.id}] V=${reading.voltage.toFixed(1)} A=${reading.current.toFixed(2)} W=${reading.power.toFixed(1)}`,
  );
}

async function syncRelay(node: NodeConfig) {
  const res = await fetch(`${BASE_URL}/api/relay/${node.id}`, {
    headers: { Authorization: `Bearer ${node.token}` },
  });

  if (!res.ok) {
    console.error(`[${node.id}] relay poll failed: ${res.status} ${await res.text()}`);
    return;
  }

  let data: { desired_state: RelayState };
  try {
    data = await res.json();
  } catch {
    console.error(`[${node.id}] relay poll: response is not JSON (deployment protection active?)`);
    return;
  }
  const { desired_state } = data;

  if (lastReported.get(node.id) === desired_state) return;

  const patchRes = await fetch(`${BASE_URL}/api/relay/${node.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${node.token}`,
    },
    body: JSON.stringify({ actual_state: desired_state }),
  });

  if (!patchRes.ok) {
    console.error(`[${node.id}] relay report failed: ${patchRes.status} ${await patchRes.text()}`);
    return;
  }

  lastReported.set(node.id, desired_state);
  console.log(`[${node.id}] relay -> ${desired_state}`);
}

async function tick() {
  for (const node of NODES) {
    if (!node.token) {
      console.error(`[${node.id}] missing device token — set DEVICE_TOKEN_* in .env.local`);
      continue;
    }
    await postReading(node);
    await syncRelay(node);
  }
}

console.log(`Simulating ESP32 nodes against ${BASE_URL} every ${INTERVAL_MS}ms`);
tick();
setInterval(tick, INTERVAL_MS);
