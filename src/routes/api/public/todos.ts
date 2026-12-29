import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { Ok, Todo, iso } from "@/lib/api-schemas/plans";
import { requireParticipant } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/todos")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTodos",
        input: z.object({ planId: z.uuid() }),
        output: z.object({ todos: z.array(Todo) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("todos")
            .select("id, title, done, created_at, todo_assignees(participant_id)")
            .eq("plan_id", input.planId)
            .order("created_at", { ascending: true })
            .limit(500);
          if (error) throw error;
          return {
            todos: data.map((t) => ({
              id: t.id,
              title: t.title,
              done: t.done,
              createdAt: iso(t.created_at),
              assigneeIds: t.todo_assignees.map((a) => a.participant_id),
            })),
          };
        },
      }),
      apiPost({
        name: "createTodo",
        input: z.object({
          planId: z.uuid(),
          title: z.string().trim().min(1).max(140),
          assigneeIds: z.array(z.uuid()).max(50),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const me = await requireParticipant(supabase, input.planId, userId);
          const { data, error } = await supabase
            .from("todos")
            .insert({ plan_id: input.planId, title: input.title, created_by_name: me.name })
            .select("id")
            .single();
          if (error) throw error;
          if (input.assigneeIds.length > 0) {
            const { error: assignError } = await supabase
              .from("todo_assignees")
              .insert(input.assigneeIds.map((id) => ({ todo_id: data.id, participant_id: id })));
            if (assignError) throw assignError;
          }
          return { id: data.id };
        },
      }),
      apiPatch({
        name: "setTodoDone",
        input: z.object({ planId: z.uuid(), todoId: z.uuid(), done: z.boolean() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          await requireParticipant(supabase, input.planId, userId);
          const { error } = await supabase
            .from("todos")
            .update({ done: input.done, done_at: input.done ? new Date().toISOString() : null })
            .eq("id", input.todoId)
            .eq("plan_id", input.planId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
