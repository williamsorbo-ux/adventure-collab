import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export interface PickedFile {
  uri: string;
  extension: "jpg" | "jpeg" | "png" | "webp" | "heic" | "mp4" | "mov";
  contentType: string;
  isVideo: boolean;
}

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

/** False on a phone build made before the photo picker was added; the screen then says so. */
export const canPickPhotos = Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") != null;

/** Opens the photo library. Resolves with null when the person closes it. */
export async function pickMedia(options: { video: boolean; square: boolean }): Promise<PickedFile | null> {
  if (!canPickPhotos) return null;
  const ImagePicker = require("expo-image-picker") as typeof import("expo-image-picker");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: options.video ? ["images", "videos"] : ["images"],
    allowsEditing: options.square,
    aspect: options.square ? [1, 1] : undefined,
    quality: 0.8,
    videoMaxDuration: 60,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const isVideo = asset.type === "video";
  const fromMime = asset.mimeType?.split("/")[1]?.replace("quicktime", "mov");
  const fromName = (asset.fileName ?? asset.uri).split("?")[0]?.split(".").pop()?.toLowerCase();
  const guess = [fromMime, fromName].find((e): e is string => !!e && e in TYPES);
  const extension = (guess ?? (isVideo ? "mp4" : "jpg")) as PickedFile["extension"];
  return { uri: asset.uri, extension, contentType: TYPES[extension] ?? "application/octet-stream", isVideo };
}

/** Sends the picked file to the one-time upload address the backend handed out. */
export async function uploadFile(uploadUrl: string, file: PickedFile): Promise<void> {
  const blob = await (await fetch(file.uri)).blob();
  const response = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.contentType }, body: blob });
  if (!response.ok) throw new Error("upload failed");
}
