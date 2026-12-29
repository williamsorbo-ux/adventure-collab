import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { requireParticipant } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/memories/upload")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createMemoryUpload",
        input: z.object({
          planId: z.uuid(),
          extension: z.enum(["jpg", "jpeg", "png", "webp", "heic", "mp4", "mov"]),
        }),
        output: z.object({ path: z.string(), uploadUrl: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          await requireParticipant(supabase, input.planId, userId);
          const path = `${input.planId}/${crypto.randomUUID()}.${input.extension}`;
          const { data, error } = await supabase.storage.from("memories").createSignedUploadUrl(path);
          if (error) throw error;
          return { path, uploadUrl: data.signedUrl };
        },
      }),
    ),
  },
});
