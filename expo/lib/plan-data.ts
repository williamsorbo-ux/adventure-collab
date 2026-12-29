import { useGlobalSearchParams } from "expo-router";

import { type GetPlanOutput, getPlan } from "./api.gen";
import { useQuery } from "./query";

export const planKey = (code: string) => `plan:${code}`;

/** The plan every tab of a plan screen shows, loaded once and shared between them. */
export function usePlan() {
  const params = useGlobalSearchParams<{ code?: string }>();
  const code = (params.code ?? "").toLowerCase();
  const query = useQuery<GetPlanOutput>(code ? planKey(code) : null, () => getPlan({ code }));
  const data = query.data;
  const me = data?.participants.find((p) => p.id === data.meParticipantId) ?? null;
  return { code, ...query, me };
}
