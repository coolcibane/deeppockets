/**
 * This phone — how the app looks, syncs and unlocks here, pushed from Profile
 * (§7.21). A plain list of the rows Profile used to hold, in `THIS_PHONE`'s
 * order; all of them are properties of this phone rather than the account,
 * except the biometric switch, which is stored with the student.
 */

import { router } from 'expo-router';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlRow, THIS_PHONE } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import { setBiometricEnabled, studentFor } from '@/db/student';
import { useAppearance } from '@/lib/appearance';
import { useAuth } from '@/lib/auth';
import { biometricAvailable, confirmWithBiometric } from '@/lib/biometrics';
import {
  readSyncOnMobileData,
  writeSyncOnMobileData,
  type ThemePreference,
} from '@/lib/devicePreferences';
import { useGoBack } from '@/lib/navigation';
import { useSync } from '@/sync/SyncProvider';
import { ScreenShell, SegmentedControl, SettingRow, Switch, Text, useTheme } from '@/theme';

const THEME_SEGMENTS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function ThisPhoneScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const goBack = useGoBack('/profile');

  const [version, setVersion] = useState(0);
  const student = useMemo(
    () => (userId === undefined ? null : studentFor(database, userId)),
    // `version` is the re-read after the biometric switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, version]
  );

  if (userId === undefined) return null;

  const rows: Record<(typeof THIS_PHONE.rows)[number], ReactNode> = {
    theme: <ThemeRow />,
    reduceMotion: <ReduceMotionRow />,
    mobileData: <MobileDataRow />,
    biometric: (
      <BiometricRow
        userId={userId}
        enabled={student?.biometricEnabled ?? false}
        onChanged={() => setVersion((v) => v + 1)}
      />
    ),
    changePin: <SettingRow label="Change PIN" value="Four digits" onPress={() => router.push('/change-pin')} />,
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={THIS_PHONE.label} onBack={goBack}>
        <View style={{ rowGap: theme.spacing.space2 }}>
          {THIS_PHONE.rows.map((row) => (
            <Fragment key={row}>{rows[row]}</Fragment>
          ))}
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}

/** The theme, a property of this phone (`lib/devicePreferences.ts`). */
function ThemeRow() {
  const theme = useTheme();
  const { theme: chosen, setTheme } = useAppearance();
  return (
    <ControlRow>
      <Text weight={600}>Theme</Text>
      <SegmentedControl segments={THEME_SEGMENTS} value={chosen} onChange={setTheme} />
      <Text variant="meta" color={theme.color.subLine}>
        {chosen === 'system'
          ? `Following your phone, which is set to ${theme.scheme}.`
          : `Stays ${chosen}, whatever your phone is set to.`}
      </Text>
    </ControlRow>
  );
}

/** Motion, a property of this phone like the theme. */
function ReduceMotionRow() {
  const { motion, setMotion } = useAppearance();
  return (
    <ControlRow>
      <Switch
        value={motion === 'reduce'}
        onValueChange={(on) => setMotion(on ? 'reduce' : 'system')}
        label="Reduce motion"
        // §7.15: every off state carries its consequence.
        subLine={
          motion === 'reduce'
            ? 'On — screens fade rather than slide, and nothing bounces.'
            : 'Off — follows your phone’s own setting.'
        }
      />
    </ControlRow>
  );
}

/**
 * BR-06 / NFR6: the override for Wi-Fi-first sync. Off by default, so the
 * automatic push waits for Wi-Fi; on, it goes over mobile data too. Sync now
 * overrides once whatever this says (`sync/networkPolicy.ts`).
 */
function MobileDataRow() {
  const [on, setOn] = useState(readSyncOnMobileData);
  const { syncNow } = useSync();
  return (
    <ControlRow>
      <Switch
        value={on}
        onValueChange={(next) => {
          setOn(next);
          writeSyncOnMobileData(next);
          if (next) syncNow();
        }}
        label="Also sync on mobile data"
        // §7.15: every off state carries its consequence.
        subLine={
          on
            ? 'On — changes go to the server over Wi-Fi or mobile data.'
            : 'Off — changes wait for Wi-Fi. Sync now sends them anyway.'
        }
      />
    </ControlRow>
  );
}

/**
 * The biometric switch.
 *
 * Drawn only where the phone can do it, as onboarding's is, and turning it on
 * asks for the fingerprint first: a switch that says on for a sensor that then
 * refuses is a lock the student cannot open the quick way.
 */
function BiometricRow({
  userId,
  enabled,
  onChanged,
}: {
  userId: string;
  enabled: boolean;
  onChanged: () => void;
}) {
  const database = useDatabase();
  const [sensor, setSensor] = useState(false);

  useEffect(() => {
    let active = true;
    void biometricAvailable().then((available) => {
      if (active) setSensor(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggle = async (on: boolean) => {
    if (on && !(await confirmWithBiometric('Turn on fingerprint or face unlock'))) return;
    setBiometricEnabled(database, { userId, enabled: on });
    onChanged();
  };

  if (!sensor) return null;
  return (
    <ControlRow>
      <Switch
        value={enabled}
        onValueChange={(on) => void toggle(on)}
        label="Unlock with fingerprint or face"
        subLine={
          enabled
            ? 'On — your PIN still works too.'
            : 'Off — the app asks for your PIN each time it opens.'
        }
      />
    </ControlRow>
  );
}
