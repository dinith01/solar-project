import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type RouteParams = { params: Promise<{ nodeId: string }> };

function getBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  return authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null;
}

async function verifyDeviceToken(admin: ReturnType<typeof createAdminClient>, nodeId: string, token: string | null) {
  if (!token) return false;
  const { data: node } = await admin
    .from("nodes")
    .select("device_token")
    .eq("id", nodeId)
    .single();
  return !!node && node.device_token === token;
}

/**
 * GET /api/relay/[nodeId]
 *
 * Called by an ESP32 to poll the desired relay state.
 * Headers: Authorization: Bearer <device_token>
 * Response: { "node_id": "house-01", "desired_state": "connected" | "cutoff" }
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { nodeId } = await params;
  const admin = createAdminClient();
  const token = getBearerToken(request);

  if (!(await verifyDeviceToken(admin, nodeId, token))) {
    return NextResponse.json({ ok: false, error: "Invalid device token" }, { status: 401 });
  }

  const { data: command, error } = await admin
    .from("relay_commands")
    .select("node_id, desired_state")
    .eq("node_id", nodeId)
    .single();

  if (error || !command) {
    return NextResponse.json({ ok: false, error: "Unknown node_id" }, { status: 404 });
  }

  return NextResponse.json({ node_id: command.node_id, desired_state: command.desired_state });
}

/**
 * PATCH /api/relay/[nodeId]
 *
 * Called by an ESP32 to report the relay's actual state after acting on
 * a command.
 * Headers: Authorization: Bearer <device_token>
 * Body: { "actual_state": "connected" | "cutoff" }
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const { nodeId } = await params;
  const admin = createAdminClient();
  const token = getBearerToken(request);

  if (!(await verifyDeviceToken(admin, nodeId, token))) {
    return NextResponse.json({ ok: false, error: "Invalid device token" }, { status: 401 });
  }

  let body: { actual_state?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.actual_state !== "connected" && body.actual_state !== "cutoff") {
    return NextResponse.json(
      { ok: false, error: "actual_state must be 'connected' or 'cutoff'" },
      { status: 400 },
    );
  }

  const { error } = await admin
    .from("relay_status")
    .upsert({
      node_id: nodeId,
      actual_state: body.actual_state,
      last_reported_at: new Date().toISOString(),
    });

  if (error) {
    return NextResponse.json({ ok: false, error: "Failed to update relay status" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

/**
 * POST /api/relay/[nodeId]
 *
 * Called by the admin dashboard to issue a cutoff/reconnect command.
 * Auth: Supabase session cookie. Caller must have role 'admin'.
 * Body: { "desired_state": "connected" | "cutoff" }
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { nodeId } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin role required" }, { status: 403 });
  }

  let body: { desired_state?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.desired_state !== "connected" && body.desired_state !== "cutoff") {
    return NextResponse.json(
      { ok: false, error: "desired_state must be 'connected' or 'cutoff'" },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("relay_commands")
    .update({
      desired_state: body.desired_state,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    .eq("node_id", nodeId);

  if (error) {
    return NextResponse.json({ ok: false, error: "Failed to update command" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
