import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/domain";
import type { User } from "@supabase/supabase-js";

export interface SessionWithRole {
  user: User;
  role: UserRole;
}

/**
 * Returns the current authenticated user plus their app role (from
 * `profiles`), or `null` if there is no session. Defaults to "viewer"
 * if a profile row doesn't exist yet for some reason.
 */
export async function getSessionWithRole(): Promise<SessionWithRole | null> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return { user, role: profile?.role ?? "viewer" };
}
