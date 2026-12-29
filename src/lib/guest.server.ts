// Web guests have no account: the plan's share code is what lets them in. Every operation resolves the plan
// from that code and only touches rows of that plan. The database itself is closed to callers without an account.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const db = () => supabaseAdmin;

export function ok<T>(result: { data: T; error: unknown }): NonNullable<T> {
  if (result.error || result.data == null) {
    console.error(result.error);
    throw new Error("Något gick fel");
  }
  return result.data as NonNullable<T>;
}

export function done(result: { error: unknown }) {
  if (result.error) {
    console.error(result.error);
    throw new Error("Något gick fel");
  }
}

export async function findPlan(code: string) {
  const { data, error } = await supabaseAdmin.from("plans").select("*").eq("share_code", code).maybeSingle();
  if (error) {
    console.error(error);
    throw new Error("Något gick fel");
  }
  return data;
}

export async function requirePlan(code: string) {
  const plan = await findPlan(code);
  if (!plan) throw new Error("Planen hittades inte");
  return plan;
}

/** Rejects ids that do not belong to the plan the share code opened. */
export async function assertInPlan(
  table: "participants" | "expenses" | "todos" | "memories",
  planId: string,
  ids: string[],
) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return;
  const { data, error } = await supabaseAdmin.from(table).select("id").eq("plan_id", planId).in("id", unique);
  if (error || (data?.length ?? 0) !== unique.length) throw new Error("Hör inte till planen");
}
