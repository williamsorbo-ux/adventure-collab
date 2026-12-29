import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { CURRENCY_CODES } from "@/lib/api-schemas/plans";
import { requireParticipant } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/settlements")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createSettlement",
        input: z.object({
          planId: z.uuid(),
          fromParticipantId: z.uuid(),
          toParticipantId: z.uuid(),
          amount: z.number().positive().max(100000000),
          currency: z.enum(CURRENCY_CODES),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireParticipant(supabase, input.planId, userId);
          const { data, error } = await supabase
            .from("settlements")
            .insert({
              plan_id: input.planId,
              from_participant_id: input.fromParticipantId,
              to_participant_id: input.toParticipantId,
              amount: input.amount,
              currency: input.currency,
            })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
