/**
 * Profile — the student, their month's settings, and this phone's.
 *
 * Four groups, in the order a student reaches for them: the money (allowance,
 * payday, last month), the pockets and goals that divide and receive it, this
 * phone (theme, motion, unlock), and the rest (build diagnostics, starting
 * over). Every destination is pushed, so back returns here.
 *
 * # Nothing opens a sheet
 *
 * Editing the name is inline, under its card, like Shop's cap: §7.7's scrim is
 * drawn inside the screen, and on a tab the bar is its sibling — a sheet here
 * would dim the content and leave the tab bar lit and tappable behind it.
 *
 * # Re-read on focus
 *
 * Every figure here is changed by a screen pushed from here, so coming back is
 * exactly when they are stale. Reads are synchronous (the driver is), so the
 * re-read is a render, not a loading state.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBudgetReload } from '@/components/onboarding/BudgetGate';
import { ControlRow, InfoRow, Section, paydayLine } from '@/components/profile';
import { clearLocalData } from '@/db/budget';
import { deletePurchaseHistory } from '@/db/ledger';
import { useDatabase } from '@/db/DatabaseProvider';
import { goalViewsFor } from '@/db/goals';
import { latestClosedAllowanceId } from '@/db/periodClose';
import { allTemplatesFor, currentAllowanceFor } from '@/db/pockets';
import { setBiometricEnabled, studentFor, updateDisplayName } from '@/db/student';
import { useAppearance } from '@/lib/appearance';
import {
  readSyncOnMobileData,
  writeSyncOnMobileData,
  type ThemePreference,
} from '@/lib/devicePreferences';
import { useAuth } from '@/lib/auth';
import { avatarUri, chooseAvatar, removeAvatar } from '@/lib/avatar';
import { biometricAvailable, confirmWithBiometric } from '@/lib/biometrics';
import { replanSpendingAlert, spendingAlertsOn, turnSpendingAlertsOff, turnSpendingAlertsOn } from '@/lib/spendingAlert';
import { forgetRequests } from '@/lib/welfareCodes';
import { forgetLastSync } from '@/sync/lastSync';
import { useSync } from '@/sync/SyncProvider';
import {
  Avatar,
  Button,
  InlineAlert,
  ScreenShell,
  SegmentedControl,
  SettingRow,
  Switch,
  Text,
  TextField,
  formatMoney,
  useTheme,
} from '@/theme';

const THEME_SEGMENTS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function ProfileScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));

  const data = useMemo(() => {
    if (userId === undefined) return null;
    const templates = allTemplatesFor(database, userId);
    return {
      student: studentFor(database, userId),
      allowance: currentAllowanceFor(database, userId, new Date()),
      activeCount: templates.filter((t) => t.isActive).length,
      retiredCount: templates.filter((t) => !t.isActive).length,
      goalCount: goalViewsFor(database, userId).length,
      lastClosed: latestClosedAllowanceId(database, userId),
      avatar: avatarUri(userId),
    };
    // `version` is the re-read on focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, userId, version]);

  if (data === null || userId === undefined) return null;
  const reread = () => setVersion((v) => v + 1);
  const lastClosed = data.lastClosed;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Profile">
        <Identity
          userId={userId}
          email={session?.user.email ?? null}
          displayName={data.student?.displayName ?? ''}
          avatar={data.avatar}
          onChanged={reread}
        />

        <Section title="Your money">
          <SettingRow
            label="Allowance"
            value={data.allowance === null ? 'Not set' : formatMoney(data.allowance.amount.cents)}
            onPress={() => router.push('/allowance')}
          />
          <InfoRow label="Payday" value={paydayLine(new Date())} />
          {lastClosed !== null ? (
            <SettingRow
              label="Last month"
              value="What carried over"
              onPress={() =>
                router.push({
                  pathname: '/period-close/[allowanceId]',
                  params: { allowanceId: lastClosed },
                })
              }
            />
          ) : null}
        </Section>

        <Section title="Pockets and goals">
          <SettingRow
            label="Pockets"
            value={
              data.retiredCount === 0
                ? `${data.activeCount} in use`
                : `${data.activeCount} in use · ${data.retiredCount} retired`
            }
            onPress={() => router.push('/pockets')}
          />
          <SettingRow
            label="Savings goals"
            value={
              data.goalCount === 0
                ? 'None yet'
                : `${data.goalCount} ${data.goalCount === 1 ? 'goal' : 'goals'}`
            }
            onPress={() => router.push('/goals')}
          />
          <SettingRow
            label="Favourite shops and aisles"
            value="Shop leans towards them"
            onPress={() => router.push('/favourites')}
          />
        </Section>

        <Section title="This phone">
          <AppearanceRows />
          <MobileDataRow />
          <SpendingAlertRow />
          <UnlockRows
            userId={userId}
            biometricEnabled={data.student?.biometricEnabled ?? false}
            onChanged={reread}
          />
        </Section>

        <Section title="More">
          {/*
            FR10. Worded neutrally, and here rather than on the tab bar, so
            nothing on a screen a friend glances at says what it is for (BR-03).
          */}
          <SettingRow
            label="Student support"
            value="Confidential, not linked to you"
            onPress={() => router.push('/support')}
          />
          <SettingRow
            label="Settings"
            value="Build, account, reporting"
            onPress={() => router.push('/settings')}
          />
          <StartOverRow />
          <PurchaseHistoryRow />
          <SettingRow
            label="Delete account"
            value="From the server and this phone"
            onPress={() => router.push('/delete-account')}
          />
          {__DEV__ ? (
            <SettingRow
              label="Kitchen sink"
              value="Every component, every state"
              onPress={() => router.push('/kitchen-sink')}
            />
          ) : null}
        </Section>
      </ScreenShell>
    </SafeAreaView>
  );
}

