import { Stack } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { usePlan } from "@/lib/plan-data";
import { accent, accentTint, planTabs } from "@/lib/tabs";

export default function PlanLayout() {
  const tabs = usePlatformTabsOptions();
  const { data } = usePlan();
  return (
    <>
      <Stack.Screen options={{ title: data?.plan.title ?? "Plan" }} />
      <NativeTabs {...tabs} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
        {planTabs.map((tab) => (
          <NativeTabs.Trigger key={tab.name} name={tab.name}>
            <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
            <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </>
  );
}
