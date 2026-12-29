import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PLAN_COLUMNS, Participant, Plan, toPlan } from "@/lib/api-schemas/plans";
import { signedUrls } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/plans/$code")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPlan",
        input: z.object({ code: z.string() }),
        output: z.object({
          plan: Plan,
          shareUrl: z.string(),
          participants: z.array(Participant),
          meParticipantId: z.uuid().nullable(),
          blockedParticipantIds: z.array(z.uuid()),
        }),
        handler: async ({ input, supabase, userId, request }) => {
          const code = input.code.trim().toLowerCase();
          // The share code is what lets a signed-in person see a plan before joining it.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: plan, error } = await supabaseAdmin
            .from("plans")
            .select(PLAN_COLUMNS)
            .eq("share_code", code)
            .maybeSingle();
          if (error) throw error;
          if (!plan) throw apiError(404, "Planen hittades inte");
          const { data: people, error: peopleError } = await supabase
            .from("participants")
            .select("id, name, color, user_id")
            .eq("plan_id", plan.id)
            .order("created_at", { ascending: true });
          if (peopleError) throw peopleError;
          const userIds = people.flatMap((p) => (p.user_id ? [p.user_id] : []));
          const avatarByUser: Record<string, string> = {};
          if (userIds.length > 0) {
            const { data: profiles, error: profilesError } = await supabase
              .from("profiles")
              .select("id, avatar_path")
              .in("id", userIds);
            if (profilesError) throw profilesError;
            const paths = profiles.flatMap((p) => (p.avatar_path ? [p.avatar_path] : []));
            const urls = await signedUrls(supabase, "avatars", paths);
            for (const p of profiles) {
              const url = p.avatar_path ? urls[p.avatar_path] : undefined;
              if (url) avatarByUser[p.id] = url;
            }
          }
          const { data: blocks, error: blocksError } = await supabase
            .from("user_blocks")
            .select("blocked_participant_id")
            .eq("blocker_id", userId);
          if (blocksError) throw blocksError;
          const ids = new Set(people.map((p) => p.id));
          return {
            plan: toPlan(plan),
            shareUrl: `${(process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin).replace(/\/+$/, "")}/p/${plan.share_code}`,
            participants: people.map((p) => ({
              id: p.id,
              name: p.name,
              color: p.color,
              avatarUrl: p.user_id ? (avatarByUser[p.user_id] ?? null) : null,
            })),
            meParticipantId: people.find((p) => p.user_id === userId)?.id ?? null,
            blockedParticipantIds: blocks
              .map((b) => b.blocked_participant_id)
              .filter((id) => ids.has(id)),
          };
        },
      }),
    ),
  },
});
