/**
 * Pocket detail — one pocket's month.
 *
 * What it was given, what has come out of it, and how it is doing. Pushed from
 * a Home row, and the place both of the actions that change a pocket start
 * from: Log spend opens with this pocket already chosen, and Adjust split goes
 * to Allocate.
 *
 * Keyed by `templateId` and not `pocketId`: the template is what survives a
 * period close, so a link to a pocket still resolves next month.
 *
 * # The hero is the pocket
 *
 * §7.1's hero, with this pocket's figures instead of the period's. Every one
 * of them comes from `calculatePocket` — the same call Home's row for this
 * pocket makes — so the two screens cannot rank it differently. The over, the
 * spent-out and the unfunded states are its own, drawn from the flags rather
 * than guessed from the level, which is what keeps "all gone" and "never
 * funded" visibly apart (§7.14).
 *
 * # The spends
 *
 * `liveLinesFor` reads them; `spendLines.ts` turns them into §7.2 transaction
 * rows and decides what an undescribed line is called and what order they come
 * in. Voided rows are not live and do not appear — but they stay in the table,
 * so the recomputation behind `spent` is still auditable.
 *
 * # Voiding a spend
 *
 * Swipe a spend left for §7.2's reveal panel — `critical`, the glyph and the
 * word, "Void". The panel does not void: it asks, in a §7.7 sheet that names
 * the spend and says what voiding does to the pocket, with "Keep it" first and
 * the void quiet in `critical` ink, last and lowest (§7.3). Only then is the
 * line voided — a soft delete, so the recomputation stays auditable — and
 * §7.8's toast takes the docked slot for its six seconds with Undo, which
 * restores it. A spend voided by accident is one tap from coming back.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { joinNames } from '@/components/log-spend';
import { spendLinesFrom, overrideCountIn, type SpendLine } from '@/components/pocket';
import { useDatabase } from '@/db/DatabaseProvider';
import { deleteTransaction, liveLinesFor, restoreTransaction, voidTransaction } from '@/db/ledger';
import { usePeriod } from '@/db/usePeriod';
import type { Pocket } from '@/domain/models/pocket';
import { RolloverPolicy } from '@/domain/models/enums';
import { calculatePocket, essentialsAtRisk, isLockedIn } from '@/domain/rules/pocketCalculations';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  BottomSheetHost,
  Button,
  DockedBarSurface,
  HEALTH_WORD,
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  ScreenShell,
  SkeletonRow,
  Surface,
  Text,
  Toast,
  TransactionRow,
  decided,
  formatMoney,
  layout,
  pocketIconName,
  useTheme,
  type HeroProps,
} from '@/theme';

export default function PocketDetailScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const database = useDatabase();
  const { state, reload } = usePeriod(database, session?.user.id);
  const goBack = useGoBack('/');

  const { templateId, name } = useLocalSearchParams<{
    templateId: string;
    name?: string;
  }>();

  // The name rides along from the row that was tapped, so the §7.1 header is
  // right on the first frame instead of reading "Pocket" until a query answers.
  const title = name ?? 'Pocket';

  const pocket =
    state.status === 'ready'
      ? (state.pockets.find((entry) => entry.templateId === templateId) ?? null)
      : null;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {state.status === 'loading' ? <Loading title={title} onBack={goBack} /> : null}
      {state.status === 'error' ? (
        <Failed title={title} error={state.error} onBack={goBack} />
      ) : null}
      {state.status === 'ready' ? (
        pocket === null ? (
          <Missing title={title} onBack={goBack} />
        ) : (
          <Detail pocket={pocket} pockets={state.pockets} onBack={goBack} onChanged={reload} />
        )
      ) : null}
    </SafeAreaView>
  );
}

function Loading({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <ScreenShell title={title} onBack={onBack}>
      {Array.from({ length: MAX_SKELETON_ROWS }, (_, index) => (
        <SkeletonRow key={index} loaded={false}>
          <View style={{ height: 0 }} />
        </SkeletonRow>
      ))}
    </ScreenShell>
  );
}

function Failed({
  title,
  error,
  onBack,
}: {
  title: string;
  error: Error;
  onBack: () => void;
}) {
  return (
    <ScreenShell title={title} onBack={onBack}>
      <NothingState
        variant="error"
        icon="triangle-alert"
        title="This pocket could not be read"
        message={`Nothing has been changed — this is a problem reading, not writing. ${error.message}`}
        action={{ label: 'Go back', onPress: onBack }}
      />
    </ScreenShell>
  );
}

/**
 * The template is real but has no pocket in this period — a link from last
 * month, or a template retired since. Not an error: there is nothing wrong,
 * there is just nothing here.
 */
