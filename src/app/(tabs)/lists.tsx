/**
 * Lists — what the student is going to buy, each run against the pocket
 * paying for it.
 *
 * Open lists first, most recently touched first, then the ones already logged
 * as a spend. Each row carries its pocket's §7.14 disc, its total, and §7.2's
 * "Over by" line when the total outruns what that pocket has left this month
 * — the whole point of a list here, said on the index as well as inside it.
 *
 * Re-read on focus: every change to a list happens on a screen pushed from
 * here, or in Shop.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListSummaryRow } from '@/components/lists';
import { Section } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import { listsFor, type ListSummary } from '@/db/lists';
import { useAuth } from '@/lib/auth';
import { Button, NothingState, ScreenShell, useTheme } from '@/theme';

export default function ListsScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));
  const lists = useMemo(
    () => (userId === undefined ? [] : listsFor(database, userId)),
    // `version` is the re-read on focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, version]
  );

  const create = () => router.push('/list-edit');
  const open = (list: ListSummary) =>
    router.push({ pathname: '/list/[listId]', params: { listId: list.listId, name: list.name } });

  const shopping = lists.filter((list) => list.loggedAt === null);
  const done = lists.filter((list) => list.loggedAt !== null);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Lists">
        {lists.length === 0 ? (
          <NothingState
            variant="empty"
            icon="inbox"
            title="No lists yet"
            message="A list runs its total against the pocket it is for, so you know before the till whether it fits."
            action={{ label: 'First list', onPress: create }}
          />
        ) : (
          <>
            {shopping.length > 0 ? (
              <Section title={`Shopping · ${shopping.length}`}>
                {shopping.map((list) => (
                  <ListSummaryRow key={list.listId} list={list} onPress={() => open(list)} />
                ))}
              </Section>
            ) : null}
            <Button tier="secondary" label="New list" onPress={create} />
            {done.length > 0 ? (
              <Section title={`Logged · ${done.length}`}>
                {done.map((list) => (
                  <ListSummaryRow key={list.listId} list={list} onPress={() => open(list)} />
                ))}
              </Section>
            ) : null}
          </>
        )}
      </ScreenShell>
    </SafeAreaView>
  );
}