/**
 * The student: their photo, their name, the account they signed in with.
 *
 * The photo is §7.19's avatar, tapped to choose one; it never leaves the phone
 * (`lib/avatar.ts`). The name edits inline, under the card.
 */
function Identity({
  userId,
  email,
  displayName,
  avatar,
  onChanged,
}: {
  userId: string;
  email: string | null;
  displayName: string;
  avatar: string | null;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [note, setNote] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const pick = async () => {
    setNote(null);
    try {
      const result = await chooseAvatar(userId);
      if (result === 'denied') {
        setNote(
          'Deep Pockets was not allowed to see your photos. You can allow it in your phone’s settings.'
        );
      }
      onChanged();
    } catch (error) {
      setNote(`Your photo was not changed — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const save = () => {
    try {
      updateDisplayName(database, { userId, displayName: draft });
      setEditing(false);
      setNameError(undefined);
      onChanged();
    } catch (error) {
      setNameError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <ControlRow>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space3 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatar === null ? 'Add a photo' : 'Change your photo'}
            onPress={() => void pick()}
          >
            <Avatar source={avatar === null ? undefined : { uri: avatar }} accessibilityLabel={displayName} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text weight={600} numberOfLines={1}>
              {displayName}
            </Text>
            {email !== null ? (
              <Text variant="meta" color={theme.color.subLine} numberOfLines={1}>
                {email}
              </Text>
            ) : null}
          </View>
        </View>
      </ControlRow>

      {editing ? (
        <View style={{ rowGap: theme.spacing.space2 }}>
          <TextField
            label="Your name"
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              setNameError(undefined);
            }}
            helper="Shown on your own screens only."
            error={nameError}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space2 }}>
            <View style={{ flex: 1 }}>
              <Button label="Save name" disabled={draft.trim().length === 0} onPress={save} />
            </View>
            <Button
              label="Cancel"
              tier="quiet"
              onPress={() => {
                setEditing(false);
                setDraft(displayName);
                setNameError(undefined);
              }}
            />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', columnGap: theme.spacing.space2 }}>
          <Button
            label="Change name"
            tier="quiet"
            onPress={() => {
              setDraft(displayName);
              setEditing(true);
            }}
          />
          {avatar !== null ? (
            <Button
              label="Remove photo"
              tier="quiet"
              onPress={() => {
                removeAvatar(userId);
                onChanged();
              }}
            />
          ) : null}
        </View>
      )}

      {note !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {note}
        </Text>
      ) : null}
    </View>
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
 * The one notification (`domain/rules/spendingAlert.ts`): off until turned on
 * here, which is where the permission is asked for. Denied, it stays off and
 * says where the setting is.
 */
function SpendingAlertRow() {
  const theme = useTheme();
  const [on, setOn] = useState(spendingAlertsOn);
  const [denied, setDenied] = useState(false);
  return (
    <ControlRow>
      <Switch
        value={on}
        onValueChange={(next) => {
          if (!next) {
            setOn(false);
            void turnSpendingAlertsOff();
            return;
          }
          void turnSpendingAlertsOn().then((answer) => {
            setDenied(answer === 'denied');
            setOn(answer === 'on');
          });
        }}
        label="Spending alerts"
        subLine={
          on
            ? 'On — one notification at 18:00 when your spending will not reach payday, never more than one a day.'
            : 'Off — Home still says it when your spending will not reach payday.'
        }
      />
      {denied ? (
        <Text variant="meta" color={theme.color.subLine}>
          Notifications are turned off for Deep Pockets in your phone’s settings.
        </Text>
      ) : null}
    </ControlRow>
  );
}

/** Theme and motion, both properties of this phone (`lib/devicePreferences.ts`). */
function AppearanceRows() {
  const theme = useTheme();
  const { theme: chosen, setTheme, motion, setMotion } = useAppearance();

  return (
    <>
      <ControlRow>
        <Text weight={600}>Theme</Text>
        <SegmentedControl segments={THEME_SEGMENTS} value={chosen} onChange={setTheme} />
        <Text variant="meta" color={theme.color.subLine}>
          {chosen === 'system'
            ? `Following your phone, which is set to ${theme.scheme}.`
            : `Stays ${chosen}, whatever your phone is set to.`}
        </Text>
      </ControlRow>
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
    </>
  );
}

/**
 * The biometric switch and the PIN.
 *
 * The switch is drawn only where the phone can do it, as onboarding's is, and
 * turning it on asks for the fingerprint first: a switch that says on for a
 * sensor that then refuses is a lock the student cannot open the quick way.
 */
function UnlockRows({
  userId,
  biometricEnabled,
  onChanged,
}: {
  userId: string;
  biometricEnabled: boolean;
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

  return (
    <>
      {sensor ? (
        <ControlRow>
          <Switch
            value={biometricEnabled}
            onValueChange={(on) => void toggle(on)}
            label="Unlock with fingerprint or face"
            subLine={
              biometricEnabled
                ? 'On — your PIN still works too.'
                : 'Off — the app asks for your PIN each time it opens.'
            }
          />
        </ControlRow>
      ) : null}
      <SettingRow label="Change PIN" value="Four digits" onPress={() => router.push('/change-pin')} />
    </>
  );
}

/**
 * *Clear this phone* — starting over on this phone, and only on it.
 *
 * Not a development affordance, which is why it is outside `__DEV__`: it is
 * how a student starts again, and how the empty states and onboarding are
 * reached on a handset for a demo. The photo goes with it.
 *
 * It never touches the server. A client action that deleted the server's
 * copy is how a tester loses their account by accident, so the server's copy
 * stays, and the helper line says so. Forgetting this phone's last sync is
 * what makes the next sync the first on this phone again, which asks the
 * server before pushing and offers the server's months back rather than
 * pushing a second copy of one (`sync/pull.ts`). What this phone had not yet
 * sent is lost, and the helper line says how much.
 *
 * Confirmed first, because it cannot be undone: the row opens a §7.11 alert
 * under itself saying what goes, with the unsent count in it, then *Keep it*
 * and the clear in quiet `critical` ink, last and lowest (§7.3). Inline, not
 * a sheet — nothing on Profile opens one (§7.21). The alert is `critical`
 * when unsent changes would be lost and `caution` when everything is already
 * on the server, which keeps it.
 *
 * One delete, cascading from `app_user`. `useBudgetReload` is what makes the
 * gate look again afterwards: without it this screen would be left sitting
 * over a database whose rows it has just removed.
 */
function StartOverRow() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const reloadBudget = useBudgetReload();
  const { counts } = useSync();
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const userId = session?.user.id;
  // Not on the server: waiting to be sent, deletes it has not heard about, and
  // rows it refused or holds a newer copy of.
  const unsent = counts.pending + counts.deletions + counts.conflicts;
  const changes = `${unsent} ${unsent === 1 ? 'change' : 'changes'}`;

  const clear = () => {
    setConfirming(false);
    if (userId === undefined) {
      setNote('Signed out — there is nothing here to clear.');
      return;
    }
    try {
      clearLocalData(database, userId);
      removeAvatar(userId);
      forgetLastSync(userId);
      // FR10: the only record of whose requests they were goes with the phone's data.
      void forgetRequests(userId);
      // A notification planned from the month just deleted must not still go.
      void replanSpendingAlert(null);
      // Sends the student back through onboarding, rather than to a Home whose
      // pockets have just been deleted underneath it.
      reloadBudget();
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <SettingRow
        label="Clear this phone"
        value="Start over on this phone"
        onPress={() => {
          setNote(null);
          setConfirming(true);
        }}
      />
      {confirming ? (
        <View style={{ rowGap: theme.spacing.space2 }}>
          <InlineAlert
            flavour={unsent > 0 ? 'critical' : 'caution'}
            title="Clear this phone?"
            message={
              unsent > 0
                ? `Everything on this phone is deleted: its months, pockets, spends, goals and lists. ${changes} made here ${unsent === 1 ? 'has' : 'have'} not reached the server and will be lost for good. The server keeps its copy of the rest.`
                : 'Everything on this phone is deleted: its months, pockets, spends, goals and lists. All of it is already on the server, which keeps its copy, so it can be brought back.'
            }
          />
          <Button tier="secondary" label="Keep it" onPress={() => setConfirming(false)} />
          <Button tier="quiet" critical label="Clear this phone" onPress={clear} />
        </View>
      ) : (
        <Text variant="meta" color={theme.color.inkMute}>
          {`Your account’s copy on the server stays; only this phone is cleared.${
            unsent > 0 ? ` ${changes} not yet sent from this phone would be lost.` : ''
          }`}
        </Text>
      )}
      {note !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {note}
        </Text>
      ) : null}
    </>
  );
}

/**
 * FR15's "delete purchase history": what every spend was for and where it was
 * bought, removed here and on the server; the amounts stay, so every pocket
 * still adds up. Confirmed inline, like *Clear this phone*, because nothing
 * on Profile opens a sheet (§7.21).
 */
function PurchaseHistoryRow() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const userId = session?.user.id;

  const remove = () => {
    setConfirming(false);
    if (userId === undefined) return;
    try {
      const count = deletePurchaseHistory(database, userId);
      setNote(
        count === 0
          ? 'There was no purchase history to delete.'
          : `Purchase history deleted from ${count} ${count === 1 ? 'spend' : 'spends'}. It goes from the server at the next sync.`
      );
    } catch (error) {
      setNote(`Nothing was deleted — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <>
      <SettingRow
        label="Delete purchase history"
        value="What you bought, and where"
        onPress={() => {
          setNote(null);
          setConfirming(true);
        }}
      />
      {confirming ? (
        <View style={{ rowGap: theme.spacing.space2 }}>
          <InlineAlert
            flavour="caution"
            title="Delete purchase history?"
            message="What each spend was for and where it was bought is removed from every spend, here and on the server. The amounts stay, so your pockets add up the same. It cannot be undone."
          />
          <Button tier="secondary" label="Keep it" onPress={() => setConfirming(false)} />
          <Button tier="quiet" critical label="Delete purchase history" onPress={remove} />
        </View>
      ) : null}
      {note !== null ? (
        <Text variant="meta" color={theme.color.inkMute}>
          {note}
        </Text>
      ) : null}
    </>
  );
}
