/**
 * How close a pocket is to running out: the design system's four states
 * (docs/DESIGN_SYSTEM.md §2.4), and the only health vocabulary in the app.
 *
 * FR5. This is derived from the numbers at read time and is never stored —
 * revision 1 of the schema had an `alert_state` column and it was dropped
 * precisely because a second copy of a derived value can drift from the first.
 *
 * The thresholds live in `domain/rules/pocketCalculations.ts` and nowhere
 * else. No component re-derives them with an `if`.
 *
 * Health alone does not say what a student should see. Two conditions sit
 * beside it on `PocketCalculation`, because they change what a screen draws and
 * not just its colour: `unfunded` (the pocket never had money this period) and
 * `over` (it has been spent past what it had). A pocket spent to exactly zero is
 * neither — it is `critical` with both flags false.
 */
export const PocketHealth = {
  /** A quarter or more of the pocket is left. */
  healthy: 'healthy',
  /** Under a quarter left. */
  caution: 'caution',
  /** Under a tenth left. An essential pocket in this state is locked. */
  warning: 'warning',
  /** Nothing left: spent to zero, or past it. */
  critical: 'critical',
} as const;

export type PocketHealth = (typeof PocketHealth)[keyof typeof PocketHealth];

/** True for the two states in which a pocket is running low but not yet out. */
export function isRunningLow(health: PocketHealth): boolean {
  return health === PocketHealth.caution || health === PocketHealth.warning;
}
