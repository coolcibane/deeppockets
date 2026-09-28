/**
 * How the app looks and moves on this phone: the two preferences Profile sets
 * that are properties of a handset rather than of an account.
 *
 * Not in the app database, because the theme is needed before that database
 * exists — the login screen is drawn before anyone is signed in and before a
 * migration has run, and it has to be drawn in the student's chosen theme or
 * it flashes the wrong one on every launch. `expo-sqlite/kv-store` is a
 * separate SQLite file with synchronous reads, so the first frame already
 * knows. It is not the keychain: neither of these is a secret.
 *
 * Neither syncs. A theme chosen for a cracked phone in daylight is not a
 * preference for the next phone.
 */

import Storage from 'expo-sqlite/kv-store';

/** Light, dark, or whatever the phone is set to. */
export type ThemePreference = 'system' | 'light' | 'dark';

/**
 * Motion: follow the phone's reduce-motion setting, or always reduce.
 *
 * There is deliberately no "always full motion". The phone's setting is an
 * accessibility choice (§6), and an app switch that overrides it upwards
 * would let a student who needs reduced motion be shown full motion by a tap
 * someone else made on their phone.
 */
export type MotionPreference = 'system' | 'reduce';

const THEME_KEY = 'deep-pockets.theme';
const MOTION_KEY = 'deep-pockets.motion';

/**
 * Reads are wrapped because a preference that cannot be read must not stop
 * the app drawing: the phone's own settings are always a correct fallback.
 */
export function readThemePreference(): ThemePreference {
  try {
    const value = Storage.getItemSync(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function writeThemePreference(value: ThemePreference): void {
  Storage.setItemSync(THEME_KEY, value);
}

export function readMotionPreference(): MotionPreference {
  try {
    return Storage.getItemSync(MOTION_KEY) === 'reduce' ? 'reduce' : 'system';
  } catch {
    return 'system';
  }
}

export function writeMotionPreference(value: MotionPreference): void {
  Storage.setItemSync(MOTION_KEY, value);
}

/** Which pocket Shop ranks against (FR8), per student, as a template id. */
const shopPocketKey = (userId: string) => `deep-pockets.shop-pocket.${userId}`;

export function readShopPocket(userId: string): string | null {
  try {
    return Storage.getItemSync(shopPocketKey(userId));
  } catch {
    return null;
  }
}

export function writeShopPocket(userId: string, templateId: string): void {
  try {
    Storage.setItemSync(shopPocketKey(userId), templateId);
  } catch {
    // A choice not remembered falls back to the first essential pocket.
  }
}

/** FR13: nudges put away today, per student. Tomorrow they may show again. */
const nudgeKey = (userId: string) => `deep-pockets.nudges-dismissed.${userId}`;

export function readDismissedNudges(userId: string, today: string): string[] {
  try {
    const raw = Storage.getItemSync(nudgeKey(userId));
    if (raw === null) return [];
    const saved = JSON.parse(raw) as { day: string; kinds: string[] };
    return saved.day === today ? saved.kinds : [];
  } catch {
    return [];
  }
}

export function dismissNudge(userId: string, today: string, kind: string): void {
  try {
    const kinds = [...new Set([...readDismissedNudges(userId, today), kind])];
    Storage.setItemSync(nudgeKey(userId), JSON.stringify({ day: today, kinds }));
  } catch {
    // Not remembered: the nudge shows again next time Home is read.
  }
}

/**
 * BR-06: whether the automatic push may use mobile data. Off by default — it
 * waits for Wi-Fi — and per phone, because it is about this phone's data plan.
 */
const MOBILE_DATA_KEY = 'deep-pockets.sync-on-mobile-data';

export function readSyncOnMobileData(): boolean {
  try {
    return Storage.getItemSync(MOBILE_DATA_KEY) === 'on';
  } catch {
    return false;
  }
}

export function writeSyncOnMobileData(on: boolean): void {
  try {
    Storage.setItemSync(MOBILE_DATA_KEY, on ? 'on' : 'off');
  } catch {
    // Not remembered: the push keeps waiting for Wi-Fi, the safe default.
  }
}
