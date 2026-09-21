/**
 * Lists.
 *
 * A placeholder until the Lists index is built. See the note in `shop.tsx` on
 * why the route exists ahead of the screen, and on why its action pushes.
 */

import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function ListsScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Lists">
        <NothingState
          variant="empty"
          icon="inbox"
          title="Lists are not built yet"
          message="A shopping list that runs its total against the pocket it is linked to, and says so when it goes over, arrives in this phase."
          action={{
            label: 'Open a list',
            onPress: () =>
              router.push({
                pathname: '/list/[listId]',
                params: { listId: 'sample', name: 'List' },
              }),
          }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
