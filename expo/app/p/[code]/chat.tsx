import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, Icon, ListSkeleton, LoadError, useTabBottom } from "@/components/plans/parts";
import { PlanGate } from "@/components/plans/PlanGate";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetPlanOutput, type ListMessagesOutput, blockParticipant, listMessages, reportContent, sendMessage, unblockParticipant } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { planKey } from "@/lib/plan-data";
import type { Participant } from "@/lib/plans";
import { refresh, setCached, useQuery } from "@/lib/query";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function ChatTab() {
  return <PlanGate>{({ data, me, code }) => <Chat data={data} me={me} code={code} />}</PlanGate>;
}

function Chat({ data, me, code }: { data: GetPlanOutput; me: Participant; code: string }) {
  const bottom = useTabBottom();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { plan, participants } = data;
  const key = `messages:${plan.id}`;
  const query = useQuery(key, () => listMessages({ planId: plan.id }), 5000);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useRef<FlatList<ListMessagesOutput["messages"][number]>>(null);
  const blocked = new Set(data.blockedParticipantIds);
  const messages = (query.data?.messages ?? []).filter((m) => !m.participantId || !blocked.has(m.participantId));
  const count = messages.length;

  useEffect(() => {
    if (count > 0) list.current?.scrollToEnd({ animated: false });
  }, [count]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      const sent = await sendMessage({ planId: plan.id, body });
      setText("");
      setCached<ListMessagesOutput>(key, (current) => ({ messages: [...(current?.messages ?? []).filter((m) => m.id !== sent.id), sent] }));
    } catch {
      toast.show({ message: "Meddelandet skickades inte. Försök igen." });
    } finally {
      setSending(false);
    }
  }

  async function report(id: string) {
    setOpenId(null);
    try {
      await reportContent({ planId: plan.id, contentType: "message", contentId: id });
      toast.show({ message: "Tack, meddelandet är anmält" });
    } catch {
      toast.show({ message: "Anmälan gick inte fram. Försök igen." });
    }
  }

  async function block(participantId: string, name: string) {
    setOpenId(null);
    try {
      await blockParticipant({ participantId });
      await refresh(planKey(code));
      toast.show({
        message: `${name} är blockerad`,
        action: { label: "Ångra", onPress: () => void unblockParticipant({ participantId }).then(() => refresh(planKey(code))) },
      });
    } catch {
      toast.show({ message: "Det gick inte att blockera. Försök igen." });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0} className="bg-background">
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { padding: 20, gap: 12, flexGrow: 1 }]}
        ListHeaderComponent={
          query.loading ? <ListSkeleton rows={4} /> : query.error ? <LoadError what="chatten" onRetry={() => void query.reload()} /> : undefined
        }
        ListEmptyComponent={query.data ? <Text className="text-center text-muted-foreground">Säg hej till gänget – första meddelandet hamnar här.</Text> : undefined}
        renderItem={({ item }) => {
          const mine = item.participantId === me.id;
          const author = participants.find((p) => p.id === item.participantId);
          const time = new Date(item.createdAt).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
          return (
            <View className={cn("gap-inline", mine ? "items-end" : "items-start")}>
              <View className={cn("max-w-[86%] flex-row items-end gap-stack", mine && "flex-row-reverse")}>
                {!mine ? <Avatar name={item.authorName} color={author?.color} url={author?.avatarUrl} size={28} /> : null}
                <View className={cn("shrink rounded-card px-inset py-stack", mine ? "bg-primary" : "border-hairline border-border bg-card")}>
                  {!mine ? <Text className="font-strong text-[13px] text-accent-strong">{item.authorName}</Text> : null}
                  <Text className={cn(mine && "text-primary-foreground")}>{item.body}</Text>
                  <Text className={cn("text-[11px]", mine ? "text-primary-foreground" : "text-muted-foreground")}>{time}</Text>
                </View>
                {!mine ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Fler val för meddelande från ${item.authorName}`} onPress={() => setOpenId(openId === item.id ? null : item.id)} className="h-[44px] w-[44px] items-center justify-center active:opacity-60">
                    <Icon name="ellipsis" size={18} color={c.mutedForeground} />
                  </Pressable>
                ) : null}
              </View>
              {openId === item.id ? (
                <View className="flex-row flex-wrap gap-stack pl-[36px]">
                  <Button variant="tinted" onPress={() => void report(item.id)}>
                    Anmäl
                  </Button>
                  {item.participantId ? (
                    <Button variant="tinted" onPress={() => void block(item.participantId!, item.authorName)}>
                      {`Blockera ${item.authorName}`}
                    </Button>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }}
      />
      <View style={[readable, { paddingHorizontal: 20, paddingTop: 8, paddingBottom: Platform.OS === "web" ? bottom : insets.bottom > 0 ? 8 : 12 }]} className="flex-row items-end gap-stack">
        <Input className="max-h-[120px] flex-1 bg-card" value={text} onChangeText={setText} placeholder="Skriv till gänget" multiline maxLength={2000} />
        <Pressable accessibilityRole="button" accessibilityLabel="Skicka" disabled={!text.trim() || sending} onPress={() => void send()} className={cn("h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80", (!text.trim() || sending) && "opacity-50")}>
          <Icon name="paperplane.fill" size={18} color={c.primaryForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
