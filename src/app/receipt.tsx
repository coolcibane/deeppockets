/**
 * Scan a receipt — photo, the lines on it, which pocket each comes out of,
 * then one write.
 *
 * Opened from Log spend, in its place (a modal replacing a modal), so closing
 * it returns to whatever Log spend was opened over.
 *
 * # What Expo Go allows, and so how it reads
 *
 * There is no text recognition in Expo Go — ML Kit and Apple Vision are native
 * modules it does not carry — so the photo is read on the server
 * (`receipt-read`, Groq's vision model) and needs a connection. Every way that
 * can fail ends in the same place: log it by hand, which works offline. The
 * photo is shrunk before it goes and is not kept anywhere.
 *
 * # Review
 *
 * A clear reading that adds up to the printed total is shown as rows to check
 * and assign. Anything else is FR-04's manual form: every line opened as
 * fields, with the reason said first (`receiptDraft.ts`). Every line starts in
 * the pocket Log spend had chosen, and moves on its own or all at once with
 * *Apply to all*; the split is said at the top before anything is logged.
 *
 * Either way nothing is written until the student logs it. Then `recordReceipt`
 * writes every line in one transaction as `OCR` lines carrying the confidence
 * they were read at — or, when exactly one pocket's share needs the override,
 * the receipt goes to the gate, which writes it with the transfer
 * (`logPathFor`, `override.tsx`).
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  allLinesIn,
  applyToAll,
  defaultPocketFor,
  draftFrom,
  draftTotal,
  logPathFor,
  occurredAtFor,
  perPocket,
  pocketBreakdown,
  problemsWith,
  receiptLinesFor,
  receiptParamFor,
  type LineDraft,
  type ReceiptDraft,
} from '@/components/receipt/receiptDraft';
import { joinNames } from '@/components/log-spend';
import { newId } from '@/db/client';
import { useDatabase } from '@/db/DatabaseProvider';
import { recordReceipt } from '@/db/ledger';
import { usePeriod } from '@/db/usePeriod';
import type { Pocket } from '@/domain/models/pocket';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { readReceipt, type ReceiptFailure } from '@/lib/receiptRead';
import { receiptPhoto } from '@/lib/receiptPhoto';
import {
  AmountField,
  Button,
  DockedBarSurface,
  DockedTotalBar,
  FilterChip,
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  PocketDisc,
  RowFrame,
  ScreenShell,
  SkeletonRow,
  Text,
  TextField,
  formatMoney,
  layout,
  pocketIconName,
  spokenMoney,
  useTheme,
  Money,
} from '@/theme';

/** Said when two or more pockets' shares are refused: an override is one decision behind one PIN. */
const OVERRIDE_ONE_POCKET = 'A receipt can take only one pocket through the override.';

type Phase =
  | { readonly step: 'start'; readonly note: string | null }
  | { readonly step: 'reading' }
  | { readonly step: 'failed'; readonly reason: ReceiptFailure; readonly detail: string }
  | { readonly step: 'review'; readonly draft: ReceiptDraft };

const FAILURE: Record<ReceiptFailure, { title: string; message: string }> = {
  offline: {
    title: 'No connection',
    message: 'Reading a receipt needs signal: the photo is read on a server, not on the phone. Logging it by hand works offline.',
  },
  timeout: { title: 'That took too long', message: 'The receipt was not read in time. Try again, or log it by hand.' },
  signedOut: { title: 'Sign in again to read receipts', message: 'Your session has ended. Logging by hand still works.' },
  unreadable: {
    title: 'Nothing on it looked like a receipt',
    message: 'Try again with the whole slip flat, in frame and in good light.',
  },
  tooLarge: { title: 'That photo is too large to send', message: 'Try again from the camera rather than the gallery.' },
  functionError: { title: 'The receipt could not be read', message: 'Something went wrong reading it.' },
  invalidResponse: { title: 'The receipt could not be read', message: 'The answer could not be trusted, so nothing was filled in.' },
};

