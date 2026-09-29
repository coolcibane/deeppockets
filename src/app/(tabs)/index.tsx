/**
 * Home.
 *
 * The screen the app opens on: what is left of this month, where it is, and
 * the one action that changes it.
 *
 * Every figure comes out of SQLite and through the domain rules — the hero's
 * state is `calculateTotal`, each row's is `calculatePocket`, the per-day
 * figure and the shortfall are `calculateVelocity`. There is no arithmetic on
 * this screen, which is what makes it impossible for the hero to say the month
 * is fine while a row under it says otherwise.
 *
 * # No docked Log spend
 *
 * §7.1 gives this screen a docked slot and Log spend used to sit in it. It is
 * gone: §7.13's centre action is the same action, is present on every tab
 * including this one, and the two sat one above the other. One entry point,
 * and the vertical space goes back to the rows.
 *
 * # Offline
 *
 * Home reads the local database and nothing else, so it behaves identically
 * with the radio off. What changes offline is only whether the phone's writes
 * have reached the server, and §7.19's sync pill in the header says that —
 * "Synced 14:02", "Offline · 3 to send" — and opens Settings' sync rows.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePeriodCloseNotice } from '@/components/onboarding/BudgetGate';
import { HeaderSyncPill } from '@/components/sync/HeaderSyncPill';
import { isoDate } from '@/db/conversions';
import { useDatabase } from '@/db/DatabaseProvider';
import { goalViewsFor } from '@/db/goals';
import { dailySpendsInPeriod } from '@/db/ledger';
import type { CurrentAllowance } from '@/db/pockets';
import { usePeriod } from '@/db/usePeriod';
import { periodDays } from '@/domain/dates';
import type { Pocket } from '@/domain/models/pocket';
import {
  calculatePocket,
  calculateTotal,
  essentialsAtRisk,
  isLockedIn,
} from '@/domain/rules/pocketCalculations';
import { unallocatedAmount } from '@/domain/rules/allocation';
import { nudgeFor, type Nudge, type NudgeKind } from '@/domain/rules/nudges';
import { calculateVelocity, perDayUntilPayday, type VelocitySnapshot } from '@/domain/rules/velocity';
import { useAuth } from '@/lib/auth';
import { dismissNudge, readDismissedNudges } from '@/lib/devicePreferences';
import { markFirstScreen } from '@/lib/startupTiming';
import {
  Button,
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  PocketRow,
  ScreenShell,
  SkeletonRow,
  decided,
  formatMoney,
  useTheme,
  type HeroProps,
} from '@/theme';

type Total = ReturnType<typeof calculateTotal>;

/**
 * Where allocation and allowance setup live until onboarding exists.
 *
 * Profile is the hub that will own both, so it is where the two empty-state
 * actions point. This is a tab switch, not a push: there is nothing to come
 * back from, and Profile is a place the student can act — the dev section
 * there is what writes a month today. Repoint both the day onboarding lands.
 */
const SETUP_LIVES_ON = '/profile' as const;

export default function HomeScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const database = useDatabase();
  const { state, reload } = usePeriod(database, session?.user.id);
  const { justClosed, acknowledge } = usePeriodCloseNotice();

  // Home with its figures on screen: a cold start's end, when no lock came first.
  useEffect(() => {
    if (state.status === 'ready') markFirstScreen('home');
  }, [state.status]);

  /**
   * The month just closed: say what happened to it, once.
   *
   * Pushed rather than drawn here, because the summary is a whole screen's
   * worth of statement rows and Home's one alert slot is for the worst true
   * thing about *this* month. Acknowledged before the push, so coming back
   * from it does not push it again. Profile keeps a way back to it.
   */
  useFocusEffect(
    useCallback(() => {
      if (justClosed === null) return;
      acknowledge();
      router.push({
        pathname: '/period-close/[allowanceId]',
        params: { allowanceId: justClosed.closedAllowanceId },
      });
    }, [justClosed, acknowledge])
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {state.status === 'loading' ? <Loading /> : null}
      {state.status === 'error' ? <Failed error={state.error} onRetry={reload} /> : null}
      {state.status === 'ready' ? (
        <Period allowance={state.allowance} pockets={state.pockets} />
      ) : null}
    </SafeAreaView>
  );
}

