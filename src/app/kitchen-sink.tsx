/**
 * The design-system kitchen sink: every component in docs/DESIGN_SYSTEM.md §7,
 * in every state, in both themes. A QA surface for Phase 2, not a product
 * screen — the theme and motion switches below exist only here.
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
import { PreviewSection } from '@/components/kitchen-sink/PreviewSection';
import { RowsSection } from '@/components/kitchen-sink/RowsSection';
import { SheetToastSection } from '@/components/kitchen-sink/SheetToastSection';
import { ShellSection } from '@/components/kitchen-sink/ShellSection';
import { StepperSection } from '@/components/kitchen-sink/StepperSection';
import { SectionBoundary } from '@/components/kitchen-sink/parts';
import { useGoBack } from '@/lib/navigation';
import {
  MIN_HIT_TARGET,
  ScreenHeader,
  SegmentedControl,
  Text,
  ThemeProvider,
  useTheme,
  type ColorScheme,
} from '@/theme';

type SchemeChoice = 'system' | ColorScheme;
type MotionChoice = 'system' | 'full' | 'reduced';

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
  ['Spend preview', PreviewSection],
  ['Pocket', PocketSection],
  ['Controls', ControlsSection],
  ['Not in the doc', DerivedSection],
] as const;

const SCHEMES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const MOTIONS = [
  { value: 'system', label: 'System' },
  { value: 'full', label: 'Full' },
  { value: 'reduced', label: 'Reduced' },
] as const;

interface Choices {
  scheme: SchemeChoice;
  motion: MotionChoice;
  onSchemeChange: (scheme: SchemeChoice) => void;
  onMotionChange: (motion: MotionChoice) => void;
}

// Fonts, gestures and the app-wide theme come from the root layout; this nested provider only lets the page force a
// scheme, and force reduce-motion so every reduced variant can be seen without changing a system setting.
export default function KitchenSinkScreen() {
  const [scheme, setScheme] = useState<SchemeChoice>('system');
  const [motion, setMotion] = useState<MotionChoice>('system');

  return (
    <ThemeProvider
      scheme={scheme === 'system' ? undefined : scheme}
      reducedMotion={motion === 'system' ? undefined : motion === 'reduced'}
    >
      <KitchenSink scheme={scheme} motion={motion} onSchemeChange={setScheme} onMotionChange={setMotion} />
    </ThemeProvider>
  );
}

function Choice<T extends string>({
  label,
  segments,
  value,
  onChange,
}: {
  label: string;
  segments: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: theme.spacing.space4 }}>
      <Text variant="label">{label}</Text>
      <View style={{ minHeight: MIN_HIT_TARGET, justifyContent: 'center' }}>
        <SegmentedControl segments={segments} value={value} onChange={onChange} />
      </View>
    </View>
  );
}

function KitchenSink({ scheme, motion, onSchemeChange, onMotionChange }: Choices) {
  const theme = useTheme();
  const goBack = useGoBack('/about');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      {/*
        The sink draws its own scroller rather than `ScreenShell`'s, so it needs
        the §7.1 header's back arrow on its own. It is pushed from Profile → About
        rather than being a tab, and a pushed screen with no way back is a trap.
      */}
      <ScreenHeader title="Kitchen sink" onBack={goBack} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: theme.spacing.space4,
          paddingHorizontal: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
        }}
      >
        <Text variant="meta" color={theme.color.inkMute}>
          Every component in docs/DESIGN_SYSTEM.md §7, in every state.
        </Text>
        <Choice label="Theme" segments={SCHEMES} value={scheme} onChange={onSchemeChange} />
        <Choice label="Motion" segments={MOTIONS} value={motion} onChange={onMotionChange} />

        {SECTIONS.map(([name, Body]) => (
          <SectionBoundary key={name} name={name}>
            <Body />
          </SectionBoundary>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
