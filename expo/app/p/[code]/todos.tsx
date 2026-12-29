import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { Chip, Icon, ListSkeleton, LoadError, Surface, useTabBottom } from "@/components/plans/parts";
import { PlanGate } from "@/components/plans/PlanGate";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetPlanOutput, type ListTodosOutput, createTodo, listTodos, setTodoDone } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { setCached, useQuery } from "@/lib/query";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function TodosTab() {
  return <PlanGate>{({ data }) => <Todos data={data} />}</PlanGate>;
}

function Todos({ data }: { data: GetPlanOutput }) {
  const bottom = useTabBottom();
  const c = useThemeColors();
  const toast = useToast();
  const { plan, participants } = data;
  const key = `todos:${plan.id}`;
  const query = useQuery(key, () => listTodos({ planId: plan.id }));
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const todos = query.data?.todos ?? [];
  const left = todos.filter((t) => !t.done).length;

  async function add() {
    const text = title.trim();
    if (!text) return;
    setAdding(true);
    try {
      await createTodo({ planId: plan.id, title: text, assigneeIds: assignees });
      setTitle("");
      setAssignees([]);
      await query.reload();
    } catch {
      toast.show({ message: "Det gick inte att lägga till. Försök igen." });
    } finally {
      setAdding(false);
    }
  }

  function toggle(id: string, done: boolean) {
    const set = (value: boolean) =>
      setCached<ListTodosOutput>(key, (current) => ({ todos: (current?.todos ?? []).map((t) => (t.id === id ? { ...t, done: value } : t)) }));
    set(done);
    setTodoDone({ planId: plan.id, todoId: id, done }).catch(() => {
      set(!done);
      toast.show({ message: "Det gick inte att spara. Försök igen." });
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={todos}
        keyExtractor={(t) => t.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { padding: 20, paddingBottom: bottom, gap: 8 }]}
        ListHeaderComponent={
          <View className="gap-item pb-stack">
            <Surface className="gap-item p-margin">
              <Text className="font-display text-[20px] leading-[26px]">Ny uppgift</Text>
              <Input className="bg-background" value={title} onChangeText={setTitle} placeholder="T.ex. Boka hyrbil" maxLength={140} returnKeyType="done" onSubmitEditing={() => void add()} />
              <Text variant="caption">Vem fixar det?</Text>
              <View className="flex-row flex-wrap gap-stack">
                {participants.map((p) => {
                  const on = assignees.includes(p.id);
                  return <Chip key={p.id} label={p.name} selected={on} onPress={() => setAssignees(on ? assignees.filter((id) => id !== p.id) : [...assignees, p.id])} />;
                })}
              </View>
              <Button disabled={!title.trim() || adding} className={cn(!title.trim() && "opacity-50")} onPress={() => void add()}>
                {adding ? "Lägger till…" : "Lägg till"}
              </Button>
            </Surface>
            {query.loading ? <ListSkeleton rows={3} /> : null}
            {query.error ? <LoadError what="listan" onRetry={() => void query.reload()} /> : null}
            {todos.length > 0 ? <Text className="mt-stack font-display text-[20px] leading-[26px]">{left === 0 ? "Allt är klart" : `${left} kvar att göra`}</Text> : null}
          </View>
        }
        ListEmptyComponent={query.data ? <Text className="text-muted-foreground">Här hamnar det ni behöver fixa inför resan.</Text> : undefined}
        renderItem={({ item }) => {
          const names = item.assigneeIds.map((id) => participants.find((p) => p.id === id)?.name).filter(Boolean).join(", ");
          return (
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: item.done }} onPress={() => toggle(item.id, !item.done)} className="min-h-[52px] flex-row items-center gap-item rounded-card bg-card px-inset py-stack active:opacity-80">
              <Icon name={item.done ? "checkmark.circle.fill" : "circle"} size={26} color={item.done ? c.primary : c.mutedForeground} />
              <View className="flex-1">
                <Text className={cn(item.done && "text-muted-foreground")} style={item.done ? { textDecorationLine: "line-through" } : undefined}>
                  {item.title}
                </Text>
                {names ? <Text variant="caption">{names}</Text> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}