/**
 * §7.9 — the rows minus their facts, never more than three.
 *
 * No hero skeleton: a placeholder where a balance goes is the one thing this
 * screen must not draw, because a grey bar in that position reads as an amount.
 */
function Loading() {
  return (
    <ScreenShell title="Home" headerAccessory={<HeaderSyncPill />}>
      {Array.from({ length: MAX_SKELETON_ROWS }, (_, index) => (
        <SkeletonRow key={index} loaded={false}>
          <View style={{ height: 0 }} />
        </SkeletonRow>
      ))}
    </ScreenShell>
  );
}

/**
 * §7.10's error variant: a bordered card that keeps the surrounding UI alive.
 * The header and the tab bar stay, so the student is not trapped here.
 */
function Failed({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <ScreenShell title="Home" headerAccessory={<HeaderSyncPill />}>
      <NothingState
        variant="error"
        icon="triangle-alert"
        title="Your pockets could not be read"
        message={`Nothing has been changed — this is a problem reading, not writing. ${error.message}`}
        action={{ label: 'Try again', onPress: onRetry }}
      />
    </ScreenShell>
  );
}

function Period({
  allowance,
  pockets,
}: {
  allowance: CurrentAllowance | null;
  pockets: Pocket[];
}) {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const total = useMemo(() => calculateTotal(pockets), [pockets]);
  const velocity = useMemo(
    () =>
      allowance === null
        ? null
        : calculateVelocity({ pockets, period: allowance.period, asOf: new Date() }),
    [allowance, pockets]
  );

  // FR13: the nudge, if one is worth saying — read with the month, so a spend
  // or a move on another screen is in it when Home regains focus.
  const [dismissVersion, setDismissVersion] = useState(0);
  const nudge = useMemo(() => {
    if (allowance === null || velocity === null || userId === undefined) return null;
    const now = new Date();
    const today = isoDate(now);
    const goals = goalViewsFor(database, userId).map((view) => view.goal);
    const goal = goals.find((g) => g.isDefaultSweep) ?? goals.find((g) => !g.isSystem) ?? null;
    return nudgeFor({
      pockets,
      period: allowance.period,
      daysRemaining: velocity.daysRemaining,
      spentByDay: dailySpendsInPeriod(database, {
        allowanceId: allowance.allowanceId,
        periodStart: allowance.period.start,
        asOf: now,
      }),
      goalName: goal?.name ?? null,
      dismissed: new Set(readDismissedNudges(userId, today) as NudgeKind[]),
    });
    // `dismissVersion` is the re-read after "Not today".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowance, pockets, velocity, database, userId, dismissVersion]);

  // No allowance covering today: there is no money and no period, so there is
  // no hero to bear. The plain §7.10 empty state.
  if (allowance === null || velocity === null) {
    return (
      <ScreenShell title="Home" headerAccessory={<HeaderSyncPill />}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="No allowance yet"
          message="Once Deep Pockets knows what you get and when it lands, this is where your month lives."
          // Onboarding owns this the day it exists.
          action={{ label: 'Set up my allowance', onPress: () => router.navigate(SETUP_LIVES_ON) }}
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title="Home"
      headerAccessory={<HeaderSyncPill />}
      hero={heroFor(total, velocity, allowance, pockets.length > 0)}
    >
      <Alert
        pockets={pockets}
        total={total}
        velocity={velocity}
        allowance={allowance}
        nudge={nudge}
        onDismissNudge={(kind) => {
          if (userId === undefined) return;
          dismissNudge(userId, isoDate(new Date()), kind);
          setDismissVersion((v) => v + 1);
        }}
      />

      {pockets.length === 0 ? (
        // Hero-bearing empty (§7.10): the money exists, so the hero stays and
        // re-labels "Unallocated". Only the list is empty.
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="Nothing is in a pocket yet"
          message={`Your ${formatMoney(allowance.amount.cents)} is here and unallocated. Pockets are how you decide what it is for.`}
          // The pocket picker owns this the day it exists.
          action={{ label: 'First pocket', onPress: () => router.navigate(SETUP_LIVES_ON) }}
        />
      ) : (
        pockets.map((pocket) => (
          <PocketRow
            key={pocket.templateId}
            pocket={pocket}
            subLine={subLineFor(pocket)}
            // Pushed, so back comes back here rather than to whichever tab was
            // last touched. The name rides along so the pushed screen's §7.1
            // header is right on its first frame instead of reading "Pocket"
            // until a query answers. `via` asks for behaviour 6's spring,
            // which is Home → pocket's alone.
            onPress={() =>
              router.push({
                pathname: '/pocket/[templateId]',
                params: { templateId: pocket.templateId, name: pocket.name, via: 'home' },
              })
            }
          />
        ))
      )}
    </ScreenShell>
  );
}

/**
 * §7.1's hero, and §7.10's hero-bearing empty when there is money but no pocket
 * to put it in — "the money exists, so hiding the balance would be the wrong
 * reassurance".
 *
 * Two views since 2026-09-30, and a tap switches them: **Remaining** — the
 * balance, of the allowance, days to payday, one meter — and **Per day** —
 * what is left ÷ days to payday with the cents floored (`perDayUntilPayday`),
 * over one meter segment per day of the period. The Unallocated hero has no
 * second view: with nothing in a pocket there is nothing to divide.
 */
function heroFor(
  total: Total,
  velocity: VelocitySnapshot,
  allowance: CurrentAllowance,
  hasPockets: boolean
): HeroProps {
  if (!hasPockets) {
    // Deliberately not `spentOut`: there is money and no pocket holding it, so
    // the empty track is the true reading here. Nothing has been spent.
    return { overLabel: 'Unallocated', amountCents: 0, level: 0, health: 'critical' };
  }

  const toPayday = `${velocity.daysRemaining} ${velocity.daysRemaining === 1 ? 'day' : 'days'} to payday`;
  // Resolved 2026-09-11: an overspent total shows R0,00 in ink; the overspend
  // lives only on the "Over by" line, and no minus glyph enters money.
  const remaining = total.over && decided.overspentAmount === 'zero' ? 0 : total.remaining.cents;

  return {
    overLabel: 'Remaining',
    amountCents: remaining,
    over: total.over,
    overspendCents: total.overspend.cents,
    subLine: `of ${formatMoney(allowance.amount.cents)} · ${toPayday}`,
    level: total.level,
    health: total.health,
    spentOut: total.spentOut,
    perDay: {
      overLabel: 'Per day',
      amountCents: perDayUntilPayday(velocity.allowanceRemaining, velocity.daysRemaining).cents,
      subLine: `${formatMoney(remaining)} left · ${toPayday}`,
      days: periodDays(allowance.period, new Date()),
    },
  };
}

/** A pocket row's `meta` sub-line. The unfunded and over lines are the row's own (§7.2). */
function subLineFor(pocket: Pocket): string | undefined {
  const { remaining, over, unfunded } = calculatePocket(pocket);
  if (unfunded || over) return undefined;
  return `${formatMoney(pocket.spent.cents)} spent · ${formatMoney(remaining.cents)} left`;
}

/**
 * §7.11 — one alert, naming a number the student can check.
 *
 * One at a time on purpose: a stack of warnings is a screen a student learns to
 * scroll past, so only the worst true thing is said. Ordered by how much of the
 * month it costs them — the whole period over, then a single pocket over, then
 * the non-essential pockets FR5 has locked, then a burn rate that does not
 * reach payday.
 *
 * Every one of them offers the same fix, because it is the same fix: §7.11
 * asks for the action to be the thing that resolves the alert, and what
 * resolves an over pocket, an essential pocket under a tenth, a rate that will not reach
 * payday and money sitting outside a pocket is moving the split. Home has no
 * docked bar to put a standing "Adjust split" in (§7.1, revised 2026-09-21)
 * and no room for one that is always there, so it rides the alert — present
 * exactly when there is something to adjust.
 */
function Alert({
  pockets,
  total,
  velocity,
  allowance,
  nudge,
  onDismissNudge,
}: {
  pockets: Pocket[];
  total: Total;
  velocity: VelocitySnapshot;
  allowance: CurrentAllowance;
  /** FR13, lowest of all: only when nothing above has something to say. */
  nudge: Nudge | null;
  onDismissNudge: (kind: NudgeKind) => void;
}) {
  const theme = useTheme();
  const days = `${velocity.daysRemaining} ${velocity.daysRemaining === 1 ? 'day' : 'days'}`;
  const adjust = { label: 'Adjust split', onPress: () => router.push('/allocate') };

  if (total.over) {
    return (
      <InlineAlert
        flavour="critical"
        title="You have spent past this month"
        message={`Your pockets together are ${formatMoney(total.overspend.cents)} over, with ${days} still to go.`}
        action={adjust}
      />
    );
  }

  const over = pockets.filter((pocket) => calculatePocket(pocket).over);
  if (over.length > 0) {
    const worst = over[0];
    const others =
      over.length === 1
        ? ''
        : over.length === 2
          ? ' One other pocket is over too.'
          : ` ${over.length - 1} other pockets are over too.`;
    return (
      <InlineAlert
        flavour="critical"
        title={`${worst.name} is over`}
        message={`${formatMoney(calculatePocket(worst).overspend.cents)} more has come out of it than went in.${others}`}
        action={adjust}
      />
    );
  }

  // FR5: an essential pocket under a tenth locks the non-essential ones.
  const atRisk = essentialsAtRisk(pockets);
  const lockedCount = pockets.filter((pocket) => isLockedIn(pocket, pockets)).length;
  if (atRisk.length > 0 && lockedCount > 0) {
    const first = atRisk[0];
    return (
      <InlineAlert
        flavour="caution"
        title={
          lockedCount === 1
            ? 'Your non-essential pocket is locked'
            : `${lockedCount} non-essential pockets are locked`
        }
        message={`${atRisk.length === 1 ? `${first.name} has ${formatMoney(Math.max(0, calculatePocket(first).remaining.cents))} left, under a tenth` : `${atRisk.length} essential pockets are under a tenth`}, so spending from the others takes your OK until ${atRisk.length === 1 ? 'it is' : 'they are'} topped up.`}
        action={adjust}
      />
    );
  }

  if (velocity.willRunShort) {
    return (
      <InlineAlert
        flavour="caution"
        title="This rate does not reach payday"
        message={`You are spending ${formatMoney(velocity.burnRate.cents)} a day. Keep that up and you are ${formatMoney(velocity.projectedShortfall.abs.cents)} short before the ${days} are out.`}
        action={adjust}
      />
    );
  }

  // Last, and informational rather than caution: money still to place is not
  // the month going wrong. It is the one alert here that says something is
  // unfinished rather than something is failing, and it is the reason a
  // student with a perfectly healthy month still has a way to Allocate.
  const unplaced = unallocatedAmount({ allowanceTotal: allowance.amount, pockets });
  if (unplaced.isPositive) {
    return (
      <InlineAlert
        flavour="informational"
        title={`${formatMoney(unplaced.cents)} is not in a pocket`}
        message="Money outside a pocket has no plan and no meter. Put it somewhere before the month starts spending it for you."
        action={adjust}
      />
    );
  }

  // FR13's nudge: informational, never caution — it is an observation, not a
  // warning. Its one action acts on it; "Not today" puts it away until
  // tomorrow, beneath the alert rather than in it (§7.11 allows one action).
  if (nudge !== null) {
    return (
      <View style={{ rowGap: theme.spacing.space1 }}>
        <InlineAlert
          flavour="informational"
          title={nudge.title}
          message={nudge.message}
          action={{ label: NUDGE_ACTION[nudge.action].label, onPress: () => router.push(NUDGE_ACTION[nudge.action].href) }}
        />
        <Button tier="quiet" label="Not today" onPress={() => onDismissNudge(nudge.kind)} />
      </View>
    );
  }

  return null;
}

/** Where a nudge's action goes, and what it says. */
const NUDGE_ACTION = {
  adjustSplit: { label: 'Adjust split', href: '/allocate' },
  goals: { label: 'Goals', href: '/goals' },
  pocketSettings: { label: 'Pocket settings', href: '/pockets' },
} as const;

