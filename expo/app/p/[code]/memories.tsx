import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Busy, Icon, ListSkeleton, LoadError, useTabBottom } from "@/components/plans/parts";
import { PlanGate } from "@/components/plans/PlanGate";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetPlanOutput, createMemory, createMemoryUpload, listMemories, reportContent } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import type { Participant } from "@/lib/plans";
import { useQuery } from "@/lib/query";
import { useThemeColors } from "@/lib/theme";
import { canPickPhotos, pickMedia, uploadFile } from "@/lib/upload";

export default function MemoriesTab() {
  return <PlanGate>{({ data, me }) => <Memories data={data} me={me} />}</PlanGate>;
}

function Memories({ data, me }: { data: GetPlanOutput; me: Participant }) {
  const bottom = useTabBottom();
  const c = useThemeColors();
  const toast = useToast();
  const { plan, participants } = data;
  const query = useQuery(`memories:${plan.id}`, () => listMemories({ planId: plan.id }));
  const [uploading, setUploading] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const blockedNames = new Set(participants.filter((p) => data.blockedParticipantIds.includes(p.id)).map((p) => p.name));
  const memories = (query.data?.memories ?? []).filter((m) => !blockedNames.has(m.uploaderName));
  const columns = 2;

  async function upload() {
    try {
      const file = await pickMedia({ video: true, square: false });
      if (!file) return;
      setUploading(true);
      const target = await createMemoryUpload({ planId: plan.id, extension: file.extension });
      await uploadFile(target.uploadUrl, file);
      await createMemory({ planId: plan.id, path: target.path, mediaType: file.isVideo ? "video" : "image" });
      await query.reload();
      toast.show({ message: "Minnet är uppladdat" });
    } catch {
      toast.show({ message: "Uppladdningen misslyckades. Försök igen." });
    } finally {
      setUploading(false);
    }
  }

  async function report(id: string) {
    setOpenId(null);
    try {
      await reportContent({ planId: plan.id, contentType: "memory", contentId: id });
      toast.show({ message: "Tack, bilden är anmäld" });
    } catch {
      toast.show({ message: "Anmälan gick inte fram. Försök igen." });
    }
  }

  return (
    <FlatList
      className="bg-background"
      data={memories}
      keyExtractor={(m) => m.id}
      numColumns={columns}
      columnWrapperStyle={{ gap: 12 }}
      contentContainerStyle={[readable, { padding: 20, paddingBottom: bottom, gap: 12 }]}
      ListHeaderComponent={
        <View className="gap-item pb-stack">
          <Text className="font-display text-[24px] leading-[30px]">Minnesbank</Text>
          {uploading ? (
            <View className="min-h-[52px] items-center justify-center">
              <Busy />
            </View>
          ) : (
            <Button className={canPickPhotos ? "min-h-[52px]" : "min-h-[52px] opacity-50"} disabled={!canPickPhotos} onPress={() => void upload()}>
              Ladda upp bild eller video
            </Button>
          )}
          {!canPickPhotos ? <Text variant="caption">Att välja bilder kräver en nyare version av appen.</Text> : null}
          {query.loading ? <ListSkeleton rows={2} /> : null}
          {query.error ? <LoadError what="bilderna" onRetry={() => void query.reload()} /> : null}
        </View>
      }
      ListEmptyComponent={query.data ? <Text className="text-muted-foreground">Här samlas gängets bilder och korta videor från resan.</Text> : undefined}
      renderItem={({ item }) => {
        const mine = item.uploaderName === me.name;
        return (
          <View className="flex-1 gap-inline">
            <Pressable
              accessibilityRole={item.mediaType === "video" ? "button" : "image"}
              accessibilityLabel={item.mediaType === "video" ? `Spela video från ${item.uploaderName}` : `Bild från ${item.uploaderName}`}
              disabled={item.mediaType !== "video" || !item.url}
              onPress={() => item.url && void WebBrowser.openBrowserAsync(item.url)}
              className="aspect-square items-center justify-center overflow-hidden rounded-card border-hairline border-border bg-muted active:opacity-80"
            >
              {item.mediaType === "video" ? (
                <View className="items-center gap-inline">
                  <Icon name="play.fill" size={32} color={c.primary} />
                  <Text variant="caption">Spela video</Text>
                </View>
              ) : item.url ? (
                <Image source={{ uri: item.url }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} />
              ) : null}
            </Pressable>
            <View className="flex-row items-center">
              <Text variant="caption" className="flex-1">{item.uploaderName}</Text>
              {!mine ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Fler val för minne från ${item.uploaderName}`} onPress={() => setOpenId(openId === item.id ? null : item.id)} className="h-[44px] w-[44px] items-center justify-center active:opacity-60">
                  <Icon name="ellipsis" size={18} color={c.mutedForeground} />
                </Pressable>
              ) : null}
            </View>
            {openId === item.id ? (
              <Button variant="tinted" onPress={() => void report(item.id)}>
                Anmäl
              </Button>
            ) : null}
          </View>
        );
      }}
    />
  );
}
