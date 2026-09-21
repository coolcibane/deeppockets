// docs/DESIGN_SYSTEM.md §7.14 — frozen, append-only: a returning student's pockets never change colour or glyph.
export const POCKET_IDENTITY = [
  'shopping-basket',
  'utensils',
  'coffee',
  'bus',
  'bike',
  'signal',
  'phone-call',
  'spray-can',
  'washing-machine',
  'book-open',
  'printer',
  'pencil',
  'graduation-cap',
  'house',
  'zap',
  'router',
  'piggy-bank',
  'landmark',
  'beer',
  'tv',
  'headphones',
  'dumbbell',
  'stethoscope',
  'shirt',
  'scissors',
  'gift',
  'heart-handshake',
  'life-buoy',
] as const;

export type PocketIconName = (typeof POCKET_IDENTITY)[number];

/** A pocket type's default identity: its own glyph, and the next hue by modulo. */
export function pocketIdentity(index: number): { hue: number; icon: PocketIconName } {
  return { hue: index % 10, icon: POCKET_IDENTITY[index % POCKET_IDENTITY.length] };
}

/**
 * The theme's end of the contract with the domain.
 *
 * `Pocket.iconKey` is a plain string, deliberately: the identity contract is a
 * design-system token and the rules must not depend on the theme. This is where
 * that string is narrowed to something drawable.
 *
 * A key outside the contract falls back to its first entry rather than throwing
 * or drawing nothing. The column is not constrained to the 28 names — the
 * contract is append-only, and a check listing them would need a migration
 * every time one is added — so a row written by a newer build, or synced from
 * one, can carry a glyph this build has never heard of. A pocket that draws the
 * wrong glyph is recoverable; one that crashes the list is not.
 */
export function pocketIconName(key: string): PocketIconName {
  return (POCKET_IDENTITY as readonly string[]).includes(key)
    ? (key as PocketIconName)
    : POCKET_IDENTITY[0];
}
