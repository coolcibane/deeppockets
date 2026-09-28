/**
 * The fingerprint or face, where the phone has one set up.
 *
 * Two questions before offering it, because hardware with nothing enrolled
 * cannot authenticate anyone — the same pair onboarding's PIN step asks. Face
 * ID on iOS does not work inside Expo Go; Android's fingerprint does.
 */

import * as LocalAuthentication from 'expo-local-authentication';

/** Whether this phone can unlock with a fingerprint or face right now. */
export async function biometricAvailable(): Promise<boolean> {
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && isEnrolled;
  } catch {
    // A phone that will not answer is a phone without a usable sensor.
    return false;
  }
}

/**
 * Asks for the fingerprint or face. True only on a real success; a cancel, a
 * lockout or a sensor that errors all fall back to the PIN, which is always
 * there.
 *
 * `disableDeviceFallback`: the phone's own passcode is not this app's PIN, and
 * accepting it would let anyone who knows how to unlock the phone past a lock
 * the student set for this app specifically.
 */
export async function confirmWithBiometric(promptMessage: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}
