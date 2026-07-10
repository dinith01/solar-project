"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sun } from "lucide-react";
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
      <header className="sticky top-0 z-10 border-b border-amber-900/30 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <motion.div
              className="relative flex items-center justify-center"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="absolute inline-block h-5 w-5 rounded-full bg-amber-400/20 blur-sm" />
              <Sun size={18} className="relative text-amber-400" strokeWidth={2} />
            </motion.div>
            <h1 className="bg-gradient-to-r from-amber-400 to-orange-300 bg-clip-text text-lg font-semibold text-transparent">
              Solar Grid Monitor
            </h1>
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
