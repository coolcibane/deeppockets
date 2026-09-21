/**
 * Log spend.
 *
 * A placeholder until the entry screen is built. The route exists because
 * §7.13's centre action is "reachable from every screen", and a disc that does
 * nothing is not reachable, it is broken.
 *
 * Presented as a modal (see the root layout). That is not decoration: this is
 * opened from the centre action on any of the four tabs and from a pocket, so
 * the only correct dismissal is back to whatever it was opened over. A `Close`
 * that routed somewhere fixed would be wrong from three of those five places.
 */

import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoBack } from '@/lib/navigation';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function LogSpendScreen() {
  const theme = useTheme();
  // Home, because a cold start straight into the modal has nothing under it —
  // and Home is where a spend would have been logged from.
  const dismiss = useGoBack('/');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Log spend" onBack={dismiss}>
        <NothingState
          variant="empty"
          icon="plus"
          title="Logging a spend is not built yet"
          message="Entering an amount and choosing the pocket it comes out of arrives in this phase. The gate that stands between a locked essential pocket and a spend is built as a route already."
          // The gate is pushed on top of this modal, so backing out of it
          // returns here rather than dismissing the whole thing — which is how
          // it will behave when a real spend hits a locked pocket.
          action={{ label: 'See the override gate', onPress: () => router.push('/override') }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
