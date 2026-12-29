import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { CURRENCY_CODES, Expense, Settlement, iso } from "@/lib/api-schemas/plans";
import { requireParticipant } from "@/lib/plan-api.server";

export const Route = createFileRoute("/api/public/expenses")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listExpenses",
        input: z.object({ planId: z.uuid() }),
        output: z.object({ expenses: z.array(Expense), settlements: z.array(Settlement) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("expenses")
            .select(
              "id, payer_id, amount, currency, description, split_mode, created_at, expense_shares(participant_id, percent)",
            )
            .eq("plan_id", input.planId)
            .order("created_at", { ascending: false })
            .limit(500);
          if (error) throw error;
          const { data: settled, error: settledError } = await supabase
            .from("settlements")
            .select("id, from_participant_id, to_participant_id, amount, currency, created_at")
            .eq("plan_id", input.planId)
            .limit(500);
          if (settledError) throw settledError;
          return {
            expenses: data.map((e) => ({
              id: e.id,
              payerId: e.payer_id,
              amount: Number(e.amount),
              currency: e.currency,
              description: e.description,
              splitMode: e.split_mode,
              createdAt: iso(e.created_at),
              shares: e.expense_shares.map((s) => ({
                participantId: s.participant_id,
                percent: Number(s.percent),
              })),
            })),
            settlements: settled.map((s) => ({
              id: s.id,
              fromParticipantId: s.from_participant_id,
              toParticipantId: s.to_participant_id,
              amount: Number(s.amount),
              currency: s.currency,
              createdAt: iso(s.created_at),
            })),
          };
        },
      }),
      apiPost({
        name: "createExpense",
        input: z.object({
          planId: z.uuid(),
          payerId: z.uuid(),
          amount: z.number().positive().max(100000000),
          currency: z.enum(CURRENCY_CODES),
          description: z.string().trim().min(1).max(120),
          splitMode: z.enum(["equal", "percent"]),
          shares: z
            .array(z.object({ participantId: z.uuid(), percent: z.number().min(0).max(100) }))
            .min(1)
            .max(100),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireParticipant(supabase, input.planId, userId);
          if (input.splitMode === "percent") {
            const total = input.shares.reduce((sum, s) => sum + s.percent, 0);
            if (Math.abs(total - 100) > 0.01) throw apiError(400, "Procenten måste bli 100");
          }
          const { data, error } = await supabase
            .from("expenses")
            .insert({
              plan_id: input.planId,
              payer_id: input.payerId,
              amount: input.amount,
              currency: input.currency,
              description: input.description,
              split_mode: input.splitMode,
            })
            .select("id")
            .single();
          if (error) throw error;
          const { error: sharesError } = await supabase.from("expense_shares").insert(
            input.shares.map((s) => ({
              expense_id: data.id,
              participant_id: s.participantId,
              percent: input.splitMode === "percent" ? s.percent : 100 / input.shares.length,
            })),
          );
          if (sharesError) {
            await supabase.from("expenses").delete().eq("id", data.id);
            throw sharesError;
          }
          return { id: data.id };
        },
      }),
    ),
  },
});
