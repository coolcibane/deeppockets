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

import { useDatabase } from '@/db/DatabaseProvider';
import { clearDemoData, seedDemoMonth } from '@/db/devSeed';
import { useAuth } from '@/lib/auth';
import { ScreenShell, SettingRow, Text, useTheme } from '@/theme';

export default function ProfileScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Profile">
        <View style={{ rowGap: theme.spacing.space2 }}>
          <SettingRow
            label="Settings"
            value="Build, account, reporting"
            // Pushed, so back returns to Profile. It used to be a tab, which
            // is why back from it landed on Home.
            onPress={() => router.push('/settings')}
          />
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
 * Development only, and not bundled into a tester's experience of the app:
 * `__DEV__` is false in a publish, so these never render.
 *
 * They go with `src/db/devSeed.ts` the day onboarding can write a real month.
 */
function DevRows() {
  const database = useDatabase();
  const { session } = useAuth();
  const [note, setNote] = useState<string | null>(null);
  const userId = session?.user.id;

  const run = (label: string, action: (id: string) => void) => () => {
    if (userId === undefined) return setNote('Signed out — nothing to write against.');
    try {
      action(userId);
      setNote(`${label}. Open Home to see it.`);
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <SettingRow
        label="Kitchen sink"
        value="Every component, every state"
        onPress={() => router.push('/kitchen-sink')}
      />
      <SettingRow
        label="Seed a demo month"
        value="Seven pockets, this period"
        onPress={run('Seeded', (id) => seedDemoMonth(database, id, session?.user.email ?? 'Student'))}
      />
      <SettingRow
        label="Clear all local data"
        value="Back to the empty states"
        onPress={run('Cleared', (id) => clearDemoData(database, id))}
      />
      {note !== null ? <DevNote text={note} /> : null}
    </>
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
