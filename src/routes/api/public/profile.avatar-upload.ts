import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/profile/avatar-upload")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createAvatarUpload",
        input: z.object({ extension: z.enum(["jpg", "jpeg", "png", "webp", "heic"]) }),
        output: z.object({ path: z.string(), uploadUrl: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const path = `${userId}/${crypto.randomUUID()}.${input.extension}`;
          const { data, error } = await supabase.storage.from("avatars").createSignedUploadUrl(path);
          if (error) throw error;
          return { path, uploadUrl: data.signedUrl };
        },
      }),
    ),
  },
});
