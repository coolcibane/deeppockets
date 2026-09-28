/**
 * The period-close summary — what happened to last month's leftovers.
 *
 * Pushed by Home once, on the first open after a close (see `BudgetGate`), and
 * reachable again from Profile. Keyed by the allowance that closed, and read
 * from the rollover rows the close stored, so it says the same thing the day
 * it happens and a fortnight later.
 *
 * # Assembled, not drawn
 *
 * No component of its own and no new value (§1 rule 7). Each outcome is a
 * group: a §3.1 `label` carrying the group's total over §7.2 statement rows —
 * `radius-none`, a hairline between, read down a column (§1 rule 4), which is
 * exactly what a list of amounts that moved is. No hero: a hero states one
 * balance with a meter under it, and a close is three different totals with no
 * health to draw. Money stays ink (§1 rule 3); nothing here is status.
 *
 * The docked slot carries the next thing to do — divide the new allowance,
 * which starts with nothing allocated — and a quiet way out.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { closeSummaryView } from '@/components/period-close';
import { useDatabase } from '@/db/DatabaseProvider';
import { closeSummaryFor } from '@/db/periodClose';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  DockedBarSurface,
  NothingState,
  ScreenShell,
  StatementList,
  Text,
  layout,
  useTheme,
} from '@/theme';

export default function PeriodCloseScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/');
  const { allowanceId } = useLocalSearchParams<{ allowanceId: string }>();
  const userId = session?.user.id;

  const read = useMemo(() => {
    if (userId === undefined || allowanceId === undefined) return { summary: null, error: null };
    try {
      return { summary: closeSummaryFor(database, userId, allowanceId), error: null };
    } catch (error) {
      return { summary: null, error: error instanceof Error ? error : new Error(String(error)) };
    }
  }, [database, userId, allowanceId]);

  if (read.error !== null) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="Last month" onBack={goBack}>
          <NothingState
            variant="error"
            icon="triangle-alert"
            title="Last month could not be read"
            message={`Nothing has been changed — this is a problem reading, not writing. ${read.error.message}`}
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  if (read.summary === null) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="Last month" onBack={goBack}>
          <NothingState
            variant="empty"
            icon="inbox"
            title="No month has closed yet"
            message="A month closes on the first Friday after it, when the next allowance lands. What was left in each pocket, and where it went, shows up here."
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const view = closeSummaryView(read.summary);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title={view.title}
        onBack={goBack}
        docked={
          <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
            {view.openedMonth !== null ? (
              <Button
                label={`Split ${view.openedMonth}`}
                size="lg"
                onPress={() => router.push('/allocate')}
              />
            ) : null}
            <Button label="Done" tier="quiet" onPress={goBack} />
          </DockedBarSurface>
        }
      >
        <Text variant="meta" color={theme.color.inkMute}>
          {view.intro}
        </Text>

        {view.nothingLeft !== null ? (
          // A sentence rather than §7.10's empty state: the screen is not
          // empty — it has said what opened — and an empty state owes an
          // action the docked bar already offers.
          <Text variant="body">{view.nothingLeft}</Text>
        ) : (
          view.groups.map((group) => (
            <View key={group.key} style={{ rowGap: theme.spacing.space2 }}>
              <Text variant="label">{group.label}</Text>
              <StatementList entries={group.entries} />
            </View>
          ))
        )}
      </ScreenShell>
    </SafeAreaView>
  );
}
