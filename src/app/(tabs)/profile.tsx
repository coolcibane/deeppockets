/**
 * Profile.
 *
 * The hub itself is not built. What is here is the part that has to be: the
 * routes that used to be tabs of their own and would otherwise be unreachable
 * now that §7.13 fixes the bar at four slots — plus, in development only, the
 * two actions that put a month of rows on the phone and take them off again.
 */

import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBudgetReload } from '@/components/onboarding/BudgetGate';
import { clearLocalData } from '@/db/budget';
import { useDatabase } from '@/db/DatabaseProvider';
import { latestClosedAllowanceId } from '@/db/periodClose';
import { useAuth } from '@/lib/auth';
import { ScreenShell, SettingRow, Text, useTheme } from '@/theme';

export default function ProfileScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Profile">
        <View style={{ rowGap: theme.spacing.space2 }}>
          <LastMonthRow />
          <SettingRow
            label="Settings"
            value="Build, account, reporting"
            // Pushed, so back returns to Profile. It used to be a tab, which
            // is why back from it landed on Home.
            onPress={() => router.push('/settings')}
          />
          <StartOverRow />
          {__DEV__ ? <DevRows /> : null}
        </View>

        <Text variant="meta" color={theme.color.subLine}>
          The rest of Profile — your allowance, your payday, your pockets — arrives in this phase.
        </Text>
      </ScreenShell>
    </SafeAreaView>
  );
}

/**
 * The last close's summary, which Home pushed once and this keeps reachable.
 * Drawn only once a month has closed: before that there is nothing to open.
 */
function LastMonthRow() {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const allowanceId = userId === undefined ? null : latestClosedAllowanceId(database, userId);
  if (allowanceId === null) return null;

  return (
    <SettingRow
      label="Last month"
      value="What carried over"
      onPress={() =>
        router.push({ pathname: '/period-close/[allowanceId]', params: { allowanceId } })
      }
    />
  );
}

/**
 * Starting over.
 *
 * Not a development affordance, which is why it is outside `__DEV__`: there is
 * no server copy of any of this (NFR3), so deleting the local data is the only
 * way a student can start again — and it is how the empty states and
 * onboarding are reached on a handset for a demo.
 *
 * One delete, cascading from `app_user`. `useBudgetReload` is what makes the
 * gate look again afterwards: without it this screen would be left sitting
 * over a database whose rows it has just removed.
 */
function StartOverRow() {
  const database = useDatabase();
  const { session } = useAuth();
  const reloadBudget = useBudgetReload();
  const [note, setNote] = useState<string | null>(null);
  const userId = session?.user.id;

  const clear = () => {
    if (userId === undefined) {
      setNote('Signed out — there is nothing here to clear.');
      return;
    }
    try {
      clearLocalData(database, userId);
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
        label="Clear all local data"
        value="Start over from onboarding"
        onPress={clear}
      />
      {note !== null ? <DevNote text={note} /> : null}
    </>
  );
}

/**
 * Development only: `__DEV__` is false in a publish, so this never renders.
 *
 * `Seed a demo month` and `src/db/devSeed.ts` are gone with it. They existed
 * because onboarding was built last and nothing else could write an allowance,
 * so there was no way to see Home in any state but empty. Onboarding writes a
 * real month now, and a seeded one is a second, lesser path to the same place.
 */
function DevRows() {
  return (
    <SettingRow
      label="Kitchen sink"
      value="Every component, every state"
      onPress={() => router.push('/kitchen-sink')}
    />
  );
}

function DevNote({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <Text variant="meta" color={theme.color.subLine}>
      {text}
    </Text>
  );
}
