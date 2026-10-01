/**
 * About — which build this is and how it performs, pushed from Profile
 * (§7.21). A plain list in `ABOUT`'s order: Settings (the build diagnostics a
 * bug report needs), Measure performance, and in development the kitchen sink.
 *
 * Measure performance is also in Settings' diagnostics, where it was first; it
 * is here too so the NFR figures are one tap from this page rather than two.
 */

import { router } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ABOUT } from '@/components/profile';
import { useGoBack } from '@/lib/navigation';
import { ScreenShell, SettingRow, useTheme } from '@/theme';

export default function AboutScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/profile');

  const rows: Record<(typeof ABOUT.rows)[number], ReactNode> = {
    settings: (
      <SettingRow label="Settings" value="Build, account, reporting" onPress={() => router.push('/settings')} />
    ),
    measurePerformance: (
      <SettingRow
        label="Measure performance"
        value="Cold start, saving, search"
        onPress={() => router.push('/benchmarks')}
      />
    ),
    kitchenSink: __DEV__ ? (
      <SettingRow
        label="Kitchen sink"
        value="Every component, every state"
        onPress={() => router.push('/kitchen-sink')}
      />
    ) : null,
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={ABOUT.label} onBack={goBack}>
        <View style={{ rowGap: theme.spacing.space2 }}>
          {ABOUT.rows.map((row) => (
            <Fragment key={row}>{rows[row]}</Fragment>
          ))}
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
