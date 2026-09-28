/**
 * Allowance — what this month's money is, and so what next month's will be.
 *
 * One figure, in §7.5's cents-first field. The close repeats whatever this
 * says into the next period (`closeElapsedPeriod`), so changing it here is
 * also how a student tells the app their allowance has changed for good.
 *
 * # Report, then refuse
 *
 * BR-01 in the other direction: the allowance cannot drop under what the
 * pockets already hold. The field says so while the figure is being typed —
 * §7.5's error names the exact shortfall — and the save shakes rather than
 * writing, because by now the split is saved and an allowance under it would
 * leave Home's figures adding up to money that is not there. Allocate is one
 * tap away to make room.
 */

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { monthOf } from '@/components/period-close';
import { AllowanceBelowSplit, updateAllowanceAmount } from '@/db/budget';
import { useDatabase } from '@/db/DatabaseProvider';
import { currentAllowanceFor, pocketsIn } from '@/db/pockets';
import { Money } from '@/domain/money';
import { CalendarMonth } from '@/domain/rules/calendar';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  AmountField,
  Button,
  DockedBarSurface,
  NothingState,
  ScreenShell,
  Text,
  formatMoney,
  layout,
  useTheme,
} from '@/theme';

export default function AllowanceScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/profile');
  const userId = session?.user.id;

  const read = useMemo(() => {
    if (userId === undefined) return null;
    const allowance = currentAllowanceFor(database, userId, new Date());
    if (allowance === null) return null;
    const pockets = pocketsIn(database, allowance.allowanceId);
    return {
      allowance,
      allocated: Money.sum(pockets.map((p) => p.allocated)),
      carried: Money.sum(pockets.map((p) => p.carriedIn)),
    };
  }, [database, userId]);

  const [draftCents, setDraftCents] = useState(read?.allowance.amount.cents ?? 0);
  const [refused, setRefused] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  if (read === null) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="Allowance" onBack={goBack}>
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="No allowance this month"
            message="There is no month open to set an allowance on. Reopening the app opens one."
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const draft = new Money(draftCents);
  const available = draft.add(read.carried);
  const short = read.allocated.subtract(available);
  const error = short.isPositive
    ? `${formatMoney(short.cents)} less than your pockets already hold`
    : draft.isZero
      ? 'An allowance has to be more than R0,00'
      : undefined;
  const unchanged = draft.equals(read.allowance.amount);
  const month = monthOf(read.allowance.period);

  const save = () => {
    if (error !== undefined) {
      setRefused((count) => count + 1);
      return;
    }
    try {
      updateAllowanceAmount(database, { allowanceId: read.allowance.allowanceId, amount: draft });
      goBack();
    } catch (caught) {
      if (caught instanceof AllowanceBelowSplit) {
        setRefused((count) => count + 1);
        return;
      }
      setFailure(`Nothing was changed — ${caught instanceof Error ? caught.message : String(caught)}`);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title="Allowance"
        onBack={goBack}
        docked={
          <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
            <Button
              label={unchanged ? 'Save' : `Save ${formatMoney(draftCents)}`}
              size="lg"
              disabled={unchanged}
              shakeKey={refused}
              onPress={save}
            />
            {short.isPositive ? (
              <Button label="Adjust split" tier="quiet" onPress={() => router.push('/allocate')} />
            ) : null}
          </DockedBarSurface>
        }
      >
        <Text variant="meta" color={theme.color.inkMute}>
          {`What lands on payday. ${month} runs to ${endsOn(read.allowance.period.end)}, and next month starts at this amount too.`}
        </Text>

        <AmountField
          label={`${month}'s allowance`}
          valueCents={draftCents}
          onChangeCents={(cents) => {
            setDraftCents(cents);
            setFailure(null);
          }}
          helper={
            read.allocated.isPositive
              ? `${formatMoney(read.allocated.cents)} of it is already split across your pockets`
              : 'None of it is in a pocket yet'
          }
          error={error}
          shakeKey={refused}
        />

        {failure !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {failure}
          </Text>
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}

/** "2 October": the last day of the period, which is the day before payday. */
function endsOn(date: Date): string {
  return `${date.getDate()} ${CalendarMonth.monthNames[date.getMonth()]}`;
}
