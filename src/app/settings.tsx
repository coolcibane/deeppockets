/**
 * Settings — really, "which build am I on, and is the backend up".
 *
 * This screen exists to make a tester's bug report actionable. Seven people on
 * seven networks will each be running whatever publish their phone last picked
 * up, and without this screen a report cannot be tied to a bundle. Every value
 * here is tap-to-copy for that reason: retyping a UUID into a form on a phone
 * is something nobody will do twice, and a half-retyped one is worse than none.
 */

import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { openURL } from 'expo-linking';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { runServerCheck, type ServerCheck } from '@/sync/serverCheck';
import { useSync } from '@/sync/SyncProvider';
import { monthsIn, pillFor, syncSentence } from '@/sync/syncWords';
import type { SyncedTable } from '@/db/syncOutbox';
import { getBuildInfo, toClipboardReport } from '@/lib/buildInfo';
import { useGoBack } from '@/lib/navigation';
import { isSentryEnabled, sendTestError } from '@/lib/sentry';
import {
  checkSupabaseReachable,
  type SupabaseReachability,
} from '@/lib/supabase';
import { BottomSheetHost, Button, RowFrame, ScreenShell, Text, useTheme } from '@/theme';

/** The feedback form testers file bugs through. */
const FEEDBACK_FORM_URL = 'https://tally.so/r/kdorrJ';

