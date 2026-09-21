/**
 * Product detail.
 *
 * Pushed from a Shop result. See `pocket/[templateId].tsx` — the route exists
 * so that back returns to Shop with its search intact, which is the thing a
 * student loses when a detail screen is reached by switching tabs instead.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoBack } from '@/lib/navigation';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function ProductDetailScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/shop');
  const { name } = useLocalSearchParams<{ productId: string; name?: string }>();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={name ?? 'Product'} onBack={goBack}>
        <NothingState
          variant="empty"
          icon="search"
          title="This product's detail is not built yet"
          message="The unit price, where it was seen and at what, and which pocket could afford it — all of it arrives with Shop itself."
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
