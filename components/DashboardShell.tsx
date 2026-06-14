"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import type { Node, UserRole } from "@/types/domain";

interface DashboardShellProps {
  email: string;
  role: UserRole;
  nodes: Node[];
  children: React.ReactNode;
}

export default function DashboardShell({ email, role, children }: DashboardShellProps) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <motion.span
              className="inline-block h-3 w-3 rounded-full bg-emerald-400"
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <h1 className="text-lg font-semibold text-slate-50">Solar Grid Monitor</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-400 sm:inline">{email}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                role === "admin"
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-slate-700/50 text-slate-300"
              }`}
            >
              {role === "admin" ? "Admin" : "Viewer"}
            </span>
            <button
              onClick={handleSignOut}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
