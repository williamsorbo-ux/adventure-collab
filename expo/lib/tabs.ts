import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export interface PlanTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

// The same five parts, in the same order, as the bottom bar on the Plans website.
export const planTabs: PlanTab[] = [
  { name: "index", title: "Översikt", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "splits", title: "Pengar", sf: { default: "creditcard", selected: "creditcard.fill" }, md: "account_balance_wallet", web: "account_balance_wallet" },
  { name: "todos", title: "Att göra", sf: { default: "checklist", selected: "checklist" }, md: "checklist", web: "checklist" },
  { name: "chat", title: "Chatt", sf: { default: "message", selected: "message.fill" }, md: "chat_bubble", web: "chat_bubble" },
  { name: "memories", title: "Bilder", sf: { default: "photo", selected: "photo.fill" }, md: "image", web: "image" },
];

export const accent = "#2f5d50";
export const accentTint = "#d9e6e0";