export default function ReceiptScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const { state } = usePeriod(database, session?.user.id);
  const close = useGoBack('/');
  const [phase, setPhase] = useState<Phase>({ step: 'start', note: null });
  // The pocket Log spend had chosen before the student switched to scanning.
  const { templateId: chosenOnLogSpend } = useLocalSearchParams<{ templateId?: string }>();

  const pockets = state.status === 'ready' ? state.pockets : [];
  const period = state.status === 'ready' ? (state.allowance?.period ?? null) : null;

  const scan = async (source: 'camera' | 'library') => {
    const photo = await receiptPhoto(source);
    if (photo.status === 'denied') {
      setPhase({
        step: 'start',
        note:
          source === 'camera'
            ? 'Deep Pockets was not allowed to use the camera. You can allow it in your phone’s settings, or choose a photo instead.'
            : 'Deep Pockets was not allowed to see your photos. You can allow it in your phone’s settings.',
      });
      return;
    }
    if (photo.status === 'cancelled') return;

    setPhase({ step: 'reading' });
    const result = await readReceipt({ base64: photo.base64 });
    if (result.status === 'failed') {
      setPhase({ step: 'failed', reason: result.reason, detail: result.detail });
      return;
    }
    setPhase({
      step: 'review',
      draft: draftFrom(result.reading, defaultPocketFor(pockets, chosenOnLogSpend ?? null)),
    });
  };

  const byHand = () => router.replace('/log-spend');

  if (phase.step === 'review' && period !== null) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <Review
          draft={phase.draft}
          pockets={pockets}
          onChange={(draft) => setPhase({ step: 'review', draft })}
          onLog={(draft) => {
            const occurredAt = occurredAtFor(draft, period, new Date());
            if (logPathFor(draft, pockets).kind === 'gate') {
              // Pushed over this review, carrying the whole receipt: the gate
              // writes it with the transfer, and backing out returns here.
              router.push({ pathname: '/override', params: { receipt: receiptParamFor(draft, occurredAt) } });
              return;
            }
            recordReceipt(database, {
              transactionIds: draft.lines.map(() => newId()),
              occurredAt,
              lines: receiptLinesFor(draft, pockets),
              ocrConfidence: draft.confidence,
            });
            close();
          }}
          onClose={close}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title="Scan a receipt"
        onBack={close}
        docked={
          phase.step === 'reading' ? undefined : (
            <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
              <Button label="Take a photo" size="lg" onPress={() => void scan('camera')} />
              <Button label="Choose a photo" tier="secondary" onPress={() => void scan('library')} />
              <Button label="Log it by hand" tier="quiet" onPress={byHand} />
            </DockedBarSurface>
          )
        }
      >
        {phase.step === 'start' ? (
          <>
            <Text variant="meta" color={theme.color.inkMute}>
              Photograph the till slip flat and whole. It is read on a server, so this needs signal,
              and the photo is not kept. You check every line and choose its pocket before anything
              is logged.
            </Text>
            {phase.note !== null ? (
              <Text variant="meta" color={theme.color.subLine}>
                {phase.note}
              </Text>
            ) : null}
          </>
        ) : null}

        {phase.step === 'reading' ? (
          <>
            <Text variant="meta" color={theme.color.inkMute}>
              Reading the receipt…
            </Text>
            {Array.from({ length: MAX_SKELETON_ROWS }, (_, index) => (
              <SkeletonRow key={index} loaded={false}>
                <View style={{ height: 0 }} />
              </SkeletonRow>
            ))}
          </>
        ) : null}

        {phase.step === 'failed' ? (
          <NothingState
            variant="error"
            icon="triangle-alert"
            title={FAILURE[phase.reason].title}
            message={`${FAILURE[phase.reason].message} Nothing was logged.${
              phase.reason === 'functionError' ? ` ${phase.detail}` : ''
            }`}
            action={{ label: 'Take another photo', onPress: () => void scan('camera') }}
          />
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}

function Review({
  draft,
  pockets,
  onChange,
  onLog,
  onClose,
}: {
  draft: ReceiptDraft;
  pockets: Pocket[];
  onChange: (draft: ReceiptDraft) => void;
  onLog: (draft: ReceiptDraft) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const manual = draft.mode.kind === 'manual';
  const [open, setOpen] = useState<string | null>(null);
  const [refused, setRefused] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  const total = draftTotal(draft);
  const problems = problemsWith(draft, pockets);
  const path = logPathFor(draft, pockets);
  const ready = path.kind !== 'blocked';
  const gate = path.kind === 'gate';
  // One refused share goes through the gate; two or more wait (`logPathFor`).
  const oneOverride = problems.locked.length + problems.short.length === 1;
  const pocketCount = perPocket(draft).size;
  const breakdown = pocketBreakdown(draft, pockets);

  const setLine = (key: string, change: Partial<LineDraft>) =>
    onChange({ ...draft, lines: draft.lines.map((line) => (line.key === key ? { ...line, ...change } : line)) });
  const removeLine = (key: string) => onChange({ ...draft, lines: draft.lines.filter((line) => line.key !== key) });
  const addLine = () => {
    const key = `added-${draft.lines.length}-${Date.now()}`;
    onChange({ ...draft, lines: [...draft.lines, { key, description: '', amountCents: 0, templateId: null }] });
    setOpen(key);
  };

  const log = () => {
    if (!ready) {
      setRefused((count) => count + 1);
      return;
    }
    try {
      onLog(draft);
    } catch (error) {
      setFailure(`Nothing was logged — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <ScreenShell
      title={draft.merchant ?? 'Receipt'}
      onBack={onClose}
      docked={
        <DockedTotalBar
          label={
            draft.printedTotalCents === null
              ? 'Lines total'
              : `Lines total · the slip says ${formatMoney(draft.printedTotalCents)}`
          }
          totalCents={total.cents}
          action={
            <Button
              label={`${gate ? 'Spend' : 'Log'} ${total.format()}${pocketCount > 1 ? ` from ${pocketCount} pockets` : ''}${
                // As Log spend's does: the ellipsis says the gate follows.
                gate ? '…' : ''
              }`}
              disabled={!ready}
              shakeKey={refused}
              onPress={log}
            />
          }
        />
      }
    >
      {breakdown !== null ? (
        <Text variant="meta" color={theme.color.inkMute}>
          {breakdown}
        </Text>
      ) : null}

      {draft.mode.kind === 'manual' ? (
        <InlineAlert
          flavour="caution"
          title="Check every line"
          message={
            draft.mode.why === 'unclear'
              ? 'This slip was hard to read, so every line is open for you to correct before anything is logged.'
              : `These lines come to ${total.format()}, but the slip says ${formatMoney(draft.printedTotalCents ?? 0)}. Something was misread — correct the lines, or remove the ones that are wrong.`
          }
        />
      ) : (
        <InlineAlert
          flavour="informational"
          title={`Read ${draft.lines.length} ${draft.lines.length === 1 ? 'line' : 'lines'}`}
          message="They add up to the slip’s total. Check which pocket each comes out of, then log it."
        />
      )}

      {problems.locked.length > 0 ? (
        <InlineAlert
          flavour="caution"
          title={`${joinNames(problems.locked.map((l) => l.name))} ${problems.locked.length === 1 ? 'is' : 'are'} locked`}
          message={
            oneOverride
              ? `${joinNames(problems.atRisk)} ${problems.atRisk.length === 1 ? 'has' : 'have'} under a tenth left, so logging asks for your OK on ${problems.locked[0].name}'s share, then your PIN.`
              : `${joinNames(problems.atRisk)} ${problems.atRisk.length === 1 ? 'has' : 'have'} under a tenth left. ${OVERRIDE_ONE_POCKET} Move those lines to an essential pocket, or log them on their own through Log spend, which asks for your OK.`
          }
        />
      ) : null}
      {problems.short.length > 0 ? (
        <InlineAlert
          flavour="caution"
          title={`${joinNames(problems.short.map((l) => l.name))} ${problems.short.length === 1 ? 'does' : 'do'} not have enough`}
          message={
            oneOverride
              ? `Logging moves the rest of ${problems.short[0].name}'s share in from a pocket you choose, then asks for your PIN.`
              : `${OVERRIDE_ONE_POCKET} Move those lines to a pocket with room, or log them on their own through Log spend, which moves the rest in from another pocket.`
          }
        />
      ) : null}

      <View style={{ rowGap: theme.spacing.space2 }}>
        <Text variant="label">Apply to all</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>
          {pockets.map((pocket) => (
            <FilterChip
              key={pocket.templateId}
              label={pocket.name}
              selected={allLinesIn(draft, pocket.templateId)}
              onPress={() => onChange(applyToAll(draft, pocket.templateId))}
            />
          ))}
        </View>
      </View>

      <Text variant="label">
        {problems.unassigned > 0 ? `Lines · ${problems.unassigned} without a pocket` : 'Lines'}
      </Text>
      {draft.lines.map((line) =>
        manual || open === line.key ? (
          <LineEditor
            key={line.key}
            line={line}
            pockets={pockets}
            onChange={(change) => setLine(line.key, change)}
            onRemove={() => removeLine(line.key)}
            onDone={manual ? undefined : () => setOpen(null)}
          />
        ) : (
          <LineRow key={line.key} line={line} pockets={pockets} onPress={() => setOpen(line.key)} />
        )
      )}
      <Button tier="secondary" label="Add a line" onPress={addLine} />

      {failure !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {failure}
        </Text>
      ) : null}
    </ScreenShell>
  );
}

