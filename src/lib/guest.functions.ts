import { createServerFn } from "@tanstack/react-start";
import { z } from "zod/v4";

import { assertInPlan, db, done, findPlan, ok, requirePlan } from "./guest.server";
import { PARTICIPANT_COLORS, makeShareCode } from "./plan-api.server";

const code = z.string().trim().toLowerCase().min(4).max(32);
const id = z.uuid();
const currency = z.enum(["SEK", "EUR", "USD", "CZK", "NOK", "DKK", "GBP"]);
const check =
  <S extends z.ZodType>(schema: S) =>
  (input: unknown): z.output<S> =>
    schema.parse(input);
const onlyCode = check(z.object({ code }));

export const getPlanFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => findPlan(data.code));

export const listParticipantsFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(
      await db()
        .from("participants")
        .select("id, plan_id, name, color, created_at")
        .eq("plan_id", plan.id)
        .order("created_at", { ascending: true }),
    );
  });

export const listMessagesFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(await db().from("messages").select("*").eq("plan_id", plan.id).order("created_at", { ascending: true }));
  });

export const listExpensesFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(
      await db()
        .from("expenses")
        .select("*, expense_shares(*)")
        .eq("plan_id", plan.id)
        .order("created_at", { ascending: false }),
    );
  });

export const listSettlementsFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(await db().from("settlements").select("*").eq("plan_id", plan.id));
  });

export const listMemoriesFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(await db().from("memories").select("*").eq("plan_id", plan.id).order("created_at", { ascending: false }));
  });

export const listTodosFn = createServerFn({ method: "POST" })
  .inputValidator(onlyCode)
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    return ok(
      await db()
        .from("todos")
        .select("*, todo_assignees(*)")
        .eq("plan_id", plan.id)
        .order("created_at", { ascending: true }),
    );
  });

export const signMemoryUrlsFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, paths: z.array(z.string().max(200)).max(300) })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    const paths = data.paths.filter((p) => p.startsWith(`${plan.id}/`));
    const map: Record<string, string> = {};
    if (paths.length === 0) return map;
    const signed = ok(await db().storage.from("memories").createSignedUrls(paths, 3600));
    for (const item of signed) if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
    return map;
  });

export const createPlanFn = createServerFn({ method: "POST" })
  .inputValidator(
    check(
      z.object({
        planType: z.enum(["resa", "event", "helg", "annat"]),
        subcategory: z.enum(["kompisresa", "svensexa", "mohippa", "skidresa", "sportresa"]).nullable(),
        title: z.string().trim().min(1).max(120),
        destination: z.string().trim().min(1).max(80),
        startDate: z.iso.date(),
        endDate: z.iso.date(),
        name: z.string().trim().min(2).max(40),
      }),
    ),
  )
  .handler(async ({ data }) => {
    const plan = ok(
      await db()
        .from("plans")
        .insert({
          share_code: makeShareCode(),
          plan_type: data.planType,
          subcategory: data.subcategory,
          title: data.title,
          destination: data.destination,
          start_date: data.startDate,
          end_date: data.endDate,
        })
        .select()
        .single(),
    );
    const participant = ok(
      await db()
        .from("participants")
        .insert({ plan_id: plan.id, name: data.name, color: PARTICIPANT_COLORS[0]! })
        .select("id, plan_id, name, color, created_at")
        .single(),
    );
    return { plan, participant };
  });

export const joinPlanFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, name: z.string().trim().min(2).max(40) })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    const { count } = await db().from("participants").select("id", { count: "exact", head: true }).eq("plan_id", plan.id);
    return ok(
      await db()
        .from("participants")
        .insert({
          plan_id: plan.id,
          name: data.name,
          color: PARTICIPANT_COLORS[(count ?? 0) % PARTICIPANT_COLORS.length]!,
        })
        .select("id, plan_id, name, color, created_at")
        .single(),
    );
  });

export const sendMessageFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, participantId: id, body: z.string().trim().min(1).max(2000) })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    const author = ok(
      await db().from("participants").select("id, name").eq("plan_id", plan.id).eq("id", data.participantId).maybeSingle(),
    );
    done(
      await db()
        .from("messages")
        .insert({ plan_id: plan.id, participant_id: author.id, author_name: author.name, body: data.body }),
    );
    return { ok: true };
  });

