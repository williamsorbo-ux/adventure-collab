import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, Icon, ListSkeleton, LoadError, Surface } from "@/components/plans/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { getProfile, listMyPlans } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { formatDate } from "@/lib/plans";
import { useQuery } from "@/lib/query";
import { useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";

const FEATURES = [
  { icon: "mappin", title: "Översikt", body: "Destination, nedräkning till avfärd och vilka som är med." },
  { icon: "message", title: "Chatt", body: "Ett flöde för hela sällskapet, kopplat direkt till planen." },
  { icon: "creditcard", title: "Kostnadsdelning", body: "Dela lika eller procentuellt och se vem som är skyldig vem." },
  { icon: "photo", title: "Minnesbank", body: "Bilder och korta videor samlas i ett gemensamt galleri." },
] as const;

export default function HomeScreen() {
  const { session, loading } = useSession();
  if (loading) return <View className="flex-1 bg-background" />;
  return session ? <MyPlans userId={session.user.id} /> : <Welcome />;
}

function Wordmark() {
  return <Text className="font-display text-[26px] leading-[32px] text-primary">Plans</Text>;
}

function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={[readable, { paddingTop: insets.top + 16, paddingBottom: 24, paddingHorizontal: 20 }]}>
        <Wordmark />
        <Text className="mt-group font-display text-[36px] leading-[42px]">Planera resan, splitta kostnaderna och spara minnena – på ett ställe.</Text>
        <Text className="mt-item text-muted-foreground">Skapa en plan i fyra snabba steg och bjud in gänget med en kod.</Text>
        <View className="mt-group gap-item">
          {FEATURES.map((f) => (
            <Surface key={f.title} className="flex-row items-center gap-item p-inset">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-control bg-accent/15">
                <Icon name={f.icon} size={22} />
              </View>
              <View className="flex-1">
                <Text className="font-display text-[19px] leading-[24px]">{f.title}</Text>
                <Text variant="caption">{f.body}</Text>
              </View>
            </Surface>
          ))}
        </View>
      </ScrollView>
      <View style={[readable, { paddingHorizontal: 20, paddingBottom: insets.bottom + 16, paddingTop: 12 }]}>
        <Button className="min-h-[52px]" onPress={() => router.push("/sign-in")}>
          Logga in eller skapa konto
        </Button>
      </View>
    </View>
  );
}

function MyPlans({ userId }: { userId: string }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const plans = useQuery(`plans:${userId}`, listMyPlans);
  const profile = useQuery(`profile:${userId}`, getProfile);
  const [code, setCode] = useState("");
  const cleanCode = code.trim().toLowerCase().split("/").pop() ?? "";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={plans.data?.plans ?? []}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 12 }]}
        ListHeaderComponent={
          <View className="gap-inset pb-stack">
            <View className="flex-row items-center justify-between">
              <Wordmark />
              <Pressable accessibilityRole="button" accessibilityLabel="Din profil" onPress={() => router.push("/profile")} className="h-[44px] w-[44px] items-center justify-center active:opacity-70">
                <Avatar name={profile.data?.displayName || "Jag"} url={profile.data?.avatarUrl} color={c.primary} size={40} />
              </Pressable>
            </View>
            <Button className="min-h-[52px]" onPress={() => router.push("/new-plan")}>
              Skapa ny Plan
            </Button>
            <View className="flex-row gap-stack">
              <Input className="flex-1 bg-card" value={code} onChangeText={setCode} placeholder="Har du en kod?" autoCapitalize="none" autoCorrect={false} maxLength={80} returnKeyType="go" onSubmitEditing={() => cleanCode && router.push(`/p/${cleanCode}`)} />
              <Button variant="tinted" disabled={!cleanCode} className={cleanCode ? "" : "opacity-50"} onPress={() => router.push(`/p/${cleanCode}`)}>
                Gå med
              </Button>
            </View>
            <Text className="mt-stack font-display text-[24px] leading-[30px]">Dina planer</Text>
            {plans.loading ? <ListSkeleton rows={3} /> : null}
            {plans.error ? <LoadError what="dina planer" onRetry={() => void plans.reload()} /> : null}
          </View>
        }
        ListEmptyComponent={
          plans.data ? <Text className="text-muted-foreground">Här hamnar resor och event du skapar eller går med i.</Text> : undefined
        }
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/p/${item.shareCode}`)} className="active:opacity-80">
            <Surface className="flex-row items-center gap-item p-inset">
              <View className="flex-1">
                <Text className="font-display text-[20px] leading-[26px]">{item.title}</Text>
                <Text variant="caption">{[item.destination, formatDate(item.startDate)].filter(Boolean).join(" · ")}</Text>
              </View>
              <Icon name="chevron.right" size={16} color={c.mutedForeground} />
            </Surface>
          </Pressable>
        )}
      />
    </KeyboardAvoidingView>
  );
}