/** A read line: its pocket's disc (dropped to track-pressed while it has none), what, and how much. */
function LineRow({ line, pockets, onPress }: { line: LineDraft; pockets: Pocket[]; onPress: () => void }) {
  const theme = useTheme();
  const pocket = pockets.find((p) => p.templateId === line.templateId) ?? null;
  return (
    <RowFrame
      accessibilityLabel={`${line.description}, ${spokenMoney(line.amountCents)}, ${pocket?.name ?? 'no pocket yet'}`}
      onPress={onPress}
      unfunded={pocket === null}
    >
      {() => (
        <>
          <PocketDisc
            hue={pocket?.colourIndex ?? 0}
            icon={pocketIconName(pocket?.iconKey ?? '')}
            muted={pocket === null}
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
              <Text weight={600} numberOfLines={2} style={{ flex: 1 }}>
                {line.description}
              </Text>
              <Money amountCents={line.amountCents} />
            </View>
            <Text variant="meta" color={theme.color.subLine}>
              {pocket === null ? 'Choose a pocket' : `From ${pocket.name}`}
            </Text>
          </View>
        </>
      )}
    </RowFrame>
  );
}

/** A line as fields: FR-04's manual form, one line of it. */
function LineEditor({
  line,
  pockets,
  onChange,
  onRemove,
  onDone,
}: {
  line: LineDraft;
  pockets: Pocket[];
  onChange: (change: Partial<LineDraft>) => void;
  onRemove: () => void;
  /** Absent in the manual form, where every line stays open. */
  onDone?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <TextField
        label="What"
        value={line.description}
        onChangeText={(description) => onChange({ description })}
        error={line.description.trim() === '' ? 'Say what it was' : undefined}
      />
      <AmountField
        label="Amount"
        valueCents={line.amountCents}
        onChangeCents={(amountCents) => onChange({ amountCents })}
        error={line.amountCents <= 0 ? 'A line has to cost something' : undefined}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>
        {pockets.map((pocket) => (
          <FilterChip
            key={pocket.templateId}
            label={pocket.name}
            selected={line.templateId === pocket.templateId}
            onPress={() => onChange({ templateId: pocket.templateId })}
          />
        ))}
      </View>
      <View style={{ rowGap: layout.stackGap }}>
        {onDone !== undefined ? <Button label="Done" tier="secondary" onPress={onDone} /> : null}
        <Button label="Remove this line" tier="quiet" critical onPress={onRemove} />
      </View>
    </View>
  );
}
