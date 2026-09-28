/**
 * A PIN's length, restated from `theme/primitives/PinEntry.tsx`'s
 * `PIN_LENGTH` so the tested step logic does not import the theme (which pulls
 * in Reanimated and cannot load under Node). `pinDigits.test.ts` holds the two
 * to the same value.
 */
export const PIN_DIGITS = 4;