function Missing({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <ScreenShell title={title} onBack={onBack}>
      <NothingState
        variant="empty"
        icon="piggy-bank"
        title="Not part of this month"
        message="This pocket has no share of the current allowance, so there is nothing to show for it yet."
        action={{ label: 'Adjust split', onPress: () => router.push('/allocate') }}
      />
    </ScreenShell>
  );
}

function Detail({
  pocket,
  pockets,
  onBack,
  onChanged,
}: {
  pocket: Pocket;
  /** The whole month: FR5's lock on this pocket depends on the others. */
  pockets: readonly Pocket[];
  onBack: () => void;
  /** Re-reads the period, after a void or an undo moves `spent`. */
  onChanged: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const calculation = calculatePocket(pocket);
  const [confirming, setConfirming] = useState<SpendLine | null>(null);
  const [voided, setVoided] = useState<{ line: SpendLine; seq: number } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const { session: detailSession } = useAuth();
  // Bumped on "Keep it", so the row that was swiped remounts closed.
  const [rowsKey, setRowsKey] = useState(0);

  /**
   * Re-read whenever the period is, which `usePeriod` does on focus — coming
   * back from logging a spend is exactly the moment this list is stale.
   * Keyed off `spent`, because that figure is recomputed inside the same
   * transaction as every ledger write and so changes exactly when the lines do.
   */
  const lines = useMemo(
    () =>
      pocket.pocketId === null
        ? []
        : spendLinesFrom(liveLinesFor(database, pocket.pocketId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, pocket.pocketId, pocket.spent.cents]
  );

  const confirmVoid = () => {
    if (confirming === null) return;
    const line = confirming;
    setConfirming(null);
    try {
      voidTransaction(database, line.transactionId);
      setFailure(null);
      setVoided((current) => ({ line, seq: (current?.seq ?? 0) + 1 }));
      onChanged();
    } catch (error) {
      setFailure(`Nothing was voided — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  /**
   * FR15: gone for good — here now, on the server at the next sync. Offered
   * under the void, which stays the reversible choice. No toast: §7.8's toast
   * always carries an action, and a deletion has none to offer. The row going
   * and the figures moving are the confirmation.
   */
  const confirmDelete = () => {
    if (confirming === null || detailSession === null) return;
    const line = confirming;
    setConfirming(null);
    try {
      deleteTransaction(database, { userId: detailSession.user.id, transactionId: line.transactionId });
      setFailure(null);
      setVoided(null);
      onChanged();
    } catch (error) {
      setFailure(`Nothing was deleted — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const undo = () => {
    if (voided === null) return;
    try {
      restoreTransaction(database, voided.line.transactionId);
      setVoided(null);
      onChanged();
    } catch (error) {
      setFailure(`It could not be put back — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const logSpend = useCallback(
    () =>
      router.push({
        pathname: '/log-spend',
        params: { templateId: pocket.templateId },
      }),
    [pocket.templateId]
  );

  return (
    <BottomSheetHost
      open={confirming !== null}
      onDismiss={() => {
        setConfirming(null);
        setRowsKey((key) => key + 1);
      }}
      title={confirming === null ? 'Void this spend?' : `Void ${formatMoney(confirming.amount.cents)}?`}
      subLine={confirming === null ? undefined : `${confirming.title} · ${confirming.detail}`}
      content={
        confirming === null ? undefined : (
          <Text variant="meta" color={theme.color.inkMute}>
            {`It comes off ${pocket.name}'s spending, so ${pocket.name} has ${formatMoney(confirming.amount.cents)} more left. Void keeps the line in your record, marked void, and can be undone. Delete for good removes it from this phone and the server, and cannot.${
              confirming.wasOverride
                ? ' The money moved from another pocket to cover it stays where it was moved.'
                : ''
            }`}
          </Text>
        )
      }
      actions={
        <>
          <Button
            size="lg"
            tier="secondary"
            label="Keep it"
            onPress={() => {
              setConfirming(null);
              setRowsKey((key) => key + 1);
            }}
          />
          <Button
            size="lg"
            tier="quiet"
            critical
            label={confirming === null ? 'Void' : `Void ${formatMoney(confirming.amount.cents)}`}
            onPress={confirmVoid}
          />
          <Button size="lg" tier="quiet" critical label="Delete for good" onPress={confirmDelete} />
        </>
      }
    >
      <ScreenShell
        title={pocket.name}
        onBack={onBack}
        hero={heroFor(pocket)}
        docked={
          voided !== null ? (
            // §7.8: the toast takes the slot, and the bar returns underneath
            // when it expires.
            <Toast
              key={voided.seq}
              visible
              kind="success"
              message={`Voided ${formatMoney(voided.line.amount.cents)}`}
              action={{ label: 'Undo', onPress: undo }}
              onExpire={() => setVoided(null)}
            />
          ) : (
            <DockedBarSurface
              style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}
            >
              <Button label="Log a spend" size="lg" onPress={logSpend} />
              <Button
                label="Adjust split"
                tier="quiet"
                onPress={() => router.push('/allocate')}
              />
            </DockedBarSurface>
          )
        }
      >
        <Warning pocket={pocket} pockets={pockets} lines={lines} />

        <Breakdown pocket={pocket} locked={isLockedIn(pocket, pockets)} />

        <Text variant="heading">
          {lines.length === 0
            ? 'Nothing spent yet'
            : `${lines.length} ${lines.length === 1 ? 'spend' : 'spends'} this month`}
        </Text>

        {failure !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {failure}
          </Text>
        ) : null}

        {lines.length === 0 ? (
          // §7.10's empty owning the content area: no border, and the hero above
          // stays because the money exists.
          <NothingState
            variant="empty"
            icon="plus"
            title="Nothing has come out of this pocket"
            message={`Every ${formatMoney(calculation.base.cents)} of it is still here. Spends you log against it show up in this list.`}
            action={{ label: 'Log a spend', onPress: logSpend }}
          />
        ) : (
          <>
            {lines.map((line) => (
              <TransactionRow
                key={`${line.transactionId}-${rowsKey}`}
                merchant={line.title}
                detail={line.detail}
                amountCents={line.amount.cents}
                hue={pocket.colourIndex}
                icon={pocketIconName(pocket.iconKey)}
                swipeAction={{
                  label: 'Void',
                  icon: layout.swipeVoidGlyph,
                  onPress: () => setConfirming(line),
                }}
              />
            ))}
            <Text variant="meta" color={theme.color.subLine}>
              Swipe a spend left to void it.
            </Text>
          </>
        )}
      </ScreenShell>
    </BottomSheetHost>
  );
}

/**
 * §7.1's hero, carrying this pocket instead of the period.
 *
 * The same shape Home's hero uses and the same rules behind it, so a student
 * moving between the two never sees one figure contradict the other —
 * including the §9 resolution that an overspent balance reads `R0,00` in ink
 * with the overspend on its own line.
 */
function heroFor(pocket: Pocket): HeroProps {
  const { remaining, over, overspend, level, health, spentOut, unfunded, base } =
    calculatePocket(pocket);

  if (unfunded) {
    // §7.10's hero-bearing empty, re-labelled: nothing has been put in, so
    // "Remaining" would be answering a question nobody asked.
    return { overLabel: 'Nothing budgeted', amountCents: 0, level: 0, health: 'critical' };
  }

  return {
    overLabel: 'Left in this pocket',
    amountCents: over && decided.overspentAmount === 'zero' ? 0 : remaining.cents,
    over,
    overspendCents: overspend.cents,
    subLine: `${formatMoney(pocket.spent.cents)} spent of ${formatMoney(base.cents)}`,
    level,
    health,
    spentOut,
  };
}

/**
 * Where the pocket's money came from and what happens to what is left.
 *
 * The breakdown the hero cannot carry: a hero states one figure, and
 * `allocated + carriedIn − spent` is three. Read down the card, so §1 rule 4
 * makes it `radius-card` rather than a row.
 */
function Breakdown({ pocket, locked }: { pocket: Pocket; locked: boolean }) {
  const theme = useTheme();
  const { remaining, over, overspend, health } = calculatePocket(pocket);

  return (
    <Surface
      radius={theme.radius.card}
      style={{ padding: layout.cardPadding, rowGap: theme.spacing.space3 }}
    >
      <Line label="Allocated this month" value={formatMoney(pocket.allocated.cents)} />
      {pocket.carriedIn.isPositive ? (
        <Line label="Carried over from last month" value={formatMoney(pocket.carriedIn.cents)} />
      ) : null}
      <Line label="Spent" value={formatMoney(pocket.spent.cents)} />
      <Line
        label={over ? 'Over by' : 'Left'}
        value={formatMoney(over ? overspend.cents : remaining.cents)}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: layout.inlineGap,
        }}
      >
        <Text variant="meta" color={theme.color.subLine}>
          {pocket.isEssential ? 'Essential' : 'Not essential'}
          {locked ? ' · locked' : ''}
        </Text>
        {/* §8: the health word, on screen and not only in a label. */}
        <Text variant="meta" color={theme.color[over ? 'critical' : health]}>
          {over ? `${HEALTH_WORD.critical}, over` : HEALTH_WORD[health]}
        </Text>
      </View>

      <Text variant="meta" color={theme.color.subLine}>
        {ROLLOVER[pocket.rolloverPolicy]}
      </Text>
    </Surface>
  );
}

/**
 * What the student is told happens to a surplus at period close.
 *
 * Worded as a consequence rather than as the enum's name: `SWEEP_TO_SAVINGS`
 * tells a student nothing, and §7.14 is emphatic that a pocket is not a goal —
 * so the sweep says where the money actually goes.
 */
const ROLLOVER: Record<RolloverPolicy, string> = {
  [RolloverPolicy.carryOver]:
    'Anything left at the end of the month stays in this pocket.',
  [RolloverPolicy.sweepToSavings]:
    'Anything left at the end of the month goes to your savings goal.',
  [RolloverPolicy.reset]:
    'This pocket starts fresh each month — anything left is not carried over.',
};

/** §7.11 — the worst true thing about this one pocket, and the fix. */
function Warning({
  pocket,
  pockets,
  lines,
}: {
  pocket: Pocket;
  pockets: readonly Pocket[];
  lines: SpendLine[];
}) {
  const { over, overspend } = calculatePocket(pocket);
  const atRisk = essentialsAtRisk(pockets);
  const adjust = { label: 'Adjust split', onPress: () => router.push('/allocate') };

  if (over) {
    return (
      <InlineAlert
        flavour="critical"
        title={`${pocket.name} is over`}
        message={`${formatMoney(overspend.cents)} more has come out of it than went in. Giving it a bigger share is the only thing that fixes that.`}
        action={adjust}
      />
    );
  }

  if (isLockedIn(pocket, pockets)) {
    return (
      <InlineAlert
        flavour="caution"
        title="Locked"
        message={`${joinNames(atRisk.map((entry) => entry.name))} ${atRisk.length === 1 ? 'has' : 'have'} under a tenth left, so spending from ${pocket.name} takes your OK until ${atRisk.length === 1 ? 'it is' : 'they are'} topped up.`}
        action={adjust}
      />
    );
  }

  const overrides = overrideCountIn(lines);
  if (overrides > 0) {
    return (
      <InlineAlert
        flavour="informational"
        title={`${overrides} ${overrides === 1 ? 'spend' : 'spends'} went through the override`}
        message="Each one either moved money in from another pocket or went ahead while an essential pocket was low. They are marked in the list below."
      />
    );
  }

  return null;
}

/** One fact, read down the card. */
function Line({ label, value }: { label: string; value: string }) {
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
      <Text variant="body" weight={600} numeric>
        {value}
      </Text>
    </View>
  );
}
