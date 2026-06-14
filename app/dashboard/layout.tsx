import { redirect } from "next/navigation";
import { getSessionWithRole } from "@/lib/auth/getSession";
import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionWithRole();
  if (!session) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: nodes } = await supabase
    .from("nodes")
    .select("id, name, type, has_relay, created_at")
    .order("type", { ascending: true })
    .order("id", { ascending: true });

  return (
    <DashboardShell email={session.user.email ?? ""} role={session.role} nodes={nodes ?? []}>
      {children}
    </DashboardShell>
  );
}
