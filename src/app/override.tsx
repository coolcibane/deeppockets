/**
 * The override gate.
 *
 * FR5's isolation rule in screen form: an essential pocket in the warning state
 * refuses a spend until the student has been through two deliberate steps. Not
 * built yet — this is the route, so that the thing which will interrupt a spend
 * is already a modal and already dismisses correctly.
 *
 * A modal, and reached by a push from Log spend. Both of those matter together:
 * a gate is an interruption, so it covers what it interrupts; and backing out
 * of it must return to the spend being logged, not abandon the spend entirely.
 */

import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoBack } from '@/lib/navigation';
import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function OverrideScreen() {
  const theme = useTheme();
  const dismiss = useGoBack('/');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Override" onBack={dismiss}>
        <NothingState
          variant="empty"
          icon="triangle-alert"
          title="The override is not built yet"
          message="Spending from a locked essential pocket will take two deliberate steps, and say what it costs the rest of the month before the second one. It arrives with Log spend."
          action={{ label: 'Go back', onPress: dismiss }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
