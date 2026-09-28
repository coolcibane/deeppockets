/**
 * Which list? — for an Add when there is more than one open list.
 *
 * One open list and Shop adds straight to it; none, and the Add makes one
 * (`list-edit`). Several, and the student says which, here: each open list as
 * its Lists row, so what the choice will do to that list's total against its
 * pocket is on screen before it is made. Choosing one lands on that list, in
 * place of this screen, so the student sees the line arrive; back from it is
 * wherever the Add was pressed.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListSummaryRow } from '@/components/lists';
import { offerForList } from '@/db/catalogue';
import { useDatabase } from '@/db/DatabaseProvider';
import { addOfferToList, openListsFor } from '@/db/lists';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { Button, NothingState, ScreenShell, Text, useTheme } from '@/theme';

export default function AddToListScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const goBack = useGoBack('/shop');
  const { priceId } = useLocalSearchParams<{ priceId?: string }>();

  const offer = useMemo(
    () => (priceId === undefined ? null : offerForList(database, priceId)),
    [database, priceId]
  );
  const lists = useMemo(
    () => (userId === undefined ? [] : openListsFor(database, userId)),
    [database, userId]
  );

  if (offer === null || priceId === undefined || userId === undefined) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title="Add to a list" onBack={goBack}>
          <NothingState
            variant="empty"
            icon="search"
            title="That price is not in the catalogue"
            message="The catalogue on this phone may have been updated since. Searching again finds what is there now."
            action={{ label: 'Back to Shop', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Add to a list" onBack={goBack}>
        <Text variant="meta" color={theme.color.inkMute}>
          {`${offer.name}, ${offer.price.format()} at ${offer.retailerName}. Which list is it for?`}
        </Text>
        {lists.map((list) => (
          <ListSummaryRow
            key={list.listId}
            list={list}
            onPress={() => {
              addOfferToList(database, { userId, listId: list.listId, priceId });
              router.replace({
                pathname: '/list/[listId]',
                params: { listId: list.listId, name: list.name },
              });
            }}
          />
        ))}
        <Button
          tier="secondary"
          label="A new list"
          onPress={() => router.replace({ pathname: '/list-edit', params: { priceId } })}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
