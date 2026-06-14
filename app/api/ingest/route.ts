import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface IngestBody {
  node_id?: string;
  voltage?: number;
  current?: number;
  power?: number;
  recorded_at?: string;
}

/**
 * POST /api/ingest
 *
 * Called by ESP32 devices to push a sensor reading.
 *
 * Headers:
 *   Authorization: Bearer <device_token>
 *
 * Body (JSON):
 *   {
 *     "node_id": "house-01",
 *     "voltage": 230.4,
 *     "current": 2.13,
 *     "power": 490.8,
 *     "recorded_at": "2026-06-14T10:32:00Z"  // optional, defaults to now()
 *   }
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null;

  if (!token) {
    return NextResponse.json({ ok: false, error: "Missing bearer token" }, { status: 401 });
  }

  let body: IngestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const { node_id, voltage, current, power, recorded_at } = body;

  if (
    !node_id ||
    typeof voltage !== "number" ||
    typeof current !== "number" ||
    typeof power !== "number"
  ) {
    return NextResponse.json(
      { ok: false, error: "node_id, voltage, current, and power are required" },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();

  const { data: node, error: nodeError } = await supabase
    .from("nodes")
    .select("id, device_token")
    .eq("id", node_id)
    .single();

  if (nodeError || !node) {
    return NextResponse.json({ ok: false, error: "Unknown node_id" }, { status: 404 });
  }

  if (node.device_token !== token) {
    return NextResponse.json({ ok: false, error: "Invalid device token" }, { status: 401 });
  }

  const { data: reading, error: insertError } = await supabase
    .from("readings")
    .insert({
      node_id,
      voltage,
      current,
      power,
      ...(recorded_at ? { recorded_at } : {}),
    })
    .select("id")
    .single();

  if (insertError || !reading) {
    return NextResponse.json({ ok: false, error: "Failed to store reading" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: reading.id });
}
