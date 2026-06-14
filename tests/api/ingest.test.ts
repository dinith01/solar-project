import { describe, it, expect, afterEach } from "vitest";
import { POST } from "@/app/api/ingest/route";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonRequest } from "../helpers";
import { isTestDbConfigured } from "../setup";

const HOUSE_TOKEN = process.env.DEVICE_TOKEN_HOUSE_01 ?? "";

describe.skipIf(!isTestDbConfigured)("POST /api/ingest", () => {
  const insertedIds: number[] = [];

  afterEach(async () => {
    if (insertedIds.length === 0) return;
    const admin = createAdminClient();
    await admin.from("readings").delete().in("id", insertedIds);
    insertedIds.length = 0;
  });

  it("stores a reading with a valid device token", async () => {
    const res = await POST(
      jsonRequest("/api/ingest", {
        method: "POST",
        token: HOUSE_TOKEN,
        body: { node_id: "house-01", voltage: 230.5, current: 1.85, power: 426.4 },
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(typeof body.id).toBe("number");
    insertedIds.push(body.id);

    const admin = createAdminClient();
    const { data } = await admin.from("readings").select("*").eq("id", body.id).single();
    expect(data?.node_id).toBe("house-01");
    expect(data?.voltage).toBeCloseTo(230.5, 1);
  });

  it("rejects a missing bearer token", async () => {
    const res = await POST(
      jsonRequest("/api/ingest", {
        method: "POST",
        body: { node_id: "house-01", voltage: 1, current: 1, power: 1 },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("rejects an invalid device token", async () => {
    const res = await POST(
      jsonRequest("/api/ingest", {
        method: "POST",
        token: "wrong-token",
        body: { node_id: "house-01", voltage: 1, current: 1, power: 1 },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("rejects an unknown node_id", async () => {
    const res = await POST(
      jsonRequest("/api/ingest", {
        method: "POST",
        token: HOUSE_TOKEN,
        body: { node_id: "house-99", voltage: 1, current: 1, power: 1 },
      }),
    );
    expect(res.status).toBe(404);
  });

  it("rejects a payload missing required fields", async () => {
    const res = await POST(
      jsonRequest("/api/ingest", {
        method: "POST",
        token: HOUSE_TOKEN,
        body: { node_id: "house-01", current: 1, power: 1 },
      }),
    );
    expect(res.status).toBe(400);
  });
});
