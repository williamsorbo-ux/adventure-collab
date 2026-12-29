import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#faf6f0",
    foreground: "#24332e",
    card: "#fffdfa",
    cardForeground: "#24332e",
    primary: "#2f5d50",
    primaryForeground: "#fdfbf7",
    secondary: "#efe8dc",
    secondaryForeground: "#24332e",
    muted: "#f3eee5",
    mutedForeground: "#66634f",
    accent: "#d9825b",
    accentStrong: "#a8552f",
    destructive: "#b3261e",
    destructiveForeground: "#ffffff",
    border: "#e6dfd3",
    input: "#efe8dc",
  },
  dark: {
    background: "#1b2420",
    foreground: "#faf6f0",
    card: "#242e29",
    cardForeground: "#faf6f0",
    primary: "#5fa892",
    primaryForeground: "#12201b",
    secondary: "#2e3833",
    secondaryForeground: "#faf6f0",
    muted: "#2e3833",
    mutedForeground: "#b3af9e",
    accent: "#e39a76",
    accentStrong: "#e9a886",
    destructive: "#ff6b5e",
    destructiveForeground: "#1b0a08",
    border: "#3a443f",
    input: "#2e3833",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = { [K in keyof (typeof palette)["light"]]: string };

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
