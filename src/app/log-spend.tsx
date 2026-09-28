/**
 * Log spend — the app's most repeated action.
 *
 * An amount, the pocket it comes out of, and optionally what it was for.
 * Everything else about a spend is derived: the period comes from the pocket,
 * the owner comes from the period, and `spent_amount` is recomputed inside the
 * same transaction as the ledger row (`recordSpend`).
 *
 * Presented as a modal (see the root layout). That is not decoration: this is
 * opened from §7.13's centre action on any of the four tabs and from a pocket,
 * so the only correct dismissal is back to whatever it was opened over. A
 * `Close` that routed somewhere fixed would be wrong from three of those five
 * places.
 *
 * # The gate is a screen, not a disabled button
 *
 * `authoriseSpend` answers one of three ways and this screen honours all
 * three. Permitted writes. Permitted-with-warning writes too — a non-essential
 * pocket is the student's to overspend, and §7.5's error state names the
 * shortfall rather than blocking. Requires-override sends them to `/override`,
 * which is pushed *on top* of this modal so backing out of the gate returns to
 * the spend rather than abandoning it.
 *
 * So `Log spend` stays live for a locked pocket. Disabling it would put a
 * second, silent copy of FR5's isolation rule on this screen — and a disabled
 * button never explains itself, which is the one thing a refusal must do.
 *
 * # From a list
 *
 * A list's "Log R… from Groceries" opens this with the trolley's total, the
 * list's pocket and its name already filled in, and a `listId`. They are
 * starting values, not a lock: the till may have said something different, and
 * the student corrects it here. The write then marks the list logged in the
 * same transaction as the spend (`markListLoggedIn`), so a list cannot be left
 * offering to log a shop that has already been logged, nor marked done for a
 * spend that never landed. The override gate carries the `listId` on and does
 * the same.
 *
 * # Why the amount comes first
 *
 * §7.5's field is cents-first and takes the keyboard on open. The pocket list
 * is below it and needs no keyboard, so the student types, then taps, and the
 * keyboard never covers the thing they are about to touch.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EMPTY_SPEND,
  PocketChoice,
  canLog,
  descriptionFor,
  limitHelperFor,
  pocketFor,
  shortfallFor,
  type SpendDraft,
} from '@/components/log-spend';
import { newId } from '@/db/client';
import { useDatabase } from '@/db/DatabaseProvider';
import { recordSpendIn } from '@/db/ledger';
import { markListLoggedIn } from '@/db/lists';
import { usePeriod } from '@/db/usePeriod';
import { Money } from '@/domain/money';
import type { Pocket } from '@/domain/models/pocket';
import {
  RequiresOverride,
  SpendPermittedWithWarning,
  authoriseSpend,
} from '@/domain/rules/spendAuthorisation';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  AmountField,
  Button,
  DockedBarSurface,
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  ScreenShell,
  SkeletonRow,
  Text,
  TextField,
  Toast,
  formatMoney,
  useTheme,
} from '@/theme';

export default function LogSpendScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const database = useDatabase();
  const { state, reload } = usePeriod(database, session?.user.id);
  // Home, because a cold start straight into the modal has nothing under it —
  // and Home is where a spend would have been logged from.
  const dismiss = useGoBack('/');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {state.status === 'loading' ? <Loading onClose={dismiss} /> : null}
      {state.status === 'error' ? (
        <Failed error={state.error} onRetry={reload} onClose={dismiss} />
      ) : null}
      {state.status === 'ready' ? (
        <Entry pockets={state.pockets} onClose={dismiss} onWritten={reload} />
      ) : null}
    </SafeAreaView>
  );
}

function Loading({ onClose }: { onClose: () => void }) {
  return (
    <ScreenShell title="Log spend" onBack={onClose}>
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
  onClose,
}: {
  error: Error;
  onRetry: () => void;
  onClose: () => void;
}) {
  return (
    <ScreenShell title="Log spend" onBack={onClose}>
      <NothingState
        variant="error"
        icon="triangle-alert"
        title="Your pockets could not be read"
        message={`Nothing has been logged — this is a problem reading, not writing. ${error.message}`}
        action={{ label: 'Try again', onPress: onRetry }}
      />
    </ScreenShell>
  );
}

function Entry({
  pockets,
  onClose,
  onWritten,
}: {
  pockets: Pocket[];
  onClose: () => void;
  onWritten: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  /**
   * Opened from a pocket, so that pocket is already chosen. Opened from the
   * centre action, so none is — the student is told to pick one rather than
   * having one guessed for them, because a spend against the wrong pocket is
   * a figure that has to be voided and re-entered.
   */
  const { templateId, amountCents, description, listId } = useLocalSearchParams<{
    templateId?: string;
    amountCents?: string;
    description?: string;
    listId?: string;
  }>();
  const { session } = useAuth();
  const [draft, setDraft] = useState<SpendDraft>(() => ({
    ...EMPTY_SPEND,
    templateId: templateId ?? null,
    amount: startingAmount(amountCents),
    description: description ?? '',
  }));
  const [failure, setFailure] = useState<string | null>(null);
  const [refused, setRefused] = useState(0);

  if (pockets.length === 0) {
    return (
      <ScreenShell title="Log spend" onBack={onClose}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="No pockets to spend from"
          message="A spend comes out of a pocket, and this month has none yet."
          action={{ label: 'Close', onPress: onClose }}
        />
      </ScreenShell>
    );
  }

  const pocket = pocketFor(draft, pockets);
  const ready = canLog(draft, pockets);
  const shortfall = shortfallFor(draft, pockets);

  /**
   * The authorisation, live. Recomputed as the student types so the warning
   * for a pocket about to go over appears while the figure is still being
   * entered, rather than arriving as a surprise after the submit.
   */
  const authorisation =
    pocket === null || !draft.amount.isPositive
      ? null
      : authoriseSpend({ pocket, amount: draft.amount, allPockets: pockets });

  const log = () => {
    if (!ready || pocket === null) {
      setRefused((count) => count + 1);
      return;
    }

    if (authorisation instanceof RequiresOverride) {
      // Pushed on top of this modal, carrying the spend with it: the gate
      // completes the write itself, because the transfer and the spend have to
      // land together or not at all.
      router.push({
        pathname: '/override',
        params: {
          templateId: pocket.templateId,
          amountCents: String(draft.amount.cents),
          ...(descriptionFor(draft) === null ? {} : { description: descriptionFor(draft)! }),
          ...(listId === undefined ? {} : { listId }),
        },
      });
      return;
    }

    try {
      const userId = session?.user.id;
      database.transaction((tx) => {
        const transactionId = recordSpendIn(tx, {
          transactionId: newId(),
          pocketId: requirePocketId(pocket),
          amount: draft.amount,
          description: descriptionFor(draft),
          occurredAt: new Date(),
        });
        // One transaction: see "From a list" in the header.
        if (listId !== undefined && userId !== undefined) {
          markListLoggedIn(tx, { userId, listId, transactionId });
        }
      });
      onWritten();
      onClose();
    } catch (error) {
      setFailure(
        `Nothing logged — ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  return (
    <ScreenShell
      title="Log spend"
      onBack={onClose}
      docked={
        failure === null ? (
          <DockedBarSurface
            style={{ rowGap: theme.spacing.space2, paddingVertical: theme.spacing.space3 }}
          >
            <Button
              label={labelFor(draft.amount, authorisation)}
              size="lg"
              disabled={!ready}
              shakeKey={refused}
              onPress={log}
            />
          </DockedBarSurface>
        ) : (
          // §7.8's failure toast: says what did not happen first, does not
          // drain, and waits rather than expiring.
          <Toast
            visible
            kind="failure"
            message={failure}
            action={{ label: 'Try again', onPress: () => setFailure(null) }}
          />
        )
      }
    >
      <AmountField
        label="Amount"
        valueCents={draft.amount.cents}
        onChangeCents={(cents) => setDraft({ ...draft, amount: new Money(cents) })}
        helper={limitHelperFor(pocket)}
        error={shortfall}
        shakeKey={refused}
        onMax={
          pocket === null ? undefined : () => setDraft({ ...draft, amount: maxFor(pocket) })
        }
      />

      {/*
        The other way in: a till slip read into several lines at once. In this
        modal's place, so closing it returns to whatever this was opened over.
        Not offered when this is a list being logged — that spend is already
        filled in from the list.
      */}
      {listId === undefined ? (
        <Button label="Scan a receipt instead" tier="quiet" onPress={() => router.replace('/receipt')} />
      ) : null}

      <TextField
        label="What for"
        value={draft.description}
        onChangeText={(description) => setDraft({ ...draft, description })}
        placeholder="Checkers, the bus, a haircut"
        helper="Optional. Without it the spend shows the time it happened."
      />

      <Warning authorisation={authorisation} />

      <Text variant="label">Out of which pocket</Text>
      {pockets.map((entry) => (
        <PocketChoice
          key={entry.templateId}
          pocket={entry}
          chosen={entry.templateId === draft.templateId}
          onChoose={() => setDraft({ ...draft, templateId: entry.templateId })}
        />
      ))}
    </ScreenShell>
  );
}

/**
 * What the button says.
 *
 * §7.3 asks a sheet's primary to state the exact amount "so the confirm is
 * readable without scrolling back up", and this screen has the same problem:
 * the figure is at the top and the button is docked at the bottom with a list
 * of pockets between them. A spend that needs the override says so, because
 * the next tap opens a gate rather than writing anything, and a button reading
 * "Log R400,00" that instead interrupts would be lying about what it does.
 */
function labelFor(
  amount: Money,
  authorisation: ReturnType<typeof authoriseSpend> | null
): string {
  if (!amount.isPositive) return 'Log spend';
  if (authorisation instanceof RequiresOverride) return `Spend ${amount.format()}…`;
  return `Log ${amount.format()}`;
}

/**
 * §7.11's alert for the two answers that are not a plain yes.
 *
 * The overspend warning is `caution` rather than `critical`: the spend is
 * permitted, and the pocket going into the red is a consequence the student
 * is entitled to choose. The lock is `caution` too — it is not a failure, it
 * is a door with a second step behind it.
 */
function Warning({
  authorisation,
}: {
  authorisation: ReturnType<typeof authoriseSpend> | null;
}) {
  if (authorisation instanceof SpendPermittedWithWarning) {
    return (
      <InlineAlert
        flavour="caution"
        title={`This takes ${authorisation.pocketName} into the red`}
        message={`It would be ${formatMoney(authorisation.overspend.cents)} over. You can still log it — the pocket will show what it owes.`}
      />
    );
  }

  if (authorisation instanceof RequiresOverride) {
    return (
      <InlineAlert
        flavour="caution"
        title={`${authorisation.pocketName} is locked`}
        message={
          authorisation.hasNoSources
            ? `It is essential and nearly empty, and no other pocket has enough to spare. Adjust the split before spending from it.`
            : `It is essential and has ${formatMoney(authorisation.remaining.cents)} left. Spending from it takes two steps, and the money has to come from somewhere.`
        }
      />
    );
  }

  return null;
}

/** A starting amount handed over as a route param, which is a string and may be anything. */
function startingAmount(amountCents: string | undefined): Money {
  const cents = Number(amountCents);
  return Number.isInteger(cents) && cents > 0 ? new Money(cents) : Money.zero;
}

/** §7.5's `Max` chip: everything the pocket still holds, and never below zero. */
function maxFor(pocket: Pocket): Money {
  const remaining = pocket.allocated.add(pocket.carriedIn).subtract(pocket.spent);
  return remaining.isPositive ? remaining : Money.zero;
}

/**
 * A pocket read out of a period always has its row id; the null is for a
 * pocket being *planned*, which is onboarding's case and never this screen's.
 * Stated rather than asserted away, so a future caller that does hand one over
 * fails here instead of writing a ledger row against nothing.
 */
function requirePocketId(pocket: Pocket): string {
  if (pocket.pocketId === null) {
    throw new Error(`${pocket.name} has not been written to this period yet`);
  }
  return pocket.pocketId;
}
