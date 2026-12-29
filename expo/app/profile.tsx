import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, Busy, ListSkeleton, LoadError } from "@/components/plans/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetProfileOutput, createAvatarUpload, deleteAccount, getProfile, updateProfile } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { clearCache, setCached, useQuery } from "@/lib/query";
import { signOut, useSession } from "@/lib/supabase-auth";
import { useThemeColors } from "@/lib/theme";
import { canPickPhotos, pickMedia, uploadFile } from "@/lib/upload";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { session, loading } = useSession();
  const key = session ? `profile:${session.user.id}` : null;
  const profile = useQuery(key, getProfile);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState<"name" | "photo" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !session) router.replace("/");
  }, [loading, session]);

  const shownName = name ?? profile.data?.displayName ?? "";
  const store = (next: GetProfileOutput) => key && setCached<GetProfileOutput>(key, () => next);

  async function saveName() {
    setBusy("name");
    setProblem(null);
    try {
      store(await updateProfile({ displayName: shownName.trim() }));
      setName(null);
      toast.show({ message: "Namnet är sparat" });
    } catch {
      setProblem("Det gick inte att spara namnet. Försök igen.");
    } finally {
      setBusy(null);
    }
  }

  async function changePhoto() {
    setProblem(null);
    try {
      const file = await pickMedia({ video: false, square: true });
      if (!file || file.isVideo) return;
      setBusy("photo");
      const extension = file.extension === "mp4" || file.extension === "mov" ? "jpg" : file.extension;
      const upload = await createAvatarUpload({ extension });
      await uploadFile(upload.uploadUrl, file);
      store(await updateProfile({ avatarPath: upload.path }));
      toast.show({ message: "Profilbilden är uppdaterad" });
    } catch {
      setProblem("Det gick inte att ladda upp bilden. Försök igen.");
    } finally {
      setBusy(null);
    }
  }

  async function removeAccount() {
    setBusy("delete");
    setProblem(null);
    try {
      await deleteAccount();
      await signOut();
      clearCache();
    } catch {
      setProblem("Det gick inte att radera kontot. Försök igen.");
      setBusy(null);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 24, gap: 16 }]}>
        {profile.loading ? <ListSkeleton rows={3} /> : null}
        {profile.error ? <LoadError what="din profil" onRetry={() => void profile.reload()} /> : null}
        {profile.data ? (
          <>
            <View className="items-center gap-item">
              <Pressable accessibilityRole="button" accessibilityLabel="Byt profilbild" disabled={!canPickPhotos || busy !== null} onPress={() => void changePhoto()} className="active:opacity-80">
                <Avatar name={shownName || "Jag"} url={profile.data.avatarUrl} color={c.primary} size={112} />
              </Pressable>
              {busy === "photo" ? <Busy /> : (
                <Button variant="tinted" disabled={!canPickPhotos} className={canPickPhotos ? "" : "opacity-50"} onPress={() => void changePhoto()}>
                  Byt profilbild
                </Button>
              )}
              {!canPickPhotos ? <Text variant="caption" className="text-center">Att välja bild kräver en nyare version av appen.</Text> : null}
            </View>
            <View className="gap-stack">
              <Text className="font-strong">Visningsnamn</Text>
              <Input className="bg-card" value={shownName} onChangeText={setName} placeholder="Ditt namn" maxLength={60} textContentType="name" autoComplete="name" />
              <Text variant="caption">Namnet visas för andra i dina planer.</Text>
            </View>
            {busy === "name" ? <Busy /> : (
              <Button disabled={shownName.trim().length < 2 || name === null} className={shownName.trim().length < 2 || name === null ? "opacity-50" : ""} onPress={() => void saveName()}>
                Spara namn
              </Button>
            )}
          </>
        ) : null}
        {problem ? <Text className="text-destructive">{problem}</Text> : null}
        <View className="mt-group gap-stack">
          <Button variant="tinted" onPress={() => { clearCache(); void signOut(); }}>
            Logga ut
          </Button>
          <Button variant="ghost" onPress={() => router.push("/privacy")}>
            Så hanterar vi dina uppgifter
          </Button>
          {confirmDelete ? (
            <View className="gap-stack rounded-card bg-destructive/10 p-inset">
              <Text>Kontot, ditt namn och din profilbild tas bort för gott. Det du lagt in i planer finns kvar för sällskapet.</Text>
              {busy === "delete" ? <Busy /> : (
                <View className="flex-row gap-stack">
                  <Button variant="tinted" className="flex-1" onPress={() => setConfirmDelete(false)}>
                    Avbryt
                  </Button>
                  <Pressable accessibilityRole="button" onPress={() => void removeAccount()} className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-destructive active:opacity-80">
                    <Text className="font-strong text-destructive-foreground">Radera konto</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} className="min-h-[44px] items-center justify-center active:opacity-70">
              <Text className="font-strong text-destructive">Radera konto</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
