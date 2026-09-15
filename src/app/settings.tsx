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
import { openURL } from 'expo-linking';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { getBuildInfo, toClipboardReport } from '@/lib/buildInfo';
import { isSentryEnabled, sendTestError } from '@/lib/sentry';
import {
  checkSupabaseReachable,
  type SupabaseReachability,
} from '@/lib/supabase';
import { Button, RowFrame, ScreenShell, Text, useTheme } from '@/theme';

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

  useEffect(checkBackend, [checkBackend]);

  const [testErrorSent, setTestErrorSent] = useState(false);

  const supabaseLine =
    supabaseStatus === 'checking'
      ? 'checking…'
      : supabaseStatus.status === 'reachable'
        ? `reachable (${supabaseStatus.latencyMs} ms)`
        : `unreachable — ${supabaseStatus.detail}`;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {/* The native tab bar overlays content, so the shell clears it on top of its own space-8. */}
      <ScreenShell title="Settings" bottomInset={BottomTabInset}>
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
  );
}
