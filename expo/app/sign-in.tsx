import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/GoogleButton";
import { SegmentedControl } from "@/components/native";
import { Busy } from "@/components/plans/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";

type Mode = "signin" | "signup" | "phone";

function emailProblem(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Fel e-post eller lösenord.";
  if (m.includes("not confirmed")) return "Bekräfta din e-post via länken vi skickade och logga sedan in.";
  if (m.includes("already registered")) return "Det finns redan ett konto med den e-posten. Logga in i stället.";
  if (m.includes("password")) return "Lösenordet behöver vara minst 6 tecken.";
  if (m.includes("rate") || m.includes("seconds")) return "För många försök. Vänta en stund och försök igen.";
  return "Det gick inte just nu. Försök igen om en stund.";
}

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [session]);

  const start = () => {
    setBusy(true);
    setProblem(null);
    setNotice(null);
  };

  async function submitEmail() {
    start();
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) setNotice("Vi har skickat en länk till din e-post. Bekräfta den och logga sedan in här.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (e) {
      setProblem(emailProblem(e instanceof Error ? e.message : ""));
    } finally {
      setBusy(false);
    }
  }

  const cleanPhone = phone.replace(/[^\d+]/g, "").replace(/^00/, "+").replace(/^0/, "+46");

  async function submitPhone() {
    start();
    try {
      if (!codeSent) {
        const { error } = await supabase.auth.signInWithOtp({ phone: cleanPhone });
        if (error) throw error;
        setCodeSent(true);
        setNotice(`Vi har skickat en kod till ${cleanPhone}.`);
      } else {
        const { error } = await supabase.auth.verifyOtp({ phone: cleanPhone, token: code.trim(), type: "sms" });
        if (error) throw error;
      }
    } catch (e) {
      const m = e instanceof Error ? e.message.toLowerCase() : "";
      if (m.includes("expired") || m.includes("invalid") || m.includes("token")) setProblem("Koden stämmer inte eller har gått ut. Be om en ny.");
      else if (m.includes("phone") || m.includes("provider") || m.includes("sms") || m.includes("unsupported")) setProblem("Inloggning med sms är inte påslagen för Plans ännu. Använd e-post eller Google så länge.");
      else setProblem("Det gick inte att skicka koden. Kontrollera numret och försök igen.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    start();
    const result = await lovable.auth.signInWithOAuth("google");
    if (result.error && !("code" in result.error && result.error.code === "cancelled")) {
      setProblem("Det gick inte att logga in med Google. Försök igen.");
    }
    setBusy(false);
  }

  const emailReady = /\S+@\S+\.\S+/.test(email.trim()) && password.length >= 6 && (mode !== "signup" || name.trim().length >= 2);
  const phoneReady = codeSent ? code.trim().length >= 4 : cleanPhone.length >= 8;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 24, gap: 16 }]}>
        <Text className="font-display text-[30px] leading-[36px]">Välkommen till Plans</Text>
        <GoogleButton onPress={() => void google()} disabled={busy} />
        <View className="flex-row items-center gap-item">
          <View className="h-hairline flex-1 bg-border" />
          <Text variant="caption">eller</Text>
          <View className="h-hairline flex-1 bg-border" />
        </View>
        <SegmentedControl<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            setProblem(null);
            setNotice(null);
          }}
          options={[
            { label: "Logga in", value: "signin" },
            { label: "Skapa konto", value: "signup" },
            { label: "Telefon", value: "phone" },
          ]}
        />
        {mode === "phone" ? (
          <View className="gap-item">
            <Input className="bg-card" value={phone} onChangeText={(t) => { setPhone(t); setCodeSent(false); }} placeholder="Mobilnummer, t.ex. 070 123 45 67" keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" />
            {codeSent ? <Input className="bg-card" value={code} onChangeText={setCode} placeholder="Kod från sms" keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={8} /> : null}
          </View>
        ) : (
          <View className="gap-item">
            {mode === "signup" ? <Input className="bg-card" value={name} onChangeText={setName} placeholder="Ditt namn" textContentType="name" autoComplete="name" maxLength={60} /> : null}
            <Input className="bg-card" value={email} onChangeText={setEmail} placeholder="E-post" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" autoComplete="email" />
            <Input className="bg-card" value={password} onChangeText={setPassword} placeholder="Lösenord (minst 6 tecken)" secureTextEntry textContentType={mode === "signup" ? "newPassword" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          </View>
        )}
        {problem ? <Text className="text-destructive">{problem}</Text> : null}
        {notice ? <Text className="text-primary">{notice}</Text> : null}
        {busy ? (
          <View className="min-h-[52px] items-center justify-center">
            <Busy />
          </View>
        ) : mode === "phone" ? (
          <Button className={phoneReady ? "min-h-[52px]" : "min-h-[52px] opacity-50"} disabled={!phoneReady} onPress={() => void submitPhone()}>
            {codeSent ? "Logga in" : "Skicka kod"}
          </Button>
        ) : (
          <Button className={emailReady ? "min-h-[52px]" : "min-h-[52px] opacity-50"} disabled={!emailReady} onPress={() => void submitEmail()}>
            {mode === "signup" ? "Skapa konto" : "Logga in"}
          </Button>
        )}
        <Button variant="ghost" onPress={() => router.push("/privacy")}>
          Så hanterar vi dina uppgifter
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
