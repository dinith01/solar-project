export type NodeType = "generation" | "house";

export type RelayState = "connected" | "cutoff";

export type UserRole = "viewer" | "admin";

export type Node = {
  id: string;
  name: string;
  type: NodeType;
  has_relay: boolean;
  created_at: string;
};

export type Reading = {
  id: number;
  node_id: string;
  voltage: number;
  current: number;
  power: number;
  recorded_at: string;
};

export type RelayCommand = {
  node_id: string;
  desired_state: RelayState;
  updated_at: string;
  updated_by: string | null;
};

export type RelayStatus = {
  node_id: string;
  actual_state: RelayState;
  last_reported_at: string | null;
};

export type Profile = {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
};
