/**
 * The student's photo, kept on this phone only.
 *
 * A file in the app's document directory, never a column and never uploaded:
 * a face is the most identifying thing a student could give this app (NFR6),
 * and nothing it does needs one off the handset. Losing the phone loses the
 * photo, which is the right way round.
 *
 * Each photo gets a new file name. `expo-image` caches by URI, so writing a new
 * photo over the old path would keep showing the old face until the cache
 * happened to let go of it. Choosing a photo therefore writes a fresh file and
 * removes the previous one.
 */

import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const PREFIX = 'avatar-';

function avatarFiles(userId: string): File[] {
  const prefix = `${PREFIX}${userId}-`;
  try {
    return new Directory(Paths.document)
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.name.startsWith(prefix));
  } catch {
    return [];
  }
}

/** The photo's URI, or null when there is none — `Avatar` draws its fallback. */
export function avatarUri(userId: string): string | null {
  const [latest] = avatarFiles(userId).sort((a, b) => b.name.localeCompare(a.name));
  return latest?.uri ?? null;
}

export type AvatarResult = 'chosen' | 'cancelled' | 'denied';

/**
 * Lets the student pick a photo, square-cropped because the avatar is a circle
 * (§7.19), and keeps a copy of it here.
 */
export async function chooseAvatar(userId: string): Promise<AvatarResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
  });
  if (result.canceled || result.assets.length === 0) return 'cancelled';

  const previous = avatarFiles(userId);
  const destination = new File(Paths.document, `${PREFIX}${userId}-${Date.now()}.jpg`);
  // Copied before the old one goes, so a failed copy leaves the old photo.
  await new File(result.assets[0].uri).copy(destination);
  for (const file of previous) file.delete();
  return 'chosen';
}

/** Back to the §7.19 fallback: a person glyph on sunken. */
export function removeAvatar(userId: string): void {
  for (const file of avatarFiles(userId)) file.delete();
}
