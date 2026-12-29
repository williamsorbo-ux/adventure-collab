import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PLAN_COLUMNS, Plan, toPlan } from "@/lib/api-schemas/plans";
import { PARTICIPANT_COLORS, makeShareCode, profileName } from "@/lib/plan-api.server";

const TYPE_LABELS: Record<string, string> = {
  resa: "Resa",
  event: "Event",
  helg: "Helg",
  annat: "Plan",
  kompisresa: "Kompisresa",
  svensexa: "Svensexa",
  mohippa: "Möhippa",
  skidresa: "Skidresa",
  sportresa: "Sportresa",
};

export const Route = createFileRoute("/api/public/plans")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyPlans",
        output: z.object({ plans: z.array(Plan) }),
        handler: async ({ supabase, userId }) => {
          const { data: mine, error: mineError } = await supabase
            .from("participants")
            .select("plan_id")
            .eq("user_id", userId)
            .limit(200);
          if (mineError) throw mineError;
          const ids = [...new Set(mine.map((m) => m.plan_id))];
          if (ids.length === 0) return { plans: [] };
          const { data, error } = await supabase
            .from("plans")
            .select(PLAN_COLUMNS)
            .in("id", ids)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return { plans: data.map(toPlan) };
        },
      }),
      apiPost({
        name: "createPlan",
        input: z.object({
          planType: z.enum(["resa", "event", "helg", "annat"]),
          subcategory: z.enum(["kompisresa", "svensexa", "mohippa", "skidresa", "sportresa"]).nullable(),
          title: z.string().trim().max(80).optional(),
          destination: z.string().trim().min(1).max(80),
          startDate: z.iso.date().nullable(),
          endDate: z.iso.date().nullable(),
        }),
        output: Plan,
        handler: async ({ input, supabase, userId }) => {
          const label = TYPE_LABELS[input.subcategory ?? input.planType] ?? "Plan";
          // The creator is not a member until the participant row exists, so both rows are written with the
          // privileged client after sign-in was verified.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("plans")
            .insert({
              share_code: makeShareCode(),
              plan_type: input.planType,
              subcategory: input.planType === "resa" ? input.subcategory : null,
              title: input.title || `${label} till ${input.destination}`,
              destination: input.destination,
              start_date: input.startDate,
              end_date: input.endDate,
            })
            .select(PLAN_COLUMNS)
            .single();
          if (error) throw error;
          const { error: joinError } = await supabaseAdmin.from("participants").insert({
            plan_id: data.id,
            user_id: userId,
            name: await profileName(supabase, userId),
            color: PARTICIPANT_COLORS[0]!,
          });
          if (joinError) throw joinError;
          return toPlan(data);
        },
      }),
    ),
  },
});
