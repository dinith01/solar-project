export function formatVoltage(value: number): string {
  return `${value.toFixed(1)} V`;
}

export function formatCurrent(value: number): string {
  return `${value.toFixed(2)} A`;
}

export function formatPower(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(2)} kW`;
  }
  return `${value.toFixed(1)} W`;
}

export function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function isStale(iso: string | null, staleAfterMs: number): boolean {
  if (!iso) return true;
  return Date.now() - new Date(iso).getTime() > staleAfterMs;
}
