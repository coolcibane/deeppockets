/**
 * docs/DESIGN_SYSTEM.md §7.13, the floating island (revised 2026-09-30).
 *
 * Its numbers are stated in the component's own section rather than in §4.3's
 * table, so they are kept apart from `size`; `tokens.test.ts` reads them out
 * of §7.13's sentences.
 */
export const tabIsland = {
  /** "64 tall". */
  height: 64,
  /** "inset 16 from the sides and bottom" — the bottom measured above the gesture bar (decided 2026-09-30). */
  inset: 16,
  /** "a `violet-tint` highlight 52 tall". */
  highlightHeight: 52,
  /** "a `violet` pill 44 tall labelled "+ Spend"". */
  pillHeight: 44,
  /** "1.3× a slot's width". */
  pillSlots: 1.3,
  /** "screens keep 96 of bottom padding so the last row clears it". */
  clearance: 96,
} as const;

export interface TabIslandLayout {
  /** Around the slots: (64 − 52) ÷ 2, so the highlight's corners follow the island's. */
  readonly padding: number;
  readonly slot: number;
  readonly pill: number;
  /** Where each of the four slots starts, from the island's left edge. */
  readonly slotX: readonly [number, number, number, number];
  readonly pillX: number;
  /** "Corners at half its height." */
  readonly corner: number;
  /** "With the island's corner shape": half the highlight's height. */
  readonly highlightCorner: number;
}

/**
 * The island's slots for its width (decided 2026-09-30): four slots and a
 * Spend pill 1.3 slots wide share what is left inside the padding, so a slot
 * is 59.6 at 360dp (an island of 328).
 */
export function tabIslandLayout(width: number): TabIslandLayout {
  const padding = (tabIsland.height - tabIsland.highlightHeight) / 2;
  const slot = (width - 2 * padding) / (4 + tabIsland.pillSlots);
  const pill = slot * tabIsland.pillSlots;
  const pillX = padding + 2 * slot;
  return {
    padding,
    slot,
    pill,
    slotX: [padding, padding + slot, pillX + pill, pillX + pill + slot],
    pillX,
    corner: tabIsland.height / 2,
    highlightCorner: tabIsland.highlightHeight / 2,
  };
}
