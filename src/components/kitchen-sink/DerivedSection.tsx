import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon, Text, derived, useTheme, type Entry } from '@/theme';

import { Demo, Section } from './parts';

function Swatch({ color }: { color: string | undefined }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: theme.size.discSm,
        height: theme.size.discSm,
        borderRadius: theme.radius.chip,
        backgroundColor: color,
        borderWidth: theme.elevation.hairlineWidth,
        borderColor: theme.color.border ?? theme.rule,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {color === undefined ? <Icon name="x" size="sm" color={theme.color.inkDim} /> : null}
    </View>
  );
}

function Pick({ name, value, why, leading }: { name: string; value?: string; why: string; leading?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: theme.spacing.space2 }}>
        {leading}
        <Text weight={600}>{name}</Text>
        {value ? (
          <Text variant="meta" color={theme.color.inkDim}>
            {value}
          </Text>
        ) : null}
      </View>
      <Text variant="meta" color={theme.color.inkMute}>
        {why}
      </Text>
    </View>
  );
}

function describe(entry: Entry<unknown>): string {
  return typeof entry.value === 'object' ? JSON.stringify(entry.value) : String(entry.value);
}

export function DerivedSection() {
  const theme = useTheme();

  return (
    <Section title="Not in the doc">
      <Text variant="meta" color={theme.color.inkMute}>
        Every value docs/DESIGN_SYSTEM.md does not state outright: nearest-existing-token picks under rule 7, and the
        calls the product owner has made. Source of truth: src/theme/derived.ts.
      </Text>

      <Demo state="Decided">
        {Object.entries(derived.decided).map(([name, entry]) => (
          <Pick key={name} name={name} value={describe(entry)} why={entry.why} />
        ))}
      </Demo>

      <Demo state="Colour roles · light swatch, then dark (✕ = none)">
        {Object.entries(derived.color).map(([name, entry]) => (
          <Pick
            key={name}
            name={name}
            why={entry.why}
            leading={
              <>
                <Swatch color={entry.value.light} />
                <Swatch color={entry.value.dark} />
              </>
            }
          />
        ))}
      </Demo>

      <Demo state="Layout, glyphs and composition">
        {Object.entries(derived.layout).map(([name, entry]) => (
          <Pick key={name} name={name} value={describe(entry)} why={entry.why} />
        ))}
      </Demo>
    </Section>
  );
}
