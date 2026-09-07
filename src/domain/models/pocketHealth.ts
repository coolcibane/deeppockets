/**
 * How close a pocket is to running out.
 *
 * FR5. This is derived from the numbers at read time and is never stored —
 * revision 1 of the schema had an `alert_state` column and it was dropped
 * precisely because a second copy of a derived value can drift from the first.
 *
 * The thresholds live in `domain/rules/pocketCalculations.ts` and nowhere
 * else. No component re-derives them with an `if`.
 */
export const PocketHealth = {
  /** A quarter or more of the pocket is left. */
  normal: 'normal',
  /** Under a quarter left. */
  moderate: 'moderate',
  /** Under a tenth left. An essential pocket in this state is locked. */
  acute: 'acute',
  /** Nothing left, or the pocket was never funded. */
  settled: 'settled',
} as const;

export type PocketHealth = (typeof PocketHealth)[keyof typeof PocketHealth];

/** True for the two states that warrant telling the student something. */
export function isWarning(health: PocketHealth): boolean {
  return health === PocketHealth.moderate || health === PocketHealth.acute;
}