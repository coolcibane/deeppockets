/**
 * The design-system kitchen sink: every component in docs/DESIGN_SYSTEM.md §7,
 * in every state, in both themes. A QA surface for Phase 2, not a product
 * screen — the scheme switch below exists only here.
 */

import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ButtonsSection } from '@/components/kitchen-sink/ButtonsSection';
import { ControlsSection } from '@/components/kitchen-sink/ControlsSection';
import { DerivedSection } from '@/components/kitchen-sink/DerivedSection';
import { FieldsSection } from '@/components/kitchen-sink/FieldsSection';
import { FoundationsSection } from '@/components/kitchen-sink/FoundationsSection';
import { MotionSection } from '@/components/kitchen-sink/MotionSection';
import { NothingSection } from '@/components/kitchen-sink/NothingSection';
import { PocketSection } from '@/components/kitchen-sink/PocketSection';
import { RowsSection } from '@/components/kitchen-sink/RowsSection';
import { SheetToastSection } from '@/components/kitchen-sink/SheetToastSection';
import { ShellSection } from '@/components/kitchen-sink/ShellSection';
import { StepperSection } from '@/components/kitchen-sink/StepperSection';
import { SectionBoundary } from '@/components/kitchen-sink/parts';
import { BottomTabInset } from '@/constants/theme';
import { MIN_HIT_TARGET, SegmentedControl, Text, ThemeProvider, useTheme, type ColorScheme } from '@/theme';

type SchemeChoice = 'system' | ColorScheme;

const SECTIONS = [
  ['Foundations', FoundationsSection],
  ['Motion', MotionSection],
  ['Screen shell', ShellSection],
  ['List rows', RowsSection],
  ['Buttons', ButtonsSection],
  ['Fields', FieldsSection],
  ['Stepper', StepperSection],
  ['Sheet, toast, tab bar', SheetToastSection],
  ['Nothing-states', NothingSection],
  ['Pocket', PocketSection],
  ['Controls', ControlsSection],
  ['Not in the doc', DerivedSection],
] as const;

const SCHEMES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

// Fonts, gestures and the app-wide theme come from the root layout; this nested provider only lets the page force a scheme.
export default function KitchenSinkScreen() {
  const [scheme, setScheme] = useState<SchemeChoice>('system');

  return (
    <ThemeProvider scheme={scheme === 'system' ? undefined : scheme}>
      <KitchenSink scheme={scheme} onSchemeChange={setScheme} />
    </ThemeProvider>
  );
}

function KitchenSink({ scheme, onSchemeChange }: { scheme: SchemeChoice; onSchemeChange: (scheme: SchemeChoice) => void }) {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: theme.spacing.space4,
          paddingHorizontal: theme.spacing.space4,
          paddingBottom: theme.spacing.space8 + BottomTabInset,
        }}
      >
        <Text variant="title">Kitchen sink</Text>
        <Text variant="meta" color={theme.color.inkMute}>
          Every component in docs/DESIGN_SYSTEM.md §7, in every state.
        </Text>
        <View style={{ minHeight: MIN_HIT_TARGET, justifyContent: 'center', marginTop: theme.spacing.space4 }}>
          <SegmentedControl segments={SCHEMES} value={scheme} onChange={onSchemeChange} />
        </View>

        {SECTIONS.map(([name, Body]) => (
          <SectionBoundary key={name} name={name}>
            <Body />
          </SectionBoundary>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
