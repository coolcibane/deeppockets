/**
 * The override gate.
 *
 * FR3 and FR5's isolation rules in screen form. Two kinds (`OverrideKind`):
 *
 * - **Transfer** — the spend is more than its pocket holds, essential or not.
 *   The cost, then the pocket the shortfall comes out of.
 * - **Consent** — a non-essential pocket, locked because an essential one is
 *   under a tenth, with the money for this spend. The cost, naming the pocket
 *   at risk, then a yes. Nothing moves.
 *
 * Both are logged: the spend carries `was_override` and a reason naming what
 * moved or what was at risk.
 *
 * A modal, reached by a push from Log spend. Both of those matter together: a
 * gate is an interruption, so it covers what it interrupts; and backing out of
 * it returns to the spend being logged rather than abandoning the spend
 * entirely. Completing it dismisses both, because the spend is written here.
 *
 * # Why the spend is written here
 *
 * An override is two writes — allocation moves between two pockets, then the
 * spend lands — and they are one decision. A transfer without its spend leaves
 * money moved for a purchase that never got recorded; a spend without its
 * transfer puts the pocket past what it holds, which is the state this rule
 * exists to prevent. A consent override is the spend alone. So both go inside one transaction, which
 * is what `saveAllocationIn` and `recordSpendIn` are for.
 *
 * Log spend cannot do it, because it does not know which pocket the money came
 * from — that is the second step, and it happens here.
 *
 * # The two steps are data
 *
 * Held in one `OverrideProgress` value rather than as two routes. A rule about
 * consent that lives in a navigation stack can be walked around — a deep link,
 * a restored modal, a back gesture that lands on step two. `overrideSteps.ts`
 * holds it, and `canOverride` is the only thing that earns `overrideConfirmed`.
 *
 * # The treatment
 *
 * §7.3: the override is "the quiet tier in critical ink. It sits last and
 * lowest in a stack... the one treatment a colour-blind user still reads
 * correctly by position. There is no filled red button." So neither step has a
 * primary: the way out is a secondary above, and the way through is quiet
 * critical, last.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  OverrideStep,
  SourceChoice,
  UNSTARTED,
  acknowledgeCost,
  askForPin,
  backFromPin,
  backToCost,
  canOverride,
  chooseSource,
  confirmPin,
  monthAfter,
  readyForPin,
  type OverrideContext,
  type OverrideProgress,
} from '@/components/override';
import { saveAllocationIn } from '@/db/budget';
import { newId } from '@/db/client';
import { useDatabase } from '@/db/DatabaseProvider';
import { recordSpendIn } from '@/db/ledger';
import { markListLoggedIn } from '@/db/lists';
import { studentFor } from '@/db/student';
import { usePeriod } from '@/db/usePeriod';
import type { CurrentAllowance } from '@/db/pockets';
import { Money } from '@/domain/money';
import type { Pocket } from '@/domain/models/pocket';
import {
  OverrideKind,
  RequiresOverride,
  applyOverrideTransfer,
  authoriseSpend,
  type AtRiskPocket,
} from '@/domain/rules/spendAuthorisation';
import { consentReasonFor, joinNames, overrideReasonFor } from '@/components/log-spend';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { checkPin } from '@/lib/pin';
import { pinWarning, wrongPinsSoFar } from '@/lib/pinAttempts';
import {
  Button,
  DockedBarSurface,
  InlineAlert,
  NothingState,
  PinDots,
  PinKeypad,
  PIN_LENGTH,
  ScreenShell,
  Surface,
  Text,
  Toast,
  formatMoney,
  layout,
  useTheme,
} from '@/theme';

export default function OverrideScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const database = useDatabase();
  const { state } = usePeriod(database, session?.user.id);
  const goBack = useGoBack('/');

  const { templateId, amountCents, description, listId } = useLocalSearchParams<{
    templateId?: string;
    amountCents?: string;
    description?: string;
    /** Set when the spend is a list being logged; see Log spend. */
    listId?: string;
  }>();

  const amount = new Money(Number(amountCents ?? '0'));
  const pocket =
    state.status === 'ready'
      ? (state.pockets.find((entry) => entry.templateId === templateId) ?? null)
      : null;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {state.status !== 'ready' || pocket === null || !amount.isPositive ? (
        <Unreachable onBack={goBack} />
      ) : (
        <Gate
          pocket={pocket}
          amount={amount}
          description={description ?? null}
          listId={listId ?? null}
          pockets={state.pockets}
          allowance={state.allowance}
          onBack={goBack}
        />
      )}
    </SafeAreaView>
  );
}

/**
 * Landed here without a spend to authorise — a cold start into the modal, a
 * reload, or a link. Said plainly rather than drawing an empty gate, because a
 * gate with nothing behind it invites the student to press through it.
 */
