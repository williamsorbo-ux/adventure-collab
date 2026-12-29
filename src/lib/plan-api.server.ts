import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { apiError } from "./api-route";

type Client = SupabaseClient<Database>;

/** The caller's own participant in a plan; only members may write to it. */
export async function requireParticipant(supabase: Client, planId: string, userId: string) {
  const { data, error } = await supabase
    .from("participants")
    .select("id, name")
    .eq("plan_id", planId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(403, "Du är inte med i den här planen");
  return data;
}

export async function profileName(supabase: Client, userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.display_name.trim() || "Resenär";
}

export async function signedUrls(supabase: Client, bucket: "avatars" | "memories", paths: string[]) {
  const map: Record<string, string> = {};
  if (paths.length === 0) return map;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(paths, 3600);
  if (error) throw error;
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
  }
  return map;
}

export function makeShareCode(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export const PARTICIPANT_COLORS = [
  "#2F5D50",
  "#D9825B",
  "#6B8F71",
  "#C9A227",
  "#8C5E58",
  "#4F7CAC",
  "#B5576B",
  "#7A8450",
];
