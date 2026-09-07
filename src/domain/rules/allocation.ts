import { Money } from '../money';
import { Pocket } from '../models/pocket';

/**
 * Why an allocation was rejected.
 *
 * Validation returns these, never a bare boolean. A screen has to be able to
 * say *which* rule failed and by how much, and a caller that only needs a
 * yes/no can ask `isValid`.
 */
export const AllocationFailureReason = {
  /** BR-01. The pockets add up to more than there is. */
  exceedsAllowance: 'exceedsAllowance',
  /** BR-09. Fewer than three active templates. */
  tooFewPockets: 'tooFewPockets',
  /** BR-09. More than ten active templates. */
  tooManyPockets: 'tooManyPockets',
  /** A pocket was given a negative amount. */
  negativeAllocation: 'negativeAllocation',
} as const;

export type AllocationFailureReason =
  (typeof AllocationFailureReason)[keyof typeof AllocationFailureReason];

/** BR-09: between three and ten active templates. */
export const MINIMUM_POCKETS = 3;
export const MAXIMUM_POCKETS = 10;

/**
 * One reason an allocation is not acceptable, with enough detail to write a
 * sentence for the student.
 */
export class AllocationFailure {
  readonly reason: AllocationFailureReason;

  /** The pocket at fault, where the failure is about a single pocket. */
  readonly pocketName: string | null;

  /** How far over the line. The excess for BR-01, the size of the negative
   * amount for a negative allocation. */
  readonly amount: Money | null;

  /** The count that broke the rule, for the BR-09 failures. */
  readonly count: number | null;

  constructor(props: {
    reason: AllocationFailureReason;
    pocketName?: string | null;
    amount?: Money | null;
    count?: number | null;
  }) {
    this.reason = props.reason;
    this.pocketName = props.pocketName ?? null;
    this.amount = props.amount ?? null;
    this.count = props.count ?? null;
  }

  /** Copy for the student. Kept next to the reason so the two cannot drift. */
  get message(): string {
    switch (this.reason) {
      case AllocationFailureReason.exceedsAllowance:
        return `That is ${this.amount?.format() ?? ''} more than you have.`;
      case AllocationFailureReason.tooFewPockets:
        return `Keep at least ${MINIMUM_POCKETS} pockets. You have ${this.count ?? 0}.`;
      case AllocationFailureReason.tooManyPockets:
        return `A maximum of ${MAXIMUM_POCKETS} pockets. You have ${this.count ?? 0}.`;
      case AllocationFailureReason.negativeAllocation:
        return `${this.pocketName ?? 'A pocket'} cannot be given less than nothing.`;
    }
  }

  toString(): string {
    return `${this.reason}: ${this.message}`;
  }
}

/** The result of checking a proposed split. */
export class AllocationValidation {
  readonly failures: readonly AllocationFailure[];

  /** What is assigned across every pocket. */
  readonly assigned: Money;

  /** The money to work with: the allowance plus everything carried in. */
  readonly available: Money;

  constructor(props: {
    failures: readonly AllocationFailure[];
    assigned: Money;
    available: Money;
  }) {
    this.failures = props.failures;
    this.assigned = props.assigned;
    this.available = props.available;
  }

  get isValid(): boolean {
    return this.failures.length === 0;
  }

  /** Positive when there is money still to place, negative when the split is
   * over the line. */
  get unallocated(): Money {
    return this.available.subtract(this.assigned);
  }

  has(reason: AllocationFailureReason): boolean {
    return this.failures.some((f) => f.reason === reason);
  }

  toString(): string {
    const names = this.failures.map((f) => f.reason);
    return (
      `AllocationValidation(valid: ${this.isValid}, ` +
      `unallocated: ${this.unallocated}, failures: [${names.join(', ')}])`
    );
  }
}

/**
 * Checks a proposed split.
 *
 * `allowanceTotal` is what arrived this period; carried-in money is read off
 * the pockets themselves, because BR-01 measures the split against the
 * allowance *plus* what rolled over.
 */
export function validateAllocation({
  allowanceTotal,
  pockets,
}: {
  allowanceTotal: Money;
  pockets: readonly Pocket[];
}): AllocationValidation {
  const failures: AllocationFailure[] = [];

  const carriedIn = Money.sum(pockets.map((p) => p.carriedIn));
  const available = allowanceTotal.add(carriedIn);
  const assigned = Money.sum(pockets.map((p) => p.allocated));

  // BR-09, both ends.
  if (pockets.length < MINIMUM_POCKETS) {
    failures.push(
      new AllocationFailure({
        reason: AllocationFailureReason.tooFewPockets,
        count: pockets.length,
      })
    );
  } else if (pockets.length > MAXIMUM_POCKETS) {
    failures.push(
      new AllocationFailure({
        reason: AllocationFailureReason.tooManyPockets,
        count: pockets.length,
      })
    );
  }

  for (const pocket of pockets) {
    if (pocket.allocated.isNegative) {
      failures.push(
        new AllocationFailure({
          reason: AllocationFailureReason.negativeAllocation,
          pocketName: pocket.name,
          amount: pocket.allocated.abs,
        })
      );
    }
  }

  // BR-01.
  if (assigned.gt(available)) {
    failures.push(
      new AllocationFailure({
        reason: AllocationFailureReason.exceedsAllowance,
        amount: assigned.subtract(available),
      })
    );
  }

  return new AllocationValidation({ failures, assigned, available });
}

/** What is left to place: the allowance plus carry-in, less what is assigned. */
export function unallocatedAmount({
  allowanceTotal,
  pockets,
}: {
  allowanceTotal: Money;
  pockets: readonly Pocket[];
}): Money {
  const available = allowanceTotal.add(Money.sum(pockets.map((p) => p.carriedIn)));
  return available.subtract(Money.sum(pockets.map((p) => p.allocated)));
}

/**
 * Splits `total` into `count` parts that add back up to `total` exactly.
 *
 * `R100 / 3` is not three equal amounts, and the cent that does not divide has
 * to go somewhere. It goes to the pockets at the top of the display order —
 * deterministic, and the student sees the odd cent on the pocket they look at
 * first rather than it disappearing.
 */
export function splitEvenly(total: Money, count: number): Money[] {
  if (count <= 0) {
    throw new RangeError('cannot split across no pockets');
  }

  // Truncating division and a remainder that keeps the sign of the dividend,
  // matching Dart's `~/` and `remainder`.
  const base = Math.trunc(total.cents / count);
  let remainder = Math.abs(total.cents % count);

  // Negative totals are not a thing the UI can produce, but if one arrives the
  // remainder must still be handed out in the same direction as the base.
  const step = total.cents < 0 ? -1 : 1;

  const shares: Money[] = [];
  for (let index = 0; index < count; index++) {
    const extra = index < remainder ? step : 0;
    shares.push(new Money(base + extra));
  }
  return shares;
}

/** `splitEvenly` applied to a list of pockets, in display order. */
export function splitEvenlyAcross(
  total: Money,
  pockets: readonly Pocket[]
): Pocket[] {
  const ordered = [...pockets].sort((a, b) => a.displayOrder - b.displayOrder);
  const shares = splitEvenly(total, ordered.length);
  return ordered.map((pocket, i) => pocket.copyWith({ allocated: shares[i] }));
}