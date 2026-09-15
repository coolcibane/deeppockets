/**
 * Home.
 *
 * No screen reads pockets yet, so Home is the §7.10 empty state: it says so
 * plainly and names the one part of the Phase 1 app that does work.
 */

import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function HomeScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      {/* The native tab bar overlays content, so the shell clears it on top of its own space-8. */}
      <ScreenShell title="Home" bottomInset={BottomTabInset}>
        <NothingState
          variant="empty"
          icon="piggy-bank"
          title="No pockets yet"
          message="Pockets arrive in a later build. For now, Settings shows which build you're on and whether this phone can reach the server."
          action={{ label: 'Open Settings', onPress: () => router.navigate('/settings') }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
