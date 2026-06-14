import { describe, it, expect, afterAll, vi } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonRequest } from "../helpers";
import { isTestDbConfigured } from "../setup";

// `lib/supabase/server.ts` calls `cookies()` from `next/headers`, which
// requires Next's request-scoped AsyncLocalStorage context. Mock it with an
// empty cookie jar so the POST handler's "no session" path can be tested
// outside of a real request. Admin/viewer-authorized POST flows (which need
// a real signed-in session) are covered by tests/e2e/dashboard.spec.ts.
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => {},
  }),
}));

const { GET, PATCH, POST } = await import("@/app/api/relay/[nodeId]/route");

const HOUSE_TOKEN = process.env.DEVICE_TOKEN_HOUSE_01 ?? "";
const NODE_ID = "house-01";

describe.skipIf(!isTestDbConfigured)("/api/relay/[nodeId]", () => {
  afterAll(async () => {
    // Restore default state so other tests/dev runs aren't affected.
    const admin = createAdminClient();
    await admin.from("relay_commands").update({ desired_state: "connected", updated_by: null }).eq("node_id", NODE_ID);
    await admin.from("relay_status").update({ actual_state: "connected" }).eq("node_id", NODE_ID);
  });

  it("GET returns the desired state for a valid device token", async () => {
    const res = await GET(jsonRequest(`/api/relay/${NODE_ID}`, { method: "GET", token: HOUSE_TOKEN }), {
      params: Promise.resolve({ nodeId: NODE_ID }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.node_id).toBe(NODE_ID);
    expect(["connected", "cutoff"]).toContain(body.desired_state);
  });

  it("GET rejects an invalid device token", async () => {
    const res = await GET(jsonRequest(`/api/relay/${NODE_ID}`, { method: "GET", token: "wrong" }), {
      params: Promise.resolve({ nodeId: NODE_ID }),
    });
    expect(res.status).toBe(401);
  });

  it("PATCH updates the actual relay state", async () => {
    const res = await PATCH(
      jsonRequest(`/api/relay/${NODE_ID}`, {
        method: "PATCH",
        token: HOUSE_TOKEN,
        body: { actual_state: "cutoff" },
      }),
      { params: Promise.resolve({ nodeId: NODE_ID }) },
    );
    expect(res.status).toBe(200);

    const admin = createAdminClient();
    const { data } = await admin.from("relay_status").select("*").eq("node_id", NODE_ID).single();
    expect(data?.actual_state).toBe("cutoff");
    expect(data?.last_reported_at).not.toBeNull();
  });

  it("PATCH rejects an invalid actual_state value", async () => {
    const res = await PATCH(
      jsonRequest(`/api/relay/${NODE_ID}`, {
        method: "PATCH",
        token: HOUSE_TOKEN,
        body: { actual_state: "broken" },
      }),
      { params: Promise.resolve({ nodeId: NODE_ID }) },
    );
    expect(res.status).toBe(400);
  });

  it("POST without a session is rejected", async () => {
    const res = await POST(
      jsonRequest(`/api/relay/${NODE_ID}`, {
        method: "POST",
        body: { desired_state: "cutoff" },
      }),
      { params: Promise.resolve({ nodeId: NODE_ID }) },
    );
    expect(res.status).toBe(401);
  });
});
