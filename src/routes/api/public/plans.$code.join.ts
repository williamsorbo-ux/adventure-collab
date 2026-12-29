import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { PARTICIPANT_COLORS, profileName } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/plans/$code/join")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "joinPlan",
        input: z.object({ code: z.string() }),
        output: z.object({ participantId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          // Joining with the share code is what makes the caller a member, so it runs with the privileged client.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: plan, error } = await supabaseAdmin
            .from("plans")
            .select("id")
            .eq("share_code", input.code.trim().toLowerCase())
            .maybeSingle();
          if (error) throw error;
          if (!plan) throw apiError(404, "Planen hittades inte");
          const { data: existing, error: existingError } = await supabase
            .from("participants")
            .select("id")
            .eq("plan_id", plan.id)
            .eq("user_id", userId)
            .limit(1)
            .maybeSingle();
          if (existingError) throw existingError;
          if (existing) return { participantId: existing.id };
          const { count, error: countError } = await supabaseAdmin
            .from("participants")
            .select("id", { count: "exact", head: true })
            .eq("plan_id", plan.id);
          if (countError) throw countError;
          const { data, error: insertError } = await supabaseAdmin
            .from("participants")
            .insert({
              plan_id: plan.id,
              user_id: userId,
              name: await profileName(supabase, userId),
              color: PARTICIPANT_COLORS[(count ?? 0) % PARTICIPANT_COLORS.length]!,
            })
            .select("id")
            .single();
          if (insertError) throw insertError;
          return { participantId: data.id };
        },
      }),
    ),
  },
});
