/**
 * Savings goals (FR-12) — what a student is saving towards, and where the
 * leftovers of a pocket set to "Save" land.
 *
 * Nothing created a goal until this screen: the only goal the app ever wrote
 * was the one the close invents for a retired pocket's balance. A goal is not
 * a pocket (§7.14), so its row is not a pocket row — no hue disc, no meter.
 * The figure is what is saved, and the sub-line is how far it is from the
 * target, in words (see `goalProgressLine` for why there is no bar).
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { goalProgressLine } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import { goalViewsFor } from '@/db/goals';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  Icon,
  Money,
  NothingState,
  RowFrame,
  ScreenShell,
  Text,
  layout,
  spokenMoney,
  useTheme,
} from '@/theme';

export default function GoalsScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/profile');
  const userId = session?.user.id;

  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));
  const goals = useMemo(
    () => (userId === undefined ? [] : goalViewsFor(database, userId)),
    // `version` is the re-read on focus, after an edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, version]
  );

  const create = () =>
    router.push({ pathname: '/goal/[goalId]', params: { goalId: 'new' } });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Savings goals" onBack={goBack}>
        {goals.length === 0 ? (
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="No goals yet"
            message="A goal is something you are saving towards. Pockets set to ‘Save’ send what is left of them here at the end of each month."
            action={{ label: 'First goal', onPress: create }}
          />
        ) : (
          <>
            <Text variant="meta" color={theme.color.inkMute}>
              Pockets set to ‘Save’ send what is left of them to the goal marked for sweeps at
              the end of each month.
            </Text>
            {goals.map(({ goal, achievedAt }) => (
              <RowFrame
                key={goal.goalId}
                accessibilityLabel={`${goal.name}, ${spokenMoney(goal.saved.cents)} saved`}
                onPress={() =>
                  router.push({
                    pathname: '/goal/[goalId]',
                    params: { goalId: goal.goalId, name: goal.name },
                  })
                }
              >
                {() => (
                  <>
                    <View style={{ flex: 1 }}>
                      <View
                        style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}
                      >
                        <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
                          {goal.name}
                        </Text>
                        <Money amountCents={goal.saved.cents} />
                      </View>
                      <Text variant="meta" color={theme.color.subLine}>
                        {goalProgressLine(goal, achievedAt)}
                      </Text>
                      {goal.isDefaultSweep ? (
                        <Text variant="meta" color={theme.color.subLine}>
                          Sweeps land here
                        </Text>
                      ) : null}
                    </View>
                    <Icon name="chevron-right" size="lg" color={theme.color.settingChevron} />
                  </>
                )}
              </RowFrame>
            ))}
            <Button tier="secondary" label="New goal" onPress={create} />
          </>
        )}
      </ScreenShell>
    </SafeAreaView>
  );
}
