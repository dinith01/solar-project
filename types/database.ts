import type { Node, Reading, RelayCommand, RelayStatus, Profile } from "./domain";

/**
 * Hand-written Supabase Database type covering the tables used by this app.
 * Can be replaced later with `supabase gen types typescript`.
 */
export interface Database {
  public: {
    Tables: {
      nodes: {
        Row: Node & { device_token: string };
        Insert: Partial<Node> & { id: string; name: string; type: Node["type"]; device_token: string };
        Update: Partial<Node>;
        Relationships: [];
      };
      readings: {
        Row: Reading;
        Insert: Omit<Reading, "id" | "recorded_at"> & { recorded_at?: string };
        Update: Partial<Reading>;
        Relationships: [];
      };
      relay_commands: {
        Row: RelayCommand;
        Insert: Partial<RelayCommand> & { node_id: string };
        Update: Partial<RelayCommand>;
        Relationships: [];
      };
      relay_status: {
        Row: RelayStatus;
        Insert: Partial<RelayStatus> & { node_id: string };
        Update: Partial<RelayStatus>;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string; email: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
