/**
 * Back, for a screen's §7.1 arrow.
 *
 * `router.back()` is right whenever there is something to go back to, and this
 * is almost always the case — these screens are pushed. The exception is a cold
 * start straight into one: a deep link, a notification, or Expo Go reloading
 * onto whichever route was open. There the stack has one entry, `back()` does
 * nothing, and the arrow looks broken.
 *
 * So: pop when there is a stack, and otherwise replace with the screen this one
 * was pushed from. `replace` rather than `navigate` because the entry being
 * left is not one anybody should be able to come back to — it was never
 * arrived at, it was landed on.
 *
 * The arrow and Android's hardware back then agree, which is the whole point:
 * React Navigation routes the hardware button through the same pop.
 */

import { router, type Href } from 'expo-router';
import { useCallback } from 'react';

export function useGoBack(fallback: Href): () => void {
  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(fallback);
  }, [fallback]);
}
