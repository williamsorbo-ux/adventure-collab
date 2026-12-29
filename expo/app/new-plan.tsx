import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField } from "@/components/native";
import { Busy, Chip, Icon, Surface } from "@/components/plans/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { createPlan } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { PLAN_TYPES, type PlanTypeId, type SubcategoryId, TRIP_SUBCATEGORIES, dateKey } from "@/lib/plans";
import { refresh } from "@/lib/query";
import { useSession } from "@/lib/supabase-auth";
import { cn } from "@/lib/utils";

export default function NewPlanScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [planType, setPlanType] = useState<PlanTypeId>("resa");
  const [subcategory, setSubcategory] = useState<SubcategoryId>("kompisresa");
  const [destination, setDestination] = useState("");
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(() => new Date(Date.now() + 14 * 86400000));
  const [end, setEnd] = useState(() => new Date(Date.now() + 17 * 86400000));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const ready = destination.trim().length > 0 && end >= start;

  async function create() {
    setBusy(true);
    setProblem(null);
    try {
      const plan = await createPlan({
        planType,
        subcategory: planType === "resa" ? subcategory : null,
        destination: destination.trim(),
        ...(title.trim() ? { title: title.trim() } : {}),
        startDate: dateKey(start),
        endDate: dateKey(end),
      });
      if (session) void refresh(`plans:${session.user.id}`);
      router.replace(`/p/${plan.shareCode}`);
    } catch {
      setProblem("Det gick inte att skapa planen. Försök igen.");
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 24, gap: 12 }]}>
        <Text className="font-display text-[22px] leading-[28px]">1. Vad planerar ni?</Text>
        <View className="flex-row flex-wrap gap-stack">
          {PLAN_TYPES.map((t) => {
            const selected = planType === t.id;
            return (
              <Pressable key={t.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setPlanType(t.id)} className="min-h-[44px] basis-[47%] grow active:opacity-80">
                <Surface className={cn("gap-inline p-inset", selected && "border-primary bg-primary/10")}>
                  <Icon name={t.symbol} size={22} />
                  <Text className="font-display text-[19px] leading-[24px]">{t.label}</Text>
                  <Text variant="caption">{t.hint}</Text>
                </Surface>
              </Pressable>
            );
          })}
        </View>
        {planType === "resa" ? (
          <>
            <Text className="mt-inset font-display text-[22px] leading-[28px]">2. Vilken sorts resa?</Text>
            <View className="flex-row flex-wrap gap-stack">
              {TRIP_SUBCATEGORIES.map((s) => (
                <Chip key={s.id} label={s.label} selected={subcategory === s.id} onPress={() => setSubcategory(s.id)} />
              ))}
            </View>
          </>
        ) : null}
        <Text className="mt-inset font-display text-[22px] leading-[28px]">{planType === "resa" ? "3. Vart ska ni?" : "2. Var är det?"}</Text>
        <Input className="bg-card" value={destination} onChangeText={setDestination} placeholder="T.ex. Åre eller Prag" maxLength={80} textContentType="addressCity" />
        <Input className="bg-card" value={title} onChangeText={setTitle} placeholder="Namn på planen (valfritt)" maxLength={80} />
        <Text className="mt-inset font-display text-[22px] leading-[28px]">{planType === "resa" ? "4. När?" : "3. När?"}</Text>
        <Surface className="px-inset py-stack">
          <DateField label="Startdatum" value={start} onChange={(d) => { setStart(d); if (d > end) setEnd(d); }} />
          <View className="h-hairline bg-border" />
          <DateField label="Slutdatum" value={end} onChange={setEnd} />
        </Surface>
        {end < start ? <Text className="text-destructive">Slutdatum behöver vara samma dag som start eller senare.</Text> : null}
        {problem ? <Text className="text-destructive">{problem}</Text> : null}
        {busy ? (
          <View className="mt-inset min-h-[52px] items-center justify-center">
            <Busy />
          </View>
        ) : (
          <Button className={cn("mt-inset min-h-[52px]", !ready && "opacity-50")} disabled={!ready} onPress={() => void create()}>
            Skapa plan
          </Button>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
