import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError, type GetPlanOutput, joinPlan } from "@/lib/api.gen";
import { usePlan } from "@/lib/plan-data";
import type { Participant } from "@/lib/plans";
import { refresh } from "@/lib/query";
import { useSession } from "@/lib/supabase-auth";

import { Busy, ListSkeleton, LoadError, Surface } from "./parts";

/** Shows a plan tab only to a signed-in member; otherwise the reason and the way in. */
export function PlanGate({ children }: { children: (ctx: { data: GetPlanOutput; me: Participant; code: string }) => ReactNode }) {
  const { session, loading: sessionLoading } = useSession();
  const { data, me, error, loading, reload, code } = usePlan();
  const [joining, setJoining] = useState(false);
  const [problem, setProblem] = useState(false);

  if (sessionLoading) return <View className="flex-1 bg-background" />;
  if (!session) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <Text className="text-center font-display text-[24px] leading-[30px]">Logga in för att öppna planen</Text>
        <Button onPress={() => router.push("/sign-in")}>Logga in eller skapa konto</Button>
      </View>
    );
  }
  if (loading) {
    return (
      <View className="flex-1 bg-background p-margin">
        <ListSkeleton />
      </View>
    );
  }
  if (!data) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <View className="flex-1 items-center justify-center bg-background p-margin">
        {missing ? (
          <View className="items-center gap-item">
            <Text className="text-center font-display text-[24px] leading-[30px]">Planen hittades inte</Text>
            <Text className="text-center text-muted-foreground">Koden kan vara felaktig eller borttagen.</Text>
            <Button variant="tinted" onPress={() => router.replace("/")}>Till dina planer</Button>
          </View>
        ) : (
          <LoadError what="planen" onRetry={() => void reload()} />
        )}
      </View>
    );
  }
  if (!me) {
    const join = async () => {
      setJoining(true);
      setProblem(false);
      try {
        await joinPlan({ code });
        await reload();
        void refresh(`plans:${session.user.id}`);
      } catch {
        setProblem(true);
      } finally {
        setJoining(false);
      }
    };
    return (
      <View className="flex-1 justify-center bg-background p-margin">
        <Surface className="overflow-hidden">
          <View className="gap-inline bg-primary p-margin">
            <Text className="font-strong text-[13px] uppercase text-primary-foreground">Du är inbjuden</Text>
            <Text className="font-display text-[26px] leading-[32px] text-primary-foreground">{data.plan.title}</Text>
            <Text className="text-primary-foreground">{data.plan.destination}</Text>
          </View>
          <View className="gap-item p-margin">
            <Text className="text-muted-foreground">{`${data.participants.length} är redan med. Du går med under namnet i din profil.`}</Text>
            {problem ? <Text className="text-destructive">Det gick inte att gå med. Försök igen.</Text> : null}
            {joining ? <Busy /> : <Button className="min-h-[52px]" onPress={() => void join()}>Gå med i planen</Button>}
          </View>
        </Surface>
      </View>
    );
  }
  return <>{children({ data, me, code })}</>;
}
