/**
 * Pocket detail.
 *
 * Pushed from a Home row. What it will hold — the period's spends against this
 * pocket, its allocation and its rollover policy — is not built; what is built
 * is the route, so a row is tappable and back returns to Home rather than to
 * wherever the app last decided to send people.
 *
 * Keyed by `templateId` and not `pocketId`: the template is what survives a
 * period close, so a link to a pocket still resolves next month.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoBack } from '@/lib/navigation';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function PocketDetailScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/');
  const { name } = useLocalSearchParams<{ templateId: string; name?: string }>();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={name ?? 'Pocket'} onBack={goBack}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="This pocket's detail is not built yet"
          message="Every spend against this pocket this period, what it was allocated, and what happens to what is left at the end of the month — all of it arrives in this phase."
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
