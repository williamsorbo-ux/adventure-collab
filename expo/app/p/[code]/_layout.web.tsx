import { Stack } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { usePlan } from "@/lib/plan-data";
import { accent, planTabs } from "@/lib/tabs";

export default function PlanLayout() {
  const { data } = usePlan();
  return (
    <>
      <Stack.Screen options={{ title: data?.plan.title ?? "Plan" }} />
      <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }} tabBar={(props) => <FloatingTabBar {...props} />}>
        {planTabs.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.web }} tintColor={color} size={size} />,
            }}
          />
        ))}
      </Tabs>
    </>
  );
}
