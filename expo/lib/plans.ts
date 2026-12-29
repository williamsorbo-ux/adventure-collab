import type { GetPlanOutput, ListExpensesOutput } from "./api.gen";

export type Plan = GetPlanOutput["plan"];
export type Participant = GetPlanOutput["participants"][number];
export type Expense = ListExpensesOutput["expenses"][number];
export type Settlement = ListExpensesOutput["settlements"][number];

export const CURRENCIES = ["SEK", "EUR", "USD", "CZK", "NOK", "DKK", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PLAN_TYPES = [
  { id: "resa", label: "Resa", hint: "Flera dagar, ny destination", symbol: "airplane" },
  { id: "event", label: "Event", hint: "Konsert, fest, match", symbol: "calendar" },
  { id: "helg", label: "Helg", hint: "Kort och intensivt", symbol: "clock" },
  { id: "annat", label: "Annat", hint: "Ni bestämmer formen", symbol: "sparkles" },
] as const;
export type PlanTypeId = (typeof PLAN_TYPES)[number]["id"];

export const TRIP_SUBCATEGORIES = [
  { id: "kompisresa", label: "Kompisresa" },
  { id: "svensexa", label: "Svensexa" },
  { id: "mohippa", label: "Möhippa" },
  { id: "skidresa", label: "Skidresa" },
  { id: "sportresa", label: "Sportresa" },
] as const;
export type SubcategoryId = (typeof TRIP_SUBCATEGORIES)[number]["id"];

export function typeLabel(plan: Pick<Plan, "planType" | "subcategory">): string {
  return (
    TRIP_SUBCATEGORIES.find((s) => s.id === plan.subcategory)?.label ??
    PLAN_TYPES.find((t) => t.id === plan.planType)?.label ??
    "Plan"
  );
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("sv-SE", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Accepts "1 250,50", "1250.5" and a trailing unit; returns null when it is not an amount. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[^\d.,-]/g, "").replace(/,/g, ".");
  if (!cleaned) return null;
  const parts = cleaned.split(".");
  const normalized = parts.length > 1 ? `${parts.slice(0, -1).join("")}.${parts[parts.length - 1]}` : cleaned;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function dateKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function daysUntil(date: string | null, now: Date = new Date()): number | null {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function nightsBetween(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  const nights = Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000);
  return nights >= 0 ? nights : null;
}

const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export function formatDate(date: string | null): string {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
}

export interface Debt {
  from: string;
  to: string;
  amount: number;
  currency: string;
}

type ExpenseLike = Pick<Expense, "payerId" | "amount" | "currency" | "splitMode" | "shares">;
type SettlementLike = Pick<Settlement, "fromParticipantId" | "toParticipantId" | "amount" | "currency">;

function shareOf(e: ExpenseLike): { participantId: string; amount: number }[] {
  if (e.shares.length === 0) return [];
  if (e.splitMode === "percent") {
    const total = e.shares.reduce((sum, s) => sum + s.percent, 0) || 100;
    return e.shares.map((s) => ({ participantId: s.participantId, amount: (e.amount * s.percent) / total }));
  }
  return e.shares.map((s) => ({ participantId: s.participantId, amount: e.amount / e.shares.length }));
}

/** Net balance per currency and participant. Positive: should get money back. */
export function computeBalances(expenses: ExpenseLike[], settlements: SettlementLike[]) {
  const out: Record<string, Record<string, number>> = {};
  const bump = (currency: string, id: string, delta: number) => {
    const per = (out[currency] ??= {});
    per[id] = (per[id] ?? 0) + delta;
  };
  for (const e of expenses) {
    const parts = shareOf(e);
    if (parts.length === 0) continue;
    bump(e.currency, e.payerId, e.amount);
    for (const p of parts) bump(e.currency, p.participantId, -p.amount);
  }
  for (const s of settlements) {
    bump(s.currency, s.fromParticipantId, s.amount);
    bump(s.currency, s.toParticipantId, -s.amount);
  }
  return out;
}

/** Who pays whom so everyone ends at zero, largest debts first. */
export function computeDebts(balances: Record<string, Record<string, number>>): Debt[] {
  const debts: Debt[] = [];
  for (const [currency, per] of Object.entries(balances)) {
    const creditors = Object.entries(per).filter(([, v]) => v > 0.01).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v);
    const debtors = Object.entries(per).filter(([, v]) => v < -0.01).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v);
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const d = debtors[i]!;
      const c = creditors[j]!;
      const amount = Math.min(d.v, c.v);
      if (amount > 0.01) debts.push({ from: d.id, to: c.id, amount: Math.round(amount * 100) / 100, currency });
      d.v -= amount;
      c.v -= amount;
      if (d.v <= 0.01) i++;
      if (c.v <= 0.01) j++;
    }
  }
  return debts;
}

export interface PersonTotals {
  paid: number;
  owed: number;
  net: number;
}

/** Paid, consumed and net per currency and participant, before settlements. */
export function computePersonTotals(expenses: ExpenseLike[]) {
  const out: Record<string, Record<string, PersonTotals>> = {};
  const ensure = (currency: string, id: string) => ((out[currency] ??= {})[id] ??= { paid: 0, owed: 0, net: 0 });
  for (const e of expenses) {
    const parts = shareOf(e);
    if (parts.length === 0) continue;
    ensure(e.currency, e.payerId).paid += e.amount;
    for (const p of parts) ensure(e.currency, p.participantId).owed += p.amount;
  }
  for (const per of Object.values(out)) for (const t of Object.values(per)) t.net = t.paid - t.owed;
  return out;
}
