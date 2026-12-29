import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/plans";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportContent",
        input: z.object({
          planId: z.uuid(),
          contentType: z.enum(["message", "memory"]),
          contentId: z.uuid(),
          reason: z.string().trim().max(500).optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("content_reports").insert({
            reporter_id: userId,
            plan_id: input.planId,
            content_type: input.contentType,
            content_id: input.contentId,
            reason: input.reason ?? "",
          });
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
