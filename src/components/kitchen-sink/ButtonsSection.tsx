import { useState } from 'react';
import { View } from 'react-native';

import { Button, RowFrame, Text, formatMoney, layout } from '@/theme';

import { Demo, Section } from './parts';

export function ButtonsSection() {
  const [shakeKey, setShakeKey] = useState(0);

  return (
    <Section title="7.3 Button">
      <Demo
        state="Primary · default / pressed / disabled / loading"
        note="Pressed goes to violet-ink and wobbles (behaviour 8). Disabled stays in place — press it to see it shake, not squash. Loading swaps the label to the present tense."
      >
        <Button label="Move money" />
        <Button label="Move money" forcePressed />
        <Button label="Move money" disabled />
        <Button label="Move money" loadingLabel="Moving…" />
      </Demo>

      <Demo state="Secondary · default / pressed / disabled">
        <Button tier="secondary" label="Add pocket" />
        <Button tier="secondary" label="Add pocket" forcePressed />
        <Button tier="secondary" label="Add pocket" disabled />
      </Demo>

      <Demo state="Quiet · default / pressed / disabled" note="The quiet tier does not load.">
        <Button tier="quiet" label="Not now" />
        <Button tier="quiet" label="Not now" forcePressed />
        <Button tier="quiet" label="Not now" disabled />
      </Demo>

      <Demo
        state="Destructive / override"
        note="The quiet tier in critical ink, last and lowest in a stack. There is no filled red button."
      >
        <Button tier="quiet" critical label="Spend anyway" />
      </Demo>

      <Demo state="Error — not a button state" note="The button shakes (behaviour 1) and never changes colour.">
        <Button label={`Move ${formatMoney(240000)}`} shakeKey={shakeKey} />
        <Button tier="secondary" label="Reject the submit" onPress={() => setShakeKey((key) => key + 1)} />
      </Demo>

      <Demo state="Sizes · lg 52 / md 44 / sm 36 inside a row">
        <Button size="lg" label="Move money" />
        <Button size="md" label="Move money" />
        <RowFrame accessibilityLabel="Kots">
          {() => (
            <>
              <Text weight={600} style={{ flex: 1 }}>
                Kots
              </Text>
              <Button size="sm" label="Top up" />
            </>
          )}
        </RowFrame>
      </Demo>

      <Demo state="Sheet stack" note="Stacked, never side by side. The primary states the exact amount; cancel is quiet.">
        <View style={{ rowGap: layout.stackGap }}>
          <Button size="lg" label={`Move ${formatMoney(12040)}`} />
          <Button size="lg" tier="quiet" label="Cancel" />
        </View>
      </Demo>
    </Section>
  );
}
