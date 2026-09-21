/**
 * Allocate — deciding what this month's money is for.
 *
 * The screen BR-01 was written for. Every other screen reports the split;
 * this is the only one that sets it, and it is the fix Home's alerts point at
 * when a pocket is locked, a pocket is over, or money is sitting unplaced.
 *
 * Pushed, not a modal. It is a place the student goes and comes back from,
 * and the thing they came back to — Home, or the pocket they opened it from —
 * is the thing whose figures have just changed.
 *
 * # Nothing here does arithmetic
 *
 * The draft lives in `allocationDraft.ts` and the rules judge it:
 * `unallocatedAmount` is what the docked bar reports, `validateAllocation` is
 * what the save is gated on, and `saveAllocation` calls that same validation
 * again on the way to SQLite. Three checks, one rule, no second copy of BR-01
 * anywhere on the screen.
 *
 * # The ceiling reports, it does not prevent
 *
 * §7.6: "the plus stays live past the total; the owning screen states the
 * overshoot". So the steppers never stop, the docked bar goes negative and
 * grows its `Over by` line and hatch, and only `Save` refuses — with the
 * failure's own sentence, which `AllocationFailure.message` owns so that the
 * screen and the write say the same thing.
 *
 * # The docked slot
 *
 * §7.1 gives it one occupant: the live total, which carries `Save` in its own
 * footprint, until a write lands and the §7.8 toast takes the slot for six
 * seconds. They never stack — the bar returns when the toast expires.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AllocateRow,
  amountFor,
  applyTo,
  availableIn,
  draftFrom,
  entriesFrom,
  fromLastMonth,
  isDirty,
  splitEvenlyDraft,
  withAmount,
  type AllocationDraft,
} from '@/components/allocate';
import { saveAllocation } from '@/db/budget';
import { useDatabase } from '@/db/DatabaseProvider';
import { lastAllocationFor, previousAllowanceFor, type CurrentAllowance } from '@/db/pockets';
import { usePeriod } from '@/db/usePeriod';
import { Money } from '@/domain/money';
import type { Pocket } from '@/domain/models/pocket';
import { validateAllocation } from '@/domain/rules/allocation';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  DockedTotalBar,
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  ScreenShell,
  SkeletonRow,
  Text,
  Toast,
  formatMoney,
  useTheme,
} from '@/theme';

export default function AllocateScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const database = useDatabase();
  const { state, reload } = usePeriod(database, session?.user.id);
  // Home and Pocket detail both push here; back is whichever it was.
  const goBack = useGoBack('/');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {state.status === 'loading' ? <Loading onBack={goBack} /> : null}
      {state.status === 'error' ? (
        <Failed error={state.error} onRetry={reload} onBack={goBack} />
      ) : null}
      {state.status === 'ready' ? (
        <Split
          allowance={state.allowance}
          pockets={state.pockets}
          onBack={goBack}
          onSaved={reload}
        />
      ) : null}
    </SafeAreaView>
  );
}

function Loading({ onBack }: { onBack: () => void }) {
  return (
    <ScreenShell title="Allocate" onBack={onBack}>
      {Array.from({ length: MAX_SKELETON_ROWS }, (_, index) => (
        <SkeletonRow key={index} loaded={false}>
          <View style={{ height: 0 }} />
        </SkeletonRow>
      ))}
    </ScreenShell>
  );
}

function Failed({
  error,
  onRetry,
  onBack,
}: {
  error: Error;
  onRetry: () => void;
  onBack: () => void;
}) {
  return (
    <ScreenShell title="Allocate" onBack={onBack}>
      <NothingState
        variant="error"
        icon="triangle-alert"
        title="Your split could not be read"
        message={`Nothing has been changed — this is a problem reading, not writing. ${error.message}`}
        action={{ label: 'Try again', onPress: onRetry }}
      />
    </ScreenShell>
  );
}

/** What the toast is currently saying, and what undoing it would put back. */
type Written =
  | { status: 'none' }
  | { status: 'saved'; previous: AllocationDraft }
  | { status: 'failed'; message: string };

