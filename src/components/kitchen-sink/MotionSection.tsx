import { useState } from 'react';

import { AnimatedMoney, Button, Text, formatMoney, useReducedMotion, useTheme } from '@/theme';

import { Demo, Section } from './parts';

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

      <Text variant="meta" color={theme.color.inkMute}>
        Also live above: error shake (7.3, 7.5, 7.17), toast (7.8), skeleton reveal (7.2), tab change (7.13), page push and
        header collapse (7.1).
      </Text>
    </Section>
  );
}
