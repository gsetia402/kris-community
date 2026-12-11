import * as ImagePicker from 'expo-image-picker';

export interface PickedImage {
  uri: string;
  base64?: string | null;
  mimeType?: string;
}

export async function pickImage({
  allowsEditing = true,
  aspect,
  quality = 0.6,
}: {
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
} = {}): Promise<PickedImage | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    alert('Permission to access gallery is required.');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing,
    aspect,
    quality,
    base64: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const uri = asset.uri;
  const base64 = asset.base64;
  const mimeType = uri.includes('.png') ? 'image/png' : 'image/jpeg';
  return { uri, base64, mimeType };
}

export function toDataUri(image: PickedImage): string {
  if (image.base64) {
    return `data:${image.mimeType || 'image/jpeg'};base64,${image.base64}`;
  }
  return image.uri;
}