function Unreachable({ onBack }: { onBack: () => void }) {
  return (
    <ScreenShell title="Override" onBack={onBack}>
      <NothingState
        variant="empty"
        icon="triangle-alert"
        title="There is no spend to authorise"
        message="This screen stands between a refused spend and the ledger. It opens by itself when one is needed."
        action={{ label: 'Go back', onPress: onBack }}
      />
    </ScreenShell>
  );
}

function Gate({
  pocket,
  amount,
  description,
  listId,
  pockets,
  allowance,
  onBack,
}: {
  pocket: Pocket;
  amount: Money;
  description: string | null;
  listId: string | null;
  pockets: Pocket[];
  allowance: CurrentAllowance | null;
  onBack: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const { session, signOut } = useAuth();
  const [progress, setProgress] = useState<OverrideProgress>(UNSTARTED);
  const [failure, setFailure] = useState<string | null>(null);
  const [pinEntry, setPinEntry] = useState('');
  const [pinShake, setPinShake] = useState(0);
  const [checkingPin, setCheckingPin] = useState(false);
  const [wrongPins, setWrongPins] = useState(wrongPinsSoFar);
  const student = useMemo(
    () => (session === null ? null : studentFor(database, session.user.id)),
    [database, session]
  );

  const authorisation = authoriseSpend({ pocket, amount, allPockets: pockets });

  /**
   * The figures the period has moved on to since Log spend asked. A spend that
   * no longer needs the gate is let through rather than held: the refusal is
   * about the state of the pockets, and if that has changed it is no longer
   * true.
   */
  if (!(authorisation instanceof RequiresOverride)) {
    return (
      <ScreenShell title="Override" onBack={onBack}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title={`${pocket.name} no longer needs the override`}
          message="The figures have changed since this spend was started. Log it as an ordinary spend."
          action={{ label: 'Back to the spend', onPress: onBack }}
        />
      </ScreenShell>
    );
  }

  if (authorisation.hasNoSources) {
    return (
      <ScreenShell title="Override" onBack={onBack}>
        <NothingState
          variant="empty"
          icon="triangle-alert"
          title="There is nowhere to take it from"
          message={`That is ${formatMoney(authorisation.shortfall.cents)} more than ${pocket.name} has, and no other pocket has enough to spare. Money has to come from somewhere, so the split has to change before this spend can happen.`}
          action={{
            label: 'Adjust split',
            onPress: () => router.replace('/allocate'),
          }}
        />
      </ScreenShell>
    );
  }

  const kind = authorisation.overrideKind;
  const transfer = kind === OverrideKind.transfer;
  // A transfer moves the shortfall, so the pocket ends at exactly nothing.
  const transferAmount = authorisation.shortfall;
  const source =
    progress.sourceTemplateId === null
      ? null
      : (pockets.find((entry) => entry.templateId === progress.sourceTemplateId) ?? null);
  const context: OverrideContext = { kind, sources: authorisation.sources, transferAmount };
  const stepTwoDone = readyForPin(progress, context);

  /** Written only from a progress the PIN has confirmed — see `canOverride`. */
  const write = (confirmed: OverrideProgress) => {
    if (!canOverride(confirmed, context) || allowance === null || (transfer && source === null)) return;

    try {
      const moved =
        transfer && source !== null
          ? applyOverrideTransfer({ from: source, to: pocket, amount: transferAmount })
          : null;

      // One transaction: the transfer and the spend land together or not at
      // all. See this file's header.
      database.transaction((tx) => {
        if (moved !== null) {
          saveAllocationIn(tx, {
            allowanceId: allowance.allowanceId,
            entries: pockets.map((entry) => ({
              templateId: entry.templateId,
              amount:
                entry.templateId === moved.from.templateId
                  ? moved.from.allocated
                  : entry.templateId === moved.to.templateId
                    ? moved.to.allocated
                    : entry.allocated,
            })),
          });
        }
        const transactionId = recordSpendIn(tx, {
          transactionId: newId(),
          pocketId: requirePocketId(pocket),
          amount,
          description,
          occurredAt: new Date(),
          // Earned by `canOverride`, and nowhere else.
          wasOverride: true,
          overrideReason:
            source !== null && transfer
              ? overrideReasonFor(source, transferAmount)
              : consentReasonFor(authorisation.atRisk),
        });
        // A list being logged is marked in the same transaction, for the
        // reason Log spend gives.
        if (listId !== null && session !== null) {
          markListLoggedIn(tx, { userId: session.user.id, listId, transactionId });
        }
      });

      // Both this gate and the Log spend underneath it: the spend it was
      // collecting has been written, so returning to that form would offer to
      // write it again.
      if (router.canDismiss()) router.dismissAll();
      else onBack();
    } catch (error) {
      setFailure(
        `Nothing moved and nothing logged — ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  /** BR-05: the fourth digit is the submit; a wrong PIN shakes and clears (§7.17). */
  const pinDigit = (value: string) => {
    if (checkingPin || student === null) return;
    const next = `${pinEntry}${value}`;
    setPinEntry(next);
    if (next.length < PIN_LENGTH) return;

    setCheckingPin(true);
    void checkPin(next, student.pinHash).then((answer) => {
      setCheckingPin(false);
      setPinEntry('');
      if (answer === 'right') {
        const confirmed = confirmPin(progress);
        setProgress(confirmed);
        write(confirmed);
        return;
      }
      // NFR4: the fifth wrong PIN in a row signs out, wherever it was typed.
      if (answer === 'tooMany') {
        void signOut();
        return;
      }
      setWrongPins(wrongPinsSoFar());
      setPinShake((key) => key + 1);
    });
  };

  const onCost = progress.step === OverrideStep.cost;
  const onPin = progress.step === OverrideStep.pin;

  return (
    <ScreenShell
      title="Override"
      onBack={onBack}
      docked={
        failure === null ? (
          <DockedBarSurface
            style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}
          >
            {/*
              §7.3: stacked, never side by side, and the override last and
              lowest in critical ink. The way out sits above it, so the
              position alone distinguishes them.
            */}
            <Button
              label={onCost ? 'Not now' : 'Back'}
              tier="secondary"
              onPress={
                onCost
                  ? onBack
                  : onPin
                    ? () => {
                        setPinEntry('');
                        setProgress(backFromPin(progress, kind));
                      }
                    : () => setProgress(backToCost())
              }
            />
            {onPin ? null : (
              <Button
                tier="quiet"
                critical
                label={
                  onCost
                    ? `Spend ${amount.format()} anyway`
                    : !transfer
                      ? `Spend ${amount.format()} from ${pocket.name}`
                      : source === null
                        ? 'Choose where it comes from'
                        : `Move ${transferAmount.format()} from ${source.name}`
                }
                disabled={onCost ? false : !stepTwoDone}
                onPress={
                  onCost
                    ? () => setProgress(acknowledgeCost(progress, kind))
                    : () => setProgress(askForPin(progress, context))
                }
              />
            )}
          </DockedBarSurface>
        ) : (
          <Toast
            visible
            kind="failure"
            message={failure}
            action={{ label: 'Try again', onPress: () => setFailure(null) }}
          />
        )
      }
    >
      <InlineAlert
        flavour="critical"
        title={
          transfer
            ? `${formatMoney(transferAmount.cents)} more than ${pocket.name} has`
            : `${pocket.name} is locked`
        }
        message={refusalFor(authorisation, pocket)}
      />

      {onPin ? (
        <>
          <Text variant="heading">Enter your PIN</Text>
          <Text variant="meta" color={theme.color.subLine}>
            {transfer && source !== null
              ? `To move ${formatMoney(transferAmount.cents)} from ${source.name} and spend ${formatMoney(amount.cents)} from ${pocket.name}.`
              : `To spend ${formatMoney(amount.cents)} from ${pocket.name}.`}
          </Text>
          <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
            <PinDots filled={pinEntry.length} shakeKey={pinShake} />
          </View>
          {pinWarning(wrongPins) !== null ? (
            <Text variant="meta" color={theme.color.subLine}>
              {pinWarning(wrongPins)}
            </Text>
          ) : null}
          <PinKeypad
            onDigit={pinDigit}
            onDelete={() => {
              if (!checkingPin) setPinEntry((current) => current.slice(0, -1));
            }}
          />
        </>
      ) : onCost ? (
        <Cost
          pocket={pocket}
          amount={amount}
          pockets={pockets}
          allowance={allowance}
          atRisk={authorisation.atRisk}
        />
      ) : !transfer ? (
        <>
          <Text variant="heading">{`Spend it from ${pocket.name}?`}</Text>
          <Text variant="meta" color={theme.color.subLine}>
            {`${formatMoney(amount.cents)} comes out of ${pocket.name}, leaving ${formatMoney(authorisation.remaining.subtract(amount).cents)}. ${joinNames(authorisation.atRisk.map((p) => p.name))} ${authorisation.atRisk.length === 1 ? 'stays' : 'stay'} under a tenth until money is moved in. The spend is marked as an override.`}
          </Text>
        </>
      ) : (
        <>
          <Text variant="heading">Where does the rest come from?</Text>
          <Text variant="meta" color={theme.color.subLine}>
            Money has to come from somewhere. Whichever pocket you pick gives up{' '}
            {formatMoney(transferAmount.cents)} of its allocation — richest first.
          </Text>
          {authorisation.sources.map((candidate) => (
            <SourceChoice
              key={candidate.templateId}
              source={candidate}
              iconKey={
                pockets.find((entry) => entry.templateId === candidate.templateId)
                  ?.iconKey ?? ''
              }
              chosen={candidate.templateId === progress.sourceTemplateId}
              enough={candidate.surplus.gte(transferAmount)}
              onChoose={() => setProgress(chooseSource(progress, candidate.templateId))}
            />
          ))}
        </>
      )}
    </ScreenShell>
  );
}

/**
 * The refusal, in a sentence: why this spend needs the override, and — when
 * an essential pocket is under a tenth — which one.
 */
function refusalFor(authorisation: RequiresOverride, pocket: Pocket): string {
  const { atRisk, remaining } = authorisation;
  const names = joinNames(atRisk.map((entry) => entry.name));
  const verb = atRisk.length === 1 ? 'has' : 'have';
  if (authorisation.overrideKind === OverrideKind.consent) {
    return `${names} ${verb} under a tenth left, so spending from a non-essential pocket takes your OK until ${atRisk.length === 1 ? 'it is' : 'they are'} topped up. This comes out of ${pocket.name}'s own money and nothing moves.`;
  }
  const has = remaining.isPositive ? formatMoney(remaining.cents) : 'nothing left';
  const risk =
    atRisk.length > 0 && !pocket.isEssential ? ` ${names} ${verb} under a tenth left, too.` : '';
  return `${pocket.name} has ${has}. The rest has to come from another pocket, so this takes two steps.${risk}`;
}

/**
 * Step one: what the spend costs the rest of the month.
 *
 * FR5 asks for this before the second step, and it is deliberately not the
 * pocket's balance — the student has already been shown that, twice. It is
 * what the whole month looks like afterwards, measured with `monthAfter`,
 * which re-runs the same `calculateVelocity` Home's hero uses so the gate
 * cannot describe a different month from the screen behind it.
 */
function Cost({
  pocket,
  amount,
  pockets,
  allowance,
  atRisk,
}: {
  pocket: Pocket;
  amount: Money;
  pockets: Pocket[];
  allowance: CurrentAllowance | null;
  /** The trade-off: the essential pockets under a tenth, named first. */
  atRisk: readonly AtRiskPocket[];
}) {
  const theme = useTheme();

  const after = useMemo(
    () =>
      allowance === null
        ? null
        : monthAfter({ pocket, amount, allPockets: pockets, period: allowance.period }),
    [pocket, amount, pockets, allowance]
  );

  if (after === null) {
    return (
      <Text variant="meta" color={theme.color.subLine}>
        There is no period covering today, so what this costs cannot be worked out.
      </Text>
    );
  }

  const days = `${after.daysRemaining} ${after.daysRemaining === 1 ? 'day' : 'days'}`;

  return (
    <Surface
      radius={theme.radius.card}
      style={{ padding: layout.cardPadding, rowGap: theme.spacing.space3 }}
    >
      <Text variant="heading">What this costs the rest of the month</Text>

      {atRisk.map((entry) => (
        <Line
          key={entry.templateId}
          label={`${entry.name} has`}
          value={
            entry.remaining.isNegative
              ? `${formatMoney(entry.remaining.negate().cents)} over`
              : `${formatMoney(entry.remaining.cents)} left`
          }
        />
      ))}
      <Line label={`Spending ${formatMoney(amount.cents)} from ${pocket.name}`} />
      <Line
        label="Leaves you"
        value={`${formatMoney(after.remaining.cents)} for ${days}`}
      />
      <Line label="Which is" value={`${formatMoney(after.perDay.cents)} a day`} />
      <Line
        label="Down from today by"
        value={`${formatMoney(after.perDayLost.cents)} a day`}
      />

      <Text variant="meta" color={theme.color.subLine}>
        Nothing has been spent or moved yet.
      </Text>
    </Surface>
  );
}

/** One fact, read down the card: label left, figure right. */
function Line({ label, value }: { label: string; value?: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        columnGap: layout.inlineGap,
      }}
    >
      <Text variant="meta" color={theme.color.subLine} style={{ flexShrink: 1 }}>
        {label}
      </Text>
      {value === undefined ? null : (
        <Text variant="body" weight={600} numeric>
          {value}
        </Text>
      )}
    </View>
  );
}

/** @see the same guard in `log-spend.tsx`. */
function requirePocketId(pocket: Pocket): string {
  if (pocket.pocketId === null) {
    throw new Error(`${pocket.name} has not been written to this period yet`);
  }
  return pocket.pocketId;
}
