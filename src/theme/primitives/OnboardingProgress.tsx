import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';

export const ONBOARDING_STEPS = 5;

/** §7.19 — five `bar` 6 segments, `space-1` gaps, violet filled, track unfilled. Forward only. */
export function OnboardingProgress({ completed }: { completed: number }) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: ONBOARDING_STEPS, now: completed }}
      style={{ flexDirection: 'row', columnGap: theme.spacing.space1 }}
    >
      {Array.from({ length: ONBOARDING_STEPS }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: theme.size.bar,
            borderRadius: layout.meterRadius,
            backgroundColor: i < completed ? theme.color.violet : theme.color.track,
          }}
        />
      ))}
    </View>
  );
}
