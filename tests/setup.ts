import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Loads `.env.test` (if present) into process.env without requiring an
 * extra dependency. See supabase/README.md for how to set up a dedicated
 * test Supabase project and populate this file.
 */
const envTestPath = path.resolve(__dirname, "../.env.test");

if (existsSync(envTestPath)) {
  for (const line of readFileSync(envTestPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

/**
 * True once `.env.test` has been populated with a dedicated Supabase test
 * project's credentials and device tokens. Integration tests that need a
 * real database are skipped (not faked) until then.
 */
export const isTestDbConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.DEVICE_TOKEN_HOUSE_01,
);
