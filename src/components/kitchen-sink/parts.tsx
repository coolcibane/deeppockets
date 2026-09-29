import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';

import {
  IslandFootprint,
  MIN_HIT_TARGET,
  Surface,
  TabIslandProvider,
  Text,
  ThemeProvider,
  useTabIsland,
  useTheme,
} from '@/theme';

function describeError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message || '(empty message)'}\n${error.stack ?? ''}`;
  if (typeof (error as { then?: unknown } | null)?.then === 'function') {
    return 'A promise was thrown: something suspended outside a <Suspense> boundary.';
  }
  return `Non-Error value thrown: ${String(error)}`;
}

interface SectionBoundaryState {
  failure: { error: unknown } | null;
}

/** One broken section must not blank the whole kitchen sink, and it should say exactly what broke. */
export class SectionBoundary extends Component<{ name: string; children: ReactNode }, SectionBoundaryState> {
  state: SectionBoundaryState = { failure: null };

  static getDerivedStateFromError(error: unknown): SectionBoundaryState {
    return { failure: { error } };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[kitchen-sink] ${this.props.name} failed — ${describeError(error)}${info.componentStack ?? ''}`);
  }

  render() {
    if (!this.state.failure) return this.props.children;
    return <SectionFailure name={this.props.name} error={this.state.failure.error} />;
  }
}

function SectionFailure({ name, error }: { name: string; error: unknown }) {
  const theme = useTheme();
  // Plain RN Text: the fallback must not depend on the components that may have just failed.
  return (
    <View style={{ paddingTop: theme.spacing.space7, rowGap: theme.spacing.space2 }}>
      <RNText style={{ color: theme.color.critical }}>{name} failed to render</RNText>
      <RNText selectable style={{ color: theme.color.inkMute }}>
        {describeError(error)}
      </RNText>
    </View>
  );
}

// Scaffolding: a stage that stands in for a phone screen. Not a design-system value.
export const DEMO_FRAME_HEIGHT = 600;

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ paddingTop: theme.spacing.space7, rowGap: theme.spacing.space6 }}>
      <Text variant="heading">{title}</Text>
      {children}
    </View>
  );
}

export function Demo({ state, note, children }: { state: string; note?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <View>
        <Text variant="label">{state}</Text>
        {note ? (
          <Text variant="meta" color={theme.color.inkMute}>
            {note}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Full-bleed, fixed-height stage for components that own a whole screen. */
export function Frame({ children, height = DEMO_FRAME_HEIGHT }: { children: ReactNode; height?: number }) {
  const theme = useTheme();
  return (
    <View
      style={{
        height,
        marginHorizontal: -theme.spacing.space4,
        overflow: 'hidden',
        borderTopWidth: theme.elevation.hairlineWidth,
        borderBottomWidth: theme.elevation.hairlineWidth,
        borderColor: theme.color.border ?? theme.rule,
      }}
    >
      {children}
    </View>
  );
}

/** Undoes the page gutter for chrome that runs edge to edge (tab bar, docked bars). */
export function Bleed({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <View style={{ marginHorizontal: -theme.spacing.space4 }}>{children}</View>;
}

export function Wrap({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.space3 }}>
      {children}
    </View>
  );
}

// control-sm is legal only inside a row or bar at least 44 tall (§4.3); this is that bar.
export function Bar({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        minHeight: MIN_HIT_TARGET,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: theme.spacing.space2,
      }}
    >
      {children}
    </View>
  );
}

/** A switch's row: `row` 68 on the card material. */
export function ControlRow({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Surface
      radius={theme.radius.card}
      style={{ minHeight: theme.size.row, paddingHorizontal: theme.spacing.space3, justifyContent: 'center' }}
    >
      {children}
    </Surface>
  );
}

/** Lays a toast over the chrome whose footprint it takes, so the chrome returns underneath when it goes. */
export function SlotSwap({ base, toast }: { base: ReactNode; toast: ReactNode }) {
  return (
    <View>
      {base}
      <View style={[StyleSheet.absoluteFill, { pointerEvents: 'box-none' }]}>{toast}</View>
    </View>
  );
}

/**
 * Forces the reduced variants for what it wraps, whatever the page's Motion
 * switch says, so a behaviour's two variants can sit side by side. Keeps the
 * page's scheme: a nested provider would otherwise follow the phone's.
 */
export function ForcedReduced({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <ThemeProvider scheme={theme.scheme} reducedMotion>
      {children}
    </ThemeProvider>
  );
}

/**
 * A phone's lower half, with the tab island floating in its footprint as it
 * does in the app — so a toast among `children` takes the island's place, and
 * the island steps out while it shows (§7.13's "replaced").
 */
export function IslandStage({ tabBar, children }: { tabBar: ReactNode; children: ReactNode }) {
  return (
    <TabIslandProvider>
      <IslandStageBody tabBar={tabBar}>{children}</IslandStageBody>
    </TabIslandProvider>
  );
}

function IslandStageBody({ tabBar, children }: { tabBar: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const island = useTabIsland();
  return (
    <View style={{ flex: 1, backgroundColor: theme.color.background }}>
      {children}
      {island ? (
        <IslandFootprint bottom={island.bottom} hidden={island.replaced}>
          {tabBar}
        </IslandFootprint>
      ) : null}
    </View>
  );
}
