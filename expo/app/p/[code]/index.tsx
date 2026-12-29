import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { ScrollView, Share, StyleSheet, View } from "react-native";

import { Avatar, Icon, SectionTitle, Surface, useTabBottom } from "@/components/plans/parts";
import { PlanGate } from "@/components/plans/PlanGate";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { daysUntil, formatDate, nightsBetween, typeLabel } from "@/lib/plans";

function countdown(start: string | null, end: string | null): { figure: string; label: string } | null {
  const days = daysUntil(start);
  if (days === null) return null;
  if (days > 1) return { figure: String(days), label: "dagar kvar till avfärd" };
  if (days === 1) return { figure: "1", label: "dag kvar till avfärd" };
  if (days === 0) return { figure: "Idag", label: "bär det av" };
  const left = daysUntil(end);
  return left !== null && left >= 0 ? { figure: "Nu", label: "pågår planen" } : { figure: "Klar", label: "planen är avslutad" };
}

export default function OverviewTab() {
  const bottom = useTabBottom();
  return (
    <PlanGate>
      {({ data, me }) => {
        const { plan, participants } = data;
        const city = plan.destination.split(",")[0]?.trim() || "destinationen";
        const nights = nightsBetween(plan.startDate, plan.endDate);
        const count = countdown(plan.startDate, plan.endDate);
        const dates = [formatDate(plan.startDate), formatDate(plan.endDate)].filter(Boolean).join(" – ");
        const tips = [
          { icon: "car", title: `Boka transfer i ${city}`, body: "Flygplats till hotell, fast pris för hela gänget." },
          { icon: "star", title: `Topp 3 aktiviteter i ${city}`, body: "Handplockade upplevelser som passar sällskapet." },
          { icon: "person.3", title: `Bord för gruppen i ${city}`, body: "Restauranger som tar emot stora bokningar." },
        ] as const;
        return (
          <ScrollView className="bg-background" contentContainerStyle={[readable, { padding: 20, paddingBottom: bottom, gap: 16 }]}>
            <View className="h-[240px] overflow-hidden rounded-hero">
              <Image source={require("../../../assets/hero-plan.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" priority="high" accessible={false} />
              <LinearGradient colors={["rgba(0,0,0,0.05)", "rgba(0,0,0,0.75)"]} style={StyleSheet.absoluteFill} />
              <View className="flex-1 justify-end gap-inline p-margin">
                <Text className="font-strong text-[13px] uppercase text-white">{typeLabel(plan)}</Text>
                <Text className="font-display text-[36px] leading-[42px] text-white">{plan.destination}</Text>
                <Text className="text-[15px] text-white">{[dates, nights !== null ? `${nights} ${nights === 1 ? "natt" : "nätter"}` : ""].filter(Boolean).join(" · ")}</Text>
              </View>
            </View>

            {count ? (
              <Surface className="flex-row items-baseline gap-item p-margin">
                <Text className="font-display text-[44px] leading-[52px] text-primary">{count.figure}</Text>
                <Text className="flex-1 text-muted-foreground">{count.label}</Text>
              </Surface>
            ) : null}

            <Surface className="gap-item p-margin">
              <SectionTitle icon="person.2">{`Vilka är med (${participants.length})`}</SectionTitle>
              {participants.map((p) => (
                <View key={p.id} className="flex-row items-center gap-item">
                  <Avatar name={p.name} color={p.color} url={p.avatarUrl} />
                  <Text className="flex-1">{p.name}</Text>
                  {p.id === me.id ? <Text variant="caption">du</Text> : null}
                </View>
              ))}
              <Button
                variant="tinted"
                onPress={() => void Share.share({ message: `Häng med på ${plan.title}! Kod: ${plan.shareCode}\n${data.shareUrl}` })}
              >
                Bjud in fler
              </Button>
              <Text variant="caption" className="text-center">{`Planens kod: ${plan.shareCode}`}</Text>
            </Surface>

            <View className="gap-item">
              <SectionTitle icon="sparkles" trailing={<Text variant="caption">Sponsrat</Text>}>
                Smarta tips
              </SectionTitle>
              {tips.map((t) => (
                <Surface key={t.title} className="flex-row items-center gap-item p-inset">
                  <Icon name={t.icon} size={22} />
                  <View className="flex-1">
                    <Text className="font-strong text-accent-strong">{t.title}</Text>
                    <Text variant="caption">{t.body}</Text>
                  </View>
                </Surface>
              ))}
            </View>
          </ScrollView>
        );
      }}
    </PlanGate>
  );
}
