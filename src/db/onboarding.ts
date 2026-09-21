/**
 * Everything onboarding writes, in one transaction.
 *
 * The five steps collect a draft; this is what turns it into a month. It is
 * separate from `budget.ts` because that file holds writes any screen may
 * make, one at a time, and this holds the one sequence that must happen
 * exactly once and completely.
 *
 * # All or nothing
 *
 * `RootNavigator` decides whether onboarding runs by asking whether the
 * student has an allowance covering today. That makes a partial write the
 * worst outcome available: an allowance landing without its pockets would send
 * the student straight past onboarding to a Home with nothing on it and no
 * screen that could fix it. One transaction, and a failure leaves them exactly
 * where they were — still onboarding, able to try again.
 *
 * # Order
 *
 * The student first, because everything cascades from that row. Then the
 * templates, so `saveAllocation` has something to allocate to. Then the
 * allowance, then the split. `completeOnboarding` last: `onboarded_at` is the
 * claim that all of the above happened, so it is written once it has.
 */

import { Money } from '../domain/money';
import { splitEvenly } from '../domain/rules/allocation';
import {
  completeOnboardingIn,
  createAllowanceIn,
  createStudentIn,
  createTemplateIn,
  saveAllocationIn,
} from './budget';
import type { Database } from './types';

/** One pocket as the student left the suggested-pockets step. */
export interface ChosenPocket {
  readonly name: string;
  /** A key from the §7.14 identity contract. */
  readonly iconKey: string;
  readonly colourIndex: number;
  /** The catalogue's proposal, which the student may have changed. */
  readonly essential: boolean;
}

export interface OnboardingDraft {
  readonly userId: string;
  readonly displayName: string;
  /** Already hashed (NFR4). See `createStudent`. */
  readonly pinHash: string;
  readonly biometricEnabled: boolean;
  readonly pockets: readonly ChosenPocket[];
  readonly amount: Money;
  /** Day of the month, from §7.18's picker. */
  readonly payday: number;
  readonly asOf?: Date;
}

export interface OnboardingResult {
  readonly allowanceId: string;
  readonly templateIds: readonly string[];
}

/**
 * Writes the student, their pockets, their allowance and an even split.
 *
 * The split is `splitEvenly`, which divides to the cent and gives the
 * remainder to the pockets at the top of the display order — so the month adds
 * up exactly and the odd cent lands on the pocket the student sees first.
 *
 * An even split is a starting point, not a recommendation. Onboarding's five
 * steps have nowhere to set per-pocket amounts (the allowance is only known at
 * step 4, after the pockets are chosen at step 3), and the alternative —
 * writing zeroes — is the one thing `PocketTemplate` exists to avoid: every
 * pocket would open `unfunded`, health `critical`, which reads as a month
 * already in trouble. `saveAllocation` still validates it, so this cannot
 * write a split that breaks BR-01 or BR-09 however it was arrived at.
 */
export function writeOnboarding(
  db: Database,
  {
    userId,
    displayName,
    pinHash,
    biometricEnabled,
    pockets,
    amount,
    payday,
    asOf = new Date(),
  }: OnboardingDraft
): OnboardingResult {
  if (pockets.length === 0) {
    throw new RangeError('onboarding must write at least one pocket');
  }

  return db.transaction((tx) => {
    createStudentIn(tx, {
      userId,
      displayName,
      pinHash,
      biometricEnabled,
      now: asOf,
    });

    // `displayOrder` is the index rather than left to default, so the order on
    // Home is the order of the review step the student just confirmed.
    const templateIds = pockets.map((pocket, index) =>
      createTemplateIn(tx, {
        userId,
        name: pocket.name,
        iconKey: pocket.iconKey,
        colourIndex: pocket.colourIndex,
        isEssential: pocket.essential,
        displayOrder: index,
        now: asOf,
      })
    );

    const allowanceId = createAllowanceIn(tx, {
      userId,
      amount,
      payday,
      asOf,
    });

    const shares = splitEvenly(amount, pockets.length);
    saveAllocationIn(tx, {
      allowanceId,
      entries: templateIds.map((templateId, index) => ({
        templateId,
        amount: shares[index],
      })),
      now: asOf,
    });

    completeOnboardingIn(tx, userId, { now: asOf });

    return { allowanceId, templateIds };
  });
}
