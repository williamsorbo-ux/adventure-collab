import { z } from "zod/v4";

const Timestamp = z.iso.datetime({ offset: true });
export const iso = (value: string) => new Date(value).toISOString();

export const CURRENCY_CODES = ["SEK", "EUR", "USD", "CZK", "NOK", "DKK", "GBP"] as const;

export const Plan = z.object({
  id: z.uuid(),
  shareCode: z.string(),
  planType: z.string(),
  subcategory: z.string().nullable(),
  title: z.string(),
  destination: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  createdAt: Timestamp,
});

export const PLAN_COLUMNS =
  "id, share_code, plan_type, subcategory, title, destination, start_date, end_date, created_at";

export interface PlanRow {
  id: string;
  share_code: string;
  plan_type: string;
  subcategory: string | null;
  title: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export const toPlan = (row: PlanRow) => ({
  id: row.id,
  shareCode: row.share_code,
  planType: row.plan_type,
  subcategory: row.subcategory,
  title: row.title,
  destination: row.destination,
  startDate: row.start_date,
  endDate: row.end_date,
  createdAt: iso(row.created_at),
});

export const Participant = z.object({
  id: z.uuid(),
  name: z.string(),
  color: z.string(),
  avatarUrl: z.string().nullable(),
});

export const Profile = z.object({
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
});

export const Message = z.object({
  id: z.uuid(),
  participantId: z.uuid().nullable(),
  authorName: z.string(),
  body: z.string(),
  createdAt: Timestamp,
});

export const Expense = z.object({
  id: z.uuid(),
  payerId: z.uuid(),
  amount: z.number(),
  currency: z.string(),
  description: z.string(),
  splitMode: z.string(),
  createdAt: Timestamp,
  shares: z.array(z.object({ participantId: z.uuid(), percent: z.number() })),
});

export const Settlement = z.object({
  id: z.uuid(),
  fromParticipantId: z.uuid(),
  toParticipantId: z.uuid(),
  amount: z.number(),
  currency: z.string(),
  createdAt: Timestamp,
});

export const Todo = z.object({
  id: z.uuid(),
  title: z.string(),
  done: z.boolean(),
  createdAt: Timestamp,
  assigneeIds: z.array(z.uuid()),
});

export const Memory = z.object({
  id: z.uuid(),
  uploaderName: z.string(),
  mediaType: z.string(),
  caption: z.string().nullable(),
  url: z.string().nullable(),
  createdAt: Timestamp,
});

export const Ok = z.object({ ok: z.boolean() });
