/**
 * One savings goal: making it, or changing it.
 *
 * `goalId` of `new` makes one. A name (§7.4), a target (§7.5), and whether
 * sweeps land here. The first goal a student makes takes the sweeps whatever
 * the switch says (`createGoal` has the why), and the switch says so.
 *
 * Deleting is quiet and critical, last and lowest (§7.3), and only offered
 * while the goal holds nothing — nothing can move saved money out of a goal,
 * so a delete with money in it would make that money vanish. When it holds
 * some, the screen says that instead of offering a button that would refuse.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlRow } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import {
  GoalRefused,
  createGoal,
  deleteGoal,
  goalViewsFor,
  setDefaultSweepGoal,
  updateGoal,
} from '@/db/goals';
import { Money } from '@/domain/money';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  AmountField,
  Button,
  DockedBarSurface,
  NothingState,
  ScreenShell,
  Switch,
  Text,
  TextField,
  formatMoney,
  layout,
  useTheme,
} from '@/theme';

export default function GoalScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/goals');
  const userId = session?.user.id;
  const { goalId, name: passedName } = useLocalSearchParams<{ goalId: string; name?: string }>();
  const isNew = goalId === 'new';

  const read = useMemo(() => {
    if (userId === undefined) return null;
    const all = goalViewsFor(database, userId);
    return { all, view: all.find((v) => v.goal.goalId === goalId) ?? null };
  }, [database, userId, goalId]);

  const existing = read?.view?.goal ?? null;
  const [name, setName] = useState(existing?.name ?? '');
  const [targetCents, setTargetCents] = useState(existing?.isSystem ? 0 : (existing?.target.cents ?? 0));
  const [sweeps, setSweeps] = useState(existing?.isDefaultSweep ?? false);
  const [refused, setRefused] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  if (read === null || userId === undefined || (!isNew && existing === null)) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title={passedName ?? 'Goal'} onBack={goBack}>
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="This goal is not here"
            message="It may have been deleted, or cleared with the data on this phone."
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const isFirst = isNew && read.all.length === 0;
  const system = existing?.isSystem ?? false;
  // A system goal keeps its balance-only treatment until the student gives it
  // a target; leaving the field at nothing leaves it the app's pot.
  const targetRequired = !system;
  const nameError = name.trim().length === 0 ? 'Give the goal a name' : undefined;
  const targetError =
    targetRequired && targetCents === 0 ? 'A goal needs a target above R0,00' : undefined;

  const save = () => {
    if (nameError !== undefined || targetError !== undefined) {
      setRefused((count) => count + 1);
      return;
    }
    try {
      if (isNew) {
        createGoal(database, {
          userId,
          name,
          target: new Money(targetCents),
          isDefaultSweep: sweeps,
        });
      } else {
        updateGoal(database, {
          userId,
          goalId,
          name,
          target: targetCents === 0 ? undefined : new Money(targetCents),
        });
        if (sweeps && !existing!.isDefaultSweep) {
          setDefaultSweepGoal(database, { userId, goalId });
        }
      }
      goBack();
    } catch (error) {
      setFailure(
        error instanceof GoalRefused
          ? error.message
          : `Nothing was saved — ${error instanceof Error ? error.message : String(error)}`
      );
      setRefused((count) => count + 1);
    }
  };

  const remove = () => {
    try {
      deleteGoal(database, { userId, goalId });
      goBack();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title={isNew ? 'New goal' : existing!.name}
        onBack={goBack}
        docked={
          <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
            <Button
              label={isNew ? 'Make this goal' : 'Save'}
              size="lg"
              shakeKey={refused}
              onPress={save}
            />
          </DockedBarSurface>
        }
      >
        {existing !== null ? (
          <Text variant="meta" color={theme.color.inkMute}>
            {system
              ? `${formatMoney(existing.saved.cents)} kept for you from a retired pocket. Give it a target and it becomes a goal of your own.`
              : `${formatMoney(existing.saved.cents)} saved so far.`}
          </Text>
        ) : null}

        <TextField
          label="What for"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setFailure(null);
          }}
          placeholder="A laptop, the trip home, a deposit"
          helper="Up to 60 characters."
          error={refused > 0 ? nameError : undefined}
        />

        <AmountField
          label="Target"
          valueCents={targetCents}
          onChangeCents={(cents) => {
            setTargetCents(cents);
            setFailure(null);
          }}
          helper={
            system
              ? 'Optional. Without one it stays a place leftovers are kept.'
              : 'What you are aiming to have saved.'
          }
          error={refused > 0 ? targetError : undefined}
          shakeKey={refused}
        />

        <ControlRow>
          <Switch
            value={sweeps || isFirst}
            disabled={isFirst || (existing?.isDefaultSweep ?? false)}
            onValueChange={setSweeps}
            label="Sweeps land here"
            // §7.15: the off state carries its consequence.
            subLine={
              isFirst
                ? 'On — your first goal is where sweeps land until you choose another.'
                : existing?.isDefaultSweep
                  ? 'On — to move sweeps, turn this on for another goal.'
                  : sweeps
                    ? 'On — pockets set to ‘Save’ send their leftovers here.'
                    : 'Off — leftovers go to whichever goal is marked for sweeps.'
            }
          />
        </ControlRow>

        {failure !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {failure}
          </Text>
        ) : null}

        {!isNew && existing !== null ? (
          existing.saved.isZero ? (
            <View>
              <Button label={`Delete ${existing.name}`} tier="quiet" critical onPress={remove} />
            </View>
          ) : (
            <Text variant="meta" color={theme.color.subLine}>
              A goal with money in it cannot be deleted, because the money would have nowhere to go.
            </Text>
          )
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}
