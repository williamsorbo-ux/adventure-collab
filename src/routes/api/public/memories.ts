import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Memory, iso } from "@/lib/api-schemas/plans";
import { requireParticipant, signedUrls } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/memories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMemories",
        input: z.object({ planId: z.uuid() }),
        output: z.object({ memories: z.array(Memory) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("memories")
            .select("id, uploader_name, storage_path, media_type, caption, created_at")
            .eq("plan_id", input.planId)
            .order("created_at", { ascending: false })
            .limit(300);
          if (error) throw error;
          const urls = await signedUrls(
            supabase,
            "memories",
            data.map((m) => m.storage_path),
          );
          return {
            memories: data.map((m) => ({
              id: m.id,
              uploaderName: m.uploader_name,
              mediaType: m.media_type,
              caption: m.caption,
              url: urls[m.storage_path] ?? null,
              createdAt: iso(m.created_at),
            })),
          };
        },
      }),
      apiPost({
        name: "createMemory",
        input: z.object({
          planId: z.uuid(),
          path: z.string().max(200),
          mediaType: z.enum(["image", "video"]),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const me = await requireParticipant(supabase, input.planId, userId);
          if (!input.path.startsWith(`${input.planId}/`)) throw apiError(400, "Ogiltig fil");
          const { data, error } = await supabase
            .from("memories")
            .insert({
              plan_id: input.planId,
              uploader_name: me.name,
              storage_path: input.path,
              media_type: input.mediaType,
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
