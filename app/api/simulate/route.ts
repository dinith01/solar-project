import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NODE_IDS } from "@/lib/utils/constants";

/**
 * POST /api/simulate
 *
 * Dev-only convenience endpoint: inserts one randomized reading for each
 * node (generation + 3 houses), roughly mimicking solar output and house
 * demand. Disabled in production.
 */
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ ok: false, error: "Disabled in production" }, { status: 403 });
  }

  const admin = createAdminClient();

  const generationVoltage = 230 + (Math.random() - 0.5) * 4;
  const generationCurrent = 8 + Math.random() * 4;
  const generationPower = generationVoltage * generationCurrent;

  const rows = [
    {
      node_id: NODE_IDS.GENERATION,
      voltage: generationVoltage,
      current: generationCurrent,
      power: generationPower,
    },
    ...[NODE_IDS.HOUSE_1, NODE_IDS.HOUSE_2, NODE_IDS.HOUSE_3].map((node_id) => {
      const voltage = 228 + (Math.random() - 0.5) * 6;
      const current = 1 + Math.random() * 3;
      return { node_id, voltage, current, power: voltage * current };
    }),
  ];

  const { error } = await admin.from("readings").insert(rows);

  if (error) {
    return NextResponse.json({ ok: false, error: "Failed to insert readings" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, inserted: rows.length });
}
