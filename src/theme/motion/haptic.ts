import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const quiet = () => {};

/**
 * Behaviour 8's one light haptic, as the platform's own call and unguarded:
 * Android uses its haptics engine's feedback for a virtual key released, which
 * follows the handset's touch-vibration setting; iOS gets a light impact.
 * Only the kitchen sink's probe calls this directly, to show what fails.
 */
export function releaseHapticAsync(): Promise<void> {
  return Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key_Release)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/**
 * The haptic on a release that lands (§6.2), silent when it fails, whether it
 * throws or rejects: a haptic that does not come never breaks a press.
 * Confirmed to load in Expo Go on Android through the probe, 2026-09-30.
 */
export function releaseHaptic(): void {
  try {
    releaseHapticAsync().catch(quiet);
  } catch {
    // Nothing to do: the press has already happened.
  }
}
