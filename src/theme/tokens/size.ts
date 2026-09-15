// docs/DESIGN_SYSTEM.md §4.3 — one value per role.
export const size = {
  controlLg: 52,
  controlMd: 44,
  controlSm: 36,

  field: 52,
  row: 68,
  chrome: 56,
  headerCompact: 56,
  collapseDistance: 178,
  discMd: 36,
  discSm: 28,
  bar: 6,
  minFill: 12,
  switch: { width: 52, height: 32 },
  switchTravel: 20,
  knob: 24,
  dot: 12,
  swipeReveal: 72,
  grabber: { width: 36, height: 4 },
  timerTrack: 3,

  glyphSm: 13,
  glyphMd: 16,
  glyphLg: 20,
  glyphXl: 24,
} as const;

// §8: measured on the hit box, not the paint — smaller paint expands with hitSlop.
export const MIN_HIT_TARGET = 44;

// Lucide: 2.15 at ≤ 22px, 2.0 above (§4.3).
export function strokeWidthForGlyphSize(px: number): number {
  return px <= 22 ? 2.15 : 2.0;
}
