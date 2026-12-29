import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Busy, Chip, ListSkeleton, LoadError } from "@/components/plans/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { type GetPlanOutput, createExpense, getPlan } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { planKey } from "@/lib/plan-data";
import { CURRENCIES, type Currency, parseAmount } from "@/lib/plans";
import { refresh, useQuery } from "@/lib/query";
import { cn } from "@/lib/utils";

export default function NewExpenseScreen() {
  const insets = useSafeAreaInsets();
  const code = (useLocalSearchParams<{ code?: string }>().code ?? "").toLowerCase();
  const plan = useQuery<GetPlanOutput>(code ? planKey(code) : null, () => getPlan({ code }));
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 24, gap: 12 }]}>
        {plan.loading ? <ListSkeleton rows={3} /> : null}
        {plan.error ? <LoadError what="planen" onRetry={() => void plan.reload()} /> : null}
        {plan.data ? <Form data={plan.data} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Form({ data }: { data: GetPlanOutput }) {
  const { plan, participants } = data;
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("SEK");
  const [description, setDescription] = useState("");
  const [payerId, setPayerId] = useState(data.meParticipantId ?? participants[0]?.id ?? "");
  const [mode, setMode] = useState<"equal" | "percent">("equal");
  const [included, setIncluded] = useState<string[]>(participants.map((p) => p.id));
  const [percents, setPercents] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const value = parseAmount(amount);
  const shares = included.map((id) => ({ participantId: id, percent: mode === "percent" ? (parseAmount(percents[id] ?? "") ?? 0) : 100 / included.length }));
  const percentTotal = shares.reduce((sum, s) => sum + s.percent, 0);
  const percentOk = mode === "equal" || Math.abs(percentTotal - 100) <= 0.01;
  const ready = value !== null && value > 0 && description.trim().length > 0 && included.length > 0 && !!payerId && percentOk;

  async function save() {
    if (value === null) return;
    setBusy(true);
    setProblem(null);
    try {
      await createExpense({ planId: plan.id, payerId, amount: value, currency, description: description.trim(), splitMode: mode, shares });
      void refresh(`expenses:${plan.id}`);
      router.back();
    } catch {
      setProblem("Det gick inte att spara utgiften. Försök igen.");
      setBusy(false);
    }
  }

  return (
    <>
      <Text className="font-strong">Belopp</Text>
      <Input className="bg-card font-display text-[28px]" value={amount} onChangeText={setAmount} placeholder="0" keyboardType="decimal-pad" autoFocus />
      <View className="flex-row flex-wrap gap-stack">
        {CURRENCIES.map((c) => (
          <Chip key={c} label={c} selected={currency === c} onPress={() => setCurrency(c)} />
        ))}
      </View>
      <Text className="mt-stack font-strong">Vad gäller det?</Text>
      <Input className="bg-card" value={description} onChangeText={setDescription} placeholder="T.ex. Middag eller Liftkort" maxLength={120} />
      <Text className="mt-stack font-strong">Vem betalade?</Text>
      <View className="flex-row flex-wrap gap-stack">
        {participants.map((p) => (
          <Chip key={p.id} label={p.name} selected={payerId === p.id} onPress={() => setPayerId(p.id)} />
        ))}
      </View>
      <Text className="mt-stack font-strong">Hur delas det?</Text>
      <SegmentedControl<"equal" | "percent"> value={mode} onChange={setMode} options={[{ label: "Dela lika", value: "equal" }, { label: "Procent", value: "percent" }]} />
      {mode === "equal" ? (
        <View className="flex-row flex-wrap gap-stack">
          {participants.map((p) => {
            const on = included.includes(p.id);
            return <Chip key={p.id} label={p.name} selected={on} onPress={() => setIncluded(on ? included.filter((id) => id !== p.id) : [...included, p.id])} />;
          })}
        </View>
      ) : (
        <View className="gap-stack">
          {participants.map((p) => (
            <View key={p.id} className="flex-row items-center gap-item">
              <Text className="flex-1">{p.name}</Text>
              <Input
                className="w-[96px] bg-card text-right"
                value={percents[p.id] ?? ""}
                onChangeText={(t) => {
                  setPercents({ ...percents, [p.id]: t });
                  if (!included.includes(p.id)) setIncluded([...included, p.id]);
                }}
                placeholder="0"
                keyboardType="decimal-pad"
                accessibilityLabel={`Procent för ${p.name}`}
              />
              <Text>%</Text>
            </View>
          ))}
          <Text className={cn("text-[15px]", percentOk ? "text-muted-foreground" : "text-destructive")}>{`Summa ${Math.round(percentTotal * 100) / 100} % – ska bli 100 %`}</Text>
        </View>
      )}
      {problem ? <Text className="text-destructive">{problem}</Text> : null}
      {busy ? (
        <View className="mt-inset min-h-[52px] items-center justify-center">
          <Busy />
        </View>
      ) : (
        <Button className={cn("mt-inset min-h-[52px]", !ready && "opacity-50")} disabled={!ready} onPress={() => void save()}>
          Spara utgift
        </Button>
      )}
    </>
  );
}
