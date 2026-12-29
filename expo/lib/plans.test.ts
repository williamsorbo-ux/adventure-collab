import { expect, test } from "bun:test";

import { computeBalances, computeDebts, computePersonTotals, parseAmount } from "./plans";

const equal = { payerId: "william", amount: 800, currency: "SEK", splitMode: "equal", shares: [{ participantId: "william", percent: 50 }, { participantId: "simon", percent: 50 }] };

test("an equally split expense leaves the payer +400 and the other -400", () => {
  const totals = computePersonTotals([equal]);
  expect(totals.SEK?.william).toEqual({ paid: 800, owed: 400, net: 400 });
  expect(totals.SEK?.simon).toEqual({ paid: 0, owed: 400, net: -400 });
  expect(computeDebts(computeBalances([equal], []))).toEqual([{ from: "simon", to: "william", amount: 400, currency: "SEK" }]);
});

test("a percentage split follows the percentages", () => {
  const e = { ...equal, amount: 1000, splitMode: "percent", shares: [{ participantId: "william", percent: 25 }, { participantId: "simon", percent: 75 }] };
  expect(computeDebts(computeBalances([e], []))).toEqual([{ from: "simon", to: "william", amount: 750, currency: "SEK" }]);
});

test("marking a debt as paid clears it", () => {
  const settled = [{ fromParticipantId: "simon", toParticipantId: "william", amount: 400, currency: "SEK" }];
  expect(computeDebts(computeBalances([equal], settled))).toEqual([]);
});

test("amounts are read the way people type them", () => {
  expect(parseAmount("1 250,50 kr")).toBe(1250.5);
  expect(parseAmount("400")).toBe(400);
  expect(parseAmount("abc")).toBeNull();
});
