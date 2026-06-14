"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { RelayState, UserRole } from "@/types/domain";

interface RelayToggleProps {
  nodeId: string;
  nodeName: string;
  role: UserRole;
  desiredState: RelayState;
  actualState: RelayState;
}

export default function RelayToggle({ nodeId, nodeName, role, desiredState, actualState }: RelayToggleProps) {
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetState: RelayState = desiredState === "connected" ? "cutoff" : "connected";
  const pending = desiredState !== actualState;

  async function sendCommand() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/relay/${nodeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ desired_state: targetState }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send command");
    } finally {
      setSubmitting(false);
    }
  }

  if (role !== "admin") {
    return (
      <span className="text-xs text-slate-500">
        {actualState === "connected" ? "Connected" : "Cut off"}
      </span>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setConfirming(true)}
        disabled={pending}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          desiredState === "connected"
            ? "bg-red-500/15 text-red-300 hover:bg-red-500/25"
            : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
        }`}
      >
        {pending ? "Pending…" : desiredState === "connected" ? "Cut off" : "Reconnect"}
      </button>

      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl"
            >
              <h3 className="text-base font-semibold text-slate-100">
                {targetState === "cutoff" ? "Cut off power?" : "Reconnect power?"}
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                This will {targetState === "cutoff" ? "disconnect" : "reconnect"} the relay for{" "}
                <span className="font-medium text-slate-200">{nodeName}</span>.
              </p>
              {error && (
                <p className="mt-2 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setConfirming(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  onClick={sendCommand}
                  disabled={submitting}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-950 transition-colors disabled:opacity-60 ${
                    targetState === "cutoff"
                      ? "bg-red-400 hover:bg-red-300"
                      : "bg-emerald-400 hover:bg-emerald-300"
                  }`}
                >
                  {submitting ? "Sending…" : "Confirm"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
