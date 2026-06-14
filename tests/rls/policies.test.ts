import { describe, it, expect, beforeAll } from "vitest";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { isTestDbConfigured } from "../setup";

/**
 * These tests exercise Row Level Security directly against the policies in
 * supabase/schema.sql, using real authenticated sessions for a viewer and an
 * admin test user. Configure TEST_VIEWER_EMAIL/PASSWORD and
 * TEST_ADMIN_EMAIL/PASSWORD in .env.test — see supabase/README.md.
 */
const hasTestUsers = Boolean(
  process.env.TEST_VIEWER_EMAIL && process.env.TEST_VIEWER_PASSWORD &&
    process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD,
);

function anonClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

describe.skipIf(!isTestDbConfigured || !hasTestUsers)("Row Level Security", () => {
  let viewer: ReturnType<typeof anonClient>;
  let admin: ReturnType<typeof anonClient>;

  beforeAll(async () => {
    viewer = anonClient();
    admin = anonClient();

    await viewer.auth.signInWithPassword({
      email: process.env.TEST_VIEWER_EMAIL!,
      password: process.env.TEST_VIEWER_PASSWORD!,
    });
    await admin.auth.signInWithPassword({
      email: process.env.TEST_ADMIN_EMAIL!,
      password: process.env.TEST_ADMIN_PASSWORD!,
    });
  });

  it("authenticated users can read nodes, readings, relay_commands, relay_status", async () => {
    for (const table of ["nodes", "readings", "relay_commands", "relay_status"] as const) {
      const { error } = await viewer.from(table).select("*").limit(1);
      expect(error).toBeNull();
    }
  });

  it("a viewer/anon client cannot insert readings (bypassed only by service role)", async () => {
    const { error } = await viewer
      .from("readings")
      .insert({ node_id: "house-01", voltage: 1, current: 1, power: 1 });
    expect(error).not.toBeNull();
  });

  it("a viewer cannot update relay_commands", async () => {
    const { error } = await viewer
      .from("relay_commands")
      .update({ desired_state: "cutoff" })
      .eq("node_id", "house-01");
    // RLS silently filters rows rather than erroring; assert no rows changed.
    expect(error).toBeNull();

    const verify = await createAdminClient()
      .from("relay_commands")
      .select("desired_state")
      .eq("node_id", "house-01")
      .single();
    expect(verify.data?.desired_state).not.toBe("cutoff");
  });

  it("an admin can update relay_commands", async () => {
    const { error } = await admin
      .from("relay_commands")
      .update({ desired_state: "connected" })
      .eq("node_id", "house-01");
    expect(error).toBeNull();

    const verify = await createAdminClient()
      .from("relay_commands")
      .select("desired_state")
      .eq("node_id", "house-01")
      .single();
    expect(verify.data?.desired_state).toBe("connected");
  });
});
