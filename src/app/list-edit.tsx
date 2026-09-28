/**
 * Making a list, or renaming one and moving it to another pocket.
 *
 * A name (§7.4) and the pocket it runs against, chosen from this month's
 * pockets with Log spend's own `PocketChoice` rows — each already says what
 * that pocket has left, which is the figure the list will be measured against.
 *
 * Reached from Lists (new), from a list's detail (edit, with `listId`), and
 * from an Add in Shop when there is no list to add to yet (new, with
 * `priceId`): then the list is made with that price already on it, and the
 * student lands on the list rather than back in Shop, so they can see it went
 * in.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PocketChoice } from '@/components/log-spend';
import { isLockedIn } from '@/domain/rules/pocketCalculations';
import { useDatabase } from '@/db/DatabaseProvider';
import { ListRefused, addOfferToList, createList, listDetailFor, updateList } from '@/db/lists';
import { usePeriod } from '@/db/usePeriod';
import { offerForList } from '@/db/catalogue';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  DockedBarSurface,
  NothingState,
  ScreenShell,
  Text,
  TextField,
  layout,
  useTheme,
} from '@/theme';

export default function ListEditScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const { state } = usePeriod(database, userId);
  const goBack = useGoBack('/lists');
  const { listId, priceId } = useLocalSearchParams<{ listId?: string; priceId?: string }>();

  const existing = useMemo(
    () => (userId === undefined || listId === undefined ? null : listDetailFor(database, userId, listId)),
    [database, userId, listId]
  );
  const offer = useMemo(
    () => (priceId === undefined ? null : offerForList(database, priceId)),
    [database, priceId]
  );

  const [name, setName] = useState(existing?.name ?? '');
  const [templateId, setTemplateId] = useState<string | null>(existing?.pocket.templateId ?? null);
  const [refused, setRefused] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  const pockets = state.status === 'ready' ? state.pockets : [];
  const editing = existing !== null;

  if (state.status === 'ready' && pockets.length === 0) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="New list" onBack={goBack}>
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="No pockets this month"
            message="A list runs against a pocket, and this month has none yet."
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const save = () => {
    if (userId === undefined || name.trim().length === 0 || templateId === null) {
      setRefused((count) => count + 1);
      return;
    }
    try {
      if (editing) {
        updateList(database, { userId, listId: existing.listId, name, templateId });
        goBack();
        return;
      }
      const made = createList(database, { userId, name, templateId });
      if (priceId !== undefined) addOfferToList(database, { userId, listId: made, priceId });
      // Onto the list, replacing this form: back from the list is where this
      // form was opened from, never the form again.
      router.replace({ pathname: '/list/[listId]', params: { listId: made, name: name.trim() } });
    } catch (error) {
      setFailure(
        error instanceof ListRefused
          ? error.message
          : `Nothing was saved — ${error instanceof Error ? error.message : String(error)}`
      );
      setRefused((count) => count + 1);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title={editing ? existing.name : 'New list'}
        onBack={goBack}
        docked={
          <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
            <Button
              label={editing ? 'Save' : offer === null ? 'Make list' : `Make list with ${offer.name}`}
              size="lg"
              shakeKey={refused}
              onPress={save}
            />
          </DockedBarSurface>
        }
      >
        <TextField
          label="Name"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setFailure(null);
          }}
          placeholder="Month-end shop, res braai, toiletries"
          helper="Up to 60 characters."
          error={refused > 0 && name.trim().length === 0 ? 'Give the list a name' : undefined}
        />

        <Text variant="label">Runs against</Text>
        {refused > 0 && templateId === null ? (
          <Text variant="meta" color={theme.color.critical}>
            Choose the pocket this list comes out of.
          </Text>
        ) : null}
        {pockets.map((pocket) => (
          <PocketChoice
            key={pocket.templateId}
            pocket={pocket}
            locked={isLockedIn(pocket, pockets)}
            chosen={pocket.templateId === templateId}
            onChoose={() => setTemplateId(pocket.templateId)}
          />
        ))}

        {failure !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {failure}
          </Text>
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}
