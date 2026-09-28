/**
 * Delete account (FR15), pushed from Profile.
 *
 * The one place the app deletes server data wholesale, because the student is
 * asking for exactly that. Said before it happens, in a `critical` §7.11
 * alert — what goes, that it cannot be undone, and what cannot be found to
 * delete — then the PIN, as the override asks for it (§7.17: the fourth digit
 * of the right PIN is the go-ahead; a wrong one shakes and clears).
 *
 * The server first: if the account cannot be deleted there, nothing on the
 * phone is touched and the screen says why. Only once it is gone is the phone
 * cleared — the student's rows, photo, last sync, welfare codes — and the
 * student signed out, onto the sign-in screen.
 */

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clearLocalData } from '@/db/budget';
import { useDatabase } from '@/db/DatabaseProvider';
import { studentFor } from '@/db/student';
import { useAuth } from '@/lib/auth';
import { removeAvatar } from '@/lib/avatar';
import { deleteAccountOnServer } from '@/lib/deleteAccount';
import { useGoBack } from '@/lib/navigation';
import { checkPin } from '@/lib/pin';
import { pinWarning, wrongPinsSoFar } from '@/lib/pinAttempts';
import { turnSpendingAlertsOff } from '@/lib/spendingAlert';
import { forgetRequests } from '@/lib/welfareCodes';
import { forgetLastSync } from '@/sync/lastSync';
import {
  Button,
  InlineAlert,
  PIN_LENGTH,
  PinDots,
  PinKeypad,
  ScreenShell,
  Text,
  useTheme,
} from '@/theme';

export default function DeleteAccountScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session, signOut } = useAuth();
  const userId = session?.user.id;
  const goBack = useGoBack('/profile');
  const student = useMemo(
    () => (userId === undefined ? null : studentFor(database, userId)),
    [database, userId]
  );

  const [entry, setEntry] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [wrong, setWrong] = useState(wrongPinsSoFar);

  const digit = (value: string) => {
    if (busy || student === null || userId === undefined) return;
    const next = `${entry}${value}`;
    setEntry(next);
    if (next.length < PIN_LENGTH) return;

    setBusy(true);
    setFailure(null);
    void checkPin(next, student.pinHash).then(async (answer) => {
      setEntry('');
      if (answer === 'tooMany') {
        await signOut();
        return;
      }
      if (answer === 'wrong') {
        setBusy(false);
        setWrong(wrongPinsSoFar());
        setShakeKey((key) => key + 1);
        return;
      }
      const deleted = await deleteAccountOnServer();
      if (!deleted.ok) {
        setBusy(false);
        setFailure(
          deleted.offline
            ? 'There was no signal, so nothing was deleted — here or on the server.'
            : `Nothing was deleted — ${deleted.message}`
        );
        return;
      }
      // Gone on the server; now the phone, then out.
      clearLocalData(database, userId);
      removeAvatar(userId);
      forgetLastSync(userId);
      await forgetRequests(userId);
      await turnSpendingAlertsOff();
      await signOut();
    });
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Delete account" onBack={goBack}>
        <InlineAlert
          flavour="critical"
          title="Delete your account?"
          message="Your account and everything in it — every month, pocket, spend, goal, list, favourite and answer — are deleted from the server and from this phone. It cannot be undone, and there is no copy to bring back. Student support requests are not linked to your account, so they cannot be found to delete."
        />

        <Text variant="heading">{busy ? 'Deleting your account…' : 'Enter your PIN to delete it'}</Text>
        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
          <PinDots filled={entry.length} shakeKey={shakeKey} />
        </View>
        {pinWarning(wrong) !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {pinWarning(wrong)}
          </Text>
        ) : null}
        <PinKeypad
          onDigit={digit}
          onDelete={() => {
            if (!busy) setEntry((current) => current.slice(0, -1));
          }}
        />

        {failure !== null ? (
          <InlineAlert flavour="critical" title="Not deleted" message={failure} />
        ) : null}

        <Button tier="secondary" label="Keep my account" onPress={goBack} />
      </ScreenShell>
    </SafeAreaView>
  );
}
