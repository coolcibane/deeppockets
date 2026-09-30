import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import {
  AnimatedMoney,
  Button,
  FilterChip,
  Text,
  TransactionRow,
  formatMoney,
  pocketIdentity,
  releaseHapticAsync,
  useReducedMotion,
  useTheme,
} from '@/theme';

import { DEMO_FRAME_HEIGHT, Demo, ForcedReduced, Frame, Section, Wrap } from './parts';

// Scaffolding: enough rows to scroll inside a half-height frame.
const SCROLL_ROWS = [
  { merchant: 'Checkers Hatfield', detail: '13:42 · Groceries', amountCents: 18460, hue: 0 },
  { merchant: 'Gautrain', detail: '07:15 · Transport', amountCents: 4600, hue: 3 },
  { merchant: 'Vodacom bundle', detail: '21:03 · Data', amountCents: 9900, hue: 5 },
  { merchant: 'Van Schaik', detail: '11:20 · Textbooks', amountCents: 42500, hue: 9 },
  { merchant: 'Kauai', detail: '12:55 · Takeaways', amountCents: 7450, hue: 1 },
  { merchant: 'Taxi rank', detail: '17:40 · Transport', amountCents: 1600, hue: 3 },
  { merchant: 'PnP Hatfield', detail: '18:12 · Groceries', amountCents: 9235, hue: 0 },
  { merchant: 'Print shop', detail: '09:05 · Printing', amountCents: 1200, hue: 10 },
];

/** Tapping the demo does nothing; the press is the point. */
const nothing = () => {};

export function MotionSection() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [balance, setBalance] = useState(99000);

  return (
    <Section title="6 Motion">
      <Text variant="meta" color={theme.color.inkMute}>
        Reduced motion is {reduced ? 'on' : 'off'} on this page. Every behaviour has a reduced variant — switch Motion
        at the top to Full or Reduced to compare them without changing a system setting.
      </Text>

      <Demo
        state="Value change — behaviour 2"
        note="The whole figure swaps, then scale 0.94 → 1 on spring.value, anchored left. Cross R1 000: the digit count changes and nothing beside it reflows."
      >
        <AnimatedMoney amountCents={balance} step="figure" centsTreatment="hero" />
        <Button tier="secondary" label={`Add ${formatMoney(5000)}`} onPress={() => setBalance((cents) => cents + 5000)} />
        <Button
          tier="secondary"
          label={`Take ${formatMoney(5000)}`}
          onPress={() => setBalance((cents) => Math.max(0, cents - 5000))}
        />
      </Demo>

      <Demo
        state="Press — behaviour 8 · every control on this page"
        note="Held: squashes wide and flat on duration.quick — scaleX 1.03, scaleY 0.94, half that on anything wider than 240. Let go: stretches tall and settles on spring.press, each axis on its own spring. The pressed colour still applies."
      >
        <Wrap>
          <Button label="Primary" onPress={nothing} />
          <Button tier="secondary" label="Secondary" onPress={nothing} />
          <FilterChip label="A chip" onPress={nothing} />
        </Wrap>
        <Button size="lg" label="Wider than 240: half the squash" onPress={nothing} />
        <Button label="Disabled: shakes, never squashes" disabled onPress={nothing} />
      </Demo>

      <Demo
        state="Press on a scrolling list"
        note="Start a scroll on a row: the scroll takes the press, and the row goes back on duration.quick with no wobble. Swipe a row left for Void: the swipe takes it the same way. Tap a row: squash, then settle."
      >
        <Frame height={DEMO_FRAME_HEIGHT / 2}>
          <ScrollView
            nestedScrollEnabled
            contentContainerStyle={{ padding: theme.spacing.space4, rowGap: theme.spacing.space2 }}
          >
            {SCROLL_ROWS.map((row) => (
              <TransactionRow
                key={row.merchant}
                merchant={row.merchant}
                detail={row.detail}
                amountCents={row.amountCents}
                {...pocketIdentity(row.hue)}
                onPress={nothing}
                swipeAction={{ label: 'Void', icon: 'x', onPress: nothing }}
              />
            ))}
          </ScrollView>
        </Frame>
      </Demo>

      <Demo state="Press · reduced (forced)" note="No scale: the pressed colour alone.">
        <ForcedReduced>
          <View style={{ rowGap: theme.spacing.space2 }}>
            <Wrap>
              <Button label="Primary" onPress={nothing} />
              <Button tier="secondary" label="Secondary" onPress={nothing} />
              <FilterChip label="A chip" onPress={nothing} />
            </Wrap>
            <TransactionRow
              merchant="Checkers Hatfield"
              detail="13:42 · Groceries"
              amountCents={18460}
              {...pocketIdentity(0)}
              onPress={nothing}
            />
          </View>
        </ForcedReduced>
      </Demo>

      <Demo
        state="Haptic — the one every pressable sends"
        note="Behaviour 8's one light haptic on a release that lands: Virtual_Key_Release on Android, impactAsync(Light) on iOS. On a pressable a failure is silent; this probe calls it bare and says what happened."
      >
        <HapticsProbe />
      </Demo>

      <Text variant="meta" color={theme.color.inkMute}>
        Also live above: error shake (7.3, 7.5, 7.17), toast (7.8), skeleton reveal (7.2), tab change (7.13), page push and
        header collapse (7.1), and the press on every control.
      </Text>
    </Section>
  );
}

/**
 * Sends the pressables' haptic with nothing swallowing a failure, and says
 * what happened: a rejection means the handset's Expo Go does not carry the
 * native module. The call runs inside the chain, so a throw lands there too.
 */
function HapticsProbe() {
  const theme = useTheme();
  const [result, setResult] = useState<string | null>(null);

  const probe = () => {
    setResult('Checking…');
    Promise.resolve()
      .then(releaseHapticAsync)
      .then(() => {
        setResult('Sent. Nothing felt on Android? The haptic follows the handset\'s touch-vibration setting.');
      })
      .catch((error: unknown) => {
        setResult(`Did not load: ${error instanceof Error ? error.message : String(error)}`);
      });
  };

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <Button tier="secondary" label="Check expo-haptics" onPress={probe} />
      {result === null ? null : (
        <Text variant="meta" color={theme.color.inkMute} selectable>
          {result}
        </Text>
      )}
    </View>
  );
}
