import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Linking, View } from "react-native";

import { Avatar, ListSkeleton, LoadError, SectionTitle, Surface, useTabBottom } from "@/components/plans/parts";
import { PlanGate } from "@/components/plans/PlanGate";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetPlanOutput, createSettlement, listExpenses } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { CURRENCIES, type Currency, type Debt, type Participant, computeBalances, computeDebts, computePersonTotals, formatMoney } from "@/lib/plans";
import { useQuery } from "@/lib/query";
import { cn } from "@/lib/utils";

export default function SplitsTab() {
  return <PlanGate>{({ data, me, code }) => <Splits data={data} me={me} code={code} />}</PlanGate>;
}

function Splits({ data, me, code }: { data: GetPlanOutput; me: Participant; code: string }) {
  const bottom = useTabBottom();
  const toast = useToast();
  const { plan, participants } = data;
  const query = useQuery(`expenses:${plan.id}`, () => listExpenses({ planId: plan.id }));
  const [paying, setPaying] = useState<string | null>(null);
  const expenses = query.data?.expenses ?? [];
  const totals = computePersonTotals(expenses);
  const debts = computeDebts(computeBalances(expenses, query.data?.settlements ?? []));
  const nameOf = (id: string) => participants.find((p) => p.id === id)?.name ?? "Någon";

  async function markPaid(d: Debt) {
    const key = `${d.from}-${d.to}-${d.currency}`;
    setPaying(key);
    try {
      const currency = CURRENCIES.find((c) => c === d.currency) as Currency;
      await createSettlement({ planId: plan.id, fromParticipantId: d.from, toParticipantId: d.to, amount: d.amount, currency });
      await query.reload();
      toast.show({ message: "Markerad som betald" });
    } catch {
      toast.show({ message: "Det gick inte att spara. Försök igen." });
    } finally {
      setPaying(null);
    }
  }

  return (
    <FlatList
      className="bg-background"
      data={expenses}
      keyExtractor={(e) => e.id}
      contentContainerStyle={[readable, { padding: 20, paddingBottom: bottom, gap: 12 }]}
      ListHeaderComponent={
        <View className="gap-inset pb-stack">
          <Surface className="gap-item p-margin">
            <SectionTitle icon="chart.bar">Betalningsbalans</SectionTitle>
            {query.loading ? <ListSkeleton rows={2} /> : null}
            {query.error ? <LoadError what="utgifterna" onRetry={() => void query.reload()} /> : null}
            {query.data && Object.keys(totals).length === 0 ? <Text className="text-muted-foreground">Lägg till en utgift för att se ställningen.</Text> : null}
            {Object.entries(totals).map(([currency, per]) => (
              <View key={currency} className="gap-stack">
                <Text variant="caption" className="font-strong uppercase">{currency}</Text>
                {participants.filter((p) => per[p.id]).map((p) => {
                  const t = per[p.id]!;
                  return (
                    <View key={p.id} className="flex-row items-center gap-item rounded-control bg-muted p-item">
                      <Avatar name={p.name} color={p.color} url={p.avatarUrl} size={32} />
                      <View className="flex-1">
                        <Text className="font-strong">{p.id === me.id ? `${p.name} (du)` : p.name}</Text>
                        <Text variant="caption">{`Betalat ${formatMoney(t.paid, currency)} · Konsumerat ${formatMoney(t.owed, currency)}`}</Text>
                      </View>
                      <Text className={cn("font-display text-[20px] leading-[26px]", t.net > 0.01 ? "text-primary" : t.net < -0.01 ? "text-accent-strong" : "text-muted-foreground")}>
                        {`${t.net > 0.01 ? "+" : ""}${formatMoney(t.net, currency)}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))}
            <Button onPress={() => router.push(`/expense/${code}`)}>Ny utgift</Button>
          </Surface>

          <Surface className="gap-item p-margin">
            <SectionTitle icon="arrow.up.arrow.down">Föreslagen skuldeliminering</SectionTitle>
            {query.data && debts.length === 0 ? <Text className="text-muted-foreground">Alla är kvitt just nu.</Text> : null}
            {debts.map((d) => {
              const key = `${d.from}-${d.to}-${d.currency}`;
              const mine = d.from === me.id;
              return (
                <View key={key} className="gap-stack rounded-control bg-muted p-item">
                  <Text>
                    {mine ? "Du swishar " : `${nameOf(d.from)} swishar `}
                    <Text className="font-strong">{d.to === me.id ? "dig" : nameOf(d.to)}</Text>
                    {` ${formatMoney(d.amount, d.currency)}`}
                  </Text>
                  <View className="flex-row flex-wrap gap-stack">
                    <Button variant="tinted" disabled={paying === key} onPress={() => void markPaid(d)}>
                      {paying === key ? "Sparar…" : "Markera som betald"}
                    </Button>
                    {mine && d.currency === "SEK" ? (
                      <Button variant="ghost" onPress={() => void Linking.openURL(`https://app.swish.nu/1/p/sw/?sw=&amt=${d.amount}&cur=SEK&msg=${encodeURIComponent(plan.title)}`)}>
                        Öppna Swish
                      </Button>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </Surface>
          {expenses.length > 0 ? <Text className="mt-stack font-display text-[20px] leading-[26px]">Utgifter</Text> : null}
        </View>
      }
      renderItem={({ item }) => (
        <Surface className="flex-row items-center gap-item p-inset">
          <View className="flex-1">
            <Text className="font-strong">{item.description}</Text>
            <Text variant="caption">{`${nameOf(item.payerId)} betalade · ${item.splitMode === "percent" ? "procentuellt" : "delas lika"} på ${item.shares.length}`}</Text>
          </View>
          <Text className="font-strong">{formatMoney(item.amount, item.currency)}</Text>
        </Surface>
      )}
    />
  );
}
