/**
 * Getting a photo of a receipt, small enough to send.
 *
 * The camera or the photo library, then shrunk: a phone camera's photo is
 * several megabytes, the function refuses anything much over three, and
 * res wifi is not quick. The long edge goes to `RECEIPT_LONG_EDGE`, which
 * keeps till-slip print legible to the model, and the JPEG is recompressed.
 */

import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Pixels on the long edge. Till-slip print stays readable at this size. */
export const RECEIPT_LONG_EDGE = 1600;
/** JPEG quality, 0–1. */
export const RECEIPT_JPEG_QUALITY = 0.7;

export type PhotoResult =
  | { readonly status: 'photo'; readonly base64: string }
  | { readonly status: 'cancelled' }
  | { readonly status: 'denied' };

export async function receiptPhoto(source: 'camera' | 'library'): Promise<PhotoResult> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'] };
  const picked =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || picked.assets.length === 0) return { status: 'cancelled' };

  const asset = picked.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  // Only shrink, never enlarge; and by whichever edge is the long one.
  if (Math.max(asset.width, asset.height) > RECEIPT_LONG_EDGE) {
    context.resize(asset.width >= asset.height ? { width: RECEIPT_LONG_EDGE } : { height: RECEIPT_LONG_EDGE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: RECEIPT_JPEG_QUALITY, base64: true });
  if (saved.base64 === undefined) return { status: 'cancelled' };
  return { status: 'photo', base64: saved.base64 };
}
