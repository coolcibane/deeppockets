/**
 * List detail.
 *
 * Pushed from the Lists index. See `pocket/[templateId].tsx`.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoBack } from '@/lib/navigation';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function ListDetailScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/lists');
  const { name } = useLocalSearchParams<{ listId: string; name?: string }>();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={name ?? 'List'} onBack={goBack}>
        <NothingState
          variant="empty"
          icon="inbox"
          title="This list is not built yet"
          message="Items with their prices, a running total against the pocket the list is linked to, and a line that says so when it goes over — all of it arrives with Lists itself."
          // A real destination, not a way back: the arrow and hardware back
          // already go back. Opening the modal from here is also what proves
          // the modal dismisses to the screen it was opened from rather than
          // to Home.
          action={{ label: 'Log a spend', onPress: () => router.push('/log-spend') }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
