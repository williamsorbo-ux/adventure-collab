import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";

const SECTIONS = [
  ["Vad vi sparar", "Ditt konto (e-post eller telefonnummer), ditt visningsnamn och din profilbild, samt det du själv lägger in i en plan: meddelanden, utgifter, uppgifter och bilder."],
  ["Vem som ser det", "Det du lägger in i en plan syns för alla som har planens kod eller länk. Ditt namn och din profilbild syns för andra i samma plan."],
  ["Varför", "Uppgifterna används bara för att planen ska fungera för dig och ditt sällskap. Vi säljer dem inte och använder dem inte för annonser."],
  ["Radera", "Du kan när som helst radera ditt konto under Din profil. Då tas kontot, namnet och profilbilden bort."],
] as const;

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView className="bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 24, gap: 16 }]}>
      {SECTIONS.map(([title, body]) => (
        <Text key={title}>
          <Text className="font-strong">{`${title}. `}</Text>
          {body}
        </Text>
      ))}
    </ScrollView>
  );
}
