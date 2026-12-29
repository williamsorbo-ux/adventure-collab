import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { initials } from "@/lib/plans";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The website's card: surface, hairline edge, soft shadow. */
export function Surface({ className, style, ...props }: ViewProps) {
  const c = useThemeColors();
  return (
    <View
      className={cn("rounded-card border-hairline border-border bg-card", className)}
      style={[{ shadowColor: c.foreground, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 1 }, style]}
      {...props}
    />
  );
}

export function Avatar({ name, color, url, size = 36 }: { name: string; color?: string; url?: string | null; size?: number }) {
  const c = useThemeColors();
  if (url) {
    return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" transition={200} accessible={false} />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color ?? c.primary }} className="items-center justify-center">
      <Text className="font-strong text-white" style={{ fontSize: size * 0.36, lineHeight: size * 0.5 }}>
        {initials(name) || "?"}
      </Text>
    </View>
  );
}

export function Icon({ name, size = 20, color }: { name: Parameters<typeof symbolProps>[0]; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(name)} size={size} tintColor={color ?? c.accent} />;
}

export function SectionTitle({ icon, children, trailing }: { icon?: Parameters<typeof symbolProps>[0]; children: string; trailing?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-stack">
      {icon ? <Icon name={icon} size={18} /> : null}
      <Text className="flex-1 font-display text-[20px] leading-[26px]">{children}</Text>
      {trailing}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] items-center justify-center rounded-full border-hairline px-4 active:opacity-80", selected ? "border-primary bg-primary" : "border-border bg-card")}
    >
      <Text className={cn("font-strong text-[15px]", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

/** Rows of muted blocks in the shape of a list, shown while it loads. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Laddar">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="h-[64px] rounded-card bg-muted" />
      ))}
    </View>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item py-group">
      <Text className="text-center text-muted-foreground">{`Det gick inte att hämta ${what}. Kontrollera uppkopplingen och försök igen.`}</Text>
      <Button variant="tinted" onPress={onRetry}>
        Försök igen
      </Button>
    </View>
  );
}

export function Busy() {
  const c = useThemeColors();
  return <ActivityIndicator color={c.primary} />;
}

/** Bottom room a tab screen's scroll content needs: the floating bar in the web view, the home indicator elsewhere. */
export function useTabBottom(): number {
  const clearance = useTabBarClearance();
  const insets = useSafeAreaInsets();
  return Platform.OS === "web" ? clearance : insets.bottom + 16;
}
