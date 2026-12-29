import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Message, iso } from "@/lib/api-schemas/plans";
import { requireParticipant } from "@/lib/plan-api.server";

const COLUMNS = "id, participant_id, author_name, body, created_at";
const toMessage = (row: {
  id: string;
  participant_id: string | null;
  author_name: string;
  body: string;
  created_at: string;
}) => ({
  id: row.id,
  participantId: row.participant_id,
  authorName: row.author_name,
  body: row.body,
  createdAt: iso(row.created_at),
});

export const Route = createFileRoute("/api/public/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        input: z.object({ planId: z.uuid() }),
        output: z.object({ messages: z.array(Message) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("messages")
            .select(COLUMNS)
            .eq("plan_id", input.planId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(200);
          if (error) throw error;
          return { messages: data.reverse().map(toMessage) };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ planId: z.uuid(), body: z.string().trim().min(1).max(2000) }),
        output: Message,
        handler: async ({ input, supabase, userId }) => {
          const me = await requireParticipant(supabase, input.planId, userId);
          const { data, error } = await supabase
            .from("messages")
            .insert({
              plan_id: input.planId,
              participant_id: me.id,
              author_name: me.name,
              body: input.body,
            })
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return toMessage(data);
        },
      }),
    ),
  },
});
