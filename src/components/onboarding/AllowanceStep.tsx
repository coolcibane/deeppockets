/**
 * Step 4 — the allowance.
 *
 * One input: how much arrives. §7.5's cents-first field, so digits fill from
 * the right and the comma is placed — there is no way to type R120.4 and mean
 * R120.40.
 *
 * # No payday picker
 *
 * This step used to ask "Which day does it land?" with §7.18's 1–31 grid. It
 * does not any more, because the payday is not the student's to choose: NSFAS
 * disburses on the first Friday of the academic month, which is the rule
 * `domain/dates.ts` already implements and the rule every period boundary in
 * the app is derived from. Asking invited an answer that could only be wrong,
 * and then stored it.
 *
 * §7.18's picker itself stays — it is still specified, still in the kitchen
 * sink, and a screen that genuinely needs a recurring day of the month can use
 * it. This just is not one.
 *
 * The line about an even split is here rather than at the end because this is
 * the screen where the number exists: telling a student what will happen to
 * R3 000 is only useful while they are looking at the R3 000.
 */

import { Money } from '@/domain/money';
import { splitEvenly } from '@/domain/rules/allocation';
import { AmountField, Text, formatMoney, useTheme } from '@/theme';
import { OnboardingShell } from './OnboardingShell';

export interface AllowanceStepProps {
  completed: number;
  onBack?: () => void;
  amountCents: number;
  onAmountChange: (cents: number) => void;
  /** How many pockets the split has to cover, from step 3. */
  pocketCount: number;
  onContinue: () => void;
}

export function AllowanceStep({
  completed,
  onBack,
  amountCents,
  onAmountChange,
  pocketCount,
  onContinue,
}: AllowanceStepProps) {
  const theme = useTheme();

  // The first share, which is what most pockets get; the odd cents go to the
  // pockets at the top of the order. Shown rather than described, because "an
  // even split" is not a number and this is.
  const share =
    amountCents > 0 && pocketCount > 0
      ? splitEvenly(new Money(amountCents), pocketCount)[0]
      : null;

  return (
    <OnboardingShell
      title="Your allowance"
      completed={completed}
      onBack={onBack}
      intro="How much arrives each month. You can change it later."
      action={{ label: 'Continue', onPress: onContinue, disabled: amountCents <= 0 }}
    >
      <AmountField
        label="How much do you get each month?"
        valueCents={amountCents}
        onChangeCents={onAmountChange}
        helper="Before anything is taken off."
      />

      {share !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          We will start by splitting {formatMoney(amountCents)} evenly — about{' '}
          {share.format()} in each of your {pocketCount} pockets. Move it around
          from Home whenever you like.
        </Text>
      ) : null}

      <Text variant="meta" color={theme.color.subLine}>
        Your month runs from the first Friday, when the money lands, to the day
        before the next one.
      </Text>
    </OnboardingShell>
  );
}
