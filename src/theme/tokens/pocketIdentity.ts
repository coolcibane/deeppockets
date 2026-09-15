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
