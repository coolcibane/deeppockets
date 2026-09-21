/**
 * Step 4 — the allowance and the payday.
 *
 * The amount is §7.5's cents-first field: digits fill from the right and the
 * comma is placed, so there is no way to type R120.4 and mean R120.40.
 *
 * The payday is §7.18's 1–31 grid. Today it is recorded as
 * `allowance.disbursed_on` — when this month's money arrived — while the
 * period itself stays on the first Friday that `dates.ts` computes. See
 * `disbursementDateFor`.
 *
 * The line about an even split is here rather than at the end because this is
 * the screen where the number exists: telling a student what will happen to
 * R3 000 is only useful while they are looking at the R3 000.
 */

import { View } from 'react-native';

import { Money } from '@/domain/money';
import { splitEvenly } from '@/domain/rules/allocation';
import { AmountField, DayPicker, Text, formatMoney, useTheme } from '@/theme';
import { OnboardingShell } from './OnboardingShell';

export interface AllowanceStepProps {
  completed: number;
  onBack?: () => void;
  amountCents: number;
  onAmountChange: (cents: number) => void;
  payday?: number;
  onPaydayChange: (day: number) => void;
  /** How many pockets the split has to cover, from step 3. */
  pocketCount: number;
  onContinue: () => void;
}

export function AllowanceStep({
  completed,
  onBack,
  amountCents,
  onAmountChange,
  payday,
  onPaydayChange,
  pocketCount,
  onContinue,
}: AllowanceStepProps) {
  const theme = useTheme();
  const ready = amountCents > 0 && payday !== undefined;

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
      intro="How much arrives, and when. You can change both later."
      action={{ label: 'Continue', onPress: onContinue, disabled: !ready }}
    >
      <AmountField
        label="How much do you get each month?"
        valueCents={amountCents}
        onChangeCents={onAmountChange}
        helper="Before anything is taken off."
      />

      <View style={{ rowGap: theme.spacing.space2 }}>
        <Text variant="heading">Which day does it land?</Text>
        <DayPicker value={payday} onChange={onPaydayChange} />
      </View>

      {share !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          We will start by splitting {formatMoney(amountCents)} evenly — about{' '}
          {share.format()} in each of your {pocketCount} pockets. Move it around
          from Home whenever you like.
        </Text>
      ) : null}
    </OnboardingShell>
  );
}