function Split({
  allowance,
  pockets,
  onBack,
  onSaved,
}: {
  allowance: CurrentAllowance | null;
  pockets: Pocket[];
  onBack: () => void;
  onSaved: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const { templateId: focus } = useLocalSearchParams<{ templateId?: string }>();

  // Seeded once, from the split as it stands. Re-seeding on every read would
  // throw away what the student is in the middle of typing when the screen
  // regains focus.
  const [draft, setDraft] = useState<AllocationDraft>(() => draftFrom(pockets));
  const [written, setWritten] = useState<Written>({ status: 'none' });
  const [refused, setRefused] = useState(0);

  /**
   * Last period's split, read once. Null means this is the first month, which
   * is the ordinary case rather than a failure — the shortcut greys out and
   * says so (§7.6), instead of vanishing.
   */
  const lastMonth = useMemo(() => {
    if (allowance === null || session === null) return null;
    const previous = previousAllowanceFor(
      database,
      session.user.id,
      allowance.period.start
    );
    return previous === null ? null : lastAllocationFor(database, previous.allowanceId);
  }, [database, session, allowance]);

  if (allowance === null) {
    return (
      <ScreenShell title="Allocate" onBack={onBack}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="No allowance to split"
          message="There is no money covering today, so there is nothing to divide up yet."
          action={{ label: 'Back to Home', onPress: onBack }}
        />
      </ScreenShell>
    );
  }

  if (pockets.length === 0) {
    return (
      <ScreenShell title="Allocate" onBack={onBack}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="Nothing to allocate to"
          message={`Your ${formatMoney(allowance.amount.cents)} is here, but there are no pockets to put it in.`}
          action={{ label: 'Back to Home', onPress: onBack }}
        />
      </ScreenShell>
    );
  }

  const proposed = applyTo(pockets, draft);
  const available = availableIn(allowance.amount, pockets);
  const validation = validateAllocation({
    allowanceTotal: allowance.amount,
    pockets: proposed,
  });
  const left = validation.unallocated;
  const dirty = isDirty(draft, pockets);

  const save = () => {
    if (!validation.isValid) {
      // §7.3: the button shakes and never changes colour. The reason is
      // already on screen in the alert above.
      setRefused((count) => count + 1);
      return;
    }
    const previous = draftFrom(pockets);
    try {
      saveAllocation(database, {
        allowanceId: allowance.allowanceId,
        entries: entriesFrom(pockets, draft),
      });
      setWritten({ status: 'saved', previous });
      onSaved();
    } catch (error) {
      // §7.8's failure toast: says what did not happen, waits rather than
      // draining, and offers the same action again.
      setWritten({
        status: 'failed',
        message: `Nothing saved — ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  };

  const undo = () => {
    if (written.status !== 'saved') return;
    try {
      saveAllocation(database, {
        allowanceId: allowance.allowanceId,
        entries: entriesFrom(pockets, written.previous),
      });
      setDraft(written.previous);
      setWritten({ status: 'none' });
      onSaved();
    } catch (error) {
      setWritten({
        status: 'failed',
        message: `Nothing put back — ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  };

  return (
    <ScreenShell
      title="Allocate"
      onBack={onBack}
      docked={
        written.status === 'none' ? (
          <DockedTotalBar
            label="Left to allocate"
            totalCents={left.cents}
            // The bar's own over line, which §7.19 gives it: the figure stays
            // ink and this carries the status.
            overByCents={left.isNegative ? left.abs.cents : 0}
            action={
              <Button
                label={dirty ? 'Save split' : 'Saved'}
                size="lg"
                disabled={!dirty}
                shakeKey={refused}
                onPress={save}
              />
            }
          />
        ) : (
          <Toast
            visible
            kind={written.status === 'saved' ? 'success' : 'failure'}
            message={
              written.status === 'saved'
                ? `Split saved · ${formatMoney(available.cents)} placed`
                : written.status === 'failed'
                  ? written.message
                  : ''
            }
            action={
              written.status === 'saved'
                ? { label: 'Undo', onPress: undo }
                : { label: 'Try again', onPress: save }
            }
            onExpire={() => setWritten({ status: 'none' })}
          />
        )
      }
    >
      <Refusal validation={validation} left={left} />

      <View style={{ flexDirection: 'row', columnGap: theme.spacing.space2 }}>
        <View style={{ flex: 1 }}>
          <Button
            label="Split evenly"
            tier="secondary"
            onPress={() => setDraft(splitEvenlyDraft(pockets, available))}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Use last month"
            tier="secondary"
            disabled={lastMonth === null}
            onPress={() => lastMonth && setDraft(fromLastMonth(pockets, lastMonth))}
          />
        </View>
      </View>
      {lastMonth === null ? (
        // §7.6's disabled treatment: greyed in place with a meta line saying
        // why, rather than a control that is simply not there.
        <Text variant="meta" color={theme.color.subLine}>
          This is your first month, so there is no previous split to copy.
        </Text>
      ) : null}

      {proposed.map((pocket) => (
        <AllocateRow
          key={pocket.templateId}
          pocket={pocket}
          amount={amountFor(draft, pocket)}
          onChange={(next) => setDraft(withAmount(draft, pocket.templateId, next))}
        />
      ))}

      {focus !== undefined && !proposed.some((p) => p.templateId === focus) ? (
        // Arrived from a pocket that is not in this period — a stale link, or
        // a template retired since. Said plainly rather than silently ignored.
        <Text variant="meta" color={theme.color.subLine}>
          The pocket you came from is not part of this month.
        </Text>
      ) : null}
    </ScreenShell>
  );
}

/**
 * §7.11 — one alert, the worst true thing, naming a number.
 *
 * Ordered by what stops the save: BR-09's two ends and a negative share are
 * failures the student cannot save through, then the ordinary state of money
 * still to place, which is not a failure at all. Every sentence but the last
 * comes from `AllocationFailure.message`, so the screen cannot word a rule
 * differently from the write that enforces it.
 */
function Refusal({
  validation,
  left,
}: {
  validation: ReturnType<typeof validateAllocation>;
  left: Money;
}) {
  const failure = validation.failures[0];
  if (failure !== undefined) {
    return (
      <InlineAlert
        flavour="critical"
        title={TITLES[failure.reason]}
        message={failure.message}
      />
    );
  }

  if (left.isPositive) {
    return (
      <InlineAlert
        flavour="informational"
        title={`${formatMoney(left.cents)} still to place`}
        message="Money outside a pocket is money with no plan. Split it evenly, or give it to the pockets that need it."
      />
    );
  }

  return null;
}

/** The title above each failure's own sentence. */
const TITLES = {
  exceedsAllowance: 'That is more than you have',
  tooFewPockets: 'Too few pockets',
  tooManyPockets: 'Too many pockets',
  negativeAllocation: 'A pocket cannot go below zero',
} as const;
