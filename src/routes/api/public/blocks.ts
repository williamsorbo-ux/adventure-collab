import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/plans";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "blockParticipant",
        input: z.object({ participantId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("user_blocks")
            .upsert(
              { blocker_id: userId, blocked_participant_id: input.participantId },
              { onConflict: "blocker_id,blocked_participant_id", ignoreDuplicates: true },
            );
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiDelete({
        name: "unblockParticipant",
        input: z.object({ participantId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("user_blocks")
            .delete()
            .eq("blocker_id", userId)
            .eq("blocked_participant_id", input.participantId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
