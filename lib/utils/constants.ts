import type { RelayState } from "@/types/domain";


export const NODE_IDS = {
  GENERATION: "gen-01",
  HOUSE_1: "house-01",
  HOUSE_2: "house-02",
  HOUSE_3: "house-03",
} as const;

export const GENERATION_NODE_IDS: string[] = [
  NODE_IDS.HOUSE_1,
  NODE_IDS.HOUSE_2,
];

export const DEMAND_NODE_IDS: string[] = [
  NODE_IDS.HOUSE_3,
];

export const HOUSE_NODE_IDS: string[] = [
  NODE_IDS.HOUSE_1,
  NODE_IDS.HOUSE_2,
  NODE_IDS.HOUSE_3,
];

/** A node is considered "stale" (offline) if no reading arrived within this window. */
export const STALE_AFTER_MS = 30_000;

/** Max number of points kept in the live power chart. */
export const CHART_MAX_POINTS = 50;

export const RELAY_STATES: { CONNECTED: RelayState; CUTOFF: RelayState } = {
  CONNECTED: "connected",
  CUTOFF: "cutoff",
};