/** A setting row (§7.2): label body 600, current value meta ink-dim. No chevron — these copy, they don't navigate. */
function InfoRow({
  label,
  value,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  label: string;
  value: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <RowFrame accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`} onPress={disabled ? undefined : onPress}>
      {() => (
        <>
          <Text weight={600} color={disabled ? theme.color.inkDim : theme.color.ink}>
            {label}
          </Text>
          <Text variant="meta" color={theme.color.inkDim} numberOfLines={2} style={{ flex: 1, textAlign: 'right' }}>
            {value}
          </Text>
        </>
      )}
    </RowFrame>
  );
}

/**
 * One label/value pair that copies its value when tapped.
 *
 * The confirmation is inline and transient rather than a toast: a toast needs
 * a docked slot, and this needs to say "copied" for a second.
 */
function CopyableRow({
  label,
  value,
  copyValue,
}: {
  label: string;
  value: string;
  /** What to put on the clipboard, when that differs from what is shown. */
  copyValue?: string;
}) {
  const [copied, setCopied] = useState(false);

  const onPress = useCallback(async () => {
    await Clipboard.setStringAsync(copyValue ?? value);
    setCopied(true);
  }, [copyValue, value]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <InfoRow
      label={label}
      value={copied ? 'Copied' : value}
      accessibilityLabel={`${label}: ${value}. Tap to copy.`}
      onPress={onPress}
    />
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <Text variant="label">{title}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const { session, signOut } = useAuth();
  // Pushed from Profile → About, so it returns there.
  const goBack = useGoBack('/about');

  // Build identity cannot change while the screen is mounted, so it is read
  // once rather than on every render.
  const [build] = useState(getBuildInfo);

  const [supabaseStatus, setSupabaseStatus] = useState<
    SupabaseReachability | 'checking'
  >('checking');

  const checkBackend = useCallback(() => {
    setSupabaseStatus('checking');
    checkSupabaseReachable().then(setSupabaseStatus);
  }, []);

  // On arrival, only the answer is set: the state already starts at
  // "checking", so setting it again from the effect would be a second render
  // for nothing. `checkBackend` is the re-check, from a tap.
  useEffect(() => {
    let active = true;
    void checkSupabaseReachable().then((status) => {
      if (active) setSupabaseStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const [testErrorSent, setTestErrorSent] = useState(false);

  const sync = useSync();
  const [confirmingBringBack, setConfirmingBringBack] = useState(false);
  const unsent = sync.counts.pending + sync.counts.deletions;

  const supabaseLine =
    supabaseStatus === 'checking'
      ? 'checking…'
      : supabaseStatus.status === 'reachable'
        ? `reachable (${supabaseStatus.latencyMs} ms)`
        : `unreachable — ${supabaseStatus.detail}`;

  return (
    <BottomSheetHost
      open={confirmingBringBack}
      onDismiss={() => setConfirmingBringBack(false)}
      title="Bring back the server’s copy?"
      subLine={`${monthsIn(sync.serverOnly)}, from the server`}
      content={
        <Text variant="meta" color={theme.color.inkMute}>
          {`What is on this phone is replaced with this account as the server has it — its months, pockets, spends, goals and lists.${
            unsent > 0
              ? ` The ${unsent} ${unsent === 1 ? 'change' : 'changes'} made on this phone and not yet sent go with it.`
              : ''
          } Your PIN stays the one you chose on this phone. Nothing on the server changes.`}
        </Text>
      }
      actions={
        <>
          <Button size="lg" tier="secondary" label="Not now" onPress={() => setConfirmingBringBack(false)} />
          <Button
            size="lg"
            tier="quiet"
            critical
            label="Bring it back"
            onPress={() => {
              setConfirmingBringBack(false);
              void sync.bringBack();
            }}
          />
        </>
      }
    >
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="Settings" onBack={goBack}>
          <Text variant="meta" color={theme.color.inkMute}>
            Tap any value to copy it. When reporting a bug, paste the build block
            into the feedback form so we know which publish you were on.
          </Text>

          <Group title="Build">
            <CopyableRow label="App version" value={build.appVersion} />
            <CopyableRow
              label="Update ID"
              value={build.updateId ?? 'none — local dev bundle'}
              copyValue={build.updateId ?? 'none'}
            />
            <CopyableRow label="Branch" value={build.branch ?? 'n/a'} />
            <CopyableRow label="Runtime version" value={build.runtimeVersion ?? 'n/a'} />
            <CopyableRow label="Published" value={build.publishedAt?.toISOString() ?? 'n/a'} />
            {build.commitSha !== null && <CopyableRow label="Commit" value={build.commitSha} />}
          </Group>

          <Group title="Device">
            <CopyableRow label="Device" value={build.device} />
            <CopyableRow label="OS" value={build.os} />
            <CopyableRow
              label="Running in"
              value={build.hostVersion === null ? build.runtime : `${build.runtime} ${build.hostVersion}`}
            />
          </Group>

          <Group title="Backend">
            <InfoRow label="Supabase" value={supabaseLine} onPress={checkBackend} />
            <CopyableRow label="Signed in as" value={session?.user.email ?? 'not signed in'} />
            <Text variant="meta" color={theme.color.inkMute}>
              Tap the Supabase row to re-check.
            </Text>
          </Group>

          <SyncGroup onBringBack={() => setConfirmingBringBack(true)} />

          <View style={{ rowGap: theme.spacing.space2 }}>
            <Button
              label="Copy build info"
              onPress={async () => {
                await Clipboard.setStringAsync(toClipboardReport(build));
              }}
            />
            {/*
              `openURL` rather than the in-app browser: the form is the one place
              a tester should be able to leave the app for, and an in-app sheet
              makes attaching a screenshot harder.
            */}
            <Button tier="secondary" label="Report a bug" onPress={() => void openURL(FEEDBACK_FORM_URL)} />
          </View>

          <Group title="Diagnostics">
            <Text variant="meta" color={theme.color.inkMute}>
              {isSentryEnabled
                ? 'Error reporting is on. Native crashes are not captured in Expo Go; JavaScript errors are.'
                : 'Error reporting is off — no DSN configured for this build.'}
            </Text>
            <InfoRow
              label="Measure performance"
              value="Cold start, saving, search"
              onPress={() => router.push('/benchmarks')}
            />
            <InfoRow
              label="Send test error"
              value={testErrorSent ? 'Sent' : 'Tap to send'}
              disabled={!isSentryEnabled}
              onPress={() => {
                sendTestError();
                setTestErrorSent(true);
              }}
            />
          </Group>

          <Button tier="quiet" label="Sign out" onPress={signOut} />
        </ScreenShell>
      </SafeAreaView>
    </BottomSheetHost>
  );
}

/** What a table's rows are, in the student's words. */
const ROW_KIND: Record<SyncedTable, string> = {
  app_user: 'Your name',
  user_preference: 'A favourite or an answer',
  user_pocket_template: 'A pocket',
  allowance: 'An allowance',
  savings_goal: 'A goal',
  budget_pocket: 'A month’s split',
  transaction_record: 'A spend',
  pocket_rollover: 'A month’s close',
  shopping_list: 'A list',
  shopping_list_item: 'A list item',
};

/**
 * The push, in full: what the header pill says, what it cannot fit, and what
 * a student can do about it — keep this phone's versions over a conflict, or,
 * on a first sync held because the server has months this phone does not,
 * bring the server's copy back (confirmed in a sheet first: it replaces what
 * is on the phone).
 *
 * The server check is row-level security shown from inside the app. It asks
 * the server, with this account's own session, how many accounts it can see,
 * and tries to write into an account that is not this one — see
 * `sync/serverCheck.ts` for why that write can never land anywhere.
 */
function SyncGroup({ onBringBack }: { onBringBack: () => void }) {
  const theme = useTheme();
  const sync = useSync();
  const pill = pillFor(sync);
  const [check, setCheck] = useState<ServerCheck | 'checking' | null>(null);

  const runCheck = useCallback(() => {
    setCheck('checking');
    void runServerCheck().then(setCheck);
  }, []);

  const checkLines =
    check === null || check === 'checking'
      ? null
      : {
          read:
            check.visibleAccounts === null
              ? 'no answer'
              : `${check.visibleAccounts} ${check.visibleAccounts === 1 ? 'account — this one' : 'accounts'}`,
          write:
            check.foreignWrite === 'refused-by-rls'
              ? 'refused by row-level security'
              : check.foreignWrite === 'refused-otherwise'
                ? `refused — ${check.detail}`
                : check.foreignWrite === 'accepted'
                  ? 'ACCEPTED — report this'
                  : 'no answer',
        };

  return (
    <Group title="Sync">
      <InfoRow label="Status" value={pill.label} onPress={sync.syncNow} />
      <Text variant="meta" color={theme.color.inkMute}>
        {syncSentence(sync)}
      </Text>
      {sync.rejected.map((row) => (
        <InfoRow key={`${row.table}-${row.id}`} label={ROW_KIND[row.table]} value={row.message} />
      ))}
      {sync.failure !== null ? (
        <Text variant="meta" color={theme.color.inkMute}>
          {`The last attempt stopped: ${sync.failure}`}
        </Text>
      ) : null}
      {sync.serverOnly.length > 0 ? (
        <>
          <Button tier="secondary" label="Bring back the server’s copy" onPress={onBringBack} />
          <Text variant="meta" color={theme.color.inkMute}>
            Replaces what is on this phone. Nothing on the server changes.
          </Text>
        </>
      ) : null}
      {sync.counts.conflicts > 0 ? (
        <>
          <Button tier="secondary" label="Keep this phone’s versions" onPress={sync.keepPhoneVersions} />
          <Text variant="meta" color={theme.color.inkMute}>
            Sends this phone’s copy of each one again, over whatever the server has. A change the
            server refused for a reason above will be refused again until that reason is fixed.
          </Text>
        </>
      ) : null}
      <Button tier="secondary" label="Sync now" onPress={sync.syncNow} />

      <InfoRow
        label="Server check"
        value={check === 'checking' ? 'checking…' : check === null ? 'Tap to run' : 'Done — tap to run again'}
        onPress={runCheck}
      />
      {checkLines !== null ? (
        <>
          <InfoRow label="Accounts you can read" value={checkLines.read} />
          <InfoRow label="Writing into another account" value={checkLines.write} />
        </>
      ) : null}
    </Group>
  );
}