export const addExpenseFn = createServerFn({ method: "POST" })
  .inputValidator(
    check(
      z.object({
        code,
        payerId: id,
        amount: z.number().positive().max(1_000_000_000),
        currency,
        description: z.string().trim().min(1).max(200),
        splitMode: z.enum(["equal", "percent"]),
        shares: z.array(z.object({ participantId: id, percent: z.number().min(0).max(100) })).min(1).max(100),
      }),
    ),
  )
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    await assertInPlan("participants", plan.id, [data.payerId, ...data.shares.map((s) => s.participantId)]);
    const expense = ok(
      await db()
        .from("expenses")
        .insert({
          plan_id: plan.id,
          payer_id: data.payerId,
          amount: data.amount,
          currency: data.currency,
          description: data.description,
          split_mode: data.splitMode,
        })
        .select("id")
        .single(),
    );
    const { error } = await db()
      .from("expense_shares")
      .insert(data.shares.map((s) => ({ expense_id: expense.id, participant_id: s.participantId, percent: s.percent })));
    if (error) {
      await db().from("expenses").delete().eq("id", expense.id);
      done({ error });
    }
    return { ok: true };
  });

export const removeExpenseFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, id })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    done(await db().from("expenses").delete().eq("plan_id", plan.id).eq("id", data.id));
    return { ok: true };
  });

export const addSettlementFn = createServerFn({ method: "POST" })
  .inputValidator(
    check(z.object({ code, fromId: id, toId: id, amount: z.number().positive().max(1_000_000_000), currency })),
  )
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    await assertInPlan("participants", plan.id, [data.fromId, data.toId]);
    done(
      await db().from("settlements").insert({
        plan_id: plan.id,
        from_participant_id: data.fromId,
        to_participant_id: data.toId,
        amount: data.amount,
        currency: data.currency,
      }),
    );
    return { ok: true };
  });

export const addTodoFn = createServerFn({ method: "POST" })
  .inputValidator(
    check(
      z.object({
        code,
        title: z.string().trim().min(2).max(140),
        createdByName: z.string().trim().max(60).nullable(),
        assignees: z.array(id).max(100),
      }),
    ),
  )
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    await assertInPlan("participants", plan.id, data.assignees);
    const todo = ok(
      await db()
        .from("todos")
        .insert({ plan_id: plan.id, title: data.title, created_by_name: data.createdByName })
        .select("id")
        .single(),
    );
    if (data.assignees.length > 0) {
      done(
        await db()
          .from("todo_assignees")
          .insert([...new Set(data.assignees)].map((participantId) => ({ todo_id: todo.id, participant_id: participantId }))),
      );
    }
    return { ok: true };
  });

export const setTodoDoneFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, id, done: z.boolean() })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    done(
      await db()
        .from("todos")
        .update({ done: data.done, done_at: data.done ? new Date().toISOString() : null })
        .eq("plan_id", plan.id)
        .eq("id", data.id),
    );
    return { ok: true };
  });

export const toggleAssigneeFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, todoId: id, participantId: id })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    await assertInPlan("todos", plan.id, [data.todoId]);
    await assertInPlan("participants", plan.id, [data.participantId]);
    const { data: existing } = await db()
      .from("todo_assignees")
      .select("id")
      .eq("todo_id", data.todoId)
      .eq("participant_id", data.participantId);
    if (existing && existing.length > 0) {
      done(await db().from("todo_assignees").delete().in("id", existing.map((e) => e.id)));
    } else {
      done(await db().from("todo_assignees").insert({ todo_id: data.todoId, participant_id: data.participantId }));
    }
    return { ok: true };
  });

export const removeTodoFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, id })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    done(await db().from("todos").delete().eq("plan_id", plan.id).eq("id", data.id));
    return { ok: true };
  });

export const createMemoryUploadFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, extension: z.string().regex(/^[a-zA-Z0-9]{1,5}$/) })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    const path = `${plan.id}/${crypto.randomUUID()}.${data.extension.toLowerCase()}`;
    const signed = ok(await db().storage.from("memories").createSignedUploadUrl(path));
    return { path, token: signed.token };
  });

export const addMemoryFn = createServerFn({ method: "POST" })
  .inputValidator(
    check(z.object({ code, participantId: id, path: z.string().max(200), mediaType: z.enum(["image", "video"]) })),
  )
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    if (!data.path.startsWith(`${plan.id}/`)) throw new Error("Ogiltig fil");
    const uploader = ok(
      await db().from("participants").select("id, name").eq("plan_id", plan.id).eq("id", data.participantId).maybeSingle(),
    );
    done(
      await db().from("memories").insert({
        plan_id: plan.id,
        participant_id: uploader.id,
        uploader_name: uploader.name,
        storage_path: data.path,
        media_type: data.mediaType,
      }),
    );
    return { ok: true };
  });

export const removeMemoryFn = createServerFn({ method: "POST" })
  .inputValidator(check(z.object({ code, id })))
  .handler(async ({ data }) => {
    const plan = await requirePlan(data.code);
    const memory = ok(
      await db().from("memories").select("id, storage_path").eq("plan_id", plan.id).eq("id", data.id).maybeSingle(),
    );
    await db().storage.from("memories").remove([memory.storage_path]);
    done(await db().from("memories").delete().eq("id", memory.id));
    return { ok: true };
  });
