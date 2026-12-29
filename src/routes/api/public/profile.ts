import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Ok, Profile } from "@/lib/api-schemas/plans";
import { signedUrls } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("display_name, avatar_path")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!data) {
            const { error: insertError } = await supabase.from("profiles").insert({ id: userId });
            if (insertError) throw insertError;
            return { displayName: "", avatarUrl: null };
          }
          const urls = await signedUrls(supabase, "avatars", data.avatar_path ? [data.avatar_path] : []);
          return {
            displayName: data.display_name,
            avatarUrl: data.avatar_path ? (urls[data.avatar_path] ?? null) : null,
          };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({
          displayName: z.string().trim().min(1).max(60).optional(),
          avatarPath: z.string().max(200).optional(),
        }),
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          if (input.avatarPath !== undefined && !input.avatarPath.startsWith(`${userId}/`)) {
            throw apiError(403, "Ogiltig bild");
          }
          const patch: { id: string; display_name?: string; avatar_path?: string } = { id: userId };
          if (input.displayName !== undefined) patch.display_name = input.displayName;
          if (input.avatarPath !== undefined) patch.avatar_path = input.avatarPath;
          const { data, error } = await supabase
            .from("profiles")
            .upsert(patch)
            .select("display_name, avatar_path")
            .single();
          if (error) throw error;
          if (input.displayName !== undefined) {
            const { error: nameError } = await supabase
              .from("participants")
              .update({ name: input.displayName })
              .eq("user_id", userId);
            if (nameError) throw nameError;
          }
          const urls = await signedUrls(supabase, "avatars", data.avatar_path ? [data.avatar_path] : []);
          return {
            displayName: data.display_name,
            avatarUrl: data.avatar_path ? (urls[data.avatar_path] ?? null) : null,
          };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: Ok,
        handler: async ({ supabase, userId }) => {
          const { data: files } = await supabase.storage.from("avatars").list(userId);
          if (files && files.length > 0) {
            await supabase.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));
          }
          const { error: unlinkError } = await supabase
            .from("participants")
            .update({ user_id: null })
            .eq("user_id", userId);
          if (unlinkError) throw unlinkError;
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
