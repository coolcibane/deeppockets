/**
 * Privacy and data — favourites, and every way to delete, pushed from Profile
 * (§7.21). A plain list of the rows Profile used to hold, in
 * `PRIVACY_AND_DATA`'s order: the three that delete are last and lowest.
 *
 * # Confirmed inline
 *
 * *Clear this phone* and *Delete purchase history* confirm under their own
 * row, as they did on Profile. A sheet would no longer leave a tab bar lit
 * beside it here — this page covers the bar — but the confirmations are kept
 * as they were, beside the row that asked (§7.21).
 */

import { router } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBudgetReload } from '@/components/onboarding/BudgetGate';
import { PRIVACY_AND_DATA } from '@/components/profile';
import { clearLocalData } from '@/db/budget';
import { deletePurchaseHistory } from '@/db/ledger';
import { useDatabase } from '@/db/DatabaseProvider';
import { useAuth } from '@/lib/auth';
import { removeAvatar } from '@/lib/avatar';
import { useGoBack } from '@/lib/navigation';
import { forgetRequests } from '@/lib/welfareCodes';
import { forgetLastSync } from '@/sync/lastSync';
import { useSync } from '@/sync/SyncProvider';
import { Button, InlineAlert, ScreenShell, SettingRow, Text, useTheme } from '@/theme';

export default function PrivacyAndDataScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/profile');

  const rows: Record<(typeof PRIVACY_AND_DATA.rows)[number], ReactNode> = {
    favourites: (
      <SettingRow
        label="Favourite shops and aisles"
        value="Shop leans towards them"
        onPress={() => router.push('/favourites')}
      />
    ),
    clearPhone: <StartOverRow />,
    purchaseHistory: <PurchaseHistoryRow />,
    deleteAccount: (
      <SettingRow
        label="Delete account"
        value="From the server and this phone"
        onPress={() => router.push('/delete-account')}
      />
    ),
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={PRIVACY_AND_DATA.label} onBack={goBack}>
        <View style={{ rowGap: theme.spacing.space2 }}>
          {PRIVACY_AND_DATA.rows.map((row) => (
            <Fragment key={row}>{rows[row]}</Fragment>
          ))}
        </View>
      </ScreenShell>
    </SafeAreaView>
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
 * and the clear in quiet `critical` ink, last and lowest (§7.3). The alert is
 * `critical` when unsent changes would be lost and `caution` when everything
 * is already on the server, which keeps it.
 *
 * One delete, cascading from `app_user`. `useBudgetReload` is what makes the
 * gate look again afterwards: without it this screen would be left sitting
 * over a database whose rows it has just removed. The gate is outside the
 * stack, so this page and Profile under it go with it.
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
 * still adds up. Confirmed inline, like *Clear this phone*.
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